import asyncio

from .daytona_service import SandboxNotFoundError, daytona_service
from .llm_service import fix_code, generate_code

_MAX_OUTPUT_CHARS = 4_000


async def analyze(
    sandbox_id: str,
    question: str,
    schema: str,
    history: list[dict[str, str]],
    max_retries: int = 3,
) -> dict:
    code = await asyncio.to_thread(generate_code, question, schema, history)

    output = ""
    exit_code = 1

    for attempt in range(1, max_retries + 1):
        try:
            output, exit_code = await daytona_service.run_code(sandbox_id, code)
        except SandboxNotFoundError:
            raise
        except Exception as exc:
            output = str(exc)
            exit_code = 1

        if exit_code == 0:
            chart = await daytona_service.pull_chart(sandbox_id)
            return {
                "answer": output,
                "chart_base64": chart,
                "code": code,
                "exit_code": exit_code,
                "attempts": attempt,
            }

        if attempt < max_retries:
            truncated = output[:_MAX_OUTPUT_CHARS]
            code = await asyncio.to_thread(fix_code, code, truncated, question)

    return {
        "answer": f"Could not compute after {max_retries} attempts.\n\nLast error:\n{output[:_MAX_OUTPUT_CHARS]}",
        "chart_base64": None,
        "code": code,
        "exit_code": exit_code,
        "attempts": max_retries,
    }
