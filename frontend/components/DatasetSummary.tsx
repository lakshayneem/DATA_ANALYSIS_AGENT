import { Database, FileSpreadsheet, ScanLine } from "lucide-react"
import { formatNumber, type DatasetProfile } from "@/lib/dataset"

export default function DatasetSummary({ dataset }: { dataset: DatasetProfile }) {
  const sizeKb = dataset.size / 1024

  return (
    <section className="panel-block">
      <div className="panel-heading">
        <Database className="h-4 w-4 text-[rgb(var(--accent))]" />
        <h2>Dataset Snapshot</h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Metric label="Rows" value={formatNumber(dataset.rowCount)} />
        <Metric label="Columns" value={formatNumber(dataset.columnCount)} />
        <Metric label="Blanks" value={formatNumber(dataset.totalNulls)} />
        <Metric label="Size" value={`${formatNumber(sizeKb)} KB`} />
      </div>

      <div className="mt-4 border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] p-3">
        <div className="flex items-start gap-3">
          <ScanLine className="mt-0.5 h-4 w-4 shrink-0 text-[rgb(var(--accent))]" />
          <p className="text-sm leading-relaxed text-[rgb(var(--text))]">{dataset.character}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 truncate font-mono text-[11px] text-[rgb(var(--muted))]">
        <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{dataset.filename}</span>
      </div>
    </section>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] p-3">
      <p className="text-[11px] uppercase tracking-[0.14em] text-[rgb(var(--muted))]">{label}</p>
      <p className="mt-2 font-mono text-lg text-[rgb(var(--text))]">{value}</p>
    </div>
  )
}
