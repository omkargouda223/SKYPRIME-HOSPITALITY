from pydantic import BaseModel, Field, field_validator
from uuid import UUID
from datetime import date, datetime
from typing import Optional, List, Literal
from zoneinfo import ZoneInfo
from decimal import Decimal

class BookingBase(BaseModel):
    service_id: UUID
    airport_code: str
    travel_date: date
    passengers: int = Field(gt=0, le=20, description="Number of passengers (1-20)")


    passport_number: Optional[str] = None
    flight_number: Optional[str] = None
    notes: Optional[str] = None
    vehicle_name: Optional[str] = None
    zone_name: Optional[str] = None

class BookingCreate(BookingBase):
    customer_gstin: Optional[str] = None
    
    @field_validator("travel_date")
    @classmethod
    def validate_future_date(cls, v):
        today_ist = datetime.now(ZoneInfo("Asia/Kolkata")).date()
        if v < today_ist:
            raise ValueError("Travel date must be today or in the future")
        return v

class BookingUpdate(BaseModel):
    status: Optional[Literal["pending", "confirmed", "cancelled", "completed"]] = None
    payment_status: Optional[Literal["pending", "paid", "refunded", "failed"]] = None
    notes: Optional[str] = None

class Booking(BookingBase):
    id: UUID
    booking_reference: str
    user_id: UUID
    status: str
    payment_status: str
    total_amount: Decimal
    subtotal: Optional[Decimal] = None
    cgst_rate: Optional[Decimal] = Decimal('0')
    sgst_rate: Optional[Decimal] = Decimal('0')
    igst_rate: Optional[Decimal] = Decimal('0')
    cgst_amount: Optional[Decimal] = Decimal('0')
    sgst_amount: Optional[Decimal] = Decimal('0')
    igst_amount: Optional[Decimal] = Decimal('0')
    tax_amount: Optional[Decimal] = Decimal('0')
    invoice_number: Optional[str] = None
    customer_gstin: Optional[str] = None
    vehicle_name: Optional[str] = None
    zone_name: Optional[str] = None
    currency: str
    confirmed_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class PaymentBase(BaseModel):
    booking_id: UUID
    gateway: str
    amount: Decimal
    currency: str = "INR"

class PaymentCreate(PaymentBase):
    pass

class Payment(PaymentBase):
    id: UUID
    gateway_payment_id: Optional[str] = None
    status: str
    receipt_url: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
