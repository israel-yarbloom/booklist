from sqlalchemy import Column, Integer, String, DateTime, Date, Text, ForeignKey, Numeric, func, Enum
from sqlalchemy.orm import relationship
from app.database import Base
from datetime import datetime
import enum

class EventStatus(str, enum.Enum):
    PENDING = "pending"  # Waiting - not yet paid or signed
    CONFIRMED = "confirmed"  # Confirmed - signed and closed
    APPROVED = "approved"  # Approved - signed and closed
    REJECTED = "rejected"  # Rejected
    CANCELLED = "cancelled"  # Cancelled

class Event(Base):
    __tablename__ = "events"
    
    id = Column(Integer, primary_key=True, index=True)
    artist_id = Column(Integer, ForeignKey("artists.id"), nullable=False, index=True)
    customer_name = Column(String(255), nullable=False)
    event_date = Column(Date, nullable=False, index=True)
    event_time = Column(String(5), nullable=True)  # HH:MM format
    event_duration = Column(Integer, nullable=True)  # duration in minutes
    city = Column(String(255), nullable=False)
    venue = Column(String(255), nullable=True)
    status = Column(
        Enum(EventStatus),
        default=EventStatus.PENDING,
        index=True,
        nullable=False
    )
    price = Column(Numeric(10, 2), nullable=False)
    special_requests = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationships
    artist = relationship("Artist", backref="events")
    
    def __repr__(self):
        return f"<Event(id={self.id}, artist_id={self.artist_id}, date={self.event_date}, status={self.status})>"
