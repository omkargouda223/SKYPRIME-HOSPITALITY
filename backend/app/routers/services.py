from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from ..database import get_db
from ..models.service import Service as ServiceModel
from ..models.airport import Airport as AirportModel
from ..models.service_price import ServicePrice as ServicePriceModel
from ..models.country_price import CountryPrice as CountryPriceModel
from ..schemas.service import Service as ServiceSchema, ServiceCreate, ServiceUpdate
from ..middleware.auth import get_current_active_user
from ..models.user import User as UserModel
from ..config import settings
from ..utils.exchange_rate import get_usd_rate

router = APIRouter()

@router.get("/")
async def read_services(
    airport_code: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    services = db.query(ServiceModel).options(joinedload(ServiceModel.features)).filter(ServiceModel.is_active == True).all()
    
    selected_airport = None
    if airport_code:
        selected_airport = db.query(AirportModel).filter(AirportModel.code == airport_code.upper()).first()
    
    # Pre-fetch all prices for the selected airport if it exists
    airport_prices = {}
    country_prices = {}
    if selected_airport:
        # Fetch airport-specific prices
        ap_prices = db.query(ServicePriceModel).filter(
            ServicePriceModel.airport_id == selected_airport.id
        ).all()
        airport_prices = {p.service_id: p for p in ap_prices}
        
        # Fetch country-specific prices
        cp_prices = db.query(CountryPriceModel).filter(
            CountryPriceModel.country_code == selected_airport.country
        ).all()
        country_prices = {p.service_id: p for p in cp_prices}
    
    usd_rate = await get_usd_rate()
    results = []
    for service in services:
        d_price = float(service.price)
        d_currency = service.currency
        
        if selected_airport:
            # 1. Try Airport-specific price
            loc_price = airport_prices.get(service.id)
            
            if loc_price:
                d_price = float(loc_price.price)
                d_currency = loc_price.currency
            else:
                # 2. Try Country-specific price
                country_price = country_prices.get(service.id)
                if country_price:
                    d_price = float(country_price.price)
                    d_currency = country_price.currency
            
            # Convert to USD if international
            country_lower = (selected_airport.country or "").lower().strip()
            is_indian = country_lower in ("india", "in", "ind")
            if not is_indian:
                d_currency = "USD"
                d_price = d_price / usd_rate
        
        results.append({
            "id": str(service.id),
            "name": service.name,
            "description": service.description,
            "price": float(service.price),
            "dynamic_price": d_price,
            "currency": d_currency,
            "image_url": service.image_url,
            "icon": service.icon,
            "color_theme": service.color_theme,
            "is_active": service.is_active,
            "created_at": service.created_at.isoformat() if service.created_at else None,
            "features": [{"feature_text": f.feature_text, "sort_order": f.sort_order} for f in service.features]
        })
            
    return results

@router.post("/", response_model=ServiceSchema, status_code=201)
def create_service(
    service_in: ServiceCreate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_service = ServiceModel(**service_in.model_dump())
    db.add(db_service)
    db.commit()
    db.refresh(db_service)
    return db_service

@router.get("/{service_id}", response_model=ServiceSchema)
def read_service(service_id: str, db: Session = Depends(get_db)):
    service = db.query(ServiceModel).filter(ServiceModel.id == service_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.put("/{service_id}", response_model=ServiceSchema)
def update_service(
    service_id: str,
    service_in: ServiceUpdate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_service = db.query(ServiceModel).filter(ServiceModel.id == service_id).first()
    if not db_service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    for key, value in service_in.model_dump(exclude_unset=True).items():
        setattr(db_service, key, value)
    
    db.commit()
    db.refresh(db_service)
    return db_service

@router.delete("/{service_id}", status_code=204)
def delete_service(
    service_id: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_service = db.query(ServiceModel).filter(ServiceModel.id == service_id).first()
    if not db_service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    db.delete(db_service)
    db.commit()
    return None
