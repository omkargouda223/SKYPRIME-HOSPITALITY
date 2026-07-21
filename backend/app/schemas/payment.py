from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import Optional

class PaymentInitiate(BaseModel):
    booking_id: str
    gateway: str # 'razorpay'

class PaymentVerify(BaseModel):
    payment_id: str
    razorpay_payment_id: str
    razorpay_order_id: str
    razorpay_signature: str

class PaymentResponse(BaseModel):
    id: str
    amount: float
    currency: str
    status: str
    gateway_data: Optional[dict] = None # Will contain Razorpay Order ID

class Payment(BaseModel):
    id: UUID
    booking_id: UUID
    gateway: str
    gateway_payment_id: Optional[str] = None
    amount: float
    currency: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
