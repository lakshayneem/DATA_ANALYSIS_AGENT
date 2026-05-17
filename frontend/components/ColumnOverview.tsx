import { Columns3 } from "lucide-react"
import { formatNumber, type ColumnProfile, type DatasetProfile } from "@/lib/dataset"

export default function ColumnOverview({ dataset }: { dataset: DatasetProfile }) {
  return (
    <section className="panel-block">
      <div className="panel-heading">
        <Columns3 className="h-4 w-4 text-[rgb(var(--accent))]" />
        <h2>Column Overview</h2>
      </div>

      <div className="space-y-2">
        {dataset.columns.map((column) => (
          <ColumnCard key={column.name} column={column} />
        ))}
      </div>
    </section>
  )
}

function ColumnCard({ column }: { column: ColumnProfile }) {
  return (
    <article className="border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] p-3 transition hover:border-[rgb(var(--line-strong))] hover:bg-[rgb(var(--panel-lift))]">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate text-sm font-semibold text-[rgb(var(--text))]" title={column.name}>
          {column.name}
        </h3>
        <span className="type-badge">{column.type}</span>
      </div>
      <p className="mt-2 font-mono text-[11px] leading-relaxed text-[rgb(var(--muted))]">{describeColumn(column)}</p>
      {column.histogram && (
        <div className="mt-3 flex h-7 items-end gap-1">
          {column.histogram.map((bucket, index) => {
            const max = Math.max(...(column.histogram || [1]), 1)
            return (
              <span
                key={index}
                className="w-full bg-[rgba(var(--accent),0.45)]"
                style={{ height: `${Math.max(10, (bucket / max) * 100)}%` }}
              />
            )
          })}
        </div>
      )}
    </article>
  )
}

function describeColumn(column: ColumnProfile) {
  if (column.type === "NUM") {
    return `min ${formatNumber(column.min)} / max ${formatNumber(column.max)} / mean ${formatNumber(column.mean)} / blanks ${formatNumber(column.nullCount)}`
  }
  if (column.type === "DATE") {
    return `${column.earliest || "-"} to ${column.latest || "-"} / blanks ${formatNumber(column.nullCount)}`
  }
  const top = column.topValues[0]?.value || "-"
  return `${formatNumber(column.uniqueCount)} unique / top "${top}" / blanks ${formatNumber(column.nullCount)}`
}
