"use client"

import { useCallback, useRef, useState } from "react"
import { AlertCircle, FileSpreadsheet, Play, UploadCloud } from "lucide-react"
import { uploadCSV } from "@/lib/api"
import { buildDatasetProfile, type DatasetProfile } from "@/lib/dataset"

type Props = {
  onReady: (sandboxId: string, schema: string, dataset: DatasetProfile) => void
}

export default function CSVUpload({ onReady }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")

  const chooseFile = useCallback((file: File) => {
    setError("")
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setSelectedFile(null)
      setError("Please choose a CSV file.")
      return
    }
    setSelectedFile(file)
  }, [])

  const analyzeFile = useCallback(async () => {
    if (!selectedFile || uploading) return

    setUploading(true)
    setError("")
    try {
      const text = await selectedFile.text()
      const dataset = buildDatasetProfile(selectedFile, text)
      const { sandbox_id, schema_preview } = await uploadCSV(selectedFile)
      onReady(sandbox_id, schema_preview, dataset)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed")
    } finally {
      setUploading(false)
    }
  }, [onReady, selectedFile, uploading])

  return (
    <div className="relative overflow-hidden border border-[rgb(var(--line))] bg-[rgb(var(--panel))] p-6 shadow-[var(--shadow-panel)]">
      <div
        className="group flex min-h-[300px] cursor-pointer flex-col items-center justify-center gap-5 border border-dashed border-[rgb(var(--line-strong))] bg-[linear-gradient(135deg,rgba(255,255,255,0.04),rgba(255,255,255,0.01))] p-10 text-center transition hover:border-[rgb(var(--accent))]"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
          if (file) chooseFile(file)
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
            if (file) chooseFile(file)
        }}
      />

        <div className="grid h-16 w-16 place-items-center border border-[rgb(var(--line))] bg-[rgb(var(--panel-soft))] text-[rgb(var(--accent))] transition group-hover:scale-105">
          {uploading ? <FileSpreadsheet className="h-8 w-8 animate-pulse" /> : <UploadCloud className="h-8 w-8" />}
        </div>

        <div>
          <p className="text-lg font-semibold text-[rgb(var(--text))]">
            {selectedFile ? selectedFile.name : uploading ? "Creating Daytona sandbox..." : "Drop a CSV file here"}
          </p>
          <p className="mt-2 text-sm text-[rgb(var(--muted))]">
            {selectedFile
              ? `${(selectedFile.size / 1024).toLocaleString(undefined, { maximumFractionDigits: 1 })} KB ready to analyze`
              : uploading
                ? "Uploading and profiling your data"
                : "or click to browse your local files"}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="min-h-6 text-sm text-[rgb(var(--danger))]">
          {error && (
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {error}
            </span>
          )}
        </div>
        <button
          onClick={(event) => {
            event.stopPropagation()
            void analyzeFile()
          }}
          disabled={!selectedFile || uploading}
          className="inline-flex min-h-11 items-center gap-2 bg-[rgb(var(--accent))] px-5 text-sm font-semibold text-[rgb(var(--accent-ink))] transition hover:bg-[rgb(var(--accent-strong))] disabled:cursor-not-allowed disabled:opacity-45"
          type="button"
        >
          <Play className="h-4 w-4" />
          <span>{uploading ? "Analyzing" : "Analyze"}</span>
        </button>
      </div>
    </div>
  )
}

