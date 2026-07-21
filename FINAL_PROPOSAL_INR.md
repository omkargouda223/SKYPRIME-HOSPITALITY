# Project Proposal: Skyprime Hospitality Production Upgrade

---

## 1. Executive Summary

Skyprime Hospitality currently possesses a world-class, high-fidelity frontend interface. However, the system is currently a "visual prototype" using hardcoded data and mock logic. 

This proposal outlines the transformation of this prototype into a **fully functional, secure, and revenue-ready production platform**. We will implement a robust backend architecture that enables real bookings, secure payments, and administrative control—all while maintaining a **₹0/month recurring cost structure**.

---

## 2. Core Objectives

| Objective | Description |
|-----------|-------------|
| **Functional Integrity** | Replace all mock data with a real-time PostgreSQL database. |
| **Security First** | Implement industry-standard JWT authentication and Bcrypt encryption. |
| **Revenue Enablement** | Integrate Razorpay for direct customer payments. |
| **Operational Control** | A live Admin Dashboard to manage bookings, view stats, and update services. |
| **Zero Overhead** | Engineering the system to run on free, open-source tiers with no monthly fees. |

---

## 3. The Transformation Roadmap

### Phase 1: Security & Identity
*   **Real Authentication:** Replace the "admin@airport.com" mock check with a secure User management system.
*   **Role-Based Access:** Distinct permissions for **Customers** (view history), **Staff** (manage bookings), and **Admins** (full control).
*   **Middleware Protection:** Secure all private routes (`/admin`, `/bookings`) so they cannot be bypassed.

### Phase 2: The Data Engine (PostgreSQL)
*   **Dynamic Services:** Move the "Meet & Greet" and "Limousine" data to a database. You can update prices or features in seconds without touching code.
*   **Persistent Bookings:** Every reservation is saved securely with a unique reference ID (e.g., SPH-2026-10023).
*   **Audit Logging:** Track every action taken in the admin panel for complete transparency.

### Phase 3: Payment & Revenue Integration
*   **Automated Checkout:** Upon booking, customers are routed to a secure payment gateway (Razorpay).
*   **Webhook Verification:** The system automatically confirms the booking ONLY after a successful payment is verified by the gateway.
*   **Status Workflow:** Automatic transition from `Pending` -> `Paid` -> `Confirmed`.

### Phase 4: Automated Communications
*   **Instant Confirmation:** Professional email receipts sent automatically via Gmail SMTP.
*   **Staff Alerts:** Admin receives instant notification (Email/WhatsApp) when a new high-value booking is placed.

---

## 4. Financial Structure

We have optimized the technology stack to ensure that your investment goes into **building the asset**, not paying monthly rent to software providers.

### 4.1 One-Time Development Investment

| Phase | Deliverables | Cost (INR) |
|-------|--------------|------------|
| **Foundation** | Backend API, Database Setup, User Schema | ₹10,000 |
| **Security** | JWT Auth, Encryption, Route Protection | ₹6,000 |
| **Payments** | Razorpay Integration & Webhooks | ₹6,000 |
| **Admin UI** | Live Stats, Booking Table, Status Controls | ₹8,000 |
| **Comms** | SMTP Email Engine & Notification Triggers | ₹3,000 |
| **DevOps** | VPS Deployment, Nginx, Firewall Security | ₹3,000 |
| **QA** | End-to-End Testing & Handoff | ₹4,000 |
| **TOTAL** | | **₹40,000** |

### 4.2 Ongoing Operational Costs: ₹0/Month

| Service | Technology | Cost |
|---------|------------|------|
| **Hosting** | Existing Hostinger VPS | ₹0 |
| **Database** | PostgreSQL (Self-Hosted) | ₹0 |
| **SSL/Security** | Let's Encrypt + Cloudflare | ₹0 |
| **Emails** | Gmail SMTP (500/day) | ₹0 |
| **Backups** | Google Drive (15GB) | ₹0 |

---

## 5. Technology Stack

*   **Frontend:** Next.js 16 (React 19) + Tailwind CSS + Framer Motion (Existing)
*   **Backend:** Python 3.12 + FastAPI (High performance, modern REST API)
*   **Database:** PostgreSQL 16 (Reliable, open-source, enterprise-grade)
*   **Security:** JWT, Bcrypt, UFW Firewall, Fail2ban
*   **Infrastructure:** Nginx Reverse Proxy, systemd process management

---

## 6. Conclusion

This upgrade represents the final bridge between a **designed concept** and a **live business**. For a one-time investment of ₹40,000, Skyprime Hospitality will become a fully autonomous, secure, and professional booking platform capable of scaling with your growth at zero monthly cost.

**Prepared for:** Skyprime Hospitality  
**Date:** May 2026  
**Status:** Ready for Implementation  
