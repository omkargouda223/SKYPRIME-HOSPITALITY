# Skyprime Hospitality - Technical Debt Audit & Backend Architecture Proposal

---

## 1. Executive Summary

This document outlines all identified problems in the current Skyprime Hospitality Next.js frontend, their proposed solutions, cost estimates, and a complete backend architecture plan using **Python (FastAPI)**, **Microsoft SQL Server**, and **REST APIs**.

---

## 2. Problem Audit, Solutions & Cost Estimates

### 2.1 Authentication & Authorization

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 1 | No real authentication - login page uses a hardcoded email check (`if email === "admin@airport.com"`) with no password verification | **Critical** | Implement JWT-based auth with bcrypt-hashed passwords, role-based access (admin/staff/customer), and protected API routes | 3-4 days | $1,200 - $1,800 |
| 2 | Admin dashboard has zero route protection - anyone can navigate to `/admin` directly | **Critical** | Add Next.js middleware for session validation, HTTP-only cookie-based JWT verification on both frontend and backend | 2 days | $600 - $900 |
| 3 | Password field exists on login form but is never validated | **Critical** | Backend password verification against hashed DB records | 1 day | $300 - $500 |

### 2.2 Data & Database

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 4 | All data is hardcoded - bookings, stats, customer info are static arrays in component files | **Critical** | Build REST API connected to Microsoft SQL Server with CRUD endpoints for all entities | 5-7 days | $2,500 - $3,500 |
| 5 | No database exists - no persistence of booking submissions, contact messages, or user accounts | **Critical** | Design and deploy MS SQL Server schema (see Section 3) | 2-3 days | $800 - $1,200 |
| 6 | `xlsx` library is installed but never used - no export functionality exists | Low | Add Excel export endpoints for admin booking reports via Python backend | 1 day | $300 - $500 |

### 2.3 Booking & Contact Forms

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 7 | Booking form sends data to FormSubmit.co (third-party) with no confirmation, tracking, or status management | **Critical** | Replace with REST API POST to Python backend, store in MS SQL, return booking ID, add status workflow (Pending -> Confirmed -> Completed) | 3-4 days | $1,500 - $2,200 |
| 8 | Contact form exposes email address in plain HTML (`formsubmit.co/ajax/skyprimehospitalityvip@gmail.com`) - spam harvesting risk | High | Replace with backend API endpoint, email handled server-side via SMTP | 1-2 days | $400 - $700 |
| 9 | No booking reference/tracking number generated for customers | Medium | Auto-generate unique booking IDs (e.g., `SPH-2026-XXXXX`) and return in API response | 0.5 day | $200 - $300 |
| 10 | No form validation on backend - all validation is client-side only | High | Add Pydantic model validation, rate limiting, input sanitization on all endpoints | 2 days | $600 - $900 |

### 2.4 Admin Dashboard

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 11 | Admin dashboard shows static hardcoded data - not connected to real bookings | **Critical** | Connect to backend API, fetch real-time booking data, add pagination and filtering | 2-3 days | $800 - $1,200 |
| 12 | No ability to update booking status (confirm/reject/cancel) from admin panel | High | Add status update API endpoints, build UI controls (buttons, modals) in admin dashboard | 2-3 days | $800 - $1,200 |
| 13 | Stats cards (Active Bookings, Revenue, Pending) are hardcoded numbers | Medium | Compute stats from real database queries via backend aggregation endpoints | 1-2 days | $500 - $800 |
| 14 | No customer management view - admin cannot see customer list or history | Medium | Build customer listing API + admin UI with search and filters | 2-3 days | $800 - $1,200 |
| 15 | No service management - cannot add/edit/remove services without code changes | Medium | Build service CRUD endpoints and admin service management UI | 2 days | $600 - $900 |

### 2.5 Security

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 16 | CORS not configured - no protection against cross-origin attacks | High | Configure CORS in FastAPI with whitelisted domains, add rate limiting | 1 day | $300 - $500 |
| 17 | No input sanitization or SQL injection protection | High | Use parameterized queries via SQLAlchemy ORM, add input validation middleware | 1 day | $300 - $500 |
| 18 | No HTTPS enforcement, no security headers | Medium | Configure security headers (HSTS, X-Frame-Options, CSP), enforce HTTPS in production | 1 day | $300 - $500 |
| 19 | API keys and secrets would be exposed if environment variables not managed | High | Implement `.env` management, secret rotation, never commit credentials | 1 day | $200 - $400 |

