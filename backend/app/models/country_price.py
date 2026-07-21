from sqlalchemy import Column, String, Numeric, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import relationship
import uuid
from ..database import Base

class CountryPrice(Base):
    __tablename__ = "country_prices"
    __table_args__ = (UniqueConstraint('service_id', 'country_code', name='uq_service_country'),)

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    service_id = Column(String(36), ForeignKey("services.id"), nullable=False)
    country_code = Column(String(10), nullable=False) # ISO code, e.g., IN, AE, US
    price = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="INR")

    service = relationship("Service")
