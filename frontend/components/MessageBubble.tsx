"use client"

import { useState } from "react"
import { ChevronDown, ChevronRight, Code2 } from "lucide-react"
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
      <div className="flex justify-end">
        <div className="max-w-[78%] bg-leaf px-4 py-3 text-sm leading-relaxed text-white">
          {msg.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex max-w-[92%] flex-col gap-3">
      <div className="border border-ink/10 bg-white px-4 py-3 shadow-panel">
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">{msg.content}</pre>
      </div>

      {msg.chart_base64 && <ChartDisplay base64={msg.chart_base64} />}

      {msg.code && (
        <div className="text-xs">
          <button
            onClick={() => setShowCode((v) => !v)}
            className="inline-flex items-center gap-2 text-ink/55 transition hover:text-ink"
            title="Show or hide generated Python code"
            type="button"
          >
            {showCode ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            <Code2 className="h-4 w-4" />
            <span>{showCode ? "Hide code" : "Show code"}</span>
            {msg.attempts && msg.attempts > 1 ? (
              <span className="bg-clay/10 px-2 py-0.5 text-clay">fixed in {msg.attempts} attempts</span>
            ) : null}
          </button>

          {showCode && (
            <pre className="mt-2 max-h-[340px] overflow-auto bg-ink p-4 text-xs leading-relaxed text-mist">
              {msg.code}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}

