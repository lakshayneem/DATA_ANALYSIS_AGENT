import asyncio
import os
from io import BytesIO
from pathlib import Path

from daytona import CreateSandboxFromSnapshotParams
from dotenv import load_dotenv
from langchain_daytona_data_analysis.tools import DaytonaDataAnalysisTool

_ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(_ENV_FILE, override=True)


def _require_env(key: str) -> str:
    value = os.environ.get(key)
    if not value:
        raise RuntimeError(f"{key} is not set. Check backend/.env.")
    return value


def _daytona_api_url() -> str:
    return os.environ.get("DAYTONA_API_URL", "http://localhost:3000/api")


class DaytonaService:
    """Owns the app's long-running Daytona analysis sandboxes."""

    def __init__(self) -> None:
        self._tools: dict[str, DaytonaDataAnalysisTool] = {}
        self._lock = asyncio.Lock()

    def _new_tool(self) -> DaytonaDataAnalysisTool:
        return DaytonaDataAnalysisTool(
            daytona_api_key=_require_env("DAYTONA_API_KEY"),
            daytona_api_url=_daytona_api_url(),
            create_params=CreateSandboxFromSnapshotParams(
                language="python",
                auto_stop_interval=30,
                env_vars={"MPLBACKEND": "Agg", "LC_ALL": "C", "LANG": "C"},
                labels={"app": "data-analysis-agent"},
            ),
        )

    async def create_sandbox(self, csv_bytes: bytes, filename: str) -> tuple[str, str]:
        tool = await asyncio.to_thread(self._new_tool)

        try:
            await asyncio.to_thread(
                tool.install_python_packages,
                ["pandas", "matplotlib", "seaborn"],
            )

            csv_file = BytesIO(csv_bytes)
            csv_file.name = "data.csv"
            await asyncio.to_thread(
                tool.upload_file,
                csv_file,
                f"Uploaded source CSV: {filename}",
            )

            result = await asyncio.to_thread(
                tool.run_python_code,
                _profile_code(filename),
                60,
            )
            if result.exit_code:
                raise RuntimeError(result.result)

            async with self._lock:
                self._tools[tool.sandbox_id] = tool

            stdout = result.artifacts.stdout if result.artifacts else result.result
            return tool.sandbox_id, stdout
        except Exception:
            await asyncio.to_thread(tool.close)
            raise

    async def run_code(self, sandbox_id: str, code: str) -> tuple[str, int]:
        tool = self._get_tool(sandbox_id)
        result = await asyncio.to_thread(tool.run_python_code, code, 90)
        stdout = result.artifacts.stdout if result.artifacts else result.result
        return stdout or result.result, result.exit_code or 0

    async def pull_chart(self, sandbox_id: str) -> str | None:
        tool = self._get_tool(sandbox_id)
        try:
            chart = await asyncio.to_thread(tool.download_file, "/home/daytona/chart.png")
        except Exception:
            return None

        await asyncio.to_thread(
            tool.get_sandbox().process.exec,
            "rm -f /home/daytona/chart.png",
            timeout=10,
        )
        import base64

        return base64.b64encode(chart).decode("ascii")

    async def delete_sandbox(self, sandbox_id: str) -> None:
        async with self._lock:
            tool = self._tools.pop(sandbox_id, None)
        if tool is not None:
            await asyncio.to_thread(tool.close)

    def _get_tool(self, sandbox_id: str) -> DaytonaDataAnalysisTool:
        tool = self._tools.get(sandbox_id)
        if tool is None:
            raise RuntimeError("Sandbox is not managed by this backend process.")
        return tool


def _profile_code(filename: str) -> str:
    safe_filename = repr(filename)
    return f"""
import pandas as pd
import warnings
warnings.filterwarnings('ignore')

df = pd.read_csv('/home/daytona/data.csv')
print("File: " + {safe_filename})
print(f"Shape: {{df.shape[0]}} rows x {{df.shape[1]}} columns")
print("\\nColumn types:")
print(df.dtypes.to_string())
print("\\nFirst 5 rows:")
print(df.head(5).to_string())
print("\\nMissing values:")
print(df.isna().sum().to_string())
numeric = df.select_dtypes(include='number')
if not numeric.empty:
    print("\\nNumerical summary:")
    print(numeric.describe().to_string())
"""


daytona_service = DaytonaService()
