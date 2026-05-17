import asyncio
import base64
import logging
import os
import time
from pathlib import Path

from daytona import CreateSandboxFromSnapshotParams, Daytona, DaytonaConfig
from dotenv import load_dotenv

_ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(_ENV_FILE, override=True)

logger = logging.getLogger(__name__)

TIMEOUT_INSTALL = int(os.environ.get("DAYTONA_TIMEOUT_INSTALL", "120"))
TIMEOUT_PROFILE = int(os.environ.get("DAYTONA_TIMEOUT_PROFILE", "60"))
TIMEOUT_RUN = int(os.environ.get("DAYTONA_TIMEOUT_RUN", "90"))


def _require_env(key: str) -> str:
    value = os.environ.get(key)
    if not value:
        raise RuntimeError(f"{key} is not set. Check backend/.env.")
    return value


def _make_daytona() -> Daytona:
    return Daytona(DaytonaConfig(
        api_key=_require_env("DAYTONA_API_KEY"),
        api_url=os.environ.get("DAYTONA_API_URL", "http://localhost:3000"),
    ))


def _create_params() -> CreateSandboxFromSnapshotParams:
    snapshot = os.environ.get("SNAPSHOT_NAME", "")
    env_vars: dict[str, str] = {"MPLBACKEND": "Agg", "LC_ALL": "C", "LANG": "C"}
    if snapshot:
        return CreateSandboxFromSnapshotParams(
            snapshot=snapshot,
            auto_stop_interval=30,
            env_vars=env_vars,
            labels={"app": "data-analysis-agent"},
        )
    return CreateSandboxFromSnapshotParams(
        language="python",
        auto_stop_interval=30,
        env_vars=env_vars,
        labels={"app": "data-analysis-agent"},
    )


class SandboxNotFoundError(RuntimeError):
    pass


class DaytonaService:
    """Owns the app's active Daytona sandboxes."""

    def __init__(self) -> None:
        self._sandboxes: dict[str, object] = {}
        self._lock = asyncio.Lock()

    def _new_sandbox(self):
        logger.info("daytona.create.start")
        sandbox = _make_daytona().create(_create_params())
        logger.info("daytona.create.ok sandbox_id=%s", sandbox.id)
        return sandbox

    async def create_sandbox(self, csv_bytes: bytes, filename: str) -> tuple[str, str]:
        started = time.perf_counter()
        logger.info("daytona.session.create.begin filename=%s bytes=%d", filename, len(csv_bytes))
        sandbox = await asyncio.to_thread(self._new_sandbox)

        try:
            if not os.environ.get("SNAPSHOT_NAME"):
                # No pre-built snapshot with packages — install at runtime
                logger.info("daytona.pip.install.begin sandbox_id=%s", sandbox.id)
                r = await asyncio.to_thread(
                    sandbox.process.exec,
                    "pip install pandas matplotlib seaborn --quiet",
                    timeout=TIMEOUT_INSTALL,
                )
                if getattr(r, "exit_code", 0):
                    raise RuntimeError(f"pip install failed: {r.result}")
                logger.info("daytona.pip.install.ok sandbox_id=%s", sandbox.id)

            # Upload CSV
            logger.info("daytona.file.upload.begin sandbox_id=%s path=/home/daytona/data.csv", sandbox.id)
            await asyncio.to_thread(
                sandbox.fs.upload_file, csv_bytes, "/home/daytona/data.csv"
            )
            logger.info("daytona.file.upload.ok sandbox_id=%s", sandbox.id)

            # Profile the dataset
            await asyncio.to_thread(
                sandbox.fs.upload_file,
                _profile_code(filename).encode(),
                "/home/daytona/_profile.py",
            )
            logger.info("daytona.profile.begin sandbox_id=%s", sandbox.id)
            r = await asyncio.to_thread(
                sandbox.process.exec,
                "python /home/daytona/_profile.py",
                timeout=TIMEOUT_PROFILE,
            )
            if getattr(r, "exit_code", 0):
                raise RuntimeError(f"Profile failed: {r.result}")

            stdout = r.result or ""
            logger.info(
                "daytona.session.create.ok sandbox_id=%s duration_ms=%d",
                sandbox.id,
                _elapsed_ms(started),
            )
            async with self._lock:
                self._sandboxes[sandbox.id] = sandbox
            return sandbox.id, stdout

        except Exception:
            logger.exception("daytona.session.create.failed sandbox_id=%s", sandbox.id)
            try:
                await asyncio.to_thread(sandbox.delete)
            except Exception:
                pass
            raise

    async def run_code(self, sandbox_id: str, code: str) -> tuple[str, int]:
        sandbox = self._get_sandbox(sandbox_id)
        started = time.perf_counter()
        logger.info("daytona.code.run.begin sandbox_id=%s code_chars=%d", sandbox_id, len(code))
        await asyncio.to_thread(
            sandbox.fs.upload_file, code.encode(), "/home/daytona/main.py"
        )
        r = await asyncio.to_thread(
            sandbox.process.exec, "python /home/daytona/main.py", timeout=TIMEOUT_RUN
        )
        output = r.result or ""
        exit_code = r.exit_code if r.exit_code is not None else 0
        logger.info(
            "daytona.code.run.done sandbox_id=%s exit_code=%d duration_ms=%d",
            sandbox_id, exit_code, _elapsed_ms(started),
        )
        return output, exit_code

    async def pull_chart(self, sandbox_id: str) -> str | None:
        sandbox = self._get_sandbox(sandbox_id)
        try:
            chart_bytes = await asyncio.to_thread(
                sandbox.fs.download_file, "/home/daytona/chart.png"
            )
        except Exception:
            return None

        try:
            await asyncio.to_thread(
                sandbox.process.exec, "rm -f /home/daytona/chart.png", timeout=10
            )
        except Exception:
            logger.debug("daytona.chart.rm.failed sandbox_id=%s", sandbox_id)

        return base64.b64encode(chart_bytes).decode("ascii")

    async def delete_sandbox(self, sandbox_id: str) -> None:
        async with self._lock:
            sandbox = self._sandboxes.pop(sandbox_id, None)
        if sandbox is None:
            logger.info("daytona.delete.skip sandbox_id=%s reason=not_managed", sandbox_id)
            return
        logger.info("daytona.delete.begin sandbox_id=%s", sandbox_id)
        try:
            await asyncio.to_thread(sandbox.delete)
            logger.info("daytona.delete.ok sandbox_id=%s", sandbox_id)
        except Exception:
            logger.exception("daytona.delete.failed sandbox_id=%s", sandbox_id)

    def _get_sandbox(self, sandbox_id: str):
        sandbox = self._sandboxes.get(sandbox_id)
        if sandbox is None:
            raise SandboxNotFoundError(f"Sandbox {sandbox_id!r} not found. Re-upload your CSV.")
        return sandbox


def _elapsed_ms(started: float) -> int:
    return round((time.perf_counter() - started) * 1000)


def _profile_code(filename: str) -> str:
    safe_filename = repr(filename)
    return f"""import pandas as pd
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
