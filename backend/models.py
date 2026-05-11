from pydantic import BaseModel


class CreateSandboxResponse(BaseModel):
    sandbox_id: str
    schema_preview: str


class AnalyzeRequest(BaseModel):
    question: str
    conversation_history: list[dict[str, str]] = []


class AnalyzeResponse(BaseModel):
    answer: str
    chart_base64: str | None
    code: str
    exit_code: int
    attempts: int

