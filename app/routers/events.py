from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import List
from datetime import date
from app.database import get_db
from app.models import Event, Artist, EventStatus
from app.schemas import EventCreate, EventUpdate, EventResponse, EventDetailResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/events", tags=["Events"])

EVENT_BUFFER_MINUTES = 30


def time_to_minutes(value: str) -> int:
    hours, minutes = value.split(":")
    return int(hours) * 60 + int(minutes)


def validate_event_time_slot(event: EventCreate, db: Session) -> None:
    """Allow same-day events for an artist only when separated by a 30 minute buffer."""
    new_start = time_to_minutes(event.event_time)
    new_end = new_start + event.event_duration

    if new_end > 24 * 60:
        raise HTTPException(
            status_code=400,
            detail="Event end time cannot pass midnight",
        )

    same_day_events = db.query(Event).filter(
        and_(
            Event.artist_id == event.artist_id,
            Event.event_date == event.event_date,
            Event.status != EventStatus.CANCELLED,
        )
    ).all()

    for existing_event in same_day_events:
        if not existing_event.event_time or not existing_event.event_duration:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Cannot verify availability because an existing event on this day "
                    "is missing time or duration"
                ),
            )

        existing_start = time_to_minutes(existing_event.event_time)
        existing_end = existing_start + existing_event.event_duration
        new_event_is_before = new_end + EVENT_BUFFER_MINUTES <= existing_start
        new_event_is_after = new_start >= existing_end + EVENT_BUFFER_MINUTES

        if not (new_event_is_before or new_event_is_after):
            earliest_next_start = existing_end + EVENT_BUFFER_MINUTES
            hours = earliest_next_start // 60
            minutes = earliest_next_start % 60
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Artist already has an event on {event.event_date} at "
                    f"{existing_event.event_time}. Next event must start at least "
                    f"{EVENT_BUFFER_MINUTES} minutes after it ends"
                    + (f" ({hours:02d}:{minutes:02d} or later)." if earliest_next_start < 24 * 60 else ".")
                ),
            )

# Create Event (with availability check)
@router.post("/", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(event: EventCreate, db: Session = Depends(get_db)):
    """Create a new event"""
    try:
        # Check if artist exists
        artist = db.query(Artist).filter(Artist.id == event.artist_id).first()
        if not artist:
            raise HTTPException(status_code=404, detail="Artist not found")
        
        if not artist.is_active:
            raise HTTPException(status_code=400, detail="Artist is not active")
        
        validate_event_time_slot(event, db)
        
        # Create event with pending status
        db_event = Event(**event.model_dump(), status=EventStatus.PENDING)
        db.add(db_event)
        db.commit()
        db.refresh(db_event)
        logger.info(f"✅ Event created: {db_event.id} for artist {db_event.artist_id}")
        return db_event
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error creating event: {e}")
        raise HTTPException(status_code=500, detail="Error creating event")

# Get All Events
@router.get("/", response_model=List[EventResponse])
def get_all_events(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: EventStatus = Query(None),
    artist_id: int = Query(None),
    event_date: date = Query(None),
    db: Session = Depends(get_db)
):
    """Get all events with filtering"""
    try:
        query = db.query(Event)
        
        if status:
            query = query.filter(Event.status == status)
        
        if artist_id:
            query = query.filter(Event.artist_id == artist_id)
        
        if event_date:
            query = query.filter(Event.event_date == event_date)
        
        events = query.order_by(Event.event_date).offset(skip).limit(limit).all()
        logger.info(f"📋 Retrieved {len(events)} events")
        return events
    except Exception as e:
        logger.error(f"❌ Error retrieving events: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving events")

# Get Event by ID
@router.get("/{event_id}", response_model=EventDetailResponse)
def get_event(event_id: int, db: Session = Depends(get_db)):
    """Get a specific event"""
    try:
        event = db.query(Event).filter(Event.id == event_id).first()
        
        if not event:
            logger.warning(f"⚠️ Event not found: ID {event_id}")
            raise HTTPException(status_code=404, detail="Event not found")
        
        logger.info(f"📌 Retrieved event: {event.id}")
        return event
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error retrieving event: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving event")

# Update Event Status
@router.patch("/{event_id}/status", response_model=EventResponse)
def update_event_status(
    event_id: int,
    new_status: EventStatus,
    db: Session = Depends(get_db)
):
    """Update event status"""
    try:
        event = db.query(Event).filter(Event.id == event_id).first()
        
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
        
        old_status = event.status
        event.status = new_status
        db.add(event)
        db.commit()
        db.refresh(event)
        logger.info(f"✏️ Event {event_id} status updated: {old_status} -> {new_status}")
        return event
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error updating event status: {e}")
        raise HTTPException(status_code=500, detail="Error updating event status")

# Update Event
@router.put("/{event_id}", response_model=EventResponse)
def update_event(event_id: int, event: EventUpdate, db: Session = Depends(get_db)):
    """Update an existing event"""
    try:
        db_event = db.query(Event).filter(Event.id == event_id).first()
        
        if not db_event:
            raise HTTPException(status_code=404, detail="Event not found")
        
        update_data = event.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_event, key, value)
        
        db.add(db_event)
        db.commit()
        db.refresh(db_event)
        logger.info(f"✏️ Event {event_id} updated")
        return db_event
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error updating event: {e}")
        raise HTTPException(status_code=500, detail="Error updating event")

# Delete Event
@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    """Delete an event"""
    try:
        event = db.query(Event).filter(Event.id == event_id).first()
        
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
        
        db.delete(event)
        db.commit()
        logger.info(f"Event {event_id} deleted")
        return None
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error deleting event: {e}")
        raise HTTPException(status_code=500, detail="Error deleting event")
