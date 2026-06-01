from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from datetime import date
from app.database import get_db
from app.models import ArtistUnavailableDate, Artist
from app.schemas import UnavailableDateCreate, UnavailableDateResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/unavailable-dates", tags=["Unavailable Dates"])

# Block a date for an artist
@router.post("/", response_model=UnavailableDateResponse, status_code=status.HTTP_201_CREATED)
def block_date(
    artist_id: int,
    unavailable: UnavailableDateCreate,
    db: Session = Depends(get_db)
):
    """Block a date for an artist"""
    try:
        # Check if artist exists
        artist = db.query(Artist).filter(Artist.id == artist_id).first()
        if not artist:
            raise HTTPException(status_code=404, detail="Artist not found")
        
        # Check if date is already blocked
        existing = db.query(ArtistUnavailableDate).filter(
            ArtistUnavailableDate.artist_id == artist_id,
            ArtistUnavailableDate.blocked_date == unavailable.blocked_date
        ).first()
        
        if existing:
            raise HTTPException(status_code=400, detail="Date is already blocked for this artist")
        
        # Create unavailable date
        db_unavailable = ArtistUnavailableDate(
            artist_id=artist_id,
            **unavailable.model_dump()
        )
        db.add(db_unavailable)
        db.commit()
        db.refresh(db_unavailable)
        logger.info(f"🚫 Date blocked for artist {artist_id}: {unavailable.blocked_date}")
        return db_unavailable
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error blocking date: {e}")
        raise HTTPException(status_code=500, detail="Error blocking date")

# Get unavailable dates for an artist
@router.get("/artist/{artist_id}", response_model=List[UnavailableDateResponse])
def get_unavailable_dates(
    artist_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """Get all unavailable dates for an artist"""
    try:
        # Check if artist exists
        artist = db.query(Artist).filter(Artist.id == artist_id).first()
        if not artist:
            raise HTTPException(status_code=404, detail="Artist not found")
        
        dates = db.query(ArtistUnavailableDate).filter(
            ArtistUnavailableDate.artist_id == artist_id
        ).offset(skip).limit(limit).all()
        
        logger.info(f"📋 Retrieved {len(dates)} unavailable dates for artist {artist_id}")
        return dates
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error retrieving unavailable dates: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving unavailable dates")

# Check if specific date is available for artist
@router.get("/check/{artist_id}/{check_date}", response_model=dict)
def check_availability(artist_id: int, check_date: date, db: Session = Depends(get_db)):
    """Check if a specific date is available for an artist"""
    try:
        # Check if artist exists
        artist = db.query(Artist).filter(Artist.id == artist_id).first()
        if not artist:
            raise HTTPException(status_code=404, detail="Artist not found")
        
        # Check if date is blocked
        unavailable = db.query(ArtistUnavailableDate).filter(
            ArtistUnavailableDate.artist_id == artist_id,
            ArtistUnavailableDate.blocked_date == check_date
        ).first()
        
        is_available = unavailable is None
        
        result = {
            "artist_id": artist_id,
            "date": check_date,
            "is_available": is_available,
            "reason": unavailable.reason if unavailable else None
        }
        
        logger.info(f"✔️ Availability checked for artist {artist_id} on {check_date}: {is_available}")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error checking availability: {e}")
        raise HTTPException(status_code=500, detail="Error checking availability")

# Delete unavailable date (unblock)
@router.delete("/{unavailable_id}", status_code=status.HTTP_204_NO_CONTENT)
def unblock_date(unavailable_id: int, db: Session = Depends(get_db)):
    """Remove a blocked date"""
    try:
        unavailable = db.query(ArtistUnavailableDate).filter(
            ArtistUnavailableDate.id == unavailable_id
        ).first()
        
        if not unavailable:
            raise HTTPException(status_code=404, detail="Unavailable date not found")
        
        db.delete(unavailable)
        db.commit()
        logger.info(f"🔓 Date unblocked: {unavailable_id}")
        return None
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error unblocking date: {e}")
        raise HTTPException(status_code=500, detail="Error unblocking date")
