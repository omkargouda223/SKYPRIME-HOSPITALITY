# Skyprime Hospitality - Full Implementation Plan

## Current State

| Item | Status |
|------|--------|
| Frontend | Built, finalized, approved by client |
| Hosting | Hostinger VPS, Ubuntu OS |
| Domain | Registered, live, indexed by Google |
| SEO/Ads | Google indexed, Google Ads running |
| Backend | None |
| Database | None |
| Authentication | None |
| Payments | None |
| Security | None |

---

## Core Principle: Zero Frontend Changes

The existing frontend is finalized and client-approved. Every CSS class, component layout, animation, and visual element stays exactly as-is. Work is strictly:
1. Add new files/pages/components alongside existing ones (no modifications)
2. Replace hardcoded data with API calls while keeping the same UI
3. Wire existing forms to real API endpoints
4. Add new hidden infrastructure (middleware, backend, DB, security)

---

## Phase 1: Backend Foundation

### 1.1 Tech Stack
- **Backend:** Python 3.12+ with FastAPI (open source, free)
- **ORM:** SQLAlchemy 2.0 (open source, free)
- **Database:** PostgreSQL (open source, free — replaced MS SQL Server since Express Edition has limitations; PostgreSQL has zero limits, lighter on VPS RAM)
- **Driver:** psycopg2-binary (free)
- **Migrations:** Alembic (open source, free)
- **Rate Limiting:** slowapi (in-memory, no Redis needed — free)

### 1.2 Database Schema (PostgreSQL)

#### users
- Stores customers, staff, admins
- Role field: `admin`, `staff`, `customer`
- Passwords stored as bcrypt hashes (never plain text)

#### services
- Master list of services (Meet & Greet, Limousine, Lounge, Transit Hotel)
- Price, currency, image URL, features stored here
- Drives the services page dynamically instead of hardcoded array

#### bookings
- All booking submissions
- Unique booking reference (SPH-2026-XXXXX)
- Status workflow: pending -> confirmed -> completed / cancelled
- Payment status tracking

#### payments
- Payment records linked to bookings
- Gateway transaction IDs, amount, currency, status
- Refund tracking

#### contacts
- Contact form submissions
- Read/unread status for admin management

#### admin_logs
- Audit trail of every admin action
- Who did what, when, on which record

#### pricing_rules
- Dynamic pricing rules (seasonal surcharges, last-minute fees, discounts)
- Allows admin to change prices without code deployment

### 1.3 REST API Endpoints

**Auth**
- POST `/api/v1/auth/register` - customer signup
- POST `/api/v1/auth/login` - login, returns JWT access + refresh tokens
- POST `/api/v1/auth/refresh` - refresh expired access token
- POST `/api/v1/auth/logout` - invalidate session
- GET `/api/v1/auth/me` - current user profile
- PUT `/api/v1/auth/password` - change password

**Services**
- GET `/api/v1/services` - list all active services (replaces hardcoded array on services page)
- GET `/api/v1/services/{id}` - single service details

**Bookings**
- POST `/api/v1/bookings` - create booking (replaces FormSubmit on booking page)
- GET `/api/v1/bookings` - list user's own bookings
- GET `/api/v1/bookings/{ref}` - track booking by reference number (public)
- POST `/api/v1/bookings/{id}/cancel` - cancel booking

**Payments**
- POST `/api/v1/payments/initiate` - start payment for a booking
- POST `/api/v1/payments/webhook` - gateway callback (internal, no auth)
- GET `/api/v1/payments/{id}` - payment status

**Contact**
- POST `/api/v1/contact` - submit inquiry (replaces FormSubmit on contact page)

**Admin (protected: admin/staff role only)**
- GET `/api/v1/admin/bookings` - all bookings, paginated, filterable by status/date/service
- PUT `/api/v1/admin/bookings/{id}/status` - change booking status
- GET `/api/v1/admin/stats` - dashboard stats (real counts, revenue totals)
- GET `/api/v1/admin/customers` - customer list
- GET `/api/v1/admin/contacts` - contact submissions
- PUT `/api/v1/admin/contacts/{id}/read` - mark read
- GET `/api/v1/admin/services` - list services (for management)
- POST/PUT/DELETE `/api/v1/admin/services` - CRUD services
- GET `/api/v1/admin/pricing` - view/edit pricing rules
- GET `/api/v1/admin/export/bookings` - Excel export
- GET `/api/v1/admin/export/revenue` - revenue report Excel

