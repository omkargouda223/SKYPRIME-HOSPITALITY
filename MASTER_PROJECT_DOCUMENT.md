# Skyprime Hospitality - Master Project Document

---

## 1. Project Overview

| Item | Detail |
|------|--------|
| **Project Name** | Skyprime Hospitality |
| **Type** | Premium Airport Services Booking Platform |
| **Current State** | Frontend only, hosted, live, no backend, no security |
| **Hosting** | Hostinger VPS, Ubuntu OS |
| **Domain** | Registered, live, indexed by Google, Google Ads active |
| **Frontend Framework** | Next.js 16.1.6 + React 19 + Tailwind CSS v4 + Framer Motion |
| **Budget Constraint** | All services must be free. Zero monthly recurring costs. |
| **Frontend Rule** | Zero changes to existing styles, components, or layouts. Only new files added alongside existing ones. |

---

## 2. Current State Audit — All Problems & Fixes

The existing frontend has been fully aud. Below are every identified problem and its fix.

### 2.1 Critical Security Problems

| # | Problem | Severity | Fix |
|---|---------|----------|-----|
| 1 | Login page uses hardcoded email check (`if email === "admin@airport.com"`) with no password verification | Critical | Replace with real JWT authentication backend. bcrypt password hashing. Server-side validation. |
| 2 | Admin dashboard has zero route protection — anyone can navigate to `/admin` directly | Critical | Add Next.js middleware that checks for valid session cookie before rendering `/admin`. |
| 3 | Password field on login form is never validated | Critical | Backend validates password against hashed DB records on every login attempt. |
| 4 | No API security — no CORS, no rate limiting, no input validation | Critical | CORS locked to domain only. Rate limiting on all endpoints. Pydantic input validation on every request. |
| 5 | No SQL injection protection (no DB yet, but incoming) | Critical | Use PostgreSQL with parameterized queries via SQLAlchemy ORM. Zero raw SQL queries. |
| 6 | Contact form exposes email address in plain HTML (`formsubmit.co/ajax/...`) | High | Replace with backend API endpoint. Email never exposed in frontend code. |
| 7 | No HTTPS enforcement or security headers on backend | High | Nginx enforces HTTPS. Security headers (HSTS, X-Frame-Options, CSP) configured. |
| 8 | No environment variable management — secrets would be exposed | High | All secrets stored in `.env` files, never committed to git. `.env` in `.gitignore`. |

### 2.2 Critical Data Problems

| # | Problem | Severity | Fix |
|---|---------|----------|-----|
| 9 | All data is hardcoded — bookings, stats, customer info are static arrays in component files | Critical | Build REST API connected to PostgreSQL. All data fetched dynamically from database. |
| 10 | No database exists — no persistence of booking submissions or user accounts | Critical | PostgreSQL schema with 7 tables (users, services, service_features, bookings, payments, contacts, admin_logs). |
| 11 | Booking form sends data to FormSubmit.co — no tracking, no status, no confirmation | Critical | Replace with `POST /api/v1/bookings`. Auto-generate booking reference (SPH-2026-XXXXX). Status workflow: pending -> confirmed -> completed/cancelled. |
| 12 | No booking reference or tracking number for customers | Medium | Unique booking ID generated on creation. Public tracking page `/bookings/{ref}`. |
| 13 | No form validation on backend — all validation is client-side only | High | Pydantic model validation on every endpoint. Server-side checks for required fields, data types, value ranges. |

### 2.3 Admin Dashboard Problems

| # | Problem | Severity | Fix |
|---|---------|----------|-----|
| 14 | Admin dashboard shows static hardcoded data — not connected to real bookings | Critical | Connect to `GET /api/v1/admin/bookings` and `GET /api/v1/admin/stats`. Real-time data. |
| 15 | No ability to update booking status (confirm/reject/cancel) | High | Add `PUT /api/v1/admin/bookings/{id}/status`. UI dropdown in admin table to change status. |
| 16 | Stats cards (Active Bookings, Revenue, Pending) are hardcoded numbers | Medium | Computed from real database queries via `GET /api/v1/admin/stats`. |
| 17 | No customer management view — admin cannot see customer list or history | Medium | `GET /api/v1/admin/customers` endpoint + new admin tab with customer list. |
| 18 | No service management — cannot add/edit/remove services without code changes | Medium | Service CRUD endpoints + admin UI to manage services. |
| 19 | `xlsx` library installed but never used — no export functionality | Low | Excel export endpoints for bookings and revenue reports. Admin download button. |

### 2.4 Code Quality & UX Problems

| # | Problem | Severity | Fix |
|---|---------|----------|-----|
| 20 | Duplicate animation packages: `framer-motion` and `motion` both installed | Low | Remove `motion` package. Keep `framer-motion` only. Reduces bundle size. |
| 21 | Login buttons commented out in Navbar | Low | Uncomment login button links. Wire to real `/login` route. |
| 22 | All pages are "use client" — no server components used | Medium | Convert static pages (terms, contact info sections) to server components for better SEO. |
| 23 | No error boundaries or graceful error handling | Medium | Add global error boundary. API error toast notifications. Custom 404 page. |
| 24 | No loading states for data fetching | Low | React Suspense boundaries and loading skeletons for async views. |

