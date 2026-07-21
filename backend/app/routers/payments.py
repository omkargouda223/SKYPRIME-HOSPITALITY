from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List
import razorpay
from ..database import get_db
from ..config import settings
from ..models.booking import Booking as BookingModel
from sqlalchemy import func
from ..models.booking import Payment as PaymentModel
from ..schemas.payment import PaymentInitiate, PaymentResponse, PaymentVerify
from ..middleware.auth import get_current_active_user
from ..models.user import User as UserModel
import uuid
import json
import logging
from slowapi import Limiter
from slowapi.util import get_remote_address

logger = logging.getLogger(__name__)
limiter = Limiter(key_func=get_remote_address)

router = APIRouter()

def get_razorpay_client():
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise ValueError("Razorpay credentials are not configured")
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))

@router.post("/initiate", response_model=PaymentResponse)
@limiter.limit("5/minute")
def initiate_payment(
    request: Request,
    payment_in: PaymentInitiate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    # 1. Verify booking exists and belongs to user
    booking = db.query(BookingModel).filter(
        BookingModel.id == payment_in.booking_id,
        BookingModel.user_id == str(current_user.id)
    ).first()
    
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
        
    if booking.payment_status == "paid":
        raise HTTPException(status_code=400, detail="Booking is already paid")
        
    existing_payment = db.query(PaymentModel).filter(
        PaymentModel.booking_id == booking.id,
        PaymentModel.status == "pending"
    ).first()
    if existing_payment:
        raise HTTPException(status_code=400, detail="A payment is already pending for this booking. Please complete or cancel it.")
    
    # 2. Gateway Integration
    gateway_data = {}
    try:
        client = get_razorpay_client()
        # Create Razorpay Order
        # amount is in paise (e.g., 1000 INR = 100000 paise)
        order_amount = int(float(booking.total_amount) * 100)
        order_currency = booking.currency or "INR"
        
        razorpay_order = client.order.create({
            "amount": order_amount,
            "currency": order_currency,
            "payment_capture": "1", # Auto capture
            "notes": {
                "booking_id": booking.id,
                "user_email": current_user.email
            }
        })
        
        gateway_data = {
            "order_id": razorpay_order["id"],
            "key_id": settings.RAZORPAY_KEY_ID,
            "amount": order_amount,
            "currency": order_currency
        }
    except ValueError as ve:
        logger.error(f"Razorpay Config Error: {str(ve)}")
        raise HTTPException(status_code=500, detail="Payment gateway is not configured properly.")
    except Exception as e:
        # Log the full error for the developer
        logger.error(f"Razorpay Error: {str(e)}")
        raise HTTPException(status_code=500, detail="Payment gateway error. Please try again later.")
    
    # 3. Create Payment record
    db_payment = PaymentModel(
        booking_id=booking.id,
        gateway="razorpay",
        amount=booking.total_amount,
        currency=booking.currency or "INR",
        status="pending"
    )
    db.add(db_payment)
    db.commit()
    db.refresh(db_payment)
    
    return {
        "id": db_payment.id,
        "amount": float(db_payment.amount),
        "currency": db_payment.currency,
        "status": db_payment.status,
        "gateway_data": gateway_data
    }

@router.post("/verify")
@limiter.limit("10/minute")
def verify_payment(
    request: Request,
    verify_in: PaymentVerify,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    payment = db.query(PaymentModel).filter(PaymentModel.id == verify_in.payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    # Ensure the payment's booking belongs to the current user (or an admin)
    booking = db.query(BookingModel).filter(BookingModel.id == payment.booking_id).first()
    if not booking or (current_user.role != "admin" and str(booking.user_id) != str(current_user.id)):
        raise HTTPException(status_code=403, detail="Not authorized to verify this payment")

    # Secure Signature Verification
    if payment.gateway == "razorpay":
        try:
            client = get_razorpay_client()
            params_dict = {
                'razorpay_order_id': verify_in.razorpay_order_id,
                'razorpay_payment_id': verify_in.razorpay_payment_id,
                'razorpay_signature': verify_in.razorpay_signature
            }
            client.utility.verify_payment_signature(params_dict)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid payment signature")
    
    payment.status = "success"
    payment.gateway_payment_id = verify_in.razorpay_payment_id

    booking.payment_status = "paid"
    booking.status = "confirmed"

    db.commit()
    return {"status": "success", "message": "Payment verified and booking confirmed"}

@router.post("/webhook")
async def razorpay_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Server-to-server webhook endpoint to handle Razorpay events asynchronously.
    Guarantees payment reliability if the frontend verification fails or drops.
    """
    payload_body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature")
    
    if not signature:
        raise HTTPException(status_code=400, detail="Missing signature")
        
    try:
        client = get_razorpay_client()
        webhook_secret = settings.RAZORPAY_WEBHOOK_SECRET
        if not webhook_secret:
            logger.error("RAZORPAY_WEBHOOK_SECRET is not configured")
            raise HTTPException(status_code=400, detail="Webhook verification unavailable")
            
        # Verify the signature against the raw body
        client.utility.verify_webhook_signature(
            payload_body.decode('utf-8'), 
            signature, 
            webhook_secret
        )
    except Exception as e:
        print(f"WEBHOOK VERIFICATION FAILED: {str(e)}")
        raise HTTPException(status_code=400, detail="Invalid webhook signature")
        
    data = json.loads(payload_body)
    
    if data.get("event") == "payment.captured":
        payment_entity = data["payload"]["payment"]["entity"]
        notes = payment_entity.get("notes", {})
        booking_id = notes.get("booking_id")
        
        if booking_id:
            booking = db.query(BookingModel).filter(BookingModel.id == booking_id).first()
            if booking and booking.payment_status != "paid":
                booking.payment_status = "paid"
                booking.status = "confirmed"
                booking.confirmed_at = func.now()
                
                # Update the pending payment record
                payment = db.query(PaymentModel).filter(
                    PaymentModel.booking_id == booking_id, 
                    PaymentModel.status == "pending"
                ).first()
                if payment:
                    payment.status = "success"
                    payment.gateway_payment_id = payment_entity.get("id")
                    
                db.commit()
                print(f"WEBHOOK SUCCESS: Booking {booking_id} marked as paid.")
                
    return {"status": "ok"}

