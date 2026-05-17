"use client"

import { useState } from "react"
import ChatInterface from "@/components/ChatInterface"
import ColumnOverview from "@/components/ColumnOverview"
import DataPreview from "@/components/DataPreview"
import DatasetSummary from "@/components/DatasetSummary"
import QuickChart from "@/components/QuickChart"
import QuickInsightPanel from "@/components/QuickInsightPanel"
import TopBar from "@/components/TopBar"
import type { DatasetProfile } from "@/lib/dataset"

type Props = {
  sandboxId: string
  schema: string
  dataset: DatasetProfile
  onReset: () => void
}

export default function AnalystWorkspace({ sandboxId, schema, dataset, onReset }: Props) {
  const [seedPrompt, setSeedPrompt] = useState("")

  return (
    <div className="flex h-screen flex-col bg-[rgb(var(--bg))] text-[rgb(var(--text))]">
      <TopBar dataset={dataset} onReset={onReset} />

      <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_430px]">
        <main className="min-h-0 border-r border-[rgb(var(--line))]">
          <ChatInterface
            sandboxId={sandboxId}
            schema={schema}
            dataset={dataset}
            seedPrompt={seedPrompt}
            onSeedPromptUsed={() => setSeedPrompt("")}
          />
        </main>

        <aside className="min-h-0 overflow-y-auto bg-[rgb(var(--rail))] p-4">
          <div className="space-y-4">
            <DatasetSummary dataset={dataset} />
            <QuickInsightPanel dataset={dataset} />
            <ColumnOverview dataset={dataset} />
            <QuickChart dataset={dataset} onAskForChart={setSeedPrompt} />
            <DataPreview dataset={dataset} />
          </div>
        </aside>
      </div>
    </div>
  )
}