### 2.5 Testing & DevOps Problems

| # | Problem | Severity | Fix |
|---|---------|----------|-----|
| 25 | Zero tests — no unit, integration, or E2E tests | High | pytest for backend API. Playwright for frontend E2E. |
| 26 | No CI/CD pipeline | Medium | GitHub Actions for lint, test, build, deploy on push. |
| 27 | No environment separation (dev/staging/prod) | Medium | Separate `.env` files per environment. Different DB connections per env. |
| 28 | No API documentation | Low | Auto-generated OpenAPI/Swagger docs via FastAPI at `/api/docs`. |

---

## 3. New Things Being Added

### 3.1 Backend System (Python + FastAPI)

| Feature | Description |
|---------|-------------|
| **FastAPI Server** | REST API running on port 8000. Handles all data, auth, payments, email. |
| **PostgreSQL Database** | 7 tables storing users, services, bookings, payments, contacts, features, audit logs. |
| **JWT Authentication** | Access token (15 min) + refresh token (7 days). HTTP-only cookies. bcrypt password hashing. |
| Role-Based Access | 3 roles: `customer`, `staff`, `admin`. Each role sees different API responses and pages. |
| **Booking System** | Full CRUD. Status workflow: pending -> confirmed -> completed/cancelled. Unique reference IDs. |
| **Payment Gateway** | Razorpay. Tokenized checkout. Webhook verification. Refund support. |
| **Email System** | Gmail SMTP (free, 500/day). Auto-sends booking confirmations, receipts, password resets. |
| **Admin API** | Stats, customer management, service management, status updates, Excel exports. |
| **Rate Limiting** | slowapi in-memory. Login: 5/min. Booking: 10/min. Contact: 5/min. General: 100/min. |
| **Audit Logging** | Every admin action logged (who did what, when, on which record). |

### 3.2 New Frontend Pages (Same Design System, Zero Style Changes)

| Page | Purpose | Design Source |
|------|---------|---------------|
| `/register` | Customer account creation | Same glass card style as `/login` |
| `/payment/[id]` | Payment checkout page | Same dark theme, yellow accents, Tailwind classes |
| `/payment/success` | Payment confirmation | Same success popup style from booking page |
| `/payment/failed` | Payment failure + retry | Same error style as existing components |
| `/bookings` | Customer booking history | Same table style as admin dashboard, simplified |
| `/bookings/[ref]` | Public booking tracker | Same card style from services page |
| `/forgot-password` | Password reset flow | Same login card style |

### 3.3 New Frontend Features on Existing Pages

| Page | New Feature | What Changes |
|------|-------------|--------------|
| `/services` | Dynamic data | Hardcoded array replaced with `fetch("/api/v1/services")`. Same cards, same layout. |
| `/booking` | Real API submission | FormSubmit replaced with `POST /api/v1/bookings`. On success, redirect to `/payment/{id}`. |
| `/contact` | Real API submission | FormSubmit replaced with `POST /api/v1/contact`. Same fields, same UI. |
| `/login` | Real authentication | Hardcoded check replaced with `POST /api/v1/auth/login`. Password validated server-side. |
| `/admin` | Real data + controls | Static data replaced with API calls. Add status change dropdown. Add pagination. Add customer tab. |

### 3.4 New Infrastructure

| Component | Purpose | Cost |
|-----------|---------|------|
| **Nginx Reverse Proxy** | Routes `/api/*` to FastAPI (8000), `/` to Next.js (3000) | $0 |
| **systemd Services** | Auto-starts backend and frontend on boot, auto-restarts on crash | $0 |
| **UFW Firewall** | Only ports 80, 443, 22 open. All other ports blocked. | $0 |
| **Fail2ban** | Bans IPs after 5 failed login attempts. Prevents brute force. | $0 |
| **Let's Encrypt** | Free SSL certificate. Auto-renews every 90 days via certbot cron. | $0 |
| **Cron Backups** | Daily `pg_dump` compressed and uploaded to Google Drive via rclone. | $0 |
| **Log Rotation** | Prevents log files from filling up disk. Managed by logrotate. | $0 |
| **UptimeRobot** | Monitors site every 5 min. Alerts via email if site goes down. | $0 |

---

## 4. Complete Architecture

### 4.1 Technology Stack

