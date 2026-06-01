from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime
from decimal import Decimal
from app.models.event import EventStatus

class EventBase(BaseModel):
    artist_id: int = Field(..., gt=0)
    customer_name: str = Field(..., min_length=1, max_length=255)
    event_date: date
    event_time: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    event_duration: Optional[int] = Field(None, gt=0)  # duration in minutes
    city: str = Field(..., min_length=1, max_length=255)
    venue: Optional[str] = Field(None, max_length=255)
    price: Decimal = Field(..., gt=0, decimal_places=2)
    special_requests: Optional[str] = None
    notes: Optional[str] = None

class EventCreate(EventBase):
    event_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    event_duration: int = Field(..., gt=0)

class EventUpdate(BaseModel):
    customer_name: Optional[str] = Field(None, min_length=1, max_length=255)
    event_time: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    event_duration: Optional[int] = Field(None, gt=0)
    city: Optional[str] = Field(None, min_length=1, max_length=255)
    venue: Optional[str] = Field(None, max_length=255)
    status: Optional[EventStatus] = None
    price: Optional[Decimal] = Field(None, gt=0, decimal_places=2)
    special_requests: Optional[str] = None
    notes: Optional[str] = None

class EventResponse(EventBase):
    id: int
    status: EventStatus
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class EventDetailResponse(EventResponse):
    pass
