from fastapi import APIRouter, HTTPException

from ..models import AnalyzeRequest, AnalyzeResponse
from ..services.analysis_service import analyze
from .sandbox import sessions

router = APIRouter(prefix="/analyze", tags=["analyze"])


@router.post("/{sandbox_id}", response_model=AnalyzeResponse)
async def analyze_endpoint(sandbox_id: str, body: AnalyzeRequest) -> AnalyzeResponse:
    if sandbox_id not in sessions:
        raise HTTPException(
            status_code=404,
            detail="Sandbox not found or expired. Please re-upload your CSV.",
        )

    try:
        result = await analyze(
            sandbox_id=sandbox_id,
            question=body.question,
            schema=sessions[sandbox_id]["schema"],
            history=body.conversation_history,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Analysis failed: {exc}") from exc

    return AnalyzeResponse(**result)

