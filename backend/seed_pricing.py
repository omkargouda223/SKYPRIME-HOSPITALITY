"""
Seed the pricing_options table (limousine vehicles, zones, meet-&-greet packages).

Single source of truth for prices shown on the site AND charged at booking.
Run from the repo root:  backend/venv/Scripts/python.exe -m backend.seed_pricing
"""
from backend.app.database import SessionLocal, engine, Base
from backend.app.models.pricing import PricingOption

# (category, name, variant, price, sort_order)
PRICING = [
    # Limousine vehicles
    ("vehicle", "Business Sedan", None, 1500, 0),
    ("vehicle", "Executive SUV", None, 2500, 1),
    ("vehicle", "Ultra-Premium Van", None, 4000, 2),
    # Limousine zones
    ("zone", "Zone A (City Center)", None, 1000, 0),
    ("zone", "Zone B (Business Hub)", None, 1800, 1),
    ("zone", "Zone C (Outskirts/Resorts)", None, 3000, 2),
    # Meet & Greet packages — domestic
    ("package", "Skyprime Essential", "domestic", 5499, 0),
    ("package", "Skyprime Premium", "domestic", 8499, 1),
    ("package", "Skyprime Elite VIP", "domestic", 10999, 2),
    # Meet & Greet packages — international
    ("package", "Skyprime International", "international", 6999, 0),
    ("package", "Skyprime Premium", "international", 11499, 1),
    ("package", "Skyprime Elite VIP", "international", 16999, 2),
    # Meet & Greet packages — transit
    ("package", "Transit Meet & Assist", "transit", 9999, 0),
    ("package", "Royal Transit", "transit", 14999, 1),
    ("package", "Luxury Transit", "transit", 17999, 2),
]


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    created = updated = 0
    for category, name, variant, price, sort_order in PRICING:
        q = db.query(PricingOption).filter(
            PricingOption.category == category,
            PricingOption.name == name,
        )
        if variant is None:
            q = q.filter(PricingOption.variant.is_(None))
        else:
            q = q.filter(PricingOption.variant == variant)
        existing = q.first()

        if existing:
            existing.price = price
            existing.sort_order = sort_order
            existing.is_active = True
            updated += 1
        else:
            db.add(PricingOption(
                category=category, name=name, variant=variant,
                price=price, sort_order=sort_order, is_active=True,
            ))
            created += 1
    db.commit()
    db.close()
    print(f"Pricing seeded: {created} created, {updated} updated.")


if __name__ == "__main__":
    seed()
