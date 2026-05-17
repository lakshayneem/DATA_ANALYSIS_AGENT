import { Lightbulb } from "lucide-react"
import type { DatasetProfile } from "@/lib/dataset"

export default function QuickInsightPanel({ dataset }: { dataset: DatasetProfile }) {
  return (
    <section className="panel-block">
      <div className="panel-heading">
        <Lightbulb className="h-4 w-4 text-[rgb(var(--accent))]" />
        <h2>Analytical Highlights</h2>
      </div>

      <div className="space-y-2">
        {dataset.highlights.map((highlight, index) => (
          <div
            key={highlight}
            className="flex gap-3 border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] p-3 text-sm leading-relaxed text-[rgb(var(--text))]"
          >
            <span className="font-mono text-[11px] text-[rgb(var(--accent))]">{String(index + 1).padStart(2, "0")}</span>
            <p>{highlight}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