| Layer | Technology | Cost |
|-------|-----------|------|
| Frontend | Next.js 16 + React 19 + Tailwind CSS v4 | Free (already built) |
| Backend | Python 3.12 + FastAPI | Free (open source) |
| Database | PostgreSQL 16 | Free (open source) |
| ORM | SQLAlchemy 2.0 | Free (open source) |
| Auth | JWT (python-jose) + bcrypt (passlib) | Free (open source) |
| Validation | Pydantic v2 | Free (open source) |
| Email | Gmail SMTP | Free (500/day) |
| Payments | Razorpay SDK | Free integration (transaction fees only) |
| Rate Limiting | slowapi (in-memory) | Free (open source) |
| Migrations | Alembic | Free (open source) |
| Server | Hostinger Ubuntu VPS | Already paid |
| Reverse Proxy | Nginx | Free (open source) |
| SSL | Let's Encrypt | Free |
| Monitoring | UptimeRobot free tier | Free |
| Backups | Google Drive via rclone | Free (15GB) |
| Code Repo | GitHub private | Free |

### 4.2 System Diagram

```
                                    INTERNET
                                        |
                                        v
                              ┌─────────────────────┐
                              │   Cloudflare (Free) │
                              │   DNS + CDN + WAF   │
                              └──────────┬──────────┘
                                         |
                                         v
                              ┌─────────────────────┐
                              │   Hostinger VPS     │
                              │   Ubuntu OS         │
                              │                     │
                              │  ┌───────────────┐  │
                              │  │    Nginx      │  │
                              │  │  Port 80/443  │  │
                              │  │  SSL + WAF    │  │
                              │  └───────┬───────┘  │
                              │          |          │
                              │    ┌─────┴─────┐    │
                              │    |           |    │
                              │    v           v    │
                              │ ┌─────┐    ┌──────┐ │
                              │ │Next.│    │FastAPI│ │
                              │ │ js  │    │Python │ │
                              │ │:3000│    │:8000  │ │
                              │ └──┬──┘    └──┬───┘ │
                              │    |           |     │
                              │    |      ┌────┴───┐ │
                              │    |      │PostgreSQL│ │
                              │    |      │:5432     │ │
                              │    |      └────────┘ │
                              │    |                 │
                              │    |  ┌───────────┐  │
                              │    |  │ Fail2ban  │  │
                              │    |  │ UFW       │  │
                              │    |  │ logrotate │  │
                              │    |  └───────────┘  │
                              └────┼─────────────────┘
                                   |
                              ┌────┴────┐
                              │  Cron   │
                              │ Backups │──> Google Drive (rclone)
                              └─────────┘
```

### 4.3 Nginx Routing

| URL Path | Routes To | Purpose |
|----------|-----------|---------|
| `/` | Next.js (port 3000) | All frontend pages (home, services, contact, etc.) |
| `/api/*` | FastAPI (port 8000) | All backend API endpoints (auth, bookings, payments, admin) |
| `/api/docs` | FastAPI (port 8000) | Swagger API documentation (auto-generated) |

---

## 5. Database Schema (PostgreSQL)

### 5.1 Table: `users`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| email | VARCHAR(255) | UNIQUE, NOT NULL |
| password_hash | VARCHAR(512) | NOT NULL |
| full_name | VARCHAR(255) | NOT NULL |
| phone | VARCHAR(50) | NULL |
| role | VARCHAR(20) | CHECK (role IN ('admin', 'staff', 'customer')), DEFAULT 'customer' |
| is_active | BOOLEAN | DEFAULT true |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() |

### 5.2 Table: `services`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| name | VARCHAR(255) | NOT NULL |
| description | TEXT | NOT NULL |
| price | DECIMAL(10,2) | NOT NULL |
| currency | VARCHAR(3) | DEFAULT 'INR' |
| image_url | VARCHAR(512) | NULL |
| icon | VARCHAR(50) | NULL |
| color_theme | VARCHAR(50) | NULL |
| is_active | BOOLEAN | DEFAULT true |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |

### 5.3 Table: `service_features`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| service_id | UUID | FK -> services.id, NOT NULL |
| feature_text | VARCHAR(500) | NOT NULL |
| sort_order | INT | DEFAULT 0 |

### 5.4 Table: `bookings`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| booking_reference | VARCHAR(20) | UNIQUE, NOT NULL |
| user_id | UUID | FK -> users.id, NOT NULL |
| service_id | UUID | FK -> services.id, NOT NULL |
| airport_code | VARCHAR(10) | NOT NULL |
| travel_date | DATE | NOT NULL |
| passengers | INT | NOT NULL, CHECK (passengers > 0) |
| status | VARCHAR(20) | CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')), DEFAULT 'pending' |
| payment_status | VARCHAR(20) | CHECK (payment_status IN ('pending', 'paid', 'refunded', 'failed')), DEFAULT 'pending' |
| total_amount | DECIMAL(10,2) | NOT NULL |
| notes | TEXT | NULL |
| confirmed_at | TIMESTAMPTZ | NULL |
| cancelled_at | TIMESTAMPTZ | NULL |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() |

