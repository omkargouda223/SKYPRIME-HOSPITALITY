import math
import json
import logging
import urllib.request
from urllib.error import URLError
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from ..database import get_db
from ..config import settings
from ..models.airport import Airport as AirportModel
from ..schemas.airport import Airport as AirportSchema, AirportCreate
from ..middleware.auth import get_current_active_user
from ..models.user import User as UserModel

router = APIRouter()
logger = logging.getLogger(__name__)

@router.get("/", response_model=List[AirportSchema])
def read_airports(db: Session = Depends(get_db)):
    """Return only commercial airports (3-letter IATA codes) for user-facing dropdowns."""
    airports = db.query(AirportModel).filter(
        AirportModel.is_active == True,
        func.length(AirportModel.code) == 3,
    ).order_by(AirportModel.city).all()
    return airports


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance between two points in kilometres."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


# NOTE: must be declared before "/{code}" so it isn't captured as a code.
@router.get("/nearest", response_model=AirportSchema)
def nearest_airport(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    db: Session = Depends(get_db),
):
    """Return the nearest commercial airport.

    Primary: GeoNames API (free, accurate, commercial airports only).
    Fallback: local Haversine against the database.
    """
    # ── Primary: GeoNames findNearby (fcode=AIRP) ─────────────────────
    username = settings.GEONAMES_USERNAME
    if username:
        try:
            url = (
                f"http://api.geonames.org/findNearbyJSON"
                f"?lat={lat}&lng={lon}&fcode=AIRP&radius=100&maxRows=5"
                f"&username={username}"
            )
            req = urllib.request.Request(url, headers={"User-Agent": "SkyprimeAPI/1.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))

            for entry in data.get("geonames", []):
                geo_name = entry.get("name", "")
                geo_lat = float(entry.get("lat", 0))
                geo_lon = float(entry.get("lng", 0))

                # Try exact name match first
                local = db.query(AirportModel).filter(
                    AirportModel.name.ilike(f"%{geo_name}%"),
                    AirportModel.is_active == True,
                ).first()

                # Fallback: find the closest active airport to GeoNames coordinates
                if not local:
                    candidates = db.query(AirportModel).filter(
                        AirportModel.is_active == True,
                        AirportModel.latitude.isnot(None),
                        AirportModel.longitude.isnot(None),
                        func.length(AirportModel.code) == 3,
                    ).all()
                    if candidates:
                        local = min(
                            candidates,
                            key=lambda a: _haversine_km(geo_lat, geo_lon, a.latitude, a.longitude),
                        )
                        # Only accept if within 10 km of the GeoNames result
                        if _haversine_km(geo_lat, geo_lon, local.latitude, local.longitude) > 10:
                            local = None

                if local:
                    logger.info(f"GeoNames → nearest airport: {local.code} ({geo_name})")
                    return local

            logger.warning("GeoNames returned no matching local airport, falling back")
        except Exception as e:
            logger.warning(f"GeoNames API error, falling back to local: {e}")

    # ── Fallback: local Haversine ────────────────────────────────────
    airports = db.query(AirportModel).filter(
        AirportModel.is_active == True,
        AirportModel.latitude.isnot(None),
        AirportModel.longitude.isnot(None),
    ).all()
    if not airports:
        raise HTTPException(status_code=404, detail="No airports with coordinates available")

    iata = [a for a in airports if len(a.code) == 3]
    candidates = iata or airports
    return min(candidates, key=lambda a: _haversine_km(lat, lon, a.latitude, a.longitude))

@router.post("/", response_model=AirportSchema, status_code=201)
def create_airport(
    airport_in: AirportCreate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    db_airport = AirportModel(**airport_in.model_dump())
    db.add(db_airport)
    db.commit()
    db.refresh(db_airport)
    return db_airport

@router.get("/{code}", response_model=AirportSchema)
def read_airport(code: str, db: Session = Depends(get_db)):
    airport = db.query(AirportModel).filter(AirportModel.code == code.upper()).first()
    if not airport:
        raise HTTPException(status_code=404, detail="Airport not found")
    return airport

@router.put("/{code}", response_model=AirportSchema)
def update_airport(
    code: str,
    airport_in: AirportCreate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    db_airport = db.query(AirportModel).filter(AirportModel.code == code.upper()).first()
    if not db_airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    for key, value in airport_in.model_dump().items():
        setattr(db_airport, key, value)

    db.commit()
    db.refresh(db_airport)
    return db_airport

@router.delete("/{code}", status_code=204)
def delete_airport(
    code: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    db_airport = db.query(AirportModel).filter(AirportModel.code == code.upper()).first()
    if not db_airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    db.delete(db_airport)
    db.commit()
    return None

