from sqlalchemy import Column, Integer, String, DateTime, Boolean, func
from app.database import Base
from datetime import datetime

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=True)
    hashed_password = Column(String(255), nullable=True)  # None if Google OAuth
    profile_picture = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True, index=True)
    auth_provider = Column(String(50), default="local")  # "local", "google"
    google_id = Column(String(255), nullable=True, unique=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    def __repr__(self):
        return f"<User(id={self.id}, email={self.email}, username={self.username})>"
