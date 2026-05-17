import { Sparkles } from "lucide-react"
import type { DatasetProfile } from "@/lib/dataset"

type Props = {
  dataset: DatasetProfile
  onSelect: (prompt: string) => void
  disabled?: boolean
}

export default function SuggestedPrompts({ dataset, onSelect, disabled }: Props) {
  const numeric = dataset.columns.find((column) => column.type === "NUM")?.name
  const date = dataset.columns.find((column) => column.type === "DATE")?.name
  const category = dataset.columns.find((column) => column.type === "TEXT")?.name

  const prompts = [
    "Summarize this dataset",
    "Find outliers",
    numeric && `What are the top 5 rows by ${numeric}?`,
    numeric && category && `Compare ${numeric} across ${category}`,
    numeric && date && `Show the trend of ${numeric} over ${date}`,
  ].filter(Boolean) as string[]

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <Sparkles className="h-4 w-4 shrink-0 text-[rgb(var(--accent))]" />
      {prompts.slice(0, 5).map((prompt) => (
        <button
          key={prompt}
          onClick={() => onSelect(prompt)}
          disabled={disabled}
          className="shrink-0 border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] px-3 py-2 text-xs text-[rgb(var(--text-soft))] transition hover:border-[rgb(var(--accent))] hover:text-[rgb(var(--accent))] disabled:opacity-45"
          type="button"
        >
          {prompt}
        </button>
      ))}
    </div>
  )
}
