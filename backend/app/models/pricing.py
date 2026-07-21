from sqlalchemy import Column, String, Float, Boolean, Integer, Numeric, UniqueConstraint
import uuid
from ..database import Base


class PricingOption(Base):
    """
    Single source of truth for limousine / meet-&-greet pricing.

    category = "vehicle"  -> limousine vehicle base price (variant = None)
    category = "zone"     -> limousine zone surcharge     (variant = None)
    category = "package"  -> meet-&-greet package price    (variant = domestic|international|transit)
    """
    __tablename__ = "pricing_options"
    __table_args__ = (UniqueConstraint('category', 'name', 'variant', name='uq_pricing_option'),)

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    category = Column(String(20), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    variant = Column(String(30), nullable=True)  # travel type for packages
    price = Column(Numeric(10, 2), nullable=False)
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
