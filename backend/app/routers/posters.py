import os
import shutil
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
import uuid

from ..database import get_db
from ..models.poster import Poster as PosterModel
from ..schemas.poster import Poster as PosterSchema
from ..middleware.auth import get_current_active_user
from ..models.user import User as UserModel

router = APIRouter()

# Define where to save the files (Next.js public folder)
# This assumes the backend is running in E:\airport-wow\backend or E:\airport-wow
# So BASE_DIR is E:\airport-wow
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
PUBLIC_POSTERS_DIR = BASE_DIR / "public" / "posters"

# Ensure directory exists
PUBLIC_POSTERS_DIR.mkdir(parents=True, exist_ok=True)

@router.get("/", response_model=List[PosterSchema])
def get_posters(db: Session = Depends(get_db)):
    """Get all active posters for the public UI."""
    return db.query(PosterModel).filter(PosterModel.is_active == True).order_by(PosterModel.created_at.desc()).all()

@router.get("/admin", response_model=List[PosterSchema])
def get_all_posters_admin(
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    """Admin endpoint to see all posters, active or not."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return db.query(PosterModel).order_by(PosterModel.created_at.desc()).all()

@router.post("/", response_model=PosterSchema, status_code=201)
async def upload_poster(
    title: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
):
    """Upload a new poster and save directly to Next.js public/posters folder."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    # Generate a unique filename to prevent collisions
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    if ext not in ("jpg", "jpeg", "png"):
        raise HTTPException(status_code=400, detail="Only jpg, jpeg, and png extensions are allowed")
    unique_filename = f"poster_{uuid.uuid4().hex[:10]}.{ext}"
    
    file_path = PUBLIC_POSTERS_DIR / unique_filename
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not save file: {str(e)}")

    # Save to database
    db_poster = PosterModel(
        title=title,
        image_filename=unique_filename,
        is_active=True
    )
    db.add(db_poster)
    try:
        db.commit()
        db.refresh(db_poster)
    except Exception as e:
        db.rollback()
        # Delete the orphaned physical file
        if file_path.exists():
            os.remove(file_path)
        raise HTTPException(status_code=500, detail="Database error. Failed to save poster.")
        
    return db_poster

@router.delete("/{poster_id}", status_code=204)
def delete_poster(
    poster_id: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_active_user)
) -> None:
    """Permanently delete a poster from the database AND the server's hard drive."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    poster = db.query(PosterModel).filter(PosterModel.id == poster_id).first()
    if not poster:
        raise HTTPException(status_code=404, detail="Poster not found")
        
    # 1. Delete database record FIRST
    db.delete(poster)
    db.commit()
    
    # 2. Only delete physical file if DB commit succeeded
    file_path = PUBLIC_POSTERS_DIR / poster.image_filename
    if file_path.exists():
        try:
            os.remove(file_path)
        except Exception as e:
            print(f"Failed to delete file {file_path}: {str(e)}")
            
    return None