---

## Phase 2: Security Infrastructure

### 2.1 Authentication & Authorization
- JWT-based auth with access token (15 min expiry) + refresh token (7 day expiry)
- HTTP-only, secure, same-site cookies for token storage (no localStorage)
- bcrypt password hashing with salt rounds >= 12
- Role-based access control: three tiers (customer, staff, admin)
- Next.js middleware on `/admin` and `/login` to check session before rendering
- Protected API routes: backend validates JWT on every request, rejects invalid/expired tokens
- Account lockout after 5 failed login attempts (15-minute cooldown)
- Password requirements: min 8 chars, uppercase, lowercase, number, special char

### 2.2 API Security
- CORS locked to only the domain (no wildcard)
- Rate limiting on all endpoints: login (5/min), booking (10/min), contact (5/min), general (100/min)
- Request size limits (1MB max body)
- Input validation via Pydantic models on every endpoint
- SQL injection protection via SQLAlchemy parameterized queries
- XSS protection: sanitize all user inputs, set content security policy headers
- API key rotation capability for any third-party integrations

### 2.3 Server Security (Hostinger Ubuntu VPS)
- UFW firewall: only ports 80 (HTTP), 443 (HTTPS), 22 (SSH) open
- SSH key-only login (disable password SSH)
- Fail2ban installed for brute force protection
- Automatic security updates via `unattended-upgrades`
- Non-root user for all application processes
- File permissions locked down (app files owned by app user, not world-readable)

