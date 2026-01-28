from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.api import auth, projects, files, compile, ai, collaboration


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Starting OpenPrism API...")
    yield
    # Shutdown
    print("👋 Shutting down OpenPrism API...")


app = FastAPI(
    title="OpenPrism API",
    description="AI-powered LaTeX editor for scientific writing",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(projects.router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(files.router, prefix="/api/v1/files", tags=["files"])
app.include_router(compile.router, prefix="/api/v1/compile", tags=["compile"])
app.include_router(ai.router, prefix="/api/v1/ai", tags=["ai"])
app.include_router(collaboration.router, prefix="/api/v1/ws", tags=["collaboration"])


@app.get("/")
async def root():
    return {"message": "OpenPrism API", "version": "0.1.0"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
