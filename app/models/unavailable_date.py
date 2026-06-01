from sqlalchemy import Column, Integer, Date, String, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import relationship
from app.database import Base

class ArtistUnavailableDate(Base):
    __tablename__ = "artist_unavailable_dates"
    
    id = Column(Integer, primary_key=True, index=True)
    artist_id = Column(Integer, ForeignKey("artists.id"), nullable=False, index=True)
    blocked_date = Column(Date, nullable=False, index=True)
    reason = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    
    # Relationships
    artist = relationship("Artist", backref="unavailable_dates")
    
    def __repr__(self):
        return f"<ArtistUnavailableDate(id={self.id}, artist_id={self.artist_id}, date={self.blocked_date})>"
