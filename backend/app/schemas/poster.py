from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class PosterBase(BaseModel):
    title: str
    is_active: bool = True

class PosterCreate(PosterBase):
    image_filename: str

class Poster(PosterBase):
    id: str
    image_filename: str
    created_at: datetime

    class Config:
        from_attributes = True
