"use client"

import { useMemo, useState } from "react"
import { BarChart3, LineChart, ScatterChart, Wand2 } from "lucide-react"
import type { DatasetProfile } from "@/lib/dataset"

type ChartType = "bar" | "line" | "scatter"

type Props = {
  dataset: DatasetProfile
  onAskForChart: (prompt: string) => void
}

function asNumber(value: string) {
  const parsed = Number(value.replace(/[$₹€£,%\s]/g, "").replace(/,/g, ""))
  return Number.isFinite(parsed) ? parsed : null
}

export default function QuickChart({ dataset, onAskForChart }: Props) {
  const numericColumns = dataset.columns.filter((column) => column.type === "NUM")
  const [xColumn, setXColumn] = useState(dataset.headers[0] || "")
  const [yColumn, setYColumn] = useState(numericColumns[0]?.name || dataset.headers[0] || "")
  const [chartType, setChartType] = useState<ChartType>("bar")

  const chartRows = useMemo(() => {
    const xIndex = dataset.headers.indexOf(xColumn)
    const yIndex = dataset.headers.indexOf(yColumn)
    if (xIndex < 0 || yIndex < 0) return []

    return dataset.rows
      .map((row) => ({ x: row[xIndex] || "-", y: asNumber(row[yIndex] || "") }))
      .filter((point): point is { x: string; y: number } => point.y !== null)
      .slice(0, 24)
  }, [dataset, xColumn, yColumn])

  const maxY = Math.max(...chartRows.map((row) => row.y), 1)
  const minY = Math.min(...chartRows.map((row) => row.y), 0)
  const spread = Math.max(1, maxY - minY)

  return (
    <section className="panel-block">
      <div className="panel-heading">
        <BarChart3 className="h-4 w-4 text-[rgb(var(--accent))]" />
        <h2>Quick Visual Insight</h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Select label="X" value={xColumn} values={dataset.headers} onChange={setXColumn} />
        <Select label="Y" value={yColumn} values={dataset.headers} onChange={setYColumn} />
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2">
        <ModeButton active={chartType === "bar"} icon={<BarChart3 className="h-4 w-4" />} label="Bar" onClick={() => setChartType("bar")} />
        <ModeButton active={chartType === "line"} icon={<LineChart className="h-4 w-4" />} label="Line" onClick={() => setChartType("line")} />
        <ModeButton active={chartType === "scatter"} icon={<ScatterChart className="h-4 w-4" />} label="Scatter" onClick={() => setChartType("scatter")} />
      </div>

      <div className="mt-3 h-44 border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] p-3">
        {chartRows.length ? (
          <svg viewBox="0 0 320 150" className="h-full w-full overflow-visible">
            <line x1="18" y1="130" x2="310" y2="130" stroke="rgb(var(--line-strong))" />
            <line x1="18" y1="12" x2="18" y2="130" stroke="rgb(var(--line-strong))" />
            {chartType === "bar" &&
              chartRows.map((row, index) => {
                const width = 260 / chartRows.length
                const height = ((row.y - minY) / spread) * 105
                return (
                  <rect
                    key={`${row.x}-${index}`}
                    x={24 + index * width}
                    y={130 - height}
                    width={Math.max(3, width - 3)}
                    height={Math.max(2, height)}
                    fill="rgba(var(--accent),0.65)"
                  />
                )
              })}
            {chartType === "line" && (
              <polyline
                fill="none"
                stroke="rgb(var(--accent))"
                strokeWidth="2"
                points={chartRows
                  .map((row, index) => {
                    const x = 24 + (index / Math.max(1, chartRows.length - 1)) * 280
                    const y = 130 - ((row.y - minY) / spread) * 105
                    return `${x},${y}`
                  })
                  .join(" ")}
              />
            )}
            {chartType === "scatter" &&
              chartRows.map((row, index) => {
                const x = 24 + (index / Math.max(1, chartRows.length - 1)) * 280
                const y = 130 - ((row.y - minY) / spread) * 105
                return <circle key={`${row.x}-${index}`} cx={x} cy={y} r="3" fill="rgb(var(--accent))" />
              })}
          </svg>
        ) : (
          <div className="grid h-full place-items-center text-center text-sm text-[rgb(var(--muted))]">Choose a numeric Y column</div>
        )}
      </div>

      <button
        onClick={() => onAskForChart(`Create a ${chartType} chart using ${xColumn} as X and ${yColumn} as Y. Explain what it shows.`)}
        className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-[rgb(var(--accent))] bg-[rgba(var(--accent),0.1)] px-3 text-sm font-semibold text-[rgb(var(--accent))] transition hover:bg-[rgba(var(--accent),0.18)]"
        type="button"
      >
        <Wand2 className="h-4 w-4" />
        Ask the agent for a chart
      </button>
    </section>
  )
}

function Select({ label, value, values, onChange }: { label: string; value: string; values: string[]; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[11px] text-[rgb(var(--muted))]">{label}</span>
      <select
        className="h-10 w-full border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] px-2 text-sm text-[rgb(var(--text))] outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {values.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </label>
  )
}

function ModeButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex min-h-9 items-center justify-center gap-2 border px-2 text-xs transition ${
        active
          ? "border-[rgb(var(--accent))] bg-[rgba(var(--accent),0.14)] text-[rgb(var(--accent))]"
          : "border-[rgb(var(--line))] text-[rgb(var(--muted))] hover:border-[rgb(var(--line-strong))]"
      }`}
      type="button"
    >
      {icon}
      {label}
    </button>
  )
}
