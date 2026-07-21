from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.pricing import PricingOption
from ..models.airport import Airport
from ..schemas.pricing import PricingResponse, PricingOptionSchema
from typing import Optional
from ..config import settings
from ..utils.exchange_rate import get_usd_rate

router = APIRouter()


@router.get("/", response_model=PricingResponse)
async def get_pricing(
    airport_code: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Return all active pricing options grouped for the frontend."""
    options = (
        db.query(PricingOption)
        .filter(PricingOption.is_active == True)
        .order_by(PricingOption.sort_order)
        .all()
    )

    is_indian = True
    if airport_code:
        airport = db.query(Airport).filter(Airport.code == airport_code.upper()).first()
        if airport:
            country_lower = (airport.country or "").lower().strip()
            is_indian = country_lower in ("india", "in", "ind")

    usd_rate = await get_usd_rate()

    def process_option(o):
        data = PricingOptionSchema.model_validate(o)
        if not is_indian:
            data.currency = "USD"
            data.price = data.price / usd_rate
        else:
            data.currency = "INR"
        return data

    vehicles = [process_option(o) for o in options if o.category == "vehicle"]
    zones = [process_option(o) for o in options if o.category == "zone"]

    packages: dict[str, list[PricingOptionSchema]] = {}
    for o in options:
        if o.category == "package":
            key = o.variant or "domestic"
            packages.setdefault(key, []).append(process_option(o))

    return PricingResponse(vehicles=vehicles, zones=zones, packages=packages)