### 5.5 Table: `payments`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| booking_id | UUID | FK -> bookings.id, NOT NULL |
| gateway | VARCHAR(20) | NOT NULL ('razorpay') |
| gateway_payment_id | VARCHAR(255) | UNIQUE, NULL |
| amount | DECIMAL(10,2) | NOT NULL |
| currency | VARCHAR(3) | DEFAULT 'INR' |
| status | VARCHAR(20) | NOT NULL ('pending', 'success', 'failed', 'refunded') |
| receipt_url | VARCHAR(512) | NULL |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() |

### 5.6 Table: `contacts`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | NOT NULL |
| service_interest | VARCHAR(255) | NULL |
| message | TEXT | NOT NULL |
| is_read | BOOLEAN | DEFAULT false |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |

### 5.7 Table: `admin_logs`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| admin_id | UUID | FK -> users.id, NOT NULL |
| action | VARCHAR(100) | NOT NULL |
| entity_type | VARCHAR(50) | NOT NULL |
| entity_id | UUID | NULL |
| details | TEXT | NULL |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |

---

## 6. Complete REST API Specification

### 6.1 Authentication Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | `/api/v1/auth/register` | Create customer account | No |
| POST | `/api/v1/auth/login` | Login, returns JWT tokens in HTTP-only cookies | No |
| POST | `/api/v1/auth/refresh` | Refresh expired access token | Yes (refresh token) |
| POST | `/api/v1/auth/logout` | Invalidate session, clear cookies | Yes |
| GET | `/api/v1/auth/me` | Get current user profile | Yes |
| PUT | `/api/v1/auth/me` | Update user profile (name, phone) | Yes |
| PUT | `/api/v1/auth/password` | Change password | Yes |
| POST | `/api/v1/auth/forgot-password` | Request password reset email | No |
| POST | `/api/v1/auth/reset-password` | Reset password with token | No |

### 6.2 Booking Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | `/api/v1/bookings` | Create new booking | Yes (customer) |
| GET | `/api/v1/bookings` | List user's own bookings (paginated) | Yes (customer) |
| GET | `/api/v1/bookings/{id}` | Get booking details | Yes (owner or admin) |
| POST | `/api/v1/bookings/{id}/cancel` | Cancel a booking | Yes (owner or admin) |
| GET | `/api/v1/bookings/public/{ref}` | Track booking by reference (public) | No |

### 6.3 Payment Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | `/api/v1/payments/initiate` | Start payment session (returns client token) | Yes |
| POST | `/api/v1/payments/webhook/razorpay` | Razorpay callback | No (gateway signature verified) |
| GET | `/api/v1/payments/{id}` | Get payment status | Yes |
| POST | `/api/v1/payments/{id}/refund` | Initiate refund (admin only) | Yes (admin) |

### 6.4 Service Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/v1/services` | List all active services | No |
| GET | `/api/v1/services/{id}` | Get single service details | No |

### 6.5 Contact Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | `/api/v1/contact` | Submit contact inquiry | No |

### 6.6 Admin Endpoints (Role: admin or staff)

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/v1/admin/bookings` | List all bookings (paginated, filterable) | Yes (admin/staff) |
| PUT | `/api/v1/admin/bookings/{id}/status` | Update booking status | Yes (admin/staff) |
| GET | `/api/v1/admin/stats` | Dashboard stats (counts, revenue, pending) | Yes (admin) |
| GET | `/api/v1/admin/customers` | List all customers | Yes (admin) |
| GET | `/api/v1/admin/contacts` | List contact submissions | Yes (admin) |
| PUT | `/api/v1/admin/contacts/{id}/read` | Mark contact as read | Yes (admin) |
| GET | `/api/v1/admin/services` | List services (for management) | Yes (admin) |
| POST | `/api/v1/admin/services` | Create new service | Yes (admin) |
| PUT | `/api/v1/admin/services/{id}` | Update service | Yes (admin) |
| DELETE | `/api/v1/admin/services/{id}` | Deactivate service | Yes (admin) |
| GET | `/api/v1/admin/export/bookings` | Export bookings to Excel | Yes (admin) |
| GET | `/api/v1/admin/export/revenue` | Export revenue report to Excel | Yes (admin) |
| GET | `/api/v1/admin/logs` | View audit logs | Yes (admin) |

---

## 7. Payment Flow (Step-by-Step)

```
Customer fills booking form on /booking
        |
        v
Frontend sends POST /api/v1/bookings
        |
        v
Backend creates booking (status: pending_payment)
Returns: booking_id, booking_reference, amount
        |
        v
Frontend redirects to /payment/{booking_id}
        |
        v
Payment page loads Razorpay SDK
Shows checkout modal with amount
        |
        v
Customer enters card/UPI and pays
        |
        v
Gateway processes payment
        |
        v
Gateway sends webhook to backend
POST /api/v1/payments/webhook/razorpay
        |
        v
Backend verifies webhook signature (HMAC-SHA256)
Updates booking: status=confirmed, payment_status=paid
Creates payment record in DB
        |
        v
Backend sends confirmation email to customer
        |
        v
