"use client"

import { useEffect, useRef, useState } from "react"
import { SendHorizontal } from "lucide-react"
import { analyze } from "@/lib/api"
import type { DatasetProfile } from "@/lib/dataset"
import MessageBubble, { type Message } from "./MessageBubble"
import SuggestedPrompts from "./SuggestedPrompts"
import TypingIndicator from "./TypingIndicator"

type Props = {
  sandboxId: string
  schema: string
  dataset: DatasetProfile
  seedPrompt?: string
  onSeedPromptUsed?: () => void
}

export default function ChatInterface({ sandboxId, schema, dataset, seedPrompt, onSeedPromptUsed }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Dataset loaded: **${dataset.filename}**\n\n${schema}\n\nAsk for summaries, outliers, ranked rows, correlations, or a chart.`,
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  useEffect(() => {
    if (!seedPrompt) return
    setInput(seedPrompt)
    onSeedPromptUsed?.()
    textareaRef.current?.focus()
  }, [onSeedPromptUsed, seedPrompt])

  const send = async (value = input) => {
    if (!value.trim() || loading) return
    const question = value.trim()
    setInput("")
    if (textareaRef.current) textareaRef.current.style.height = "auto"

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
    <div className="flex h-full flex-col bg-[rgb(var(--bg))]">
      <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-col gap-5">
          {messages.map((m, i) => (
            <MessageBubble key={i} msg={m} />
          ))}
          {loading && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-[rgb(var(--line))] bg-[rgba(var(--panel),0.95)] px-4 py-4 backdrop-blur lg:px-8">
        <div className="mx-auto max-w-5xl space-y-3">
          <SuggestedPrompts dataset={dataset} disabled={loading} onSelect={setInput} />
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              className="max-h-40 min-h-12 flex-1 resize-none border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] px-4 py-3 text-sm leading-relaxed text-[rgb(var(--text))] outline-none transition placeholder:text-[rgb(var(--muted))] focus:border-[rgb(var(--accent))]"
            placeholder="Ask about your data..."
            value={input}
              rows={1}
              onChange={(e) => setInput(e.target.value)}
              onInput={(event) => {
                const target = event.currentTarget
                target.style.height = "auto"
                target.style.height = `${Math.min(target.scrollHeight, 160)}px`
              }}
            onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  void send()
                }
            }}
            disabled={loading}
          />
          <button
            onClick={() => void send()}
            disabled={loading || !input.trim()}
              className="grid min-h-12 w-12 place-items-center bg-[rgb(var(--accent))] text-[rgb(var(--accent-ink))] transition hover:bg-[rgb(var(--accent-strong))] disabled:cursor-not-allowed disabled:opacity-45"
            title="Send question"
            type="button"
          >
            <SendHorizontal className="h-5 w-5" />
          </button>
          </div>
        </div>
      </div>
    </div>
  )
}

