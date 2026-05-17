from fastapi import APIRouter, File, HTTPException, UploadFile

from ..models import CreateSandboxResponse
from ..services.daytona_service import daytona_service
from ..services.session_store import remove_session, set_session

router = APIRouter(prefix="/sandbox", tags=["sandbox"])

_MAX_FILE_BYTES = 50 * 1024 * 1024  # 50 MB


@router.post("", response_model=CreateSandboxResponse)
async def create_sandbox(file: UploadFile = File(...)) -> CreateSandboxResponse:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    # Validate size via Content-Length before buffering when possible
    if file.size is not None and file.size > _MAX_FILE_BYTES:
        raise HTTPException(status_code=400, detail="File too large. Max size is 50 MB.")

    csv_bytes = await file.read()

    if not csv_bytes:
        raise HTTPException(status_code=400, detail="CSV file is empty.")
    if len(csv_bytes) > _MAX_FILE_BYTES:
        raise HTTPException(status_code=400, detail="File too large. Max size is 50 MB.")

    try:
        sandbox_id, schema = await daytona_service.create_sandbox(csv_bytes, file.filename)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Could not create sandbox: {exc}") from exc

    set_session(sandbox_id, schema)
    return CreateSandboxResponse(sandbox_id=sandbox_id, schema_preview=schema)


@router.delete("/{sandbox_id}")
async def delete_sandbox(sandbox_id: str) -> dict[str, str]:
    try:
        await daytona_service.delete_sandbox(sandbox_id)
    finally:
        remove_session(sandbox_id)
    return {"deleted": sandbox_id}