Frontend shows /payment/success page
Booking reference + receipt displayed
```

### Payment Security
- **PCI-DSS Compliant**: Card data goes directly from browser to gateway. Never touches our server.
- **Webhook Verification**: Every callback verified with HMAC signature. Fake webhooks rejected.
- **Idempotent Processing**: Duplicate webhooks don't create duplicate payments.
- **Refund Support**: Admin can initiate full or partial refunds via API.

---

## 8. Email System

### 8.1 Email Service
- **Provider**: Gmail SMTP (free, 500 emails/day, ~15,000/month)
- **Authentication**: App password (not account password)
- **Configuration**: Server-side only, credentials in `.env`
- **Fallback**: If volume exceeds 500/day, switch to Brevo free tier (300/day) — just change 4 env vars

### 8.2 Automated Emails

| Trigger | Recipient | Content |
|---------|-----------|---------|
| Account created | Customer | Welcome email with login link |
| Booking created | Customer | Booking reference, service details, amount, payment link |
| Payment received | Customer | Payment receipt, invoice details |
| Booking status changed | Customer | "Your booking is confirmed/completed/cancelled" |
| Password reset | Customer | Time-limited reset link (15 min expiry) |
| New booking submitted | Admin | Customer name, service, amount, contact details |
| New contact inquiry | Admin | Full message content, customer email, service interest |

---

## 9. Security Architecture

### 9.1 Application Security

| Layer | Measure | Implementation |
|-------|---------|----------------|
| **Authentication** | JWT + HTTP-only Cookies | Tokens stored in cookies JavaScript cannot read. Prevents XSS token theft. |
| **Password Storage** | bcrypt (12 salt rounds) | Hashes are irreversible. Rainbow tables ineffective. |
| **Authorization** | Role-based (customer/staff/admin) | Every API endpoint checks user role. Customers can only see their own data. |
| **API Validation** | Pydantic models | Every request validated for type, required fields, value ranges. |
| **SQL Protection** | Parameterized queries (SQLAlchemy) | Zero raw SQL. Injection impossible. |
| **XSS Protection** | CSP headers + input sanitization | Browser blocks inline scripts. All inputs sanitized. |
| **CSRF Protection** | SameSite cookie attribute | Cookies not sent on cross-site requests. |
| **Rate Limiting** | slowapi in-memory | Login: 5/min, Booking: 10/min, Contact: 5/min, General: 100/min. |
| **Request Size** | 1MB max body | Prevents large payload attacks. |

### 9.2 Server Security (Ubuntu VPS)

| Measure | Implementation |
|---------|----------------|
| **Firewall (UFW)** | Only ports 80 (HTTP), 443 (HTTPS), 22 (SSH) open. All others denied. |
| **SSH Security** | Key-only login. Password SSH disabled. Root login disabled. |
| **Fail2ban** | Bans IP after 5 failed login attempts. 15-minute ban duration. |
| **Auto Updates** | `unattended-upgrades` installed. Security patches applied automatically. |
| **User Isolation** | App runs under dedicated non-root user (`skyprime`). No sudo access. |
| **File Permissions** | App files owned by `skyprime` user. Not world-readable. `.env` chmod 600. |
| **SSL** | Let's Encrypt via certbot. Auto-renew cron. HTTPS enforced. |

### 9.3 Data Protection

| Measure | Implementation |
|---------|----------------|
| **Database Encryption** | PostgreSQL file-level encryption. DB files not readable without access. |
| **Backup Encryption** | `pg_dump` output compressed and password-protected before uploading to Google Drive. |
| **PII Compliance** | Customer data logged only as needed. Never logged in plain text error messages. |
| **Payment Data** | Zero card data stored. Only gateway transaction IDs and amounts. |

---

## 10. Deployment Architecture

### 10.1 Server Setup (Hostinger Ubuntu VPS)

```
Domain -> Hostinger DNS -> Cloudflare (free CDN + WAF)
                                   |
                                   v
                          Hostinger Ubuntu VPS
                                   |
        ┌──────────────────────────┼──────────────────────────┐
        |                          |                          |
        v                          v                          v
   ┌─────────┐              ┌──────────┐              ┌──────────┐
   |  Nginx  |------------->| Next.js  |              | Fail2ban |
   | :80/443 |              |  :3000   |              |  (auto)  |
   └────┬────┘              └──────────┘              └──────────┘
        |
        v
   ┌──────────┐              ┌──────────┐
   | FastAPI  |------------->|PostgreSQL|
   |  :8000   |              |  :5432   |
   └──────────┘              └──────────┘