### 2.6 Email & Notifications

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 20 | No automated email confirmations to customers after booking | High | Integrate SMTP (SendGrid/Resend) for booking confirmation, status update emails | 2 days | $500 - $800 |
| 21 | No admin notification when new booking arrives | Medium | Email/Slack notification webhook on new booking submission | 1 day | $300 - $500 |
| 22 | No WhatsApp integration despite form collecting WhatsApp numbers | Medium | Integrate WhatsApp Business API for booking confirmations and updates | 3-4 days | $1,200 - $1,800 |

### 2.7 Code Quality & Architecture

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 23 | Duplicate animation packages: `framer-motion` and `motion` both installed | Low | Remove `motion` package, keep `framer-motion` only | 0.5 day | $100 - $200 |
| 24 | Login buttons commented out in Navbar - broken UX | Low | Uncomment and wire to `/login` route properly | 0.5 day | $100 - $200 |
| 25 | All pages are "use client" - no server components utilized | Medium | Convert non-interactive pages (terms, contact info) to server components for SEO and performance | 2 days | $500 - $800 |
| 26 | No error boundaries or graceful error handling | Medium | Add global error boundary, API error toast notifications, 404 page | 1-2 days | $400 - $700 |
| 27 | No loading states for data fetching (future backend integration) | Low | Add React Suspense boundaries, loading skeletons for all async views | 1-2 days | $300 - $500 |

### 2.8 Testing & DevOps

| # | Problem | Severity | Solution | Effort | Cost (USD) |
|---|---------|----------|----------|--------|------------|
| 28 | Zero tests - no unit, integration, or E2E tests | High | Add pytest for backend API, Playwright for frontend E2E | 4-5 days | $1,500 - $2,500 |
| 29 | No CI/CD pipeline | Medium | Set up GitHub Actions for lint, test, build, deploy | 2 days | $600 - $900 |
| 30 | No environment separation (dev/staging/prod) | Medium | Configure environment files, separate DB connections per environment | 1 day | $300 - $500 |
| 31 | No API documentation | Medium | Auto-generate OpenAPI/Swagger docs via FastAPI | 0.5 day | $100 - $200 |

---

## 3. Cost Summary

| Category | Low Estimate | High Estimate |
|----------|-------------|---------------|
| Auth & Security | $2,700 | $4,100 |
| Database & Backend API | $3,300 | $4,700 |
| Booking & Contact Forms | $2,400 | $3,600 |
| Admin Dashboard | $3,100 | $4,700 |
| Email & Notifications | $800 | $1,800 |
| Code Quality & UX | $1,400 | $2,400 |
| Testing & DevOps | $2,400 | $3,900 |
| **Total** | **$16,100** | **$25,200** |

> **Timeline estimate:** 6-10 weeks for full implementation
> **Phased approach recommended:** Phase 1 (Auth + DB + Booking API) -> Phase 2 (Admin + Notifications) -> Phase 3 (Testing + DevOps)

---

## 4. Proposed Backend Architecture

### 4.1 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend Framework | **Python 3.12+ with FastAPI** |
| ORM | **SQLAlchemy 2.0** |
| Database | **Microsoft SQL Server 2022** |
| DB Driver | **pyodbc** |
| Authentication | **JWT (python-jose) + bcrypt (passlib)** |
| Validation | **Pydantic v2** |
| Email | **SMTP via SendGrid or Resend** |
| Excel Export | **openpyxl** or **pandas** |
| CORS | **FastAPI CORS middleware** |
| Rate Limiting | **slowapi** |
| API Docs | **Auto-generated Swagger/ReDoc (built into FastAPI)** |
| Deployment | **Docker + Gunicorn/Uvicorn** |

### 4.2 Project Structure

