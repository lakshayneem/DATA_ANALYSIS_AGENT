"use client"

import { useDeferredValue, useMemo, useState } from "react"
import { ArrowDown, ArrowUp, Search, Table2 } from "lucide-react"
import { compareValues, type DatasetProfile } from "@/lib/dataset"

const PAGE_SIZE = 20

type SortState = {
  index: number
  direction: "asc" | "desc"
} | null

export default function DataPreview({ dataset }: { dataset: DatasetProfile }) {
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState<SortState>(null)
  const deferredQuery = useDeferredValue(query)

  const filteredRows = useMemo(() => {
    const term = deferredQuery.trim().toLowerCase()
    const nextRows = term
      ? dataset.rows.filter((row) => row.some((cell) => cell.toLowerCase().includes(term)))
      : dataset.rows

    if (!sort) return nextRows
    const type = dataset.columns[sort.index]?.type || "TEXT"
    return [...nextRows].sort((a, b) => {
      const result = compareValues(a[sort.index] || "", b[sort.index] || "", type)
      return sort.direction === "asc" ? result : -result
    })
  }, [dataset, deferredQuery, sort])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const visibleRows = filteredRows.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  const toggleSort = (index: number) => {
    setPage(0)
    setSort((current) => {
      if (!current || current.index !== index) return { index, direction: "asc" }
      if (current.direction === "asc") return { index, direction: "desc" }
      return null
    })
  }

  return (
    <section className="panel-block">
      <div className="panel-heading">
        <Table2 className="h-4 w-4 text-[rgb(var(--accent))]" />
        <h2>Data Preview</h2>
      </div>

      <label className="mb-3 flex min-h-10 items-center gap-2 border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] px-3 text-sm text-[rgb(var(--muted))]">
        <Search className="h-4 w-4" />
        <input
          className="min-w-0 flex-1 bg-transparent text-[rgb(var(--text))] outline-none placeholder:text-[rgb(var(--muted))]"
          placeholder="Filter rows"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(0)
          }}
        />
      </label>

      <div className="max-h-[420px] overflow-auto border border-[rgb(var(--line))]">
        <table className="min-w-full border-collapse text-left font-mono text-[11px]">
          <thead className="sticky top-0 z-10 bg-[rgb(var(--panel-lift))] text-[rgb(var(--muted))]">
            <tr>
              {dataset.headers.map((header, index) => (
                <th key={header} className="border-b border-[rgb(var(--line))] px-3 py-2 font-medium">
                  <button
                    onClick={() => toggleSort(index)}
                    className="flex w-full min-w-28 items-center justify-between gap-2 text-left"
                    type="button"
                  >
                    <span className="truncate" title={header}>
                      {header}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="type-badge">{dataset.columns[index]?.type || "TEXT"}</span>
                      {sort?.index === index && (sort.direction === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, rowIndex) => (
              <tr key={`${currentPage}-${rowIndex}`} className="animate-row-in odd:bg-[rgba(var(--text),0.015)] hover:bg-[rgba(var(--accent),0.08)]">
                {dataset.headers.map((header, cellIndex) => (
                  <td key={`${header}-${cellIndex}`} className="max-w-52 truncate border-b border-[rgb(var(--line))] px-3 py-2 text-[rgb(var(--text-soft))]" title={row[cellIndex] || ""}>
                    {row[cellIndex] || "-"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[rgb(var(--muted))]">
        <span>{filteredRows.length.toLocaleString()} rows</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((value) => Math.max(0, value - 1))}
            disabled={currentPage === 0}
            className="border border-[rgb(var(--line))] px-2 py-1 transition hover:border-[rgb(var(--accent))] disabled:opacity-40"
            type="button"
          >
            Prev
          </button>
          <span>
            {currentPage + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))}
            disabled={currentPage >= totalPages - 1}
            className="border border-[rgb(var(--line))] px-2 py-1 transition hover:border-[rgb(var(--accent))] disabled:opacity-40"
            type="button"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  )
}
