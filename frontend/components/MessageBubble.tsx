"use client"

import { useState } from "react"
import { ChevronDown, ChevronRight, Code2 } from "lucide-react"
import AnswerRenderer from "./AnswerRenderer"
import ChartDisplay from "./ChartDisplay"

export type Message = {
  role: "user" | "assistant"
  content: string
  chart_base64?: string | null
  code?: string
  attempts?: number
}

export default function MessageBubble({ msg }: { msg: Message }) {
  const [showCode, setShowCode] = useState(false)

  if (msg.role === "user") {
    return (
      <div className="flex animate-message-in justify-end">
        <div className="max-w-[78%] bg-[rgb(var(--accent))] px-4 py-3 text-sm leading-relaxed text-[rgb(var(--accent-ink))]">
          {msg.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex max-w-[94%] animate-message-in flex-col gap-3">
      <div className="border border-[rgb(var(--line))] bg-[rgb(var(--panel))] px-4 py-4 shadow-[var(--shadow-panel)]">
        <AnswerRenderer content={msg.content} />
      </div>

      {msg.chart_base64 && <ChartDisplay base64={msg.chart_base64} />}

      {msg.code && (
        <div className="text-xs">
          <button
            onClick={() => setShowCode((v) => !v)}
            className="inline-flex items-center gap-2 text-[rgb(var(--muted))] transition hover:text-[rgb(var(--text))]"
            title="Show or hide generated Python code"
            type="button"
          >
            {showCode ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            <Code2 className="h-4 w-4" />
            <span>{showCode ? "Hide code" : "Show code"}</span>
            {msg.attempts && msg.attempts > 1 ? (
              <span className="bg-[rgba(var(--danger),0.12)] px-2 py-0.5 text-[rgb(var(--danger))]">fixed in {msg.attempts} attempts</span>
            ) : null}
          </button>

          {showCode && (
            <pre className="mt-2 max-h-[340px] overflow-auto border border-[rgb(var(--line))] bg-[rgb(var(--code-bg))] p-4 font-mono text-xs leading-relaxed text-[rgb(var(--code-text))]">
              {msg.code}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}

