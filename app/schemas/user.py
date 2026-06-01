from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

# Registration & Login
class UserRegister(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8, max_length=255)
    full_name: Optional[str] = Field(None, max_length=255)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

# Token Response
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

# User Response
class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    full_name: Optional[str]
    profile_picture: Optional[str]
    is_active: bool
    auth_provider: str
    created_at: datetime
    
    class Config:
        from_attributes = True

# Google OAuth
class GoogleTokenRequest(BaseModel):
    id_token: str  # Token from Google after login

class GoogleUser(BaseModel):
    id: str
    email: EmailStr
    name: str
    picture: Optional[str] = None

# Password Change
class PasswordChange(BaseModel):
    old_password: str
    new_password: str = Field(..., min_length=8)
