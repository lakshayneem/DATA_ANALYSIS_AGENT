const BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

export type AnalyzeResult = {
  answer: string
  chart_base64: string | null
  code: string
  exit_code: number
  attempts: number
}

async function readError(res: Response): Promise<string> {
  const text = await res.text()
  try {
    const parsed = JSON.parse(text)
    return parsed.detail || text
  } catch {
    return text
  }
}

export async function uploadCSV(file: File): Promise<{ sandbox_id: string; schema_preview: string }> {
  const form = new FormData()
  form.append("file", file)

  const res = await fetch(`${BASE}/sandbox`, {
    method: "POST",
    body: form,
  })
  if (!res.ok) throw new Error(await readError(res))
  return res.json()
}

export async function analyze(
  sandboxId: string,
  question: string,
  history: { role: string; content: string }[],
): Promise<AnalyzeResult> {
  const res = await fetch(`${BASE}/analyze/${sandboxId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, conversation_history: history }),
  })
  if (!res.ok) throw new Error(await readError(res))
  return res.json()
}

export async function deleteSandbox(sandboxId: string): Promise<void> {
  await fetch(`${BASE}/sandbox/${sandboxId}`, { method: "DELETE" })
}

