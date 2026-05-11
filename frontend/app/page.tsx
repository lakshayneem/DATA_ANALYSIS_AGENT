"use client"

import { useState } from "react"
import { RefreshCcw } from "lucide-react"
import ChatInterface from "@/components/ChatInterface"
import CSVUpload from "@/components/CSVUpload"
import { deleteSandbox } from "@/lib/api"

type Session = {
  sandboxId: string
  schema: string
}

export default function Home() {
  const [session, setSession] = useState<Session | null>(null)

  const reset = async () => {
    if (session) await deleteSandbox(session.sandboxId)
    setSession(null)
  }

  return (
    <main className="flex h-screen flex-col bg-mist">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <h1 className="text-lg font-semibold text-ink">AI Data Analyst</h1>
            <p className="text-xs text-ink/50">Daytona sandboxes plus LLM Gateway</p>
          </div>
          {session && (
            <button
              onClick={() => void reset()}
              className="inline-flex min-h-9 items-center gap-2 border border-ink/15 px-3 text-sm text-ink/70 transition hover:border-leaf hover:text-leaf"
              title="Upload a new CSV"
              type="button"
            >
              <RefreshCcw className="h-4 w-4" />
              <span>New CSV</span>
            </button>
          )}
        </div>
      </header>

      <section className="min-h-0 flex-1 overflow-hidden">
        {!session ? (
          <div className="flex h-full items-center justify-center p-5">
            <div className="w-full max-w-2xl">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold text-ink">Upload data to start</h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/60">
                  The backend profiles your CSV in a Daytona sandbox, then uses generated Python to answer each question with real computation.
                </p>
              </div>
              <CSVUpload onReady={(sandboxId, schema) => setSession({ sandboxId, schema })} />
            </div>
          </div>
        ) : (
          <ChatInterface sandboxId={session.sandboxId} schema={session.schema} />
        )}
      </section>
    </main>
  )
}

