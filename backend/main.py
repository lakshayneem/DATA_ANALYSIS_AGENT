import os
import logging

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import analyze, sandbox

load_dotenv()
logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)


def _cors_origins() -> list[str]:
    raw = os.getenv("BACKEND_CORS_ORIGINS", "http://localhost:3001,http://127.0.0.1:3001")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app = FastAPI(title="Daytona Data Analyst", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sandbox.router)
app.include_router(analyze.router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
