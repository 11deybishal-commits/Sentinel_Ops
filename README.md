<p align="center">
  <img src="docs/diagrams/hld_architecture.png" alt="SentinelOps Architecture" width="800"/>
</p>

<h1 align="center">SentinelOps</h1>

<p align="center">
  <strong>AI-Powered Incident Intelligence &amp; Root-Cause Diagnostics Platform</strong>
</p>

<p align="center">
  <a href="https://frontend-ashen-one-33.vercel.app/">
    <img src="https://img.shields.io/badge/LIVE_DEMO-frontend--ashen--one--33.vercel.app-7DD900?style=for-the-badge&labelColor=0A0B0A" alt="Live Demo"/>
  </a>
</p>

<p align="center">
  <a href="https://frontend-ashen-one-33.vercel.app/"><strong>Launch App</strong></a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#design-system">Design System</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#api-reference">API Reference</a> ·
  <a href="#local-development">Local Setup</a> ·
  <a href="#deployment">Deployment</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-0A0B0A?style=flat-square&logo=next.js" alt="Next.js 15"/>
  <img src="https://img.shields.io/badge/React-19-0A0B0A?style=flat-square&logo=react" alt="React 19"/>
  <img src="https://img.shields.io/badge/FastAPI-0.115+-0A0B0A?style=flat-square&logo=fastapi" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/LangGraph-0.2+-0A0B0A?style=flat-square" alt="LangGraph"/>
  <img src="https://img.shields.io/badge/Gemini-2.5_Flash-7DD900?style=flat-square&labelColor=0A0B0A" alt="Gemini 2.5 Flash"/>
  <img src="https://img.shields.io/badge/Deploy-Vercel_%2B_Render-0A0B0A?style=flat-square" alt="Vercel + Render"/>
</p>

