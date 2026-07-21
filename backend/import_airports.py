import urllib.request
import pandas as pd
import io
import uuid
from backend.app.database import SessionLocal
from backend.app.models.airport import Airport

def import_global_airports():
    print("Fetching airport data from OurAirports...")
    url = "https://davidmegginson.github.io/ourairports-data/airports.csv"
    
    try:
        with urllib.request.urlopen(url) as response:
            data = response.read().decode('utf-8')
        
        df = pd.read_csv(io.StringIO(data))
        
        # Filter for major airports (Large and Medium)
        # These typically represent international and significant regional airports
        df = df[df['type'].isin(['large_airport', 'medium_airport'])]
        
        # Select relevant columns and handle missing data
        # iata_code is usually what people search for (LHR, DXB)
        # gps_code (ICAO) is used if IATA is missing
        df['code'] = df['iata_code'].fillna(df['gps_code']).fillna(df['ident'])
        
        # Drop rows where we still don't have a code or it's too long
        df = df[df['code'].notna()]
        df = df[df['code'].str.len() <= 10]
        
        db = SessionLocal()
        count = 0
        
        print(f"Processing {len(df)} airports...")
        
        for _, row in df.iterrows():
            code = str(row['code']).upper()
            
            # Check if exists
            existing = db.query(Airport).filter(Airport.code == code).first()
            if existing:
                continue
                
            lat = row.get('latitude_deg')
            lon = row.get('longitude_deg')
            airport = Airport(
                id=str(uuid.uuid4()),
                code=code,
                name=str(row['name']),
                city=str(row['municipality']) if pd.notna(row['municipality']) else "Unknown",
                country=str(row['iso_country']),
                latitude=float(lat) if pd.notna(lat) else None,
                longitude=float(lon) if pd.notna(lon) else None,
                is_active=True
            )
            db.add(airport)
            count += 1
            
            if count % 500 == 0:
                db.commit()
                print(f"Imported {count} airports...")
        
        db.commit()
        db.close()
        print(f"Successfully imported {count} new airports!")
        
    except Exception as e:
        print(f"Error during import: {e}")

if __name__ == "__main__":
    import_global_airports()
