"""
Populate latitude/longitude for airports from the OurAirports dataset.

- Updates coordinates for existing airports (matched by code).
- Inserts any missing large/medium airports (so nearby regional airports like
  HBX Hubballi are available for nearest-airport lookup).

Run from the repo root:  backend/venv/Scripts/python.exe -m backend.populate_coordinates
"""
import io
import urllib.request
import uuid

import pandas as pd

from backend.app.database import SessionLocal
from backend.app.models.airport import Airport

CSV_URL = "https://davidmegginson.github.io/ourairports-data/airports.csv"


def populate():
    print("Fetching airport data from OurAirports...")
    with urllib.request.urlopen(CSV_URL) as response:
        data = response.read().decode("utf-8")

    df = pd.read_csv(io.StringIO(data))
    df = df[df["type"].isin(["large_airport", "medium_airport"])]
    df["code"] = df["iata_code"].fillna(df["gps_code"]).fillna(df["ident"])
    df = df[df["code"].notna()]
    df = df[df["code"].str.len() <= 10]

    db = SessionLocal()
    existing = {a.code: a for a in db.query(Airport).all()}
    print(f"Existing airports in DB: {len(existing)} | CSV rows to process: {len(df)}")

    updated = inserted = 0
    for _, row in df.iterrows():
        code = str(row["code"]).upper()
        lat = row.get("latitude_deg")
        lon = row.get("longitude_deg")
        if pd.isna(lat) or pd.isna(lon):
            continue
        lat, lon = float(lat), float(lon)

        airport = existing.get(code)
        if airport:
            # Only fill coordinates — leave existing name/city/country untouched.
            airport.latitude = lat
            airport.longitude = lon
            updated += 1
        else:
            db.add(Airport(
                id=str(uuid.uuid4()),
                code=code,
                name=str(row["name"]),
                city=str(row["municipality"]) if pd.notna(row["municipality"]) else "Unknown",
                country=str(row["iso_country"]),
                latitude=lat,
                longitude=lon,
                is_active=True,
            ))
            inserted += 1

        if (updated + inserted) % 1000 == 0:
            db.commit()
            print(f"  ...{updated} updated, {inserted} inserted")

    db.commit()

    with_coords = db.query(Airport).filter(Airport.latitude.isnot(None)).count()
    db.close()
    print(f"Done. {updated} updated, {inserted} inserted. Airports with coordinates: {with_coords}")


if __name__ == "__main__":
    populate()
