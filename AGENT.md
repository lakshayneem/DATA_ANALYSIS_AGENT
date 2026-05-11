# AI Data Analyst Agent

## Overview

The AI Data Analyst Agent is a full-stack CSV analysis application. It lets a user upload a CSV file, ask natural-language questions about the data, and receive answers computed by Python code running inside a Daytona sandbox.

This is not a generic autonomous agent yet. It is a focused data-analysis pipeline:

1. The frontend uploads a CSV file.
2. The FastAPI backend creates a Daytona sandbox.
3. The CSV is uploaded into the sandbox as `/home/daytona/data.csv`.
4. The backend profiles the dataset and returns a schema preview.
5. The user asks a question in chat.
6. The LLM generates Python code using pandas, matplotlib, and seaborn.
7. Daytona executes the code in the sandbox.
8. The backend returns the printed answer, generated chart, generated code, exit code, and retry count.

## Main Capabilities

- Upload and profile CSV files.
- Ask natural-language questions about the uploaded data.
- Run real Python analysis code in an isolated Daytona sandbox.
- Use pandas for filtering, grouping, aggregation, sorting, and statistical summaries.
- Generate matplotlib/seaborn charts.
- Return chart images to the frontend as base64 PNG data.
- Show the generated Python code for transparency.
- Retry failed generated code up to 3 times using the LLM error-fixing flow.
- Delete the active sandbox when the user starts over with a new CSV.

## Example Questions

- What is the shape of this dataset?
- Which columns have missing values?
- What are the top 10 products by revenue?
- Show sales by month as a line chart.
- Which category has the highest average order value?
- Find outliers in the price column.
- Compare conversion rate by region.
- Summarize the numerical columns.

## Architecture

### Frontend

The frontend is a Next.js app.

Important files:

- `frontend/app/page.tsx`: Main app screen and session state.
- `frontend/components/CSVUpload.tsx`: CSV upload UI.
- `frontend/components/ChatInterface.tsx`: Chat workflow for asking questions.
- `frontend/components/MessageBubble.tsx`: Displays answers, charts, and generated code.
- `frontend/components/ChartDisplay.tsx`: Renders generated chart images.
- `frontend/lib/api.ts`: Calls backend APIs.

### Backend

The backend is a FastAPI app.

Important files:

- `backend/main.py`: App setup, CORS, routes, and health check.
- `backend/models.py`: Request and response models.
- `backend/routers/sandbox.py`: CSV upload, sandbox creation, and sandbox deletion.
- `backend/routers/analyze.py`: Question-answer endpoint.
- `backend/services/daytona_service.py`: Daytona sandbox lifecycle, CSV upload, code execution, and chart retrieval.
- `backend/services/analysis_service.py`: Analysis retry loop.
- `backend/services/llm_service.py`: LLM code generation and code repair.

### Sandbox Layer

The backend uses the internal package:

```text
packages/langchain_daytona_data_analysis
```

That package provides `DaytonaDataAnalysisTool`, which wraps Daytona operations:

- Create sandbox.
- Upload files.
- Run Python code.
- Download files.
- Delete sandbox.

In this project, the package is used as a sandbox execution layer rather than as a full LangChain agent.

## API Endpoints

### Health

```http
GET /health
```

Returns:

```json
{
  "status": "ok"
}
```

### Create Sandbox

```http
POST /sandbox
```

Accepts a CSV file as multipart form data.

Returns:

```json
{
  "sandbox_id": "sandbox-id",
  "schema_preview": "profile output"
}
```

Validation:

- Only `.csv` files are accepted.
- Empty files are rejected.
- Files larger than 50 MB are rejected.

### Analyze Data

```http
POST /analyze/{sandbox_id}
```

Body:

```json
{
  "question": "Show sales by month",
  "conversation_history": []
}
```

Returns:

```json
{
  "answer": "printed Python output",
  "chart_base64": "base64-png-or-null",
  "code": "generated Python code",
  "exit_code": 0,
  "attempts": 1
}
```

### Delete Sandbox

```http
DELETE /sandbox/{sandbox_id}
```

Deletes the Daytona sandbox managed by the backend process.

## Runtime Requirements

The backend requires:

- Python 3.13 virtual environment.
- Daytona API running and reachable.
- Valid `DAYTONA_API_KEY`.
- Valid `LLM_GATEWAY_API_KEY`.
- The internal `packages/langchain_daytona_data_analysis` package installed in editable mode.

Environment variables live in:

```text
backend/.env
```

Expected values:

```env
DAYTONA_API_KEY=your_daytona_api_key
DAYTONA_API_URL=http://localhost:3000/api
LLM_GATEWAY_API_KEY=sk-xxx
LLM_GATEWAY_BASE_URL=https://imllm.intermesh.net/v1
LLM_MODEL=qwen/qwen3-32b
BACKEND_CORS_ORIGINS=http://localhost:3001,http://127.0.0.1:3001,http://localhost:3004,http://127.0.0.1:3004
```

## How Analysis Works

When a user asks a question, the backend sends the LLM:

- A system prompt that instructs it to write raw Python code.
- The CSV schema and preview generated during upload.
- The user's question.
- Relevant conversation history.

The LLM must return only Python code. The backend then runs that code inside the Daytona sandbox.

The generated code is expected to:

- Read the CSV with `pd.read_csv('/home/daytona/data.csv')`.
- Print the final answer.
- Save charts to `/home/daytona/chart.png`.
- Avoid interactive display calls like `plt.show()`.

If execution fails, the backend sends the failed code, traceback/output, and original question back to the LLM and asks for corrected code. This can happen up to 3 total attempts.

## Current Limitations

- Supports CSV files only.
- Supports one uploaded file per session.
- Session state is stored in backend memory only.
- Sessions are lost if the backend restarts.
- No authentication or user management.
- No persistent analysis history.
- No streaming responses.
- No explicit code sandbox policy beyond Daytona isolation.
- LLM gateway failures or budget limits can block analysis.
- Chart display depends on generated code saving `/home/daytona/chart.png`.
- Sensitive data included in the schema preview or user questions may be sent to the configured LLM gateway.

## Good Next Improvements

- Add persistent session storage.
- Add multi-file analysis.
- Add Excel and JSON upload support.
- Add better chart detection and multiple chart support.
- Add code safety checks before execution.
- Add dataset metadata caching.
- Add export options for answers, charts, and generated notebooks.
- Add streaming status updates while sandbox code runs.
- Add a true LangChain agent loop if tool-planning becomes necessary.
