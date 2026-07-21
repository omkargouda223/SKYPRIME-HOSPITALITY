from sqlalchemy import Column, String, Numeric, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import relationship
import uuid
from ..database import Base

class ServicePrice(Base):
    __tablename__ = "service_prices"
    __table_args__ = (UniqueConstraint('service_id', 'airport_id', name='uq_service_airport'),)

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    service_id = Column(String(36), ForeignKey("services.id"), nullable=False)
    airport_id = Column(String(36), ForeignKey("airports.id"), nullable=False)
    price = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="INR")

    service = relationship("Service")
    airport = relationship("Airport")
