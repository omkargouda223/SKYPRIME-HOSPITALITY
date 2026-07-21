from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict
from typing import List, Optional
import uuid

from ..database import get_db
from ..middleware.auth import get_current_admin_user
from ..models.user import User as UserModel
from ..models.service import Service as ServiceModel
from ..models.country_price import CountryPrice as CountryPriceModel
from ..models.service_price import ServicePrice as ServicePriceModel
from ..models.pricing import PricingOption as PricingOptionModel
from ..models.airport import Airport as AirportModel

router = APIRouter()

# --- Schemas ---

class ServiceBasePriceUpdate(BaseModel):
    price: float

class ServiceResponse(BaseModel):
    id: str
    name: str
    price: float
    currency: str
    
    model_config = ConfigDict(from_attributes=True)

class CountryPriceCreate(BaseModel):
    service_id: str
    country_code: str
    price: float
    currency: str = "INR"

class CountryPriceUpdate(BaseModel):
    price: float

class CountryPriceResponse(BaseModel):
    id: str
    service_id: str
    country_code: str
    price: float
    currency: str
    
    model_config = ConfigDict(from_attributes=True)

class AirportPriceCreate(BaseModel):
    service_id: str
    airport_code: str
    price: float
    currency: str = "INR"

class AirportPriceUpdate(BaseModel):
    price: float

class AirportPriceResponse(BaseModel):
    id: str
    service_id: str
    airport_id: str
    airport_code: str
    airport_name: str
    price: float
    currency: str

class PricingOptionUpdate(BaseModel):
    price: float

class PricingOptionResponse(BaseModel):
    id: str
    category: str
    name: str
    variant: Optional[str] = None
    price: float
    is_active: bool
    
    model_config = ConfigDict(from_attributes=True)

# --- Endpoints ---

# 1. Services
@router.get("/services", response_model=List[ServiceResponse])
def get_admin_services(
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    services = db.query(ServiceModel).filter(ServiceModel.is_active == True).all()
    return services

@router.put("/services/{id}", response_model=ServiceResponse)
def update_service_price(
    id: str,
    update_data: ServiceBasePriceUpdate,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    service = db.query(ServiceModel).filter(ServiceModel.id == id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    service.price = update_data.price
    db.commit()
    db.refresh(service)
    return service


# 2. Country Prices
@router.get("/countries", response_model=List[CountryPriceResponse])
def get_country_prices(
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    return db.query(CountryPriceModel).all()

@router.post("/countries", response_model=CountryPriceResponse)
def create_country_price(
    data: CountryPriceCreate,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    existing = db.query(CountryPriceModel).filter(
        CountryPriceModel.service_id == data.service_id,
        CountryPriceModel.country_code == data.country_code.upper()
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Override already exists for this country and service")
    
    new_price = CountryPriceModel(
        id=str(uuid.uuid4()),
        service_id=data.service_id,
        country_code=data.country_code.upper(),
        price=data.price,
        currency=data.currency
    )
    db.add(new_price)
    db.commit()
    db.refresh(new_price)
    return new_price

@router.put("/countries/{id}", response_model=CountryPriceResponse)
def update_country_price(
    id: str,
    data: CountryPriceUpdate,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    cp = db.query(CountryPriceModel).filter(CountryPriceModel.id == id).first()
    if not cp:
        raise HTTPException(status_code=404, detail="Country price not found")
    
    cp.price = data.price
    db.commit()
    db.refresh(cp)
    return cp

@router.delete("/countries/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_country_price(
    id: str,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    cp = db.query(CountryPriceModel).filter(CountryPriceModel.id == id).first()
    if not cp:
        raise HTTPException(status_code=404, detail="Country price not found")
    
    db.delete(cp)
    db.commit()
    return None


# 3. Airport Prices
@router.get("/airports", response_model=List[AirportPriceResponse])
def get_airport_prices(
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    prices = db.query(ServicePriceModel).all()
    results = []
    for p in prices:
        airport = db.query(AirportModel).filter(AirportModel.id == p.airport_id).first()
        if airport:
            results.append({
                "id": str(p.id),
                "service_id": str(p.service_id),
                "airport_id": str(p.airport_id),
                "airport_code": airport.code,
                "airport_name": airport.name,
                "price": float(p.price),
                "currency": p.currency
            })
    return results

@router.post("/airports", response_model=AirportPriceResponse)
def create_airport_price(
    data: AirportPriceCreate,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    airport = db.query(AirportModel).filter(AirportModel.code == data.airport_code.upper()).first()
    if not airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    existing = db.query(ServicePriceModel).filter(
        ServicePriceModel.service_id == data.service_id,
        ServicePriceModel.airport_id == airport.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Override already exists for this airport and service")
    
    new_price = ServicePriceModel(
        id=str(uuid.uuid4()),
        service_id=data.service_id,
        airport_id=airport.id,
        price=data.price,
        currency=data.currency
    )
    db.add(new_price)
    db.commit()
    db.refresh(new_price)
    
    return {
        "id": str(new_price.id),
        "service_id": str(new_price.service_id),
        "airport_id": str(new_price.airport_id),
        "airport_code": airport.code,
        "airport_name": airport.name,
        "price": float(new_price.price),
        "currency": new_price.currency
    }

@router.put("/airports/{id}", response_model=AirportPriceResponse)
def update_airport_price(
    id: str,
    data: AirportPriceUpdate,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    ap = db.query(ServicePriceModel).filter(ServicePriceModel.id == id).first()
    if not ap:
        raise HTTPException(status_code=404, detail="Airport price not found")
    
    ap.price = data.price
    db.commit()
    db.refresh(ap)
    
    airport = db.query(AirportModel).filter(AirportModel.id == ap.airport_id).first()
    return {
        "id": str(ap.id),
        "service_id": str(ap.service_id),
        "airport_id": str(ap.airport_id),
        "airport_code": airport.code if airport else "",
        "airport_name": airport.name if airport else "",
        "price": float(ap.price),
        "currency": ap.currency
    }

@router.delete("/airports/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_airport_price(
    id: str,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    ap = db.query(ServicePriceModel).filter(ServicePriceModel.id == id).first()
    if not ap:
        raise HTTPException(status_code=404, detail="Airport price not found")
    
    db.delete(ap)
    db.commit()
    return None


# 4. Pricing Options (Vehicles, Zones, Packages)
@router.get("/options", response_model=List[PricingOptionResponse])
def get_pricing_options(
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    options = db.query(PricingOptionModel).order_by(PricingOptionModel.category, PricingOptionModel.sort_order).all()
    return options

@router.put("/options/{id}", response_model=PricingOptionResponse)
def update_pricing_option(
    id: str,
    data: PricingOptionUpdate,
    db: Session = Depends(get_db),
    current_admin: UserModel = Depends(get_current_admin_user)
):
    po = db.query(PricingOptionModel).filter(PricingOptionModel.id == id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Pricing option not found")
    
    po.price = data.price
    db.commit()
    db.refresh(po)
    return po