```
skyprime-backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app entry
│   ├── config.py               # Environment config
│   ├── database.py             # SQL Server engine & session
│   ├── models/                 # SQLAlchemy models
│   │   ├── user.py
│   │   ├── booking.py
│   │   ├── service.py
│   │   ├── contact.py
│   │   └── admin_log.py
│   ├── schemas/                # Pydantic schemas (request/response)
│   │   ├── user.py
│   │   ├── booking.py
│   │   ├── service.py
│   │   └── contact.py
│   ├── routers/                # API route handlers
│   │   ├── auth.py
│   │   ├── bookings.py
│   │   ├── services.py
│   │   ├── contact.py
│   │   ├── admin.py
│   │   └── reports.py
│   ├── services/               # Business logic layer
│   │   ├── email_service.py
│   │   ├── booking_service.py
│   │   ├── auth_service.py
│   │   └── export_service.py
│   ├── middleware/
│   │   ├── auth.py             # JWT dependency
│   │   └── rate_limiter.py
│   └── utils/
│       ├── password.py         # Hash & verify
│       └── booking_id.py       # Generate SPH-XXXXX IDs
├── migrations/                 # Alembic migrations
│   ├── versions/
│   └── env.py
├── tests/
│   ├── test_auth.py
│   ├── test_bookings.py
│   └── test_services.py
├── alembic.ini
├── requirements.txt
├── Dockerfile
├── .env.example
└── docker-compose.yml
```

---

## 5. Database Schema (Microsoft SQL Server)

### 5.1 ERD Overview

```
┌─────────────┐       ┌──────────────┐       ┌─────────────┐
│   users     │──────<│  bookings    │>──────│  services   │
└─────────────┘       └──────────────┘       └─────────────┘
                             │
                      ┌──────┴──────┐
                      │             │
               ┌────────────┐  ┌────────────┐
               │  contacts  │  │ admin_logs │
               └────────────┘  └────────────┘
```

### 5.2 Table Definitions

#### `users`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UNIQUEIDENTIFIER | PK, DEFAULT NEWID() |
| email | NVARCHAR(255) | UNIQUE, NOT NULL |
| password_hash | NVARCHAR(512) | NOT NULL |
| full_name | NVARCHAR(255) | NOT NULL |
| phone | NVARCHAR(50) | NULL |
| role | NVARCHAR(20) | CHECK ('admin', 'staff', 'customer'), DEFAULT 'customer' |
| is_active | BIT | DEFAULT 1 |
| created_at | DATETIME2 | DEFAULT SYSUTCDATETIME() |
| updated_at | DATETIME2 | DEFAULT SYSUTCDATETIME() |

#### `services`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UNIQUEIDENTIFIER | PK, DEFAULT NEWID() |
| name | NVARCHAR(255) | NOT NULL |
| description | NVARCHAR(MAX) | NOT NULL |
| price | DECIMAL(10,2) | NOT NULL |
| currency | NVARCHAR(3) | DEFAULT 'INR' |
| image_url | NVARCHAR(512) | NULL |
| icon | NVARCHAR(50) | NULL |
| color_theme | NVARCHAR(50) | NULL |
| is_active | BIT | DEFAULT 1 |
| created_at | DATETIME2 | DEFAULT SYSUTCDATETIME() |

#### `service_features`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UNIQUEIDENTIFIER | PK, DEFAULT NEWID() |
| service_id | UNIQUEIDENTIFIER | FK -> services.id, NOT NULL |
| feature_text | NVARCHAR(500) | NOT NULL |
| sort_order | INT | DEFAULT 0 |

#### `bookings`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UNIQUEIDENTIFIER | PK, DEFAULT NEWID() |
| booking_reference | NVARCHAR(20) | UNIQUE, NOT NULL (e.g., SPH-2026-00001) |
| user_id | UNIQUEIDENTIFIER | FK -> users.id, NOT NULL |
| service_id | UNIQUEIDENTIFIER | FK -> services.id, NOT NULL |
| airport_code | NVARCHAR(10) | NOT NULL |
| travel_date | DATE | NOT NULL |
| passengers | INT | NOT NULL, CHECK (passengers > 0) |
| status | NVARCHAR(20) | CHECK ('pending', 'confirmed', 'cancelled', 'completed'), DEFAULT 'pending' |
| total_amount | DECIMAL(10,2) | NOT NULL |
| notes | NVARCHAR(MAX) | NULL |
| confirmed_at | DATETIME2 | NULL |
| cancelled_at | DATETIME2 | NULL |
| created_at | DATETIME2 | DEFAULT SYSUTCDATETIME() |
| updated_at | DATETIME2 | DEFAULT SYSUTCDATETIME() |

