# Skyprime Hospitality — Pricing Implementation Handoff Document

> **INSTRUCTION TO AI AGENT**: Read this entire document carefully. It contains everything you need to implement the pricing improvements for the Skyprime Hospitality application. Execute all 3 phases in order. Do NOT ask questions — all information is here.

---

## PROJECT OVERVIEW

- **Project Path**: `E:/airport-wow`
- **Frontend**: Next.js 16 (React 19) at `E:/airport-wow/src/`
- **Backend**: Python FastAPI at `E:/airport-wow/backend/`
- **Database**: PostgreSQL (`postgresql://postgres:admin@localhost:5432/skyprime_db`)
- **Backend Start**: Run `.\start.bat` from `E:/airport-wow/backend/`
- **Frontend Start**: Run `npm run dev` from `E:/airport-wow/`

---

## CURRENT STATE OF THE APPLICATION

### Services (Only 2 — Lounge & Transit Hotel were already deleted)
1. **Meet & Greet Services** — Base price ₹4,999 INR
2. **Limousine Transfers** — Base price ₹3,499 INR

### Pricing Architecture (Already Built — 3-Tier Cascade)

The backend resolves prices in this order:
1. `service_prices` table (airport_id + service_id) → Highest priority
2. `country_prices` table (country_code + service_id) → Middle priority  
3. `services.price` column (base/default) → Fallback

**For international airports**: price is divided by `USD_CONVERSION_RATE` (currently hardcoded at 84.0 in `backend/app/config.py`) and currency set to "USD".

### Add-on Pricing (stored in `pricing_options` table)

**Vehicles** (category="vehicle"):
- Business Sedan: ₹1,500
- Executive SUV: ₹2,500
- Ultra-Premium Van: ₹4,000

**Zones** (category="zone"):
- Zone A (City Center): ₹1,000
- Zone B (Business Hub): ₹1,800
- Zone C (Outskirts/Resorts): ₹3,000

**Packages** (category="package", grouped by variant: domestic/international/transit):
- Domestic: Essential ₹5,499, Premium ₹8,499, Elite VIP ₹10,999
- International: International ₹6,999, Premium ₹11,499, Elite VIP ₹16,999
- Transit: Transit Meet & Assist ₹9,999, Royal Transit ₹14,999, Luxury Transit ₹17,999

### Key Backend Files

| File | Purpose |
|------|---------|
| `backend/app/models/service.py` | Service + ServiceFeature models |
| `backend/app/models/service_price.py` | Airport-specific price overrides |
| `backend/app/models/country_price.py` | Country-specific price overrides |
| `backend/app/models/pricing.py` | PricingOption model (vehicles/zones/packages) |
| `backend/app/models/airport.py` | Airport model (has country field) |
| `backend/app/routers/services.py` | Service listing API with dynamic pricing |
| `backend/app/routers/pricing.py` | Pricing options API (vehicles/zones/packages) |
| `backend/app/routers/bookings.py` | Booking creation with price calculation |
| `backend/app/routers/admin.py` | Admin endpoints (bookings, stats, contacts, export) |
| `backend/app/utils/tax.py` | GST calculation (CGST/SGST/IGST) |
| `backend/app/config.py` | Settings including USD_CONVERSION_RATE, GST rates |
| `backend/app/database.py` | Database session (SessionLocal, get_db) |
| `backend/app/dependencies.py` | Auth dependencies (get_current_user, get_current_admin_user) |

### Key Frontend Files

| File | Purpose |
|------|---------|
| `src/app/services/page.tsx` | Services display page (dynamically loads from API, NO hardcoded filter) |
| `src/app/services/limousine/page.tsx` | Dedicated limousine vehicle/zone selection |
| `src/app/booking/page.tsx` | Booking form |
| `src/app/admin/page.tsx` | Admin dashboard (3 tabs: Bookings, Contacts, Posters) |
| `src/app/payment/[id]/page.tsx` | Payment page (Razorpay) |
| `src/app/invoice/[id]/page.tsx` | GST invoice page |
| `src/components/Navbar.tsx` | Navbar with AirportSelector |
| `src/components/AirportSelector.tsx` | Airport auto-detection (GPS + IP fallback) |

### Database Schema for Pricing Tables

