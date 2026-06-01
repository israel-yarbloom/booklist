from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime

class UnavailableDateBase(BaseModel):
    artist_id: int = Field(..., gt=0)
    blocked_date: date
    reason: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None

class UnavailableDateCreate(BaseModel):
    blocked_date: date
    reason: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None

class UnavailableDateResponse(UnavailableDateBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True
