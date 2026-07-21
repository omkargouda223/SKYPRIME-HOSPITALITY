-- GST Tax Columns Migration for Skyprime Hospitality
-- Run this against your PostgreSQL database

-- Add GST columns to bookings table
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10, 2);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cgst_rate NUMERIC(5, 2) DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS sgst_rate NUMERIC(5, 2) DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS igst_rate NUMERIC(5, 2) DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(10, 2) DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(10, 2) DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(10, 2) DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10, 2) DEFAULT 0 NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS invoice_number VARCHAR(30) UNIQUE;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS customer_gstin VARCHAR(20);

-- Add state_code to airports table (for GST intra/inter-state detection)
ALTER TABLE airports ADD COLUMN IF NOT EXISTS state_code VARCHAR(5);

-- Add GSTIN to users table (for B2B customers)
ALTER TABLE users ADD COLUMN IF NOT EXISTS gstin VARCHAR(20);

-- Update existing Indian airport state codes
UPDATE airports SET state_code = '27' WHERE code = 'BOM'; -- Mumbai, Maharashtra
UPDATE airports SET state_code = '07' WHERE code = 'DEL'; -- Delhi
UPDATE airports SET state_code = '29' WHERE code = 'BLR'; -- Bengaluru, Karnataka
UPDATE airports SET state_code = '33' WHERE code = 'MAA'; -- Chennai, Tamil Nadu
UPDATE airports SET state_code = '36' WHERE code = 'HYD'; -- Hyderabad, Telangana
UPDATE airports SET state_code = '22' WHERE code = 'RPR'; -- Raipur, Chhattisgarh
UPDATE airports SET state_code = '19' WHERE code = 'CCU'; -- Kolkata, West Bengal
UPDATE airports SET state_code = '30' WHERE code = 'GOI'; -- Goa
UPDATE airports SET state_code = '32' WHERE code = 'COK'; -- Kochi, Kerala
UPDATE airports SET state_code = '09' WHERE code = 'LKO'; -- Lucknow, UP
UPDATE airports SET state_code = '23' WHERE code = 'IDR'; -- Indore, MP
UPDATE airports SET state_code = '24' WHERE code = 'AMD'; -- Ahmedabad, Gujarat
UPDATE airports SET state_code = '08' WHERE code = 'JAI'; -- Jaipur, Rajasthan
UPDATE airports SET state_code = '03' WHERE code = 'ATQ'; -- Amritsar, Punjab