### 2.4 Data Protection
- HTTPS everywhere (Let's Encrypt SSL, auto-renew)
- Database encrypted at rest (TDE if Azure SQL, or filesystem-level encryption)
- Backups: daily automated DB backups, 30-day retention, stored off-server
- PII compliance: customer data (phone, email, name) logged only as needed, never in plain error logs

---

## Phase 3: Payment Gateway Integration

### 3.1 Gateway Selection

**Razorpay (Best for INR)**
- Supports cards, UPI, net banking, wallets
- Well-documented API, good developer support
- Settlement in 2-3 business days
- Fees: 2% per transaction

### 3.2 Payment Flow

1. Customer fills booking form on existing `/booking` page (no UI change)
2. Form submits to backend API `POST /api/v1/bookings`
3. Backend creates booking with status `pending_payment`, returns booking ID
4. Frontend redirects to payment page (`/payment/{booking_id}`) — NEW page, existing pages untouched
5. Payment page loads Razorpay SDK with amount from backend
6. Customer pays via gateway modal/checkout
7. Gateway sends webhook to `POST /api/v1/payments/webhook/razorpay`
8. Backend verifies webhook signature, updates booking status to `confirmed`, logs payment record
9. Frontend shows success page (`/payment/success`) — NEW page
10. Confirmation email sent to customer with booking reference and payment receipt

### 3.3 Payment Security
- PCI-DSS compliant: no card data touches our servers (gateway handles it via tokenized SDK)
- Webhook signature verification on every callback (HMAC-SHA256)
- Idempotent payment processing (duplicate webhooks don't double-charge)
- Refund API endpoint for admin-initiated refunds (full/partial)
- All payment records logged with gateway transaction ID for dispute resolution
- Payment page uses same CSS/design system as existing pages for consistency

---

## Phase 4: Frontend Integration (Zero Style Changes)

### 4.1 What Changes
- **No CSS changes, no component rewrites, no layout modifications**
- Only data source changes: hardcoded arrays -> API calls
- Only form action changes: FormSubmit -> API endpoints
- New pages added alongside existing ones (login stays as-is, just wired to real auth)

### 4.2 Page-by-Page Changes

**`/` (Home)**
- No changes needed. Hero section has no data dependency.

**`/services`**
- Replace hardcoded `services` array with `fetch("/api/v1/services")` call
- Same card layout, same icons, same colors, same animations — just populated from database
- "Book with Skyprime" button still redirects to `/booking?service=...` (same behavior)

**`/booking`**
- Replace FormSubmit AJAX call with `fetch("/api/v1/bookings")`
- Same form fields, same validation, same success popup
- On success: redirect to NEW `/payment/{booking_id}` page instead of just showing popup
- Travel type dropdown populated from `/api/v1/services` API

**`/contact`**
- Replace FormSubmit form action with `fetch("/api/v1/contact")`
- Same fields, same layout, same visual design
- Success response shows existing UI confirmation

**`/login`**
- Same glass card UI, same blob backgrounds, same inputs
- `handleLogin` function calls `POST /api/v1/auth/login` instead of hardcoded check
- JWT stored in HTTP-only cookie, then redirect based on user role
- Password actually validated server-side

**`/admin`**
- Same table layout, same stat cards, same visual design
- Data populated from `GET /api/v1/admin/bookings` and `GET /api/v1/admin/stats`
- Add ability to click booking row and change status (dropdown: pending/confirmed/cancelled/completed) — new interaction, same CSS
- Add pagination controls — new element, matches existing design tokens
- Add customer list view accessible via tab — new section, same CSS system

### 4.3 New Pages Added (Match Existing Design System)

| Page | Purpose | CSS Approach |
|------|---------|-------------|
| `/register` | Customer account creation | Same dark theme, glass card from login page |
| `/payment/[id]` | Payment checkout | Uses same Tailwind classes, yellow accent, dark bg |
| `/payment/success` | Payment confirmation | Same success popup style as booking page |
| `/payment/failed` | Payment failure | Same error style, retry button |
| `/bookings` | Customer booking history | Same table style as admin, simpler |
| `/bookings/[ref]` | Public booking tracker | Same card style from services page |
| `/forgot-password` | Password reset flow | Same login card style |

---

## Phase 5: Email & Notifications

### 5.1 Email Service
- **Gmail SMTP** — completely free, 500 emails/day, 15,000 emails/month
- Use an app password (not account password) for SMTP authentication
- SMTP configured server-side only — no credentials in frontend
- If email volume exceeds 500/day later, switch to Brevo (free tier: 300 emails/day, no cost to migrate)

### 5.2 Automated Emails

| Trigger | Recipient | Template |
|---------|-----------|----------|
| New booking created | Customer | Booking confirmation with reference, service details, amount, next steps |
| Payment received | Customer | Payment receipt, invoice link |
| Booking status changed | Customer | "Your booking is confirmed/cancelled/completed" |
| New booking submitted | Admin | Alert email with customer name, service, amount |
| New contact inquiry | Admin | Full message content, customer email |
| Password reset | Customer | Time-limited reset link (15 min expiry) |
| Account created | Customer | Welcome email |

### 5.3 WhatsApp (Optional Future)
- WhatsApp Business API integration
- Same triggers as email, sent as WhatsApp messages
- Toggle on/off from admin settings

---

## Phase 6: Infrastructure & Deployment

### 6.1 Current Setup (Hostinger Ubuntu VPS)
```
Domain -> Hostinger DNS -> Ubuntu VPS
                              |
                              -> Next.js frontend (PM2 or systemd, port 3000)
                              -> Nginx (reverse proxy, port 80/443)
                              -> Let's Encrypt SSL
                              -> Google Ads pixel active
```

### 6.2 Proposed Setup
```
Domain -> Hostinger DNS -> Ubuntu VPS
                              |
                              -> Nginx (reverse proxy, port 80/443, SSL)
                              |    |
                              |    -> /         -> Next.js frontend (port 3000)
                              |    -> /api/*    -> FastAPI backend (port 8000)
                              |
                              -> FastAPI backend (systemd service, port 8000)
                              -> PostgreSQL (port 5432, localhost only — free, lightweight ~150MB RAM)
                              -> Fail2ban (free)
                              -> UFW firewall (free)
                              -> unattended-upgrades (free)
```
> Note: No Redis needed. Rate limiting handled in-memory by slowapi on the FastAPI process itself. Zero extra services.

### 6.3 Deployment Process
1. Backend deployed as systemd service on the same Hostinger VPS (no extra server needed)
2. PostgreSQL installed on same VPS (lightweight, ~150MB RAM, free — `sudo apt install postgresql`)
3. Nginx configured to route `/api/*` to FastAPI on port 8000, everything else to Next.js on port 3000
4. SSL certificate already active via Let's Encrypt — just add proxy headers
5. Google Ads pixel remains untouched — no frontend changes
6. Google indexing unaffected — SEO metadata stays identical

### 6.4 Environment Variables
All secrets stored in `.env` files, never committed:

**Backend `.env`:**
```
DATABASE_URL=postgresql://skyprime_user:password@localhost:5432/skyprime_db
SECRET_KEY=<random 64-char hex>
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
FRONTEND_URL=https://skyprimehospitality.com
RATE_LIMIT_LOGIN=5/minute
RATE_LIMIT_GENERAL=100/minute
```

**Frontend `.env.local`:**
```
NEXT_PUBLIC_API_URL=https://skyprimehospitality.com/api/v1
NEXT_PUBLIC_RAZORPAY_KEY_ID=<key>
```

---

## Phase 7: Monitoring, Maintenance & Future-Proofing

### 7.1 Monitoring
- Application logs via Python `logging` module -> rotated log files (free)
- Access logs via Nginx (free)
- Error tracking: GlitchTip (self-hosted, free, open-source Sentry alternative) OR keep logs local only
- Uptime monitoring: UptimeRobot (free tier: 50 monitors, 5-min checks)
- DB health: simple cron script pings PostgreSQL every 5 min, alerts via email on failure (free)

### 7.2 Automated Maintenance
- Daily DB backups via cron job (dump to encrypted file, upload to remote storage)
- Log rotation via logrotate (prevent disk fill-up)
- Automatic OS security patches via `unattended-upgrades`
- SSL auto-renewal via certbot cron
- Python dependency updates tracked via Dependabot or manual monthly review

### 7.3 Backup Strategy
- Database: `pg_dump` via cron job daily, compressed `.sql.gz` file stored locally + copied to Google Drive via `rclone` (free, 15GB)
- Application code: GitHub private repository (free)
- Environment variables: backed up to encrypted file on Google Drive (free)
- Recovery tested quarterly

### 7.4 Future-Proofing
- API versioning (`/api/v1/`) so future changes don't break clients
- Payment gateway abstraction layer — add new gateways in the future without touching booking logic
- Service pricing stored in DB — admin can change prices, add seasonal surcharges, create promo codes without code deployment
- Role system extensible — add new roles (e.g., `finance`, `support`) without schema changes
- Multi-currency support built into pricing schema (currency field already defined)
- Webhook system designed for future integrations (CRM, accounting, analytics)

---

## Implementation Timeline

| Phase | Duration | Deliverable |
|-------|----------|-------------|
| 1. Backend Foundation | 2-3 weeks | API running, DB live, all endpoints functional |
| 2. Security | 1-2 weeks | Auth working, firewall, rate limiting, HTTPS locked |
| 3. Payment Gateway | 1-2 weeks | Razorpay live, payment flow end-to-end |
| 4. Frontend Integration | 1-2 weeks | All forms wired, admin dashboard populated, zero style changes |
| 5. Email & Notifications | 1 week | All email templates, SMTP configured |
| 6. Infrastructure | 1 week | Deployment, Nginx routing, monitoring live |
| 7. Testing & Handoff | 1 week | E2E testing, load testing, documentation, handover |

**Total: 8-11 weeks**

---

## Cost Estimate

### Development (one-time labor cost)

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

### Monthly Recurring Costs — $0

Everything listed below is free. There are no monthly subscription fees, no hosting upgrades, no paid databases, no paid email services.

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
| **Total** | | **$0/month** |

### Monthly Operational Costs

| Item | Cost | Why Free |
|------|------|----------|
| Hostinger VPS (already paid) | $0 | Already owned |
| PostgreSQL | $0 | Open source, installed on same VPS |
| Email (Gmail SMTP) | $0 | 500 emails/day free with any Gmail account |
| Error tracking | $0 | Local log files only, or self-hosted GlitchTip |
| Uptime monitoring | $0 | UptimeRobot free tier (50 monitors) |
| Backups | $0 | Google Drive via rclone (15GB free) |
| Domain (already owned) | $0 | Already owned |
| SSL | $0 | Let's Encrypt (free, auto-renew) |
| Code hosting | $0 | GitHub private repo (free) |
| Google Ads | Client budget | Unchanged |
| Payment gateway fees | Transaction-only | Razorpay: 2% — this is NOT a service fee, it is deducted from each payment automatically. You cannot avoid this with ANY provider anywhere. |
| **Total Monthly** | **$0** | Everything runs on existing VPS with free software |

> **Important clarification on payment gateway fees:** No payment gateway in the world is 100% free. Razorpay, PayPal, PhonePe — all charge a percentage per transaction. This is not a "service you pay for" — it is deducted automatically from each customer payment before the money reaches your account. If a customer pays ₹5,000 and Razorpay charges 2%, you receive ₹4,900. You never pay out of pocket. This is industry standard and unavoidable.

---

## Future Enhancements & Upgradations (Post-Launch)

These enhancements are recommended for the next phase of development to further elevate the user experience and operational efficiency.

| Enhancement | Description | Estimated Cost (INR) |
|-------------|-------------|----------------------|
| **Internationalization (i18n)** | Support for multiple languages (Arabic, Chinese, Hindi) and multi-currency switching for global travelers. | ₹15,000 |
| **Progressive Web App (PWA)** | Convert site to an "installable" app for offline access to booking details and push notifications. | ₹8,000 |
| **AI Support Chatbot** | Integration of an AI assistant to handle common queries and booking tracking automatically. | ₹18,000 |
| **Loyalty & Rewards Program** | "Skyprime Points" system where customers earn points per booking for future discounts or upgrades. | ₹20,000 |
| **Travel Agent Portal** | Dedicated dashboard for travel agents to book services for clients with commission tracking. | ₹25,000 |
| **Real-time Notifications** | Implementation of WebSockets for instant status updates (Confirmed/Completed) on the user's dashboard. | ₹15,000 |
| **Dynamic Pricing Engine** | Automated surcharges for peak hours, last-minute bookings, or seasonal demand spikes. | ₹15,000 |
| **Advanced Audit & Security** | Two-Factor Authentication (2FA) for admins and detailed "view-only" logs for sensitive PII data. | ₹12,000 |
| **E2E Testing Suite** | Comprehensive Playwright test suite to ensure zero regressions during future feature additions. | ₹12,000 |
| **Performance Optimization** | Redis caching layer and automated image optimization pipeline for ultra-fast load times. | ₹10,000 |

**Total Estimated for All Enhancements: ₹1,50,000**

---

## Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| VPS runs out of RAM | PostgreSQL uses ~150MB, FastAPI ~100MB, Next.js ~200MB, Nginx ~10MB = ~460MB total. Even a 1GB VPS has headroom. If VPS has 2GB+, zero risk. |
| Payment gateway downtime | Razorpay has 99.9% uptime. System logs all attempts for manual follow-up if needed. |
| Frontend breaks during API integration | API integration done feature by feature with feature flags, rollback any change instantly |
| Google Ads disrupted | Zero frontend HTML/CSS changes — ads pixel, meta tags, indexing all preserved |
| Data breach | JWT in HTTP-only cookies, bcrypt passwords, parameterized queries, firewall, Fail2ban, regular audits |
| VPS crash | Daily backups to Google Drive (free via rclone), documented recovery procedure, can redeploy in under 2 hours |
| Gmail SMTP rate limit hit | 500 emails/day is ~15,000/month. If exceeded, switch to Brevo free tier (300/day) — just change 4 env vars, zero code change |
| Payment disputes/chargebacks | All transactions logged with gateway IDs, email receipts sent automatically, admin refund endpoint available |

---

*Document generated: May 2026*
*For: Skyprime Hospitality*
*Status: Planning phase — no code written*
*Budget constraint: All services free. Only development labor cost applies.*
