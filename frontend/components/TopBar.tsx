"use client"

import { useEffect, useState } from "react"
import { Moon, RefreshCcw, Sun } from "lucide-react"
import type { DatasetProfile } from "@/lib/dataset"

type Props = {
  dataset: DatasetProfile
  onReset: () => void
}

export default function TopBar({ dataset, onReset }: Props) {
  const [theme, setTheme] = useState<"dark" | "light">("dark")

  useEffect(() => {
    const saved = window.localStorage.getItem("daa-theme")
    const nextTheme = saved === "light" ? "light" : "dark"
    setTheme(nextTheme)
    document.documentElement.dataset.theme = nextTheme
  }, [])

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark"
    setTheme(nextTheme)
    document.documentElement.dataset.theme = nextTheme
    window.localStorage.setItem("daa-theme", nextTheme)
  }

  return (
    <header className="flex min-h-16 items-center justify-between border-b border-[rgb(var(--line))] bg-[rgba(var(--panel),0.92)] px-5 backdrop-blur">
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center border border-[rgb(var(--accent))] bg-[rgba(var(--accent),0.12)] font-mono text-sm font-bold text-[rgb(var(--accent))]">
          DA
        </div>
        <div>
          <h1 className="text-sm font-semibold uppercase tracking-[0.16em] text-[rgb(var(--text))]">AI Data Analyst</h1>
          <p className="font-mono text-[11px] text-[rgb(var(--muted))]">Daytona sandbox execution</p>
        </div>
      </div>

      <div className="hidden min-w-0 max-w-[44vw] items-center justify-center text-center md:flex">
        <p className="truncate font-mono text-xs text-[rgb(var(--muted))]">
          <span className="text-[rgb(var(--text))]">{dataset.filename}</span>
          <span> / {dataset.rowCount.toLocaleString()} rows / {dataset.columnCount.toLocaleString()} columns</span>
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="grid h-9 w-9 place-items-center border border-[rgb(var(--line))] text-[rgb(var(--muted))] transition hover:border-[rgb(var(--accent))] hover:text-[rgb(var(--accent))]"
          title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          type="button"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <button
          onClick={onReset}
          className="inline-flex min-h-9 items-center gap-2 border border-[rgb(var(--line))] px-3 text-sm text-[rgb(var(--muted))] transition hover:border-[rgb(var(--accent))] hover:text-[rgb(var(--accent))]"
          title="Upload a new CSV"
          type="button"
        >
          <RefreshCcw className="h-4 w-4" />
          <span className="hidden sm:inline">New file</span>
        </button>
      </div>
    </header>
  )
}
