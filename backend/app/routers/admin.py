from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, Date
from typing import List, Any
import pandas as pd
import io
from datetime import datetime, timezone

from ..database import get_db
from ..models.booking import Booking, Payment
from ..models.user import User
from ..models.service import Service
from ..models.other import Contact
from ..schemas.booking import Booking as BookingSchema, BookingUpdate
from ..schemas.user import User as UserSchema
from ..schemas.other import Contact as ContactSchema
from ..middleware.auth import get_current_admin_user
from ..config import settings

router = APIRouter()

@router.get("/stats")
def get_admin_stats(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
) -> dict:
    # Total Active Bookings (Pending + Confirmed)
    active_bookings = db.query(Booking).filter(Booking.status.in_(["pending", "confirmed"])).count()
    
    # Today's Revenue by Currency
    start_of_today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    
    inr_revenue = db.query(func.sum(Booking.total_amount)).filter(
        Booking.payment_status == "paid",
        Booking.currency == "INR",
        Booking.created_at >= start_of_today
    ).scalar() or 0

    usd_revenue = db.query(func.sum(Booking.total_amount)).filter(
        Booking.payment_status == "paid",
        Booking.currency == "USD",
        Booking.created_at >= start_of_today
    ).scalar() or 0
    
    # Pending Tasks (Inquiries + Pending Bookings)
    pending_bookings = db.query(Booking).filter(Booking.status == "pending").count()
    unread_contacts = db.query(Contact).filter(Contact.is_read == False).count()
    
    total_revenue = inr_revenue + (usd_revenue * settings.USD_CONVERSION_RATE)
    
    return {
        "active_bookings": active_bookings,
        "revenue": float(total_revenue),
        "revenue_inr": float(inr_revenue),
        "revenue_usd": float(usd_revenue),
        "pending_tasks": pending_bookings + unread_contacts
    }

@router.get("/bookings", response_model=List[BookingSchema])
def get_all_bookings(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    return db.query(Booking).order_by(Booking.created_at.desc()).offset(skip).limit(limit).all()

@router.put("/bookings/{booking_id}/status", response_model=BookingSchema)
def update_booking_status(
    booking_id: str,
    status_update: BookingUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if status_update.status:
        booking.status = status_update.status
        if status_update.status == "confirmed":
            booking.confirmed_at = func.now()
        elif status_update.status == "cancelled":
            booking.cancelled_at = func.now()
            
    if status_update.payment_status:
        booking.payment_status = status_update.payment_status
        
    db.commit()
    db.refresh(booking)
    return booking

@router.get("/customers", response_model=List[UserSchema])
def get_all_customers(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    return db.query(User).filter(User.role == "customer").all()

@router.get("/contacts", response_model=List[ContactSchema])
def get_all_contacts(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    return db.query(Contact).order_by(Contact.created_at.desc()).all()

@router.get("/export/bookings")
def export_bookings(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
) -> StreamingResponse:
    bookings = db.query(Booking).yield_per(100)
    
    data = []
    for b in bookings:
        data.append({
            "Reference": b.booking_reference,
            "Customer ID": b.user_id,
            "Service ID": b.service_id,
            "Airport": b.airport_code,
            "Flight": b.flight_number,
            "Date": b.travel_date,
            "Passengers": b.passengers,
            "Status": b.status,
            "Payment": b.payment_status,
            "Amount": float(b.total_amount),
            "Created At": b.created_at.astimezone(timezone.utc).replace(tzinfo=None) if b.created_at else None
        })
    
    df = pd.DataFrame(data)
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Bookings')
    
    output.seek(0)
    
    headers = {
        'Content-Disposition': 'attachment; filename="bookings_report.xlsx"'
    }
    return StreamingResponse(output, headers=headers, media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
