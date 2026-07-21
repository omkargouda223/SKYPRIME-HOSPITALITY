from sqlalchemy import Column, String, Boolean, DateTime, Float
from sqlalchemy.sql import func
import uuid
from ..database import Base

class Airport(Base):
    __tablename__ = "airports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    code = Column(String(10), unique=True, index=True, nullable=False) # e.g., DXB, BOM, LHR
    name = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False)
    country = Column(String(100), nullable=False)
    state_code = Column(String(5), nullable=True)  # Indian GST state code (e.g., "29" for Karnataka)
    latitude = Column(Float, nullable=True)   # decimal degrees, used for nearest-airport lookup
    longitude = Column(Float, nullable=True)  # decimal degrees
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
