"use client"

import { useEffect, useRef, useState } from "react"
import { SendHorizontal } from "lucide-react"
import { analyze } from "@/lib/api"
import MessageBubble, { type Message } from "./MessageBubble"

type Props = {
  sandboxId: string
  schema: string
}

export default function ChatInterface({ sandboxId, schema }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Sandbox ready.\n\n${schema}\n\nAsk anything about this CSV.`,
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  const send = async () => {
    if (!input.trim() || loading) return
    const question = input.trim()
    setInput("")

    const userMsg: Message = { role: "user", content: question }
    const history = messages
      .filter((m) => m.role === "user" || (m.role === "assistant" && !m.code))
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    try {
      const result = await analyze(sandboxId, question, history)
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer || "The code completed without textual output.",
          chart_base64: result.chart_base64,
          code: result.code,
          attempts: result.attempts,
        },
      ])
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error: ${e instanceof Error ? e.message : "Analysis failed"}`,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto flex max-w-5xl flex-col gap-4">
          {messages.map((m, i) => (
            <MessageBubble key={i} msg={m} />
          ))}
          {loading && (
            <div className="flex items-center gap-2 pl-2 text-sm text-ink/55">
              <span className="h-2 w-2 animate-bounce bg-ink/35 [animation-delay:0ms]" />
              <span className="h-2 w-2 animate-bounce bg-ink/35 [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-bounce bg-ink/35 [animation-delay:300ms]" />
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-ink/10 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-5xl gap-2">
          <input
            className="min-h-11 flex-1 border border-ink/15 px-4 text-sm outline-none transition focus:border-leaf"
            placeholder="Ask about your data..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void send()
            }}
            disabled={loading}
          />
          <button
            onClick={() => void send()}
            disabled={loading || !input.trim()}
            className="grid min-h-11 w-12 place-items-center bg-leaf text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:opacity-45"
            title="Send question"
            type="button"
          >
            <SendHorizontal className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