```

### 10.2 Process Management

| Process | Managed By | Auto-Restart | Logs |
|---------|-----------|--------------|------|
| Next.js frontend | systemd (`nextjs.service`) | Yes (Restart=always) | `/var/log/nextjs/` |
| FastAPI backend | systemd (`fastapi.service`) | Yes (Restart=always) | `/var/log/fastapi/` |
| PostgreSQL | systemd (`postgresql.service`) | Yes (built-in) | `/var/log/postgresql/` |
| Nginx | systemd (`nginx.service`) | Yes (built-in) | `/var/log/nginx/` |
| Backup cron | crontab | Runs daily at 2 AM | `/var/log/backup/` |
| SSL renew | certbot cron | Checks daily, renews if <30 days | `/var/log/letsencrypt/` |

### 10.3 Environment Variables

**Backend `.env`** (stored at `/home/skyprime/backend/.env`, chmod 600):
```
DATABASE_URL=postgresql://skyprime_user:password@localhost:5432/skyprime_db
SECRET_KEY=<64-char random hex>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=<gmail-app-password>
SMTP_FROM=your-email@gmail.com
RAZORPAY_KEY_ID=<key>
RAZORPAY_KEY_SECRET=<secret>
FRONTEND_URL=https://yourdomain.com
RATE_LIMIT_LOGIN=5/minute
RATE_LIMIT_GENERAL=100/minute
```

**Frontend `.env.local`** (stored in Next.js project root, never committed):
```
NEXT_PUBLIC_API_URL=https://yourdomain.com/api/v1
NEXT_PUBLIC_RAZORPAY_KEY_ID=<key>
```

---

## 11. Backup & Disaster Recovery

### 11.1 Backup Strategy

| What | How | Frequency | Retention | Storage |
|------|-----|-----------|-----------|---------|
| PostgreSQL DB | `pg_dump` + gzip + password-protected zip | Daily at 2 AM | 30 days | Google Drive (rclone) |
| Application code | GitHub private repo | Every commit | Unlimited | GitHub |
| Environment variables | Encrypted file | Manual (when changed) | Unlimited | Google Drive |
| Nginx config | Copy to backup directory | Manual (when changed) | Unlimited | Local + Google Drive |

### 11.2 Recovery Procedure (If VPS Crashes)

1. Spin up new Ubuntu VPS on any provider (Hostinger, DigitalOcean, etc.)
2. Install PostgreSQL, Nginx, Python, Node.js (setup script provided)
3. Pull code from GitHub
4. Restore database from latest Google Drive backup
5. Restore `.env` from Google Drive backup
6. Start all services via systemd
7. Point DNS to new VPS IP
8. **Total recovery time: <2 hours**

---

## 12. Monitoring & Maintenance

### 12.1 Monitoring (All Free)

| Tool | What It Monitors | Alert Method |
|------|-----------------|--------------|
| UptimeRobot | Site availability (every 5 min) | Email if down |
| Cron health check | PostgreSQL connectivity (every 5 min) | Email if DB unreachable |
| Nginx access logs | Request patterns, errors | Manual review |
| FastAPI logs | API errors, slow queries | Manual review |
| systemd journal | Service crashes, restarts | `journalctl` review |

### 12.2 Automated Maintenance

| Task | How | Frequency |
|------|-----|-----------|
| OS security patches | `unattended-upgrades` | Automatic |
| SSL certificate renewal | certbot cron | Auto-checks daily, renews if <30 days |
| DB backups | Cron + pg_dump + rclone | Daily at 2 AM |
| Log rotation | logrotate | Weekly |
| Old backup cleanup | Cron script deletes backups >30 days | Daily |

### 12.3 Manual Maintenance (Monthly)

| Task | Effort |
|------|--------|
| Review Nginx access logs for suspicious IPs | 15 min |
| Review FastAPI error logs for recurring issues | 15 min |
| Check Google Drive backup integrity | 5 min |
| Review admin audit logs for unusual activity | 10 min |
| Update Python/Node dependencies if needed | 30 min |

---

## 13. Implementation Timeline

| Phase | Duration | Deliverables |
|-------|----------|--------------|
| **1. Backend Foundation** | 2-3 weeks | FastAPI running, PostgreSQL live, all API endpoints functional, auth working |
| **2. Security Hardening** | 1-2 weeks | JWT auth, rate limiting, firewall, Fail2ban, HTTPS, input validation |
| **3. Payment Integration** | 1-2 weeks | Razorpay live, payment flow end-to-end, webhook handling, refund API |
| **4. Frontend Integration** | 1-2 weeks | All forms wired to API, admin dashboard populated, new pages added, zero style changes |
| **5. Email & Notifications** | 1 week | Gmail SMTP configured, all email templates, automated triggers |
| **6. Infrastructure Setup** | 1 week | Nginx routing, systemd services, cron backups, monitoring live |
| **7. Testing & Handoff** | 1 week | E2E testing, load testing, documentation, handover to client |

**Total: 8-11 weeks**

---

## 14. Cost Breakdown

### 14.1 Development (One-Time Labor)

| Phase | Estimated Cost (INR) |
|-------|----------------------|
| 1. Backend Foundation | ₹10,000 |
| 2. Security | ₹6,000 |
| 3. Payment Gateway | ₹6,000 |
| 4. Frontend Integration | ₹8,000 |
| 5. Email & Notifications | ₹3,000 |
| 6. Infrastructure | ₹3,000 |
| 7. Testing & Handoff | ₹4,000 |
| **Total Development** | **₹40,000** |

### 14.2 Monthly Recurring Costs — $0

| Service | Tool | Cost |
|---------|------|------|
| Database | PostgreSQL (self-hosted) | $0 |
| Email | Gmail SMTP (500/day) | $0 |
| Monitoring | UptimeRobot free tier | $0 |
| Backups | Google Drive 15GB via rclone | $0 |
| SSL | Let's Encrypt | $0 |
| Code repo | GitHub private | $0 |
| Error logs | Local log files | $0 |
| Rate limiting | slowapi (in-memory) | $0 |
| CDN/WAF | Cloudflare free tier | $0 |
| **Total Monthly** | | **$0** |

### 14.3 Payment Gateway Fees (Unavoidable, Industry Standard)

| Gateway | Fee | How It Works |
|---------|-----|--------------|
| Razorpay | 2% per transaction | If customer pays ₹5,000, you receive ₹4,900. Deducted automatically. |

> **Important:** No payment gateway in the world is free. This is not a "service you pay for" — it is deducted from each customer payment before the money reaches your account. You never pay out of pocket. This is industry standard.

---

## 15. Risk Assessment & Mitigation

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| VPS runs out of RAM | Low | High | PostgreSQL uses ~150MB, FastAPI ~100MB, Next.js ~200MB, Nginx ~10MB = ~460MB total. Even a 1GB VPS has headroom. |
| Payment gateway downtime | Low | Medium | Razorpay integration with robust webhook handling and manual reconciliation if needed. |
| Frontend breaks during API integration | Low | High | Feature-by-feature rollout with feature flags. Instant rollback via git. |
| Google Ads disrupted | None | None | Zero frontend HTML/CSS changes. Ads pixel, meta tags, indexing all preserved. |
| Data breach | Low | Critical | JWT HTTP-only cookies, bcrypt, parameterized queries, firewall, Fail2ban, regular audits. |
| VPS crash | Low | High | Daily encrypted backups to Google Drive. Recovery in <2 hours. |
| Gmail SMTP rate limit hit | Low | Medium | 500/day = 15,000/month. If exceeded, switch to Brevo free tier (300/day) — just change 4 env vars. |
| Payment disputes/chargebacks | Medium | Medium | All transactions logged with gateway IDs. Email receipts sent. Admin refund endpoint available. |
| Domain/DNS issues | Low | High | DNS managed via Cloudflare. Fast propagation. Documented recovery steps. |

---

## 16. Future-Proofing

| Feature | How It's Built For Growth |
|---------|--------------------------|
| **API Versioning** | All endpoints under `/api/v1/`. Future versions can be `/api/v2/` without breaking clients. |
| **Payment Abstraction** | Gateway logic isolated in service layer. Add new gateways in the future without touching booking logic. |
| **Dynamic Pricing** | Prices stored in DB. Admin can change prices, add seasonal surcharges, create promo codes without code deployment. |
| **Extensible Roles** | Role system uses VARCHAR with CHECK constraint. Add new roles (e.g., `finance`, `support`) without schema changes. |
| **Multi-Currency** | `currency` field in services and payments. Easy to support USD, EUR, AED alongside INR. |
| **Webhook System** | Designed for future integrations (CRM, accounting, analytics, SMS). |
| **Scalable DB** | PostgreSQL handles millions of rows. If needed, add read replicas, connection pooling (pgbouncer), or partitioning. |
| **Containerization Ready** | App structure supports Docker migration in future if needed. Dockerfile can be added without code changes. |

---

## 17. Project File Structure (Final)

```
airport-wow/
├── src/                          # Frontend (Next.js)
│   ├── app/
│   │   ├── page.tsx              # Home (unchanged)
│   │   ├── layout.tsx            # Root layout (unchanged)
│   │   ├── globals.css           # Global styles (unchanged)
│   │   ├── services/
│   │   │   └── page.tsx          # Wired to API (same UI)
│   │   ├── booking/
│   │   │   └── page.tsx          # Wired to API (same UI)
│   │   ├── contact/
│   │   │   └── page.tsx          # Wired to API (same UI)
│   │   ├── login/
│   │   │   └── page.tsx          # Wired to API (same UI)
│   │   ├── admin/
│   │   │   └── page.tsx          # Wired to API + new controls
│   │   ├── terms/
│   │   │   └── page.tsx          # Unchanged
│   │   ├── register/             # NEW — same design
│   │   │   └── page.tsx
│   │   ├── payment/
│   │   │   ├── [id]/page.tsx     # NEW — payment checkout
│   │   │   ├── success/page.tsx  # NEW — success page
│   │   │   └── failed/page.tsx   # NEW — failure page
│   │   ├── bookings/             # NEW — customer history
│   │   │   ├── page.tsx
│   │   │   └── [ref]/page.tsx    # NEW — public tracker
│   │   └── forgot-password/      # NEW — reset flow
│   │       └── page.tsx
│   ├── components/
│   │   ├── Navbar.tsx            # Login button uncommented
│   │   └── Footer.tsx            # Unchanged
│   └── lib/
│       └── utils.ts              # Unchanged
│
├── backend/                      # NEW — Python FastAPI
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py               # FastAPI entry
│   │   ├── config.py             # Environment config
│   │   ├── database.py           # PostgreSQL engine
│   │   ├── models/               # SQLAlchemy models
│   │   ├── schemas/              # Pydantic schemas
│   │   ├── routers/              # API route handlers
│   │   ├── services/             # Business logic
│   │   ├── middleware/           # Auth, rate limiting
│   │   └── utils/                # Helpers
│   ├── migrations/               # Alembic migrations
│   ├── tests/                    # pytest tests
│   ├── requirements.txt
│   ├── .env                      # Secrets (never committed)
│   └── Dockerfile                # Optional future use
│
├── nginx/
│   └── skyprime.conf             # Nginx config
│
├── scripts/
│   ├── setup.sh                  # One-click VPS setup
│   └── backup.sh                 # Cron backup script
│
├── public/                       # Static assets (unchanged)
├── package.json
├── tsconfig.json
├── next.config.ts
├── .gitignore
└── IMPLEMENTATION_PLAN.md        # This document
```

---

## 18. Future Enhancements & Upgradations (Post-Launch)

These enhancements are recommended for the next phase of development to further elevate the user experience and operational efficiency.

| Enhancement | Description | Estimated Cost (INR) |
|-------------|-------------|----------------------|
| **18.1 Internationalization (i18n)** | Support for multiple languages (Arabic, Chinese, Hindi) and multi-currency switching for global travelers. | ₹15,000 |
| **18.2 Progressive Web App (PWA)** | Convert site to an "installable" app for offline access to booking details and push notifications. | ₹8,000 |
| **18.3 AI Support Chatbot** | Integration of an AI assistant to handle common queries and booking tracking automatically. | ₹18,000 |
| **18.4 Loyalty & Rewards Program** | "Skyprime Points" system where customers earn points per booking for future discounts or upgrades. | ₹20,000 |
| **18.5 Travel Agent Portal** | Dedicated dashboard for travel agents to book services for clients with commission tracking. | ₹25,000 |
| **18.6 Real-time Notifications** | Implementation of WebSockets for instant status updates (Confirmed/Completed) on the user's dashboard. | ₹15,000 |
| **18.7 Dynamic Pricing Engine** | Automated surcharges for peak hours, last-minute bookings, or seasonal demand spikes. | ₹15,000 |
| **18.8 Advanced Audit & Security** | Two-Factor Authentication (2FA) for admins and detailed "view-only" logs for sensitive PII data. | ₹12,000 |
| **18.9 E2E Testing Suite** | Comprehensive Playwright test suite to ensure zero regressions during future feature additions. | ₹12,000 |
| **18.10 Performance Optimization** | Redis caching layer and automated image optimization pipeline for ultra-fast load times. | ₹10,000 |

**Total Estimated for All Enhancements: ₹1,50,000**

---

## 19. Summary

### What Is Being Fixed
1. Hardcoded login -> Real JWT authentication with bcrypt
2. No database -> PostgreSQL with 7 tables
3. FormSubmit -> Real API endpoints with validation
4. Static admin dashboard -> Real-time data with status controls
5. No security -> Firewall, Fail2ban, rate limiting, HTTPS, input validation
6. No payment system -> Razorpay with PCI compliance
7. No emails -> Gmail SMTP automated confirmations
8. No backups -> Daily encrypted backups to Google Drive
9. No monitoring -> UptimeRobot + health checks
10. Exposed email in HTML -> Hidden API endpoints

### What Is Being Added
1. Python FastAPI backend (REST API)
2. PostgreSQL database
3. JWT authentication system
4. Role-based access control
5. Payment gateway integration (Razorpay)
6. Email notification system
7. Admin dashboard with real data
8. Customer registration + booking history
9. Public booking tracker
10. Password reset flow
11. Excel export functionality
12. Audit logging
13. Server security stack (UFW, Fail2ban, SSH keys)
14. Automated backups
15. Monitoring and alerting
16. API documentation (Swagger)

### What Is NOT Changing
- **Zero CSS changes** — every existing style preserved
- **Zero component rewrites** — only data source changes
- **Zero layout modifications** — same visual design
- **Google Ads** — pixel and indexing untouched
- **Domain/SEO** — no impact on search ranking
- **Existing pages** — home, services, contact, terms unchanged visually
- **Monthly costs** — stays at $0

---

*Document generated: May 2026*
*For: Skyprime Hospitality*
*Status: Master planning document — no code written yet*
*Budget constraint: All services free. Zero monthly recurring costs.*
