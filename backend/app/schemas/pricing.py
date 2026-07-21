from pydantic import BaseModel
from typing import Optional, List, Dict


class PricingOptionSchema(BaseModel):
    name: str
    price: float
    variant: Optional[str] = None
    currency: Optional[str] = "INR"

    class Config:
        from_attributes = True


class PricingResponse(BaseModel):
    """Pricing grouped for the frontend to consume directly."""
    vehicles: List[PricingOptionSchema]
    zones: List[PricingOptionSchema]
    packages: Dict[str, List[PricingOptionSchema]]  # keyed by travel type
