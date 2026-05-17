"use client"

import { useState } from "react"
import AnalystWorkspace from "@/components/AnalystWorkspace"
import CSVUpload from "@/components/CSVUpload"
import { deleteSandbox } from "@/lib/api"
import type { DatasetProfile } from "@/lib/dataset"

type Session = {
  sandboxId: string
  schema: string
  dataset: DatasetProfile
}

export default function Home() {
  const [session, setSession] = useState<Session | null>(null)

  const reset = async () => {
    if (session) await deleteSandbox(session.sandboxId)
    setSession(null)
  }

  return (
    <main className="h-screen bg-[rgb(var(--bg))] text-[rgb(var(--text))]">
      {!session ? (
        <section className="relative grid h-full place-items-center overflow-hidden p-5">
          <div className="data-grid-bg absolute inset-0" />
          <div className="relative z-10 w-full max-w-3xl animate-panel-in">
            <div className="mb-7">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-[rgb(var(--accent))]">
                CSV Analyst Workspace
              </p>
              <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-[rgb(var(--text))] md:text-5xl">
                Drop in data. Start a real analysis stream.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[rgb(var(--muted))]">
                Upload a CSV to create a Daytona-backed session with structured context, previews, column profiles, and
                chart-ready prompts beside the conversation.
              </p>
            </div>
            <CSVUpload onReady={(sandboxId, schema, dataset) => setSession({ sandboxId, schema, dataset })} />
          </div>
        </section>
      ) : (
        <AnalystWorkspace
          sandboxId={session.sandboxId}
          schema={session.schema}
          dataset={session.dataset}
          onReset={() => void reset()}
        />
      )}
    </main>
  )
}
