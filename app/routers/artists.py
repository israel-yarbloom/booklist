from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Artist
from app.schemas import ArtistCreate, ArtistUpdate, ArtistResponse, ArtistDetailResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/artists", tags=["Artists"])

# Create Artist
@router.post("/", response_model=ArtistResponse, status_code=status.HTTP_201_CREATED)
def create_artist(artist: ArtistCreate, db: Session = Depends(get_db)):
    """Create a new artist"""
    try:
        db_artist = Artist(**artist.model_dump())
        db.add(db_artist)
        db.commit()
        db.refresh(db_artist)
        logger.info(f"✅ Artist created: {db_artist.name} (ID: {db_artist.id})")
        return db_artist
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error creating artist: {e}")
        raise HTTPException(status_code=500, detail="Error creating artist")

# Get All Artists
@router.get("/", response_model=List[ArtistResponse])
def get_all_artists(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    is_active: bool = Query(None),
    db: Session = Depends(get_db)
):
    """Get all artists with pagination"""
    try:
        query = db.query(Artist)
        
        if is_active is not None:
            query = query.filter(Artist.is_active == is_active)
        
        artists = query.offset(skip).limit(limit).all()
        logger.info(f"📋 Retrieved {len(artists)} artists")
        return artists
    except Exception as e:
        logger.error(f"❌ Error retrieving artists: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving artists")

# Get Artist by ID
@router.get("/{artist_id}", response_model=ArtistDetailResponse)
def get_artist(artist_id: int, db: Session = Depends(get_db)):
    """Get a specific artist with their events"""
    try:
        artist = db.query(Artist).filter(Artist.id == artist_id).first()
        
        if not artist:
            logger.warning(f"⚠️ Artist not found: ID {artist_id}")
            raise HTTPException(status_code=404, detail="Artist not found")
        
        logger.info(f"📌 Retrieved artist: {artist.name}")
        return artist
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error retrieving artist: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving artist")

# Update Artist
@router.put("/{artist_id}", response_model=ArtistResponse)
def update_artist(artist_id: int, artist: ArtistUpdate, db: Session = Depends(get_db)):
    """Update an existing artist"""
    try:
        db_artist = db.query(Artist).filter(Artist.id == artist_id).first()
        
        if not db_artist:
            logger.warning(f"⚠️ Artist not found for update: ID {artist_id}")
            raise HTTPException(status_code=404, detail="Artist not found")
        
        update_data = artist.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_artist, key, value)
        
        db.add(db_artist)
        db.commit()
        db.refresh(db_artist)
        logger.info(f"✏️ Artist updated: {db_artist.name}")
        return db_artist
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error updating artist: {e}")
        raise HTTPException(status_code=500, detail="Error updating artist")

# Delete Artist
@router.delete("/{artist_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_artist(artist_id: int, db: Session = Depends(get_db)):
    """Delete an artist (soft delete)"""
    try:
        db_artist = db.query(Artist).filter(Artist.id == artist_id).first()
        
        if not db_artist:
            logger.warning(f"⚠️ Artist not found for deletion: ID {artist_id}")
            raise HTTPException(status_code=404, detail="Artist not found")
        
        # Soft delete - set is_active to False
        db_artist.is_active = False
        db.add(db_artist)
        db.commit()
        logger.info(f"🗑️ Artist deleted (soft): {db_artist.name}")
        return None
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error deleting artist: {e}")
        raise HTTPException(status_code=500, detail="Error deleting artist")
