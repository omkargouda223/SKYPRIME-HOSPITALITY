from dotenv import load_dotenv
load_dotenv()
from app.database import engine, Base
from app.models.booking import InvoiceSequence
Base.metadata.create_all(bind=engine)
print("Tables created.")
