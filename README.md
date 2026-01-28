# OpenPrism

<p align="center">
  <img src="docs/logo.png" alt="OpenPrism Logo" width="200">
</p>

<p align="center">
  <strong>Open-source AI-powered LaTeX Scientific Writing Collaboration Platform</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#development">Development</a> •
  <a href="#deployment">Deployment</a>
</p>

---

## Features

- 🖊️ **Cloud LaTeX Editor** - Real-time compilation preview, no local installation required
- 👥 **Unlimited Collaborators** - Real-time co-editing, no more version conflicts
- 🤖 **AI-Assisted Writing** - Proofreading, formatting, intelligent fixes
- 📚 **Reference Management** - Zotero sync, smart citation search
- 🖼️ **Image to Code** - Upload images to auto-generate LaTeX
- 🎤 **Voice to Code** - Voice input converted to LaTeX
- 💬 **Comments & Review** - Inline comments, collaborative feedback

## Quick Start

### Requirements

- Docker & Docker Compose
- Node.js 20+ (for development)
- Python 3.11+ (for development)

### One-Click Start

```bash
# Clone the project
git clone https://github.com/your-org/openprism.git
cd openprism

# Configure environment variables
cp .env.example .env
# Edit .env and fill in your API keys

# Start all services
docker-compose up -d

# Access
# Frontend: http://localhost:3000
# API:  http://localhost:8000
# MinIO: http://localhost:9001 (admin/minioadmin)
```

### Local Development

```bash
# Frontend development
cd frontend
npm install
npm run dev

# Backend development
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload

# Start only dependency services
docker-compose up -d postgres redis minio latex
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
│  Next.js 14 + TypeScript + Tailwind + shadcn/ui             │
│  CodeMirror 6 (Editor) + Yjs (Collaboration) + KaTeX        │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP / WebSocket
┌─────────────────────────▼───────────────────────────────────┐
│                        Backend                               │
│  FastAPI + SQLAlchemy + Pydantic                            │
│  ├── Auth Service (JWT + OAuth)                             │
│  ├── Project Service (CRUD + Permissions)                   │
│  ├── Collaboration Service (Yjs + WebSocket)                │
│  ├── AI Service (OpenAI Compatible API)                     │
│  └── LaTeX Service (Compilation Queue)                      │
└───────┬──────────────┬──────────────┬───────────────────────┘
        │              │              │
   ┌────▼────┐    ┌────▼────┐    ┌────▼────┐
   │PostgreSQL│   │  Redis  │    │  MinIO  │
   │(Database)│   │ (Cache) │    │  (S3)   │
   └──────────┘   └────┬────┘    └─────────┘
                       │
                  ┌────▼────┐
                  │TexLive  │
                  │(LaTeX)  │
                  └─────────┘
```

## Project Structure

```
openprism/
├── frontend/                 # Next.js frontend
│   ├── app/                  # App Router
│   ├── components/           # React components
│   └── lib/                  # Utility library
├── backend/                  # FastAPI backend
│   ├── app/
│   │   ├── api/              # API routes
│   │   ├── core/             # Core configuration
│   │   ├── models/           # Data models
│   │   └── services/         # Business logic
│   └── tests/                # Tests
├── docker/                   # Docker configuration
│   └── texlive/              # TeX Live image
└── docs/                     # Documentation
```

## Development

See [Development Guide](docs/development.md)

### Common Commands

```bash
# Testing
cd frontend && npm test
cd backend && pytest

# Linting
cd frontend && npm run lint
cd backend && ruff check .

# Database migrations
cd backend && alembic upgrade head
```

## Deployment

### Docker Deployment

```bash
# Production build
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Kubernetes Deployment

See [Kubernetes Deployment Guide](docs/kubernetes.md)

## Contributing

Contributions are welcome! Please see [Contributing Guide](CONTRIBUTING.md)

## License

MIT License - See [LICENSE](LICENSE)
