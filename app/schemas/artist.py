from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime

class ArtistBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[EmailStr] = None
    genre: Optional[str] = Field(None, max_length=255)
    biography: Optional[str] = None

class ArtistCreate(ArtistBase):
    pass

class ArtistUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[EmailStr] = None
    genre: Optional[str] = Field(None, max_length=255)
    biography: Optional[str] = None
    is_active: Optional[bool] = None

class ArtistResponse(ArtistBase):
    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class ArtistDetailResponse(ArtistResponse):
    # Will include events later
    pass
