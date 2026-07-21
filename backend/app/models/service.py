from sqlalchemy import Column, String, Numeric, Boolean, DateTime, ForeignKey, Integer, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import uuid
from ..database import Base

class Service(Base):
    __tablename__ = "services"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    price = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="INR")
    image_url = Column(String(512), nullable=True)
    icon = Column(String(50), nullable=True)
    color_theme = Column(String(50), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    features = relationship("ServiceFeature", back_populates="service", cascade="all, delete-orphan")

class ServiceFeature(Base):
    __tablename__ = "service_features"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    service_id = Column(String(36), ForeignKey("services.id"), nullable=False)
    feature_text = Column(String(500), nullable=False)
    sort_order = Column(Integer, default=0)

    service = relationship("Service", back_populates="features")
