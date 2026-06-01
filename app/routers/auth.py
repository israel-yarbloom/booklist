from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from app.schemas import GoogleTokenRequest, UserRegister, UserLogin, TokenResponse, UserResponse
from app.config import settings
from app.utils import hash_password, verify_password, create_access_token, verify_token
import logging
import requests

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def create_user_token(db_user: User) -> TokenResponse:
    access_token = create_access_token(
        data={"sub": str(db_user.id), "email": db_user.email}
    )

    return TokenResponse(
        access_token=access_token,
        user=UserResponse.model_validate(db_user)
    )


def unique_username(db: Session, email: str, full_name: str | None = None) -> str:
    base = (email.split("@")[0] or full_name or "google_user").lower()
    base = "".join(char if char.isalnum() or char in ("_", "-") else "_" for char in base)
    base = base[:45] or "google_user"
    username = base
    counter = 1

    while db.query(User).filter(User.username == username).first():
        suffix = f"_{counter}"
        username = f"{base[:50 - len(suffix)]}{suffix}"
        counter += 1

    return username


def token_from_authorization(authorization: str | None) -> str | None:
    if not authorization:
        return None

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return None

    return token

# Register
@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    """Register a new user"""
    try:
        # Check if email exists
        existing_email = db.query(User).filter(User.email == user_data.email).first()
        if existing_email:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Check if username exists
        existing_username = db.query(User).filter(User.username == user_data.username).first()
        if existing_username:
            raise HTTPException(status_code=400, detail="Username already taken")
        
        # Create user
        hashed_pwd = hash_password(user_data.password)
        db_user = User(
            email=user_data.email,
            username=user_data.username,
            full_name=user_data.full_name,
            hashed_password=hashed_pwd,
            auth_provider="local"
        )
        
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        logger.info(f"✅ New user registered: {db_user.email}")
        
        return create_user_token(db_user)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error registering user: {e}")
        raise HTTPException(status_code=500, detail="Error registering user")

# Login
@router.post("/login", response_model=TokenResponse)
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """Login user"""
    try:
        # Find user by email
        db_user = db.query(User).filter(User.email == user_data.email).first()
        
        if not db_user or not db_user.hashed_password:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        if not db_user.is_active:
            raise HTTPException(status_code=403, detail="User account is disabled")
        
        # Verify password
        if not verify_password(user_data.password, db_user.hashed_password):
            logger.warning(f"⚠️ Failed login attempt for: {user_data.email}")
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        logger.info(f"✅ User logged in: {db_user.email}")
        
        return create_user_token(db_user)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error during login: {e}")
        raise HTTPException(status_code=500, detail="Error during login")

@router.post("/google", response_model=TokenResponse)
def google_login(token_data: GoogleTokenRequest, db: Session = Depends(get_db)):
    """Login or register a user with a Google ID token"""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google login is not configured")

    try:
        response = requests.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": token_data.id_token},
            timeout=10,
        )

        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid Google token")

        google_user = response.json()
        if google_user.get("aud") != settings.GOOGLE_CLIENT_ID:
            raise HTTPException(status_code=401, detail="Google token was issued for another client")

        if google_user.get("email_verified") not in (True, "true", "True"):
            raise HTTPException(status_code=401, detail="Google email is not verified")

        google_id = google_user.get("sub")
        email = google_user.get("email")
        full_name = google_user.get("name") or email

        if not google_id or not email:
            raise HTTPException(status_code=401, detail="Google token is missing required user data")

        db_user = db.query(User).filter(User.google_id == google_id).first()
        if not db_user:
            db_user = db.query(User).filter(User.email == email).first()

        if db_user:
            db_user.google_id = db_user.google_id or google_id
            db_user.auth_provider = "google" if not db_user.hashed_password else db_user.auth_provider
            db_user.full_name = db_user.full_name or full_name
            db_user.profile_picture = google_user.get("picture") or db_user.profile_picture
        else:
            db_user = User(
                email=email,
                username=unique_username(db, email, full_name),
                full_name=full_name,
                hashed_password=None,
                profile_picture=google_user.get("picture"),
                auth_provider="google",
                google_id=google_id,
            )
            db.add(db_user)

        db.commit()
        db.refresh(db_user)
        logger.info(f"Google login: {db_user.email}")

        return create_user_token(db_user)
    except HTTPException:
        raise
    except requests.RequestException as e:
        logger.error(f"Error validating Google token: {e}")
        raise HTTPException(status_code=502, detail="Could not validate Google token")
    except Exception as e:
        db.rollback()
        logger.error(f"Error during Google login: {e}")
        raise HTTPException(status_code=500, detail="Error during Google login")


# Verify token (utility endpoint)
@router.get("/verify-token", response_model=UserResponse)
def verify_user_token(
    token: str | None = Query(None),
    authorization: str | None = Header(None),
    db: Session = Depends(get_db),
):
    """Verify JWT token and get user info"""
    try:
        token = token or token_from_authorization(authorization)
        if not token:
            raise HTTPException(status_code=401, detail="Missing token")

        payload = verify_token(token)
        
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("user_id")
        db_user = db.query(User).filter(User.id == user_id).first()
        
        if not db_user or not db_user.is_active:
            raise HTTPException(status_code=401, detail="User not found or inactive")
        
        return UserResponse.model_validate(db_user)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error verifying token: {e}")
        raise HTTPException(status_code=500, detail="Error verifying token")

# Get current user (dependency for protected routes)
def get_current_user(token: str, db: Session = Depends(get_db)) -> User:
    """Dependency to get current user from token"""
    payload = verify_token(token)
    
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user_id = payload.get("user_id")
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    
    return user
