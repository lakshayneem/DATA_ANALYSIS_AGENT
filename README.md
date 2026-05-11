# DATA ANALYSIS AGENT

Full-stack AI data analyst app powered by a FastAPI backend, a Next.js frontend, an OpenAI-compatible LLM Gateway, and Daytona sandboxes.

## Current status

- Backend scaffold is implemented with FastAPI routers for sandbox creation, CSV upload, analysis, and cleanup.
- Frontend scaffold is implemented with Next.js, CSV upload, chat UI, generated-code toggle, and chart rendering.
- Local verification passes: backend `/health`, backend Python compile, frontend lint, and frontend production build.
- The app uses the internal `packages/langchain_daytona_data_analysis` package as its Daytona sandboxing layer.
- End-to-end CSV analysis still requires a running Daytona API plus valid `DAYTONA_API_KEY` and `LLM_GATEWAY_API_KEY` values in `backend/.env`.

## Setup

```bash
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe -r backend\requirements.txt
copy backend\.env.example backend\.env
```

Fill `backend/.env` with your Daytona and LLM Gateway keys. The default Daytona API URL is set for your local Daytona server:

```bash
DAYTONA_API_URL=http://localhost:3000/api
```

The backend installs `packages/langchain_daytona_data_analysis` in editable mode and uses it for sandbox creation, CSV upload, Python execution, and chart retrieval.

```bash
cd frontend
npm install
copy .env.example .env.local
```

## Run

```bash
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

```bash
cd frontend
npm run dev -- --port 3001
```

Open `http://localhost:3001`.

If port `8000` is already blocked locally, run the backend on `8001` and point the frontend at it:

```bash
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
```

```bash
cd frontend
$env:NEXT_PUBLIC_BACKEND_URL="http://localhost:8001"
npm run dev -- --port 3001
```

If another local service is already using `3001`, run the frontend on `3004` instead:

```bash
cd frontend
npm run dev -- --port 3004
```

Open `http://localhost:3004`.