```sql
-- services table
CREATE TABLE services (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255),
    description TEXT,
    price NUMERIC(10,2),  -- base/default price
    currency VARCHAR(3) DEFAULT 'INR',
    image_url VARCHAR(512),
    icon VARCHAR(50),
    color_theme VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP
);

-- service_prices table (airport-specific overrides)
CREATE TABLE service_prices (
    id VARCHAR(36) PRIMARY KEY,
    service_id VARCHAR(36) REFERENCES services(id),
    airport_id VARCHAR(36) REFERENCES airports(id),
    price NUMERIC(10,2),
    currency VARCHAR(3) DEFAULT 'INR',
    UNIQUE(service_id, airport_id)
);

-- country_prices table (country-specific overrides)
CREATE TABLE country_prices (
    id VARCHAR(36) PRIMARY KEY,
    service_id VARCHAR(36) REFERENCES services(id),
    country_code VARCHAR(10),  -- ISO code: IN, AE, US, GB, SG, TH
    price NUMERIC(10,2),
    currency VARCHAR(3) DEFAULT 'INR',
    UNIQUE(service_id, country_code)
);

-- pricing_options table (vehicles, zones, packages)
CREATE TABLE pricing_options (
    id VARCHAR(36) PRIMARY KEY,
    category VARCHAR(20),  -- "vehicle", "zone", or "package"
    name VARCHAR(100),
    variant VARCHAR(30),   -- NULL for vehicles/zones, "domestic"/"international"/"transit" for packages
    price NUMERIC(10,2),
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER,
    UNIQUE(category, name, variant)
);

-- airports table (relevant fields)
CREATE TABLE airports (
    id VARCHAR(36) PRIMARY KEY,
    code VARCHAR(10) UNIQUE,
    name VARCHAR(255),
    city VARCHAR(100),
    country VARCHAR(100),  -- normalized to ISO codes like "IN", "AE", "GB"
    state_code VARCHAR(5),
    latitude FLOAT,
    longitude FLOAT,
    is_active BOOLEAN
);
```

---

## PHASE 1: Seed Country Prices

### What to do:
Populate the `country_prices` table so international airports show correct prices in USD.

### Steps:

1. First, query the database to get the service IDs:
```python
# Run from E:/airport-wow/backend
import sys
sys.path.append('.')
from app.database import SessionLocal
from app.models.service import Service

db = SessionLocal()
for s in db.query(Service).filter(Service.is_active == True).all():
    print(f"{s.name}: {s.id}")
db.close()
```

2. Then seed country_prices using those service IDs:
```python
import sys, uuid
sys.path.append('.')
from app.database import SessionLocal
from app.models.service import Service
from app.models.country_price import CountryPrice

db = SessionLocal()

# Get service IDs
meet_greet = db.query(Service).filter(Service.name == "Meet & Greet Services").first()
limousine = db.query(Service).filter(Service.name == "Limousine Transfers").first()

# Country pricing rules (prices in INR, backend auto-converts to USD for non-Indian airports)
# Formula: base_price * multiplier
country_rules = {
    # country_code: multiplier
    "AE": 1.5,   # UAE
    "GB": 1.8,   # UK
    "US": 1.8,   # USA
    "SG": 1.5,   # Singapore
    "TH": 1.2,   # Thailand
    "DE": 1.6,   # Germany
    "FR": 1.6,   # France
    "AU": 1.5,   # Australia
    "JP": 1.6,   # Japan
    "CA": 1.7,   # Canada
}

for service in [meet_greet, limousine]:
    for country_code, multiplier in country_rules.items():
        price = round(float(service.price) * multiplier, 2)
        
        # Check if already exists
        existing = db.query(CountryPrice).filter(
            CountryPrice.service_id == service.id,
            CountryPrice.country_code == country_code
        ).first()
        
        if existing:
            existing.price = price
            print(f"Updated {service.name} for {country_code}: ₹{price}")
        else:
            cp = CountryPrice(
                id=str(uuid.uuid4()),
                service_id=service.id,
                country_code=country_code,
                price=price,
                currency="INR"
            )
            db.add(cp)
            print(f"Added {service.name} for {country_code}: ₹{price}")

db.commit()
print("Country prices seeded successfully!")
db.close()
```

3. Verify by testing:
```bash
# Indian airport (should show INR)
curl http://localhost:8000/api/v1/services/?airport_code=BLR

# International airport (should show USD with higher price)
curl http://localhost:8000/api/v1/services/?airport_code=DXB
```

---

## PHASE 2: Admin Pricing Management UI

### What to build:

A new **"Pricing" tab** in the admin dashboard (`src/app/admin/page.tsx`) that allows the admin to manage all prices without touching the database.

### Backend: New API Endpoints Needed

Add these to a new file `backend/app/routers/admin_pricing.py`:

```
GET    /api/v1/admin/pricing/services          → List all services with prices
PUT    /api/v1/admin/pricing/services/{id}     → Update a service's base price

GET    /api/v1/admin/pricing/countries          → List all country price overrides
POST   /api/v1/admin/pricing/countries          → Add a country price override
PUT    /api/v1/admin/pricing/countries/{id}     → Update a country price override
DELETE /api/v1/admin/pricing/countries/{id}     → Delete a country price override

GET    /api/v1/admin/pricing/airports           → List all airport-specific overrides
POST   /api/v1/admin/pricing/airports           → Add an airport price override
PUT    /api/v1/admin/pricing/airports/{id}      → Update an airport price override
DELETE /api/v1/admin/pricing/airports/{id}      → Delete an airport price override

GET    /api/v1/admin/pricing/options            → List all pricing options (vehicles/zones/packages)
PUT    /api/v1/admin/pricing/options/{id}       → Update a pricing option's price
```

**All endpoints must require admin authentication** using `Depends(get_current_admin_user)`.

**Register the router** in `backend/app/main.py`:
```python
from app.routers import admin_pricing
app.include_router(admin_pricing.router, prefix="/api/v1/admin/pricing", tags=["Admin Pricing"])
```