#### `contacts`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UNIQUEIDENTIFIER | PK, DEFAULT NEWID() |
| name | NVARCHAR(255) | NOT NULL |
| email | NVARCHAR(255) | NOT NULL |
| service_interest | NVARCHAR(255) | NULL |
| message | NVARCHAR(MAX) | NOT NULL |
| is_read | BIT | DEFAULT 0 |
| created_at | DATETIME2 | DEFAULT SYSUTCDATETIME() |

#### `admin_logs`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UNIQUEIDENTIFIER | PK, DEFAULT NEWID() |
| admin_id | UNIQUEIDENTIFIER | FK -> users.id, NOT NULL |
| action | NVARCHAR(100) | NOT NULL |
| entity_type | NVARCHAR(50) | NOT NULL |
| entity_id | UNIQUEIDENTIFIER | NULL |
| details | NVARCHAR(MAX) | NULL |
| created_at | DATETIME2 | DEFAULT SYSUTCDATETIME() |

---

## 6. REST API Specification

### 6.1 Authentication Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/auth/register` | Register new customer account | No |
| POST | `/api/v1/auth/login` | Login, returns JWT tokens | No |
| POST | `/api/v1/auth/refresh` | Refresh access token | Yes (refresh token) |
| POST | `/api/v1/auth/logout` | Invalidate tokens | Yes |
| GET | `/api/v1/auth/me` | Get current user profile | Yes |
| PUT | `/api/v1/auth/me` | Update user profile | Yes |
| PUT | `/api/v1/auth/password` | Change password | Yes |

### 6.2 Booking Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/bookings` | Create new booking | Yes (customer) |
| GET | `/api/v1/bookings` | List user's bookings | Yes (customer) |
| GET | `/api/v1/bookings/{id}` | Get booking details | Yes |
| PUT | `/api/v1/bookings/{id}` | Update booking | Yes (owner) |
| POST | `/api/v1/bookings/{id}/cancel` | Cancel a booking | Yes (owner) |
| GET | `/api/v1/bookings/{ref}` | Track booking by reference | No (public tracking) |

### 6.3 Admin Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/bookings` | List all bookings (paginated, filterable) | Yes (admin/staff) |
| PUT | `/api/v1/admin/bookings/{id}/status` | Update booking status | Yes (admin/staff) |
| GET | `/api/v1/admin/stats` | Dashboard statistics | Yes (admin) |
| GET | `/api/v1/admin/customers` | List all customers | Yes (admin) |
| GET | `/api/v1/admin/contacts` | List contact submissions | Yes (admin) |
| PUT | `/api/v1/admin/contacts/{id}/read` | Mark contact as read | Yes (admin) |
| GET | `/api/v1/admin/export/bookings` | Export bookings to Excel | Yes (admin) |
| GET | `/api/v1/admin/export/revenue` | Export revenue report | Yes (admin) |

### 6.4 Service Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/services` | List all active services | No |
| GET | `/api/v1/services/{id}` | Get service details | No |
| POST | `/api/v1/services` | Create service | Yes (admin) |
| PUT | `/api/v1/services/{id}` | Update service | Yes (admin) |
| DELETE | `/api/v1/services/{id}` | Deactivate service | Yes (admin) |

### 6.5 Contact Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/contact` | Submit contact inquiry | No |

---

## 7. Key Backend Code Examples

### 7.1 FastAPI App Entry (`main.py`)

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, bookings, services, contact, admin
from app.database import engine
from app.models import Base

