from fastapi import APIRouter, Depends, HTTPException, status, Request, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from slowapi import Limiter
from slowapi.util import get_remote_address
import random
import string
from datetime import datetime, timezone
from sqlalchemy.exc import IntegrityError

from ..database import get_db
from ..models.booking import Booking as BookingModel
from ..models.user import User as UserModel
from ..schemas.booking import Booking as BookingSchema, BookingCreate
from ..middleware.auth import get_current_active_user
from ..utils.notifications import notify_booking_confirmation, notify_booking_cancellation
from ..utils.tax import calculate_gst, generate_invoice_number
from ..config import settings
from ..utils.exchange_rate import get_usd_rate

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)

def generate_booking_reference() -> str:
    # Format: SPH-2026-XXXXX
    year = datetime.now(timezone.utc).year
    random_str = ''.join(random.choices(string.ascii_uppercase + string.digits, k=7))
    return f"SPH-{year}-{random_str}"

@router.post("/", response_model=BookingSchema, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def create_booking(
    request: Request,
    booking_in: BookingCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    # Calculate amount
    from ..models.service import Service
    from ..models.airport import Airport
    
    # Convert UUID to string for SQLite comparison
    service_id_str = str(booking_in.service_id)
    service = db.query(Service).filter(Service.id == service_id_str).first()
    if not service:
        raise HTTPException(status_code=404, detail=f"Service {service_id_str} not found")
    
    # Determine price and currency based on airport and country
    price = float(service.price)
    currency = service.currency
    airport = db.query(Airport).filter(Airport.code == booking_in.airport_code.upper()).first()
    if not airport:
        raise HTTPException(status_code=400, detail=f"Airport '{booking_in.airport_code}' not found")
        
    if airport:
        # 1. Try Airport-specific price
        from ..models.service_price import ServicePrice
        loc_price = db.query(ServicePrice).filter(
            ServicePrice.service_id == service.id,
            ServicePrice.airport_id == airport.id
        ).first()
        
        if loc_price:
            price = float(loc_price.price)
            currency = loc_price.currency
        else:
            # 2. Try Country-specific price
            from ..models.country_price import CountryPrice
            country_price = db.query(CountryPrice).filter(
                CountryPrice.service_id == service.id,
                CountryPrice.country_code == airport.country
            ).first()
            if country_price:
                price = float(country_price.price)
                currency = country_price.currency
    
    if booking_in.vehicle_name:
        # Prices are DB-driven (pricing_options table) — single source of truth so the
        # amount charged always matches what the site displays.
        from ..models.pricing import PricingOption

        vehicle = db.query(PricingOption).filter(
            PricingOption.category == "vehicle",
            PricingOption.name == booking_in.vehicle_name,
            PricingOption.is_active == True,
        ).first()

        if vehicle:
            # Limousine: vehicle base price + optional zone surcharge.
            zone = None
            if booking_in.zone_name:
                zone = db.query(PricingOption).filter(
                    PricingOption.category == "zone",
                    PricingOption.name == booking_in.zone_name,
                    PricingOption.is_active == True,
                ).first()
            total_amount = price + float(vehicle.price) + (float(zone.price) if zone else 0.0)
        else:
            # Meet & Greet package: vehicle_name = package name, zone_name = travel type.
            variant = (booking_in.zone_name or "").lower()
            pkg_query = db.query(PricingOption).filter(
                PricingOption.category == "package",
                PricingOption.name == booking_in.vehicle_name,
                PricingOption.is_active == True,
            )
            package = pkg_query.filter(PricingOption.variant == variant).first() or pkg_query.first()
            if package:
                total_amount = (price + float(package.price)) * booking_in.passengers
            else:
                total_amount = price * booking_in.passengers
    else:
        total_amount = price * booking_in.passengers
    
    # Convert to USD if international
    if airport:
        country_lower = (airport.country or "").lower().strip()
        is_indian = country_lower in ("india", "in", "ind")
        if not is_indian:
            currency = "USD"
            # Assuming base prices are in INR, convert to USD
            usd_rate = await get_usd_rate()
            total_amount = total_amount / usd_rate

    # Calculate GST tax breakdown
    airport_state_code = getattr(airport, 'state_code', None) if airport else None
    airport_country = getattr(airport, 'country', None) if airport else None
    tax = calculate_gst(total_amount, airport_state_code, airport_country)
    invoice_number = generate_invoice_number(db)

    for attempt in range(5):
        try:
            db_booking = BookingModel(
                booking_reference=generate_booking_reference(),
                user_id=str(current_user.id),
                service_id=service_id_str,
                airport_code=booking_in.airport_code.upper(),
                travel_date=booking_in.travel_date,
                passengers=booking_in.passengers,
                passport_number=booking_in.passport_number,
                flight_number=booking_in.flight_number,
                subtotal=tax.subtotal,
                cgst_rate=tax.cgst_rate,
                sgst_rate=tax.sgst_rate,
                igst_rate=tax.igst_rate,
                cgst_amount=tax.cgst_amount,
                sgst_amount=tax.sgst_amount,
                igst_amount=tax.igst_amount,
                tax_amount=tax.tax_amount,
                total_amount=tax.total_amount,
                invoice_number=invoice_number,
                customer_gstin=getattr(booking_in, 'customer_gstin', None),
                vehicle_name=booking_in.vehicle_name,
                zone_name=booking_in.zone_name,
                currency=currency,
                notes=booking_in.notes,
                status="pending",
                payment_status="pending"
            )
            db.add(db_booking)
            db.commit()
            db.refresh(db_booking)
            break
        except IntegrityError as e:
            import traceback
            traceback.print_exc()
            print("IntegrityError:", str(e))
            db.rollback()
            if attempt == 4:
                raise HTTPException(status_code=500, detail="Database conflict generating reference")
            continue
        except Exception as e:
            import traceback
            traceback.print_exc()
            print("Exception:", str(e))
            db.rollback()
            raise HTTPException(status_code=500, detail="Failed to save booking")

    booking_data = {
        'invoice_number': invoice_number,
        'booking_reference': db_booking.booking_reference,
        'travel_date': db_booking.travel_date,
        'customer_email': current_user.email,
        'airport_code': db_booking.airport_code,
        'currency': db_booking.currency,
        'subtotal': float(db_booking.subtotal),
        'tax_amount': float(db_booking.tax_amount),
        'total_amount': float(db_booking.total_amount),
        'service_name': service.name,
        'passengers': db_booking.passengers,
        'customer_gstin': db_booking.customer_gstin
    }

    try:
        background_tasks.add_task(
            notify_booking_confirmation,
            current_user.email,
            getattr(current_user, 'phone', None),
            booking_data
        )
    except Exception as e:
        print(f"Failed to queue booking confirmation email: {e}")

    return db_booking

@router.get("/", response_model=List[BookingSchema])
def read_user_bookings(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    # Regular users only see their own bookings
    if current_user.role == "admin":
        return db.query(BookingModel).order_by(BookingModel.created_at.desc()).offset(skip).limit(limit).all()
    return db.query(BookingModel).filter(BookingModel.user_id == str(current_user.id)).order_by(BookingModel.created_at.desc()).offset(skip).limit(limit).all()

@router.get("/{booking_id}", response_model=BookingSchema)
def read_booking(
    booking_id: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    booking = db.query(BookingModel).filter(BookingModel.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Check ownership
    if current_user.role != "admin" and str(booking.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to view this booking")
        
    return booking

@router.post("/{booking_id}/cancel", response_model=BookingSchema)
def cancel_booking(
    booking_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    booking = db.query(BookingModel).filter(BookingModel.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Check ownership
    if current_user.role != "admin" and str(booking.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to cancel this booking")
    
    if booking.status == "cancelled":
        raise HTTPException(status_code=400, detail="Booking is already cancelled")
    
    if booking.status == "completed":
        raise HTTPException(status_code=400, detail="Cannot cancel a completed booking")

    from datetime import timezone
    booking.status = "cancelled"
    booking.cancelled_at = datetime.now(timezone.utc)
    try:
        db.commit()
        db.refresh(booking)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to cancel booking")

    # Trigger Notification
    try:
        background_tasks.add_task(
            notify_booking_cancellation,
            email=current_user.email,
            phone=getattr(current_user, 'phone', None),
            booking_ref=booking.booking_reference
        )
    except Exception as e:
        print(f"Failed to queue cancellation email: {e}")

    return booking
