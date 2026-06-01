import logging
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import settings
from app.database import init_db
from app.routers import artists, events, unavailable_dates, auth

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout),
    ],
)

logger = logging.getLogger(__name__)

# Lifespan event handler
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Startup and shutdown event handler
    """
    # Startup
    logger.info("🚀 Starting Booklist-Spec Backend...")
    try:
        init_db()
        logger.info("✅ Database initialized successfully!")
    except Exception as e:
        logger.error(f"❌ Failed to initialize database: {e}")
        raise
    
    yield
    
    # Shutdown
    logger.info("👋 Shutting down Booklist-Spec Backend...")

# Create FastAPI app
app = FastAPI(
    title="Booklist-Spec API",
    description="Artist Booking System Backend",
    version="0.1.0",
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Change to specific domains in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
api_prefix = f"{settings.API_PREFIX}/{settings.API_VERSION}"
app.include_router(auth.router, prefix=api_prefix)
app.include_router(artists.router, prefix=api_prefix)
app.include_router(events.router, prefix=api_prefix)
app.include_router(unavailable_dates.router, prefix=api_prefix)

# Health check endpoint
@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "Booklist-Spec Backend",
        "version": "0.1.0"
    }

# Root endpoint
@app.get("/")
def root():
    """Root endpoint"""
    return {
        "message": "Booklist-Spec Artist Booking System",
        "docs": "/docs",
        "version": "0.1.0"
    }

# Startup log
@app.on_event("startup")
async def startup_event():
    logger.info(f"📡 API running on {settings.SERVER_HOST}:{settings.SERVER_PORT}")
    logger.info(f"📚 Documentation available at http://{settings.SERVER_HOST}:{settings.SERVER_PORT}/docs")

if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "app.main:app",
        host=settings.SERVER_HOST,
        port=settings.SERVER_PORT,
        reload=settings.DEBUG,
        log_level="info",
    )
