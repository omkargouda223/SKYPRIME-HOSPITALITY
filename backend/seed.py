from sqlalchemy.orm import Session
from backend.app.database import SessionLocal, engine, Base
from backend.app.models import User, UserRole, Service, ServiceFeature, Booking, Payment, Contact, AdminLog, Airport, ServicePrice
from backend.app.utils.security import get_password_hash
import uuid

def seed():
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    # 1. Create Admin User if not exists
    admin_email = "admin@airport.com"
    if not db.query(User).filter(User.email == admin_email).first():
        admin_user = User(
            email=admin_email,
            password_hash=get_password_hash("admin123"), # Default password for first login
            full_name="System Administrator",
            role=UserRole.ADMIN,
            is_active=True
        )
        db.add(admin_user)
        print("Admin user created.")

    # 2. Seed Airports
    airports_data = [
        {"code": "DXB", "name": "Dubai International Airport", "city": "Dubai", "country": "UAE"},
        {"code": "BOM", "name": "Chhatrapati Shivaji Maharaj International Airport", "city": "Mumbai", "country": "India"},
        {"code": "BLR", "name": "Kempegowda International Airport", "city": "Bengaluru", "country": "India"},
        {"code": "LHR", "name": "London Heathrow Airport", "city": "London", "country": "UK"},
        {"code": "DEL", "name": "Indira Gandhi International Airport", "city": "Delhi", "country": "India"},
    ]

    for a_data in airports_data:
        if not db.query(Airport).filter(Airport.code == a_data["code"]).first():
            db.add(Airport(**a_data))
    
    db.commit()
    print("Airports seeded.")

    # 3. Seed Services if empty
    if db.query(Service).count() == 0:
        services_data = [
            {
                "name": "Meet & Greet Services",
                "description": "Enjoy a smooth airport journey with personalized assistance from arrival to departure.",
                "price": 4999.00,
                "image_url": "/MeetandGreet.png",
                "icon": "Plane",
                "color_theme": "from-yellow-500 to-amber-700",
                "features": [
                    "Warm welcome by trained staff",
                    "Fast-track immigration support",
                    "Buggy transfers to gates",
                    "Porter assistance for bags",
                ]
            },
            {
                "name": "Limousine Transfers",
                "description": "Travel in comfort and style with premium chauffeur-driven vehicles.",
                "price": 3499.00,
                "image_url": "/Limosien.png",
                "icon": "Car",
                "color_theme": "from-blue-500 to-indigo-700",
                "features": [
                    "Luxury sedans & SUVs",
                    "Uniformed chauffeurs",
                    "Flight tracking for delays",
                    "Door-to-door convenience",
                ]
            },
            {
                "name": "Airport Lounge Access",
                "description": "Relax, refresh, and recharge before your flight in exclusive airport lounges.",
                "price": 2999.00,
                "image_url": "/Loung.png",
                "icon": "Coffee",
                "color_theme": "from-emerald-500 to-green-700",
                "features": [
                    "Food & Beverages included",
                    "Shower facilities (select)",
                    "High-speed Wi-Fi & Charging",
                    "Quiet business zones",
                ]
            },
            {
                "name": "Airport Transit Hotels",
                "description": "Rest and rejuvenate during long transits without leaving the airport.",
                "price": 5999.00,
                "image_url": "/Transit.png",
                "icon": "Bed",
                "color_theme": "from-purple-500 to-violet-700",
                "features": [
                    "Hourly or short-stay bookings",
                    "Private bathrooms & beds",
                    "Easy access within terminal",
                    "Flexible check-in/out",
                ]
            }
        ]

        for s in services_data:
            features = s.pop("features")
            db_service = Service(**s)
            db.add(db_service)
            db.flush() # Get the service ID
            
            for i, feat_text in enumerate(features):
                db_feat = ServiceFeature(
                    service_id=db_service.id,
                    feature_text=feat_text,
                    sort_order=i
                )
                db.add(db_feat)
        
        db.commit()
        print("Services seeded.")

    # 4. Seed Service Prices (Location-specific)
    if db.query(ServicePrice).count() == 0:
        dxb = db.query(Airport).filter(Airport.code == "DXB").first()
        bom = db.query(Airport).filter(Airport.code == "BOM").first()
        lhr = db.query(Airport).filter(Airport.code == "LHR").first()
        
        services = db.query(Service).all()
        
        from decimal import Decimal
        for s in services:
            # Different prices for DXB (Premium)
            db.add(ServicePrice(service_id=s.id, airport_id=dxb.id, price=s.price * Decimal("1.5")))
            # Lower prices for BOM
            db.add(ServicePrice(service_id=s.id, airport_id=bom.id, price=s.price * Decimal("0.9")))
            # Standard prices for LHR
            db.add(ServicePrice(service_id=s.id, airport_id=lhr.id, price=s.price))
        
        db.commit()
        print("Location-specific prices seeded.")

    db.close()

if __name__ == "__main__":
    seed()
