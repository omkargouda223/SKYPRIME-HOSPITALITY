import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

try:
    conn = psycopg2.connect(user="postgres", password="admin", host="localhost", port="5432", dbname="postgres")
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()
    cursor.execute("SELECT 1 FROM pg_catalog.pg_database WHERE datname = 'skyprime_db'")
    exists = cursor.fetchone()
    if not exists:
        cursor.execute("CREATE DATABASE skyprime_db")
        print("Database skyprime_db created successfully!")
    else:
        print("Database skyprime_db already exists.")
    cursor.close()
    conn.close()
except Exception as e:
    print(f"Error: {e}")
