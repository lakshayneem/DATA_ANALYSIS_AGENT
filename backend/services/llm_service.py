import ast
import os
import re
from functools import lru_cache

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

MODEL = os.getenv("LLM_MODEL", "qwen/qwen3-32b")

SYSTEM_PROMPT = """You are a data analyst writing Python code using pandas and matplotlib.

Rules:
- The CSV is available at /home/daytona/data.csv. ALWAYS read it with: df = pd.read_csv('/home/daytona/data.csv')
- Import pandas as pd, matplotlib.pyplot as plt, seaborn as sns, and warnings at the top.
- Suppress noisy FutureWarning/UserWarning output before analysis.
- Use matplotlib's Agg backend implicitly; do not open windows or interactive displays.
- For charts: save to /home/daytona/chart.png using plt.savefig('/home/daytona/chart.png', bbox_inches='tight', dpi=150), then plt.close().
- NEVER use plt.show().
- Print the final answer clearly with print() as a concise natural-language explanation.
- Do not end code with a bare pandas DataFrame/Series/expression. If showing a table, print a short labeled table with .to_string().
- If using seaborn barplot with a palette, set hue to the categorical axis and legend=False to avoid warnings.
- For descriptive questions like "what does this data represent?", still write Python code that inspects df columns, shape, dtypes, sample values, and prints a concise natural-language answer.
- Keep code concise, deterministic, and correct.
- Return ONLY raw Python code, no explanation, no markdown fences.
"""


@lru_cache(maxsize=1)
def _client() -> OpenAI:
    api_key = os.environ.get("LLM_GATEWAY_API_KEY")
    if not api_key:
        raise RuntimeError("LLM_GATEWAY_API_KEY is not set.")
    return OpenAI(
        api_key=api_key,
        base_url=os.getenv("LLM_GATEWAY_BASE_URL", "https://imllm.intermesh.net/v1"),
    )


def _strip_code_fences(text: str) -> str:
    text = text.strip()
    match = re.search(r"```(?:python)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    return match.group(1).strip() if match else text


def _is_valid_python(code: str) -> bool:
    if not code:
        return False
    try:
        ast.parse(code)
    except SyntaxError:
        return False
    return True


def _fallback_summary_code(question: str) -> str:
    safe_question = repr(question)
    return f"""import pandas as pd
import warnings
warnings.filterwarnings('ignore')
df = pd.read_csv('/home/daytona/data.csv')
print("Question: " + {safe_question})
print()
print("Shape: " + str(df.shape[0]) + " rows x " + str(df.shape[1]) + " columns")
print("Columns: " + ", ".join(map(str, df.columns.tolist())))
print()
print(df.head(5).to_string(index=False))
"""


def _prepare_generated_code(content: str, question: str) -> str:
    code = _strip_code_fences(content)
    if _is_valid_python(code):
        return code
    return _fallback_summary_code(question)


def generate_code(question: str, schema: str, history: list[dict[str, str]]) -> str:
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        *history,
        {
            "role": "user",
            "content": f"CSV schema and preview:\n{schema}\n\nQuestion: {question}",
        },
    ]
    response = _client().chat.completions.create(
        model=MODEL,
        max_tokens=1400,
        temperature=0,
        messages=messages,
    )
    content = response.choices[0].message.content or ""
    return _prepare_generated_code(content, question)


def fix_code(original_code: str, error: str, question: str) -> str:
    response = _client().chat.completions.create(
        model=MODEL,
        max_tokens=1400,
        temperature=0,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": (
                    f"This code failed:\n```python\n{original_code}\n```\n\n"
                    f"Sandbox output / traceback:\n{error}\n\n"
                    f"Original question: {question}\n\n"
                    "Fix the code. Return ONLY the corrected Python code."
                ),
            },
        ],
    )
    content = response.choices[0].message.content or ""
    return _prepare_generated_code(content, question)
