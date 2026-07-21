import psycopg2

try:
    conn = psycopg2.connect(user="postgres", password="admin", host="localhost", port="5432", dbname="postgres")
    cursor = conn.cursor()
    cursor.execute("SELECT datname FROM pg_database WHERE datistemplate = false;")
    databases = cursor.fetchall()
    print("Available databases:")
    for db in databases:
        print(f"- {db[0]}")
    cursor.close()
    conn.close()
except Exception as e:
    print(f"Error connecting to database: {e}")
