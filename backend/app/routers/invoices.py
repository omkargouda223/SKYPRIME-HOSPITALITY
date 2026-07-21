from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from ..database import get_db
from ..config import settings
from ..models.booking import Booking as BookingModel
from ..models.user import User as UserModel
from ..models.service import Service
from ..models.airport import Airport
from ..middleware.auth import get_current_active_user

router = APIRouter()


@router.get("/{booking_id}")
def get_invoice(
    booking_id: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    """Return a structured JSON tax invoice for a booking."""
    booking = db.query(BookingModel).filter(BookingModel.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    # Check ownership
    if current_user.role != "admin" and str(booking.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")

    if not booking.invoice_number:
        raise HTTPException(status_code=404, detail="Invoice not generated yet")

    # Fetch related data
    service = db.query(Service).filter(Service.id == booking.service_id).first()
    airport = db.query(Airport).filter(Airport.code == booking.airport_code).first()

    invoice = {
        "invoice_number": booking.invoice_number,
        "date": str(booking.created_at),
        "company": {
            "name": settings.GST_COMPANY_NAME,
            "gstin": settings.GST_COMPANY_GSTIN,
            "address": settings.GST_COMPANY_ADDRESS,
            "sac_code": settings.GST_SAC_CODE,
        },
        "customer": {
            "name": current_user.full_name,
            "email": current_user.email,
            "gstin": booking.customer_gstin,
        },
        "booking": {
            "reference": booking.booking_reference,
            "service": service.name if service else "N/A",
            "airport": airport.name if airport else booking.airport_code,
            "travel_date": str(booking.travel_date),
            "passengers": booking.passengers,
        },
        "amounts": {
            "subtotal": float(booking.subtotal or 0),
            "cgst_rate": float(booking.cgst_rate or 0),
            "sgst_rate": float(booking.sgst_rate or 0),
            "igst_rate": float(booking.igst_rate or 0),
            "cgst_amount": float(booking.cgst_amount or 0),
            "sgst_amount": float(booking.sgst_amount or 0),
            "igst_amount": float(booking.igst_amount or 0),
            "tax_amount": float(booking.tax_amount or 0),
            "total_amount": float(booking.total_amount),
            "currency": booking.currency,
        },
    }
    return JSONResponse(content=invoice)
