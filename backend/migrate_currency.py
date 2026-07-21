from backend.app.database import engine
from sqlalchemy import text

def migrate():
    print("Running manual migration...")
    try:
        with engine.connect() as conn:
            # Check if column exists first
            result = conn.execute(text("PRAGMA table_info(bookings)"))
            columns = [row[1] for row in result]
            
            if 'currency' not in columns:
                print("Adding 'currency' column to 'bookings' table...")
                conn.execute(text("ALTER TABLE bookings ADD COLUMN currency VARCHAR(3) DEFAULT 'INR' NOT NULL"))
                conn.commit()
                print("Migration successful.")
            else:
                print("'currency' column already exists.")
                
    except Exception as e:
        print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
