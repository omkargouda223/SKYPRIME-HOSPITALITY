import sys
import os
sys.path.append(os.path.abspath('backend'))
from sqlalchemy import create_engine, text
from app.config import settings

engine = create_engine(settings.DATABASE_URL)
with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE bookings ADD COLUMN vehicle_name VARCHAR(100);"))
        conn.commit()
    except Exception as e:
        print(e)
    try:
        conn.execute(text("ALTER TABLE bookings ADD COLUMN zone_name VARCHAR(100);"))
        conn.commit()
    except Exception as e:
        print(e)
print("PostgreSQL Database altered successfully")