app = FastAPI(
    title="Skyprime Hospitality API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://skyprimehospitality.com", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create tables (use Alembic in production)
Base.metadata.create_all(bind=engine)

# Routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(bookings.router, prefix="/api/v1/bookings", tags=["Bookings"])
app.include_router(services.router, prefix="/api/v1/services", tags=["Services"])
app.include_router(contact.router, prefix="/api/v1/contact", tags=["Contact"])
app.include_router(admin.router, prefix="/api/v1/admin", tags=["Admin"])
```

### 7.2 Database Connection (`database.py`)

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.config import settings

SQLALCHEMY_DATABASE_URL = (
    f"mssql+pyodbc://{settings.DB_USER}:{settings.DB_PASSWORD}"
    f"@{settings.DB_HOST}/{settings.DB_NAME}"
    f"?driver=ODBC+Driver+17+for+SQL+Server"
)

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

### 7.3 Booking Model (`models/booking.py`)

```python
from sqlalchemy import Column, String, Integer, Date, DateTime, Numeric, ForeignKey
from sqlalchemy.dialects.mssql import UNIQUEIDENTIFIER
from sqlalchemy.sql import func
from app.database import Base

class Booking(Base):
    __tablename__ = "bookings"

    id = Column(UNIQUEIDENTIFIER, primary_key=True, server_default=func.newid())
    booking_reference = Column(String(20), unique=True, nullable=False)
    user_id = Column(UNIQUEIDENTIFIER, ForeignKey("users.id"), nullable=False)
    service_id = Column(UNIQUEIDENTIFIER, ForeignKey("services.id"), nullable=False)
    airport_code = Column(String(10), nullable=False)
    travel_date = Column(Date, nullable=False)
    passengers = Column(Integer, nullable=False)
    status = Column(String(20), nullable=False, server_default="pending")
    total_amount = Column(Numeric(10, 2), nullable=False)
    notes = Column(String(max))
    confirmed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.sysutcdatetime())
    updated_at = Column(DateTime, server_default=func.sysutcdatetime())
```

### 7.4 Booking Create Endpoint (`routers/bookings.py`)

```python
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.booking import BookingCreate, BookingResponse
from app.services.booking_service import create_booking
from app.middleware.auth import get_current_user
from app.models.user import User

router = APIRouter()

@router.post("/", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def create_new_booking(
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_booking(db=db, user=current_user, data=payload)
```

---

## 8. Deployment Architecture

```
                    ┌──────────────────────┐
                    │   Azure / AWS / VPS  │
                    │                      │
  ┌──────────┐      │  ┌────────────────┐  │
  │  Next.js │─────>│  │  Nginx / Caddy │  │
  │  Frontend│      │  │  (Reverse Proxy)│  │
  │  :3000   │      │  └────────┬───────┘  │
  └──────────┘      │           │          │
                    │  ┌────────▼───────┐  │
                    │  │   FastAPI      │  │
                    │  │   Backend      │  │
                    │  │   :8000        │  │
                    │  └────────┬───────┘  │
                    │           │          │
                    │  ┌────────▼───────┐  │
                    │  │  MS SQL Server │  │
                    │  │  :1433         │  │
                    │  └────────────────┘  │
                    └──────────────────────┘
```

---

## 9. Recommended Phased Implementation

### Phase 1: Foundation (Weeks 1-3) | $5,000 - $7,500
- MS SQL Server setup and schema creation
- FastAPI backend scaffolding
- User authentication (register, login, JWT)
- Service CRUD API
- Booking creation API with validation

### Phase 2: Core Features (Weeks 3-5) | $5,500 - $8,500
- Booking status management API
- Admin dashboard API (stats, listing, filters)
- Contact form API
- Email notifications (booking confirmations)
- Frontend integration (connect all forms to API)

### Phase 3: Admin & Polish (Weeks 5-7) | $3,600 - $5,700
- Admin dashboard UI (real data, status controls)
- Customer management views
- Excel export functionality
- WhatsApp notifications
- Admin audit logging

### Phase 4: Security & DevOps (Weeks 7-10) | $2,000 - $3,500
- Security hardening (CORS, rate limiting, headers)
- Testing suite (pytest + Playwright)
- CI/CD pipeline (GitHub Actions)
- Docker containerization
- Environment separation and monitoring

---

## 10. Ongoing Operational Costs (Monthly)

| Service | Estimated Cost |
|---------|---------------|
| MS SQL Server (Azure SQL Basic) | $15 - $250/mo |
| Backend hosting (VPS / Azure App Service) | $20 - $100/mo |
| Email service (SendGrid free tier) | $0 - $20/mo |
| WhatsApp Business API | Pay-per-message (~$0.005/msg) |
| Domain & SSL | $1 - $20/mo |
| **Total Monthly** | **$36 - $390/mo** |

---

*Document generated: May 2026*
*For: Skyprime Hospitality*
