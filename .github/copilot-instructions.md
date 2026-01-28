# Copilot Instructions for OpenPrism

## Project Overview
OpenPrism is an open-source clone of OpenAI Prism - an AI-powered LaTeX scientific writing collaboration platform.

**Core Features**:
- Cloud-based LaTeX editor (real-time compilation preview)
- Real-time collaborative editing with unlimited collaborators
- AI-assisted writing (proofreading, citation management, literature search, image-to-LaTeX)
- Comments and review system

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| Editor | CodeMirror 6 + Yjs (real-time collaboration) |
| Backend | FastAPI, SQLAlchemy, Pydantic |
| Database | PostgreSQL + Redis |
| LaTeX | TeX Live (Docker containerized) |
| AI | OpenAI API (configurable to other compatible endpoints) |
| Storage | S3-compatible (MinIO for dev) |

## Project Structure

```
openprism/
├── frontend/                 # Next.js frontend
│   ├── app/                  # App Router pages
│   ├── components/
│   │   ├── ui/               # shadcn/ui base components
│   │   └── editor/           # Editor components (LatexEditor, PdfPreview, FileTree)
│   └── lib/
│       ├── store.ts          # Zustand state management
│       └── utils.ts          # Utility functions
├── backend/
│   ├── app/
│   │   ├── api/              # API routes (auth, projects, files, compile, ai, collaboration)
│   │   ├── core/             # Config, database, security
│   │   └── models/           # SQLAlchemy models
│   └── alembic/              # Database migrations
└── docker/
    └── texlive/              # LaTeX compilation service
```

## Development Commands

```bash
# Start all services at once
docker-compose up -d

# Frontend development (http://localhost:3000)
cd frontend && npm install && npm run dev

# Backend development (http://localhost:8000)
cd backend && pip install -r requirements.txt
uvicorn app.main:app --reload

# Database migrations
cd backend && alembic upgrade head
cd backend && alembic revision --autogenerate -m "description"

# Testing
cd frontend && npm test
cd backend && pytest
```

## Code Conventions

### Naming Conventions
- **React Components**: PascalCase (`LatexEditor.tsx`)
- **Utilities/hooks**: camelCase (`useEditorStore.ts`)
- **API Routes**: snake_case (`/api/v1/compile`)
- **Python**: snake_case (PEP 8)

### Frontend Patterns
```typescript
// Components must be marked 'use client' or 'use server'
'use client';

// State management uses Zustand (see lib/store.ts)
import { useEditorStore } from '@/lib/store';
const { content, setContent } = useEditorStore();

// UI components use shadcn/ui (components/ui/)
import { Button } from '@/components/ui/button';
```

### Backend Patterns
```python
# API route structure (backend/app/api/)
from fastapi import APIRouter, Depends
from app.core.security import get_current_user

router = APIRouter()

@router.get("/")
async def list_items(current_user: User = Depends(get_current_user)):
    pass

# Database operations use async SQLAlchemy
async with AsyncSessionLocal() as session:
    result = await session.execute(select(Model))
```

### API Response Format
```python
# Pydantic models define responses
class ProjectResponse(BaseModel):
    id: str
    name: str
    class Config:
        from_attributes = True
```

## Key Files

| File | Purpose |
|------|---------|
| `frontend/components/editor/LatexEditor.tsx` | CodeMirror editor wrapper |
| `frontend/lib/store.ts` | Zustand stores (auth, editor, ui) |
| `backend/app/main.py` | FastAPI entry point |
| `backend/app/core/config.py` | Environment configuration (Settings) |
| `backend/app/api/ai.py` | AI features (proofreading, image-to-LaTeX) |
| `backend/app/api/collaboration.py` | WebSocket real-time collaboration |
| `docker/texlive/worker.py` | LaTeX compilation queue worker |

## Environment Variables

Key configurations (see `.env.example`):
- `OPENAI_API_KEY` - AI service key
- `OPENAI_BASE_URL` - Configurable for other compatible endpoints
- `DATABASE_URL` - PostgreSQL connection
- `S3_*` - File storage configuration

## WebSocket Protocol

```typescript
// Message types (collaboration WebSocket)
type WSMessage = 
  | { type: 'sync', data: Uint8Array }      // Yjs sync
  | { type: 'awareness', data: object }     // Cursor/selection
  | { type: 'chat', data: { user, text } }  // Chat
```

## AI Integration

```python
# Backend AI service (backend/app/api/ai.py)
# Supports: proofread, chat, image-to-latex

# Configure other AI providers:
OPENAI_BASE_URL=https://your-provider/v1
AI_MODEL=your-model-name
```
