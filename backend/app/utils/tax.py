"""
GST Tax calculation engine for Skyprime Hospitality.

Indian GST rules for hospitality services (SAC 996331):
- Intra-state supply: CGST (half rate) + SGST (half rate)
- Inter-state supply: IGST (full rate)
- For non-Indian airports: No GST (zero-rated export of services)

The company's state is determined by GST_COMPANY_STATE_CODE in config.
The customer's state is determined by the airport's state_code.
"""
from dataclasses import dataclass
from typing import Optional
from decimal import Decimal, ROUND_HALF_UP
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from ..config import settings

# Indian state codes mapped to state names
INDIAN_STATE_CODES = {
    "01": "Jammu & Kashmir", "02": "Himachal Pradesh", "03": "Punjab",
    "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana",
    "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh",
    "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh",
    "13": "Nagaland", "14": "Manipur", "15": "Mizoram",
    "16": "Tripura", "17": "Meghalaya", "18": "Assam",
    "19": "West Bengal", "20": "Jharkhand", "21": "Odisha",
    "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat",
    "26": "Dadra & Nagar Haveli and Daman & Diu",
    "27": "Maharashtra", "29": "Karnataka", "30": "Goa",
    "31": "Lakshadweep", "32": "Kerala",
    "33": "Tamil Nadu", "34": "Puducherry",
    "35": "Andaman & Nicobar Islands", "36": "Telangana",
    "37": "Andhra Pradesh", "38": "Ladakh",
}


@dataclass
class TaxBreakdown:
    subtotal: Decimal
    cgst_rate: Decimal
    sgst_rate: Decimal
    igst_rate: Decimal
    cgst_amount: Decimal
    sgst_amount: Decimal
    igst_amount: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    is_intra_state: bool
    supply_state_name: Optional[str]


def calculate_gst(
    base_amount: float | str | Decimal,
    airport_state_code: Optional[str] = None,
    airport_country: Optional[str] = None,
) -> TaxBreakdown:
    """
    Calculate GST breakdown for a given base (pre-tax) amount using Decimal precision.

    Args:
        base_amount: The pre-tax service cost.
        airport_state_code: The GST state code of the airport (e.g. "29" for Karnataka).
        airport_country: The country of the airport. If not "India"/"IN", GST is zero-rated.

    Returns:
        TaxBreakdown with all tax fields computed as Decimal.
    """
    # Convert base_amount to Decimal and standardize to 2 decimal places
    base_dec = Decimal(str(base_amount)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    
    gst_rate = Decimal(str(settings.GST_RATE))
    company_state = settings.GST_COMPANY_STATE_CODE

    country_lower = (airport_country or "").lower().strip()
    is_indian = country_lower in ("india", "in", "ind")
    
    ZERO = Decimal('0.00')

    if not is_indian:
        return TaxBreakdown(
            subtotal=base_dec,
            cgst_rate=ZERO, sgst_rate=ZERO, igst_rate=ZERO,
            cgst_amount=ZERO, sgst_amount=ZERO, igst_amount=ZERO,
            tax_amount=ZERO,
            total_amount=base_dec,
            is_intra_state=False,
            supply_state_name=None,
        )

    supply_state_name = INDIAN_STATE_CODES.get(airport_state_code or "", None)
    is_intra = (airport_state_code == company_state) if airport_state_code else False

    if is_intra:
        half = (gst_rate / Decimal('2')).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        cgst_rate = half
        sgst_rate = half
        igst_rate = ZERO
        cgst_amount = (base_dec * cgst_rate / Decimal('100')).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        sgst_amount = (base_dec * sgst_rate / Decimal('100')).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        igst_amount = ZERO
        tax_amount = cgst_amount + sgst_amount
    else:
        cgst_rate = ZERO
        sgst_rate = ZERO
        igst_rate = gst_rate.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        cgst_amount = ZERO
        sgst_amount = ZERO
        igst_amount = (base_dec * igst_rate / Decimal('100')).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        tax_amount = igst_amount

    total = base_dec + tax_amount

    return TaxBreakdown(
        subtotal=base_dec,
        cgst_rate=cgst_rate,
        sgst_rate=sgst_rate,
        igst_rate=igst_rate,
        cgst_amount=cgst_amount,
        sgst_amount=sgst_amount,
        igst_amount=igst_amount,
        tax_amount=tax_amount,
        total_amount=total,
        is_intra_state=is_intra,
        supply_state_name=supply_state_name,
    )


def generate_invoice_number(db: Session) -> str:
    """
    Generate a sequential GST-compliant invoice number.
    Format: SPH/2026-27/00001
    Financial year runs April to March.
    """
    from datetime import datetime, timezone
    from sqlalchemy import func, text
    from ..models.booking import Booking, InvoiceSequence

    now = datetime.now(timezone.utc)

    # Financial year: Apr 2026 – Mar 2027 → "2026-27"
    fy_start = now.year if now.month >= 4 else now.year - 1
    fy_end = (fy_start + 1) % 100  # last two digits
    fy_str = f"{fy_start}-{fy_end:02d}"
    prefix = f"SPH/{fy_str}/"

    # Handle race condition for first invoice of the year
    seq = db.query(InvoiceSequence).filter_by(financial_year=fy_str).with_for_update().first()
    if not seq:
        try:
            seq = InvoiceSequence(financial_year=fy_str, last_number=0)
            db.add(seq)
            db.flush()
        except IntegrityError:
            db.rollback()
            seq = db.query(InvoiceSequence).filter_by(financial_year=fy_str).with_for_update().first()
            if not seq:
                raise Exception("Failed to generate invoice sequence.")
        
    seq.last_number += 1
    db.flush()
    
    return f"{prefix}{seq.last_number:05d}"
