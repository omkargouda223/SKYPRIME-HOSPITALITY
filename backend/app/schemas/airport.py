from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class AirportBase(BaseModel):
    code: str
    name: str
    city: str
    country: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_active: bool = True

class AirportCreate(AirportBase):
    pass

class Airport(AirportBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True
