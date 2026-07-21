from fastapi import APIRouter, Depends, status, Request
import html
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address
from ..database import get_db
from ..models.other import Contact as ContactModel
from ..schemas.other import Contact as ContactSchema, ContactCreate

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)

@router.post("/", response_model=ContactSchema, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def create_contact_inquiry(request: Request, contact_in: ContactCreate, db: Session = Depends(get_db)):
    db_contact = ContactModel(
        name=html.escape(contact_in.name)[:100],
        email=contact_in.email,
        service_interest=contact_in.service_interest,
        message=html.escape(contact_in.message)[:2000]
    )
    db.add(db_contact)
    db.commit()
    db.refresh(db_contact)
    return db_contact
