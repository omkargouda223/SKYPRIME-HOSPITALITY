from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import List, Optional

class ServiceFeatureBase(BaseModel):
    feature_text: str
    sort_order: int = 0

class ServiceFeatureCreate(ServiceFeatureBase):
    service_id: UUID

class ServiceFeature(ServiceFeatureBase):
    id: UUID
    service_id: UUID

    class Config:
        from_attributes = True

class ServiceBase(BaseModel):
    name: str
    description: str
    price: float
    currency: str = "INR"
    image_url: Optional[str] = None
    icon: Optional[str] = None
    color_theme: Optional[str] = None
    is_active: bool = True

class ServiceCreate(ServiceBase):
    pass

class ServiceUpdate(ServiceBase):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None

class Service(ServiceBase):
    id: UUID
    created_at: datetime
    features: List[ServiceFeature] = []
    dynamic_price: Optional[float] = None

    class Config:
        from_attributes = True
