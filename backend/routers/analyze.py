from fastapi import APIRouter, HTTPException

from ..models import AnalyzeRequest, AnalyzeResponse
from ..services.analysis_service import analyze
from ..services.daytona_service import SandboxNotFoundError
from ..services.session_store import get_schema, has_session

router = APIRouter(prefix="/analyze", tags=["analyze"])


@router.post("/{sandbox_id}", response_model=AnalyzeResponse)
async def analyze_endpoint(sandbox_id: str, body: AnalyzeRequest) -> AnalyzeResponse:
    if not has_session(sandbox_id):
        raise HTTPException(
            status_code=404,
            detail="Sandbox not found or expired. Please re-upload your CSV.",
        )

    schema = get_schema(sandbox_id) or ""

    try:
        result = await analyze(
            sandbox_id=sandbox_id,
            question=body.question,
            schema=schema,
            history=body.conversation_history,
        )
    except SandboxNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Analysis failed: {exc}") from exc

    return AnalyzeResponse(**result)
