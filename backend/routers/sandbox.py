from fastapi import APIRouter, File, HTTPException, UploadFile

from ..models import CreateSandboxResponse
from ..services.daytona_service import daytona_service

router = APIRouter(prefix="/sandbox", tags=["sandbox"])
sessions: dict[str, dict[str, str]] = {}


@router.post("", response_model=CreateSandboxResponse)
async def create_sandbox(file: UploadFile = File(...)) -> CreateSandboxResponse:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    csv_bytes = await file.read()
    if not csv_bytes:
        raise HTTPException(status_code=400, detail="CSV file is empty.")
    if len(csv_bytes) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max size is 50 MB.")

    try:
        sandbox_id, schema = await daytona_service.create_sandbox(csv_bytes, file.filename)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Could not create Daytona sandbox: {exc}") from exc

    sessions[sandbox_id] = {"schema": schema}
    return CreateSandboxResponse(sandbox_id=sandbox_id, schema_preview=schema)


@router.delete("/{sandbox_id}")
async def delete_sandbox(sandbox_id: str) -> dict[str, str]:
    try:
        await daytona_service.delete_sandbox(sandbox_id)
    finally:
        sessions.pop(sandbox_id, None)
    return {"deleted": sandbox_id}