### Frontend: New Tab in Admin Page

Add a 4th tab called **"Pricing"** to `src/app/admin/page.tsx`.

The tab should have 4 collapsible sections:

#### Section 1: Service Base Prices
- Show a table with columns: Service Name | Base Price (₹) | Edit button
- On edit: inline input to change the price → PUT /admin/pricing/services/{id}
- Only 2 rows (Meet & Greet, Limousine)

#### Section 2: Country Price Overrides
- Table: Country Code | Meet & Greet Price | Limousine Price | Delete button
- "Add Country Override" button → modal with: Country Code dropdown, Price for each service
- Countries to show in dropdown: AE, GB, US, SG, TH, DE, FR, AU, JP, CA, and a text input for custom codes

#### Section 3: Airport-Specific Overrides  
- Table: Airport Code | Airport Name | Service | Override Price | Delete button
- "Add Airport Override" button → modal with: Airport dropdown (from /airports/ API), Service dropdown, Price input
- This section will usually be empty or have 2-3 entries max

#### Section 4: Add-on Pricing (Vehicles, Zones, Packages)
- 3 sub-sections:
  - **Vehicles**: Table with Name | Price | Edit button (3 rows)
  - **Zones**: Table with Name | Price | Edit button (3 rows)
  - **Packages**: Table grouped by travel type (Domestic/International/Transit), with Name | Price | Edit button (9 rows)

### Design Guidelines
- Match the existing admin panel styling (dark theme, yellow accents, neutral-900 backgrounds)
- Use the same card/table components already in the admin page
- Yellow accent color: `yellow-500` / `yellow-400`
- Background: `neutral-900` / `neutral-800`
- Text: `white` / `neutral-400`
- Use inline editing (click to edit, press Enter to save) rather than modals where possible
- Show success/error toasts on save

---

## PHASE 3: Live USD Exchange Rate

### What to do:
Replace the hardcoded `USD_CONVERSION_RATE = 84.0` with a live rate fetched from a free API.

### Steps:

1. **Create a utility file** `backend/app/utils/exchange_rate.py`:

```python
import httpx
import asyncio
from functools import lru_cache
from datetime import datetime, timedelta

_cached_rate = 84.0  # fallback
_last_fetched = None

async def get_usd_rate() -> float:
    """Fetch live INR/USD rate, cached for 6 hours, fallback to 84.0"""
    global _cached_rate, _last_fetched
    
    if _last_fetched and datetime.now() - _last_fetched < timedelta(hours=6):
        return _cached_rate
    
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            # Free API, no key needed
            resp = await client.get("https://open.er-api.com/v6/latest/USD")
            if resp.status_code == 200:
                data = resp.json()
                _cached_rate = data["rates"]["INR"]
                _last_fetched = datetime.now()
    except Exception:
        pass  # use cached or fallback
    
    return _cached_rate
```

2. **Update `backend/app/routers/services.py`**: Replace `settings.USD_CONVERSION_RATE` with `await get_usd_rate()`. The endpoint needs to become `async def`.

3. **Update `backend/app/routers/bookings.py`**: Same change for the booking price calculation.

4. **Update `backend/app/routers/pricing.py`**: Same change for pricing options.

5. **Add `httpx` to requirements**: Add `httpx` to `backend/requirements.txt`.

### Important notes:
- Keep `settings.USD_CONVERSION_RATE` as the fallback value
- The API is free and doesn't need an API key
- Cache the rate for 6 hours to avoid hitting rate limits
- If the API fails, silently use the cached/fallback rate

---

## VERIFICATION CHECKLIST

After completing all phases, verify:

- [ ] `curl http://localhost:8000/api/v1/services/` → Returns only Meet & Greet and Limousine
- [ ] `curl http://localhost:8000/api/v1/services/?airport_code=BLR` → Shows INR prices
- [ ] `curl http://localhost:8000/api/v1/services/?airport_code=DXB` → Shows USD prices with 1.5x multiplier
- [ ] Admin panel → "Pricing" tab shows all 4 sections
- [ ] Admin can edit service base price → reflected immediately on services page
- [ ] Admin can add/edit/delete country overrides
- [ ] Admin can add/edit/delete airport overrides
- [ ] Admin can edit vehicle/zone/package prices
- [ ] USD conversion rate is live (check backend logs for the fetched rate)
- [ ] Frontend at http://localhost:3000/services shows correct prices
- [ ] Booking flow still works end-to-end (book → pay → invoice)

---

## IMPORTANT WARNINGS

1. **DO NOT delete or modify existing bookings** — they have payment records attached
2. **DO NOT change the `services` table schema** — only update data/prices
3. **DO NOT remove any existing API endpoints** — the frontend depends on all of them
4. **Always use `.\start.bat` from `E:/airport-wow/backend/`** to start the backend (it activates the venv)
5. **The frontend auto-reloads** on file changes — no restart needed
6. **Backend auto-reloads** via uvicorn `--reload` flag in start.bat
7. **Test the booking flow end-to-end** after making pricing changes to ensure nothing breaks
