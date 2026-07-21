from sqlalchemy import Column, String, Integer, Date, DateTime, Numeric, ForeignKey, Text, CheckConstraint
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import uuid
from ..database import Base

class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint('passengers > 0', name='check_passengers_positive'),
        CheckConstraint('tax_amount >= 0', name='check_tax_positive'),
        CheckConstraint('total_amount >= 0', name='check_total_positive'),
    )

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    booking_reference = Column(String(20), unique=True, index=True, nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    service_id = Column(String(36), ForeignKey("services.id"), nullable=False)
    airport_code = Column(String(10), ForeignKey("airports.code"), nullable=False)
    travel_date = Column(Date, nullable=False)
    passengers = Column(Integer, nullable=False)
    passport_number = Column(String(50), nullable=True)
    flight_number = Column(String(20), nullable=True)
    status = Column(String(20), default="pending", nullable=False) # pending, confirmed, cancelled, completed
    payment_status = Column(String(20), default="pending", nullable=False) # pending, paid, refunded, failed
    total_amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="INR", nullable=False)
    subtotal = Column(Numeric(10, 2), nullable=True)
    cgst_rate = Column(Numeric(5, 2), default=0, nullable=False)
    sgst_rate = Column(Numeric(5, 2), default=0, nullable=False)
    igst_rate = Column(Numeric(5, 2), default=0, nullable=False)
    cgst_amount = Column(Numeric(10, 2), default=0, nullable=False)
    sgst_amount = Column(Numeric(10, 2), default=0, nullable=False)
    igst_amount = Column(Numeric(10, 2), default=0, nullable=False)
    tax_amount = Column(Numeric(10, 2), default=0, nullable=False)
    invoice_number = Column(String(30), unique=True, nullable=True)
    customer_gstin = Column(String(20), nullable=True)
    vehicle_name = Column(String(100), nullable=True)
    zone_name = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    confirmed_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User")
    service = relationship("Service")
    airport = relationship("Airport")
    payments = relationship("Payment", back_populates="booking")

class Payment(Base):
    __tablename__ = "payments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    booking_id = Column(String(36), ForeignKey("bookings.id"), nullable=False, index=True)
    gateway = Column(String(20), nullable=False) # razorpay
    gateway_payment_id = Column(String(255), unique=True, nullable=True)
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="INR")
    status = Column(String(20), nullable=False) # pending, success, failed, refunded
    receipt_url = Column(String(512), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    booking = relationship("Booking", back_populates="payments")

class InvoiceSequence(Base):
    __tablename__ = "invoice_sequences"
    
    financial_year = Column(String(10), primary_key=True) # e.g., "24-25"
    last_number = Column(Integer, default=0, nullable=False)