> **Live Deployment:** [https://frontend-ashen-one-33.vercel.app/](https://frontend-ashen-one-33.vercel.app/)  
> **Demo Access:** `ops@sentinelops.io` / `SentinelOps!2026` (or click **Demo Sign In**)  
> *Note: Hosted on Render free tier — the first request after idle periods may take 30–50 seconds while the API wakes up.*

---

## Overview

**SentinelOps** is a full-stack incident management and site reliability platform built around a clean, decoupled architecture:

- **Frontend:** Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + TanStack Query + Framer Motion + Recharts
- **Backend:** FastAPI + Async SQLAlchemy (SQLite / `aiosqlite`) + JWT Auth (`bcrypt` + `python-jose`)
- **AI & Retrieval:** LangGraph tool-calling state machine powered by **Google Gemini (`gemini-2.5-flash`)** grounded by a persistent local hybrid TF-IDF / BM25-inspired retrieval index over past incidents, runbooks, SOPs, and postmortems

When an incident is reported, SentinelOps persists it immediately, indexes it for retrieval, and launches a non-blocking background LangGraph pipeline that correlates historical incidents and runbooks before saving a structured Markdown diagnostic report and confidence score back to the database.

---

## Architecture

### System & Deployment Topology

```mermaid
flowchart LR
    USER["Operator Browser"] --> VERCEL["Next.js 15 Frontend (Vercel)"]
    VERCEL -- "Same-Origin Rewrite<br/>/api/v1/*" --> RENDER["FastAPI Backend (Render)"]

    subgraph Backend["Application Layer"]
        AUTH["JWT Auth & RBAC<br/>bcrypt + HS256"]
        INC["Incidents API<br/>CRUD · Stats · Copilot"]
        KB["Knowledge Base API<br/>Upload · Search · Index"]
        AGENT["LangGraph Worker<br/>BackgroundTasks"]
    end

    RENDER --> AUTH
    RENDER --> INC
    RENDER --> KB
    INC --> AGENT

    subgraph Intelligence["AI & Retrieval"]
        GEMINI["Google Gemini 2.5 Flash<br/>(Optional Groq fallback)"]
        INDEX["Hybrid TF-IDF Index<br/>vector_index.json"]
    end

    AGENT --> GEMINI
    AGENT --> INDEX
    KB --> INDEX
    INC --> INDEX

    subgraph Data["Persistence"]
        SQLITE[("SQLite (Async)<br/>User · Incident · KnowledgeDocument")]
    end

    AUTH --> SQLITE
    INC --> SQLITE
    KB --> SQLITE
```

Why the same-origin rewrite proxy?
In [`frontend/next.config.ts`](frontend/next.config.ts), Next.js rewrites `/api/v1/:path*` to `${BACKEND_URL}/api/v1/:path*`. Browser traffic talks exclusively to the Vercel origin, eliminating client-side CORS configuration drift while keeping the backend URL configurable per environment.

### Low-Level Design Reference

<p align="center">
  <img src="docs/diagrams/lld_design.png" alt="Low-Level Design" width="800"/>
</p>

<p align="center">
  <img src="docs/diagrams/system_design_flow.png" alt="System Design Flow" width="800"/>
</p>

---

## How It Works

### Autonomous Incident Investigation Pipeline (LangGraph)

```mermaid
stateDiagram-v2
    [*] --> IncidentCreated: POST /api/v1/incidents/
    IncidentCreated --> Indexed: Store in SQLite + vector_index.json
    Indexed --> Supervisor: BackgroundTasks.add_task()

    state "LangGraph StateGraph" as LG {
        Supervisor --> CheckToolCalls
        CheckToolCalls --> ToolNode: tool_calls && rounds < 3
        ToolNode --> Supervisor: search_similar_incidents()
        CheckToolCalls --> FinalReport: Synthesis complete
    }

    FinalReport --> PersistReport: Parse Confidence % + Markdown
    PersistReport --> [*]: Status -> investigating
```

1. **Report & Persist:** Operator submits an incident via the Dashboard **Dispatch** module or the **Report Incident** modal. FastAPI validates the payload, writes it to SQLite (`status="open"`), and indexes title + description into `vector_index.json`.
2. **Background Investigation:** FastAPI schedules `run_incident_analysis_sync` via `BackgroundTasks` so the API returns `201 Created` immediately without blocking the UI.
3. **Tool-Augmented Reasoning:** The LangGraph `supervisor` node (`gemini-2.5-flash`) calls `search_similar_incidents` (capped at 3 tool rounds to prevent runaway loops) to retrieve relevant runbooks, SOPs, postmortems, and past incidents.
4. **Structured Output:** Gemini returns a standardized Markdown diagnostic report containing:
   - `Executive Summary`
   - `Root Cause Hypothesis`
   - `Evidence & Historical Correlation`
   - `Immediate Mitigation Steps`
   - `Verification & Prevention`
   - `Confidence: <score>%`
5. **Re-indexing & Live Polling:** The backend extracts the confidence score, sets `status="investigating"`, persists the report, re-indexes the full diagnostic text, and the frontend slide-over drawer polls until analysis lands.

### RAG Knowledge Retrieval

To stay fast, deterministic, and within Render's 512 MB free-tier memory budget (without loading ~1 GB PyTorch/HuggingFace runtimes), [`vectorstore.py`](backend/app/core/vectorstore.py) implements a thread-safe persistent hybrid TF-IDF cosine-similarity index:
- Chunks uploaded runbooks/SOPs/logs (`900` chars, `120` char overlap)
- Strips stopwords and computes normalized TF-IDF vectors on demand
- Supports instant `add_document`, `delete_document`, and `similarity_search` with zero cold-start model downloads

### Interactive SRE Copilot

From the Dashboard **Ask Copilot** tab, operators can query `POST /api/v1/incidents/copilot` to ask questions across the live incident snapshot and top retrieved knowledge documents, receiving grounded Markdown answers with source tags.

---

## Design System

SentinelOps uses a crisp, architectural **Swiss-institutional** visual system anchored on three core colors:

| Token | Value | Usage |
|-------|-------|-------|
| **Obsidian** | `#0A0B0A` | Top navigation bar, active segmented tabs, slide-over drawer header |
| **Pure White Canvas** | `#FFFFFF` | Primary workspace surfaces separated by crisp `1px` `#E4E7E4` hairlines |
| **Acid Lime Signal** | `#7DD900` | Brand mark, primary actions, active nav indicator, AI investigation pulse, healthy status |
| **Ink / Muted Slate** | `#0C0E0D` / `#848B86` | Split-tone tabular KPI numerals (bold integer + muted decimal/unit) |

**Design & Motion Principles:**
- Sharp `2px` border radius and hairline grids instead of heavy drop shadows or stacked card chrome
- `Inter` (`300` light display headings, tight negative tracking) paired with `JetBrains Mono` (`tabular-nums`) for IDs, timestamps, services, and SLA figures
- Subtle Framer Motion transitions (`EditorialHeading` masked entrance + expanding lime rule + hover sheen sweep, `layoutId` spring-animated tab indicators, ambient float on the right-anchored SVG optical lime-glass cascade, and lime left-border row hover accents)
- Safe-zone composition keeping all typography on clean white space, never overlapping decorative elements

---

## Routes & Features

| Route | Purpose |
|-------|---------|
| `/` | Split-screen Operator Auth Portal (`Sign In` / `Register` / `Demo Sign In`) |
| `/dashboard` | Split command hero (`Fleet Availability`, **Dispatch** / **Ask Copilot** / **Snapshot** tabs), 4-column KPI strip, Recent Incidents table, 7-day volume chart, Service Health Pulse |
| `/heatmap` | Real-time service health matrix (`nominal`, `watch`, `degraded`, `critical`) computed from active incident severity |
| `/incidents` | Filterable incident ledger (status, severity, service, environment, text search) with slide-over diagnostic drawer, inline status/severity updates, re-run AI, and delete |
| `/knowledge` | Knowledge Base manager for runbooks, SOPs, postmortems, and logs — supports Markdown creation, file uploads (`.md`, `.txt`, `.log`, `.json`, `.csv`, `.yaml`), preview, and live semantic search |
| `/analytics` | Reliability metrics (`AI Coverage`, `Mean Confidence`, `MTTR`), 7-day trajectory area chart, severity & workflow distribution charts |
| `/settings` | Live infrastructure status (`Model`, `Database`, `Index`), profile update, and password change |

**Global Shell Utilities:**
- `Ctrl+K` / `⌘K` Command Palette searching incidents, runbooks, and navigation routes
- Environment filter (`ALL` / `PROD` / `STAGE` / `DEV`) scoped across dashboard telemetry, heat map, and incidents
- Live active alerts notification panel with dismiss actions

---

## Tech Stack

### Frontend (`frontend/`)
| Library | Role |
|---------|------|
| **Next.js 15** (App Router) | Framework, static prerendering, `/api/v1/*` rewrite proxy |
| **React 19** & **TypeScript 5** | UI architecture & strict typing |
| **Tailwind CSS v4** | Design token theme (`@theme inline`) & responsive hairline layout |
| **TanStack Query v5** | Caching, background polling, mutations, invalidation |
| **Framer Motion v12** | Heading choreography, `layoutId` tab indicators, panel transitions |
| **Recharts v2** | Area and bar telemetry visualizations |
| **Lucide React** | Crisp stroke iconography |

### Backend (`backend/`)
| Library | Role |
|---------|------|
| **FastAPI** + **Uvicorn** | Async REST API & background task execution |
| **SQLAlchemy 2.0 (async)** + `aiosqlite` + `greenlet` | Async ORM & SQLite driver |
| **Pydantic v2** + `pydantic-settings` | Validation, UTC ISO serialization, env config |
| **python-jose** + **bcrypt** | HS256 JWT tokens & direct bcrypt hashing |
| **LangGraph** + `langchain-google-genai` | Multi-step tool-calling agent with Google Gemini 2.5 Flash |

---

## API Reference

### Health & System
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/health` | Service health, version, environment, active AI engine | No |
| `GET` | `/api/v1/auth/system-status` | Database, LLM, and vector index counts | Yes |

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/auth/login` | OAuth2 form login returning JWT access token | No |
| `POST` | `/api/v1/auth/register` | Register a new operator account | No |
| `GET` | `/api/v1/auth/me` | Fetch active user profile | Yes |
| `PATCH` | `/api/v1/auth/me` | Update operator full name | Yes |
| `POST` | `/api/v1/auth/change-password` | Verify current password and update bcrypt hash | Yes |

### Incidents & AI Copilot
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/incidents/stats` | KPIs, 7-day trend, severity/status counts, service health matrix | Yes |
| `POST` | `/api/v1/incidents/copilot` | RAG-backed Gemini query over live incidents and runbooks | Yes |
| `GET` | `/api/v1/incidents/` | List incidents (`status`, `severity`, `service`, `environment`, `search`) | Yes |
| `POST` | `/api/v1/incidents/` | Create incident, index it, and trigger background AI analysis | Yes |
| `GET` | `/api/v1/incidents/{id}` | Retrieve single incident and Markdown diagnostic report | Yes |
| `PATCH` | `/api/v1/incidents/{id}` | Update title, description, status, severity, service, owner | Yes |
| `DELETE` | `/api/v1/incidents/{id}` | Delete incident and remove from retrieval index | Yes |
| `POST` | `/api/v1/incidents/{id}/analyze` | Re-run Gemini + LangGraph diagnosis on demand | Yes |

### Knowledge Base
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/knowledge/` | List documents (`category`, `search`) | Yes |
| `POST` | `/api/v1/knowledge/` | Create and index a Markdown document | Yes |
| `POST` | `/api/v1/knowledge/upload` | Upload & index file (`.md`, `.txt`, `.log`, `.json`, `.csv`, `.yaml`, ≤ 2 MB) | Yes |
| `GET` | `/api/v1/knowledge/search` | Semantic TF-IDF search (`q`, `limit`) returning relevance scores | Yes |
| `DELETE` | `/api/v1/knowledge/{id}` | Delete document and purge its indexed chunks | Yes |

---

## Project Structure

```text
Sentinel_Ops/
├── render.yaml                          # Render Blueprint for backend deployment
├── backend/
│   ├── requirements.txt                 # Lean production dependencies
│   ├── .env.example                     # Backend environment template
│   └── app/
│       ├── main.py                      # FastAPI app, lifespan seeding, CORS
│       ├── agents/
│       │   ├── graph.py                 # LangGraph supervisor + tool state machine
│       │   └── tools.py                 # search_similar_incidents tool
│       ├── api/
│       │   ├── deps.py                  # JWT auth dependencies
│       │   └── v1/
│       │       ├── api.py               # Router registration
│       │       ├── auth.py              # Auth, profile, password, system-status
│       │       ├── incidents.py         # CRUD, stats, copilot, AI analysis trigger
│       │       └── knowledge.py         # Knowledge CRUD, upload, semantic search
│       ├── core/
│       │   ├── config.py                # Pydantic settings, production SECRET_KEY guard
│       │   ├── llm.py                   # Gemini 2.5 Flash factory (Groq fallback)
│       │   ├── security.py              # bcrypt hashing & HS256 JWT helpers
│       │   └── vectorstore.py           # Persistent hybrid TF-IDF retrieval engine
│       ├── db/
│       │   ├── session.py               # Async SQLAlchemy engine & session maker
│       │   └── seed.py                  # Idempotent demo user, runbooks, incidents
│       ├── models/                      # User, Incident, KnowledgeDocument ORM models
│       └── schemas/                     # Pydantic v2 request/response schemas
├── frontend/
│   ├── next.config.ts                   # Env-driven /api/v1/* rewrite proxy
│   ├── vercel.json                      # Vercel framework config
│   ├── .env.example                     # Frontend environment template
│   └── src/
│       ├── app/
│       │   ├── page.tsx                 # Split-screen Auth Portal
│       │   ├── layout.tsx               # Fonts (Inter, JetBrains Mono) & metadata
│       │   ├── globals.css              # Swiss editorial theme & hover utilities
│       │   ├── providers.tsx            # QueryClient + AuthProvider
│       │   └── (platform)/
│       │       ├── layout.tsx           # Protected shell + TopBar + Cmd+K + drawer
│       │       ├── dashboard/page.tsx   # Split command hero, KPI strip, recent table
│       │       ├── heatmap/page.tsx     # Service health matrix
│       │       ├── incidents/page.tsx   # Filterable incident ledger
│       │       ├── knowledge/page.tsx   # Runbook manager & semantic search
│       │       ├── analytics/page.tsx   # Trajectory & distribution charts
│       │       └── settings/page.tsx    # Engine status, profile, password
│       ├── components/
│       │   ├── layout/                  # TopBar, CommandPalette
│       │   ├── incidents/               # CreateIncidentDialog, IncidentDetailDrawer
│       │   └── ui/                      # BrandMark, LimeGlassCascade, badges, motion
│       └── lib/                         # API client, AuthContext, types, utilities
└── docs/
    ├── SYSTEM_DESIGN.md
    └── diagrams/                        # Architecture & security diagrams
```

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+
- Google Gemini API Key (`GEMINI_API_KEY`)

### 1. Backend
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Add GEMINI_API_KEY (and set ENVIRONMENT=development)

uvicorn app.main:app --host 127.0.0.1 --port 8010 --reload
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3010](http://localhost:3010). By default, Next.js proxies `/api/v1/*` to `http://127.0.0.1:8010`.

---

## Deployment

### Backend (Render)
1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select the repo — Render automatically detects [`render.yaml`](render.yaml).
3. Configure environment variables:

| Variable | Description |
|----------|-------------|
| `GEMINI_API_KEY` | Google Gemini API key (required for AI analysis & Copilot) |
| `GEMINI_MODEL` | Defaults to `gemini-2.5-flash` |
| `SECRET_KEY` | Auto-generated by Render; startup fails in `production` if left default |
| `ENVIRONMENT` | `production` |
| `CORS_ORIGINS` | Your Vercel URL (e.g. `https://frontend-ashen-one-33.vercel.app`) |
| `ALLOW_VERCEL_PREVIEWS` | `true` to allow `*.vercel.app` origins |
| `SEED_DEMO` | `true` to seed demo account and sample data on fresh DB |
| `DATA_DIR` | Optional persistent disk path (e.g. `/var/data`) |

### Frontend (Vercel)
1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Add environment variable:
   - `BACKEND_URL` → your deployed Render service URL (no trailing slash).
3. Deploy — all `/api/v1/*` requests proxy securely through Vercel to Render.

> On Render's free tier, filesystem storage is ephemeral, so SQLite data and `vector_index.json` reset on redeploy (the idempotent seed restores baseline data automatically). Attach a Render Disk and set `DATA_DIR=/var/data` for persistence across deploys.

---

## License

MIT License — see the `LICENSE` file for details.
