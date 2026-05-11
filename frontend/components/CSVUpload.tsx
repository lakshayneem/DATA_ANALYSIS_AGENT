"use client"

import { useCallback, useRef, useState } from "react"
import { FileSpreadsheet, UploadCloud } from "lucide-react"
import { uploadCSV } from "@/lib/api"

type Props = {
  onReady: (sandboxId: string, schema: string) => void
}

export default function CSVUpload({ onReady }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")

  const handleFile = useCallback(
    async (file: File) => {
      setUploading(true)
      setError("")
      try {
        const { sandbox_id, schema_preview } = await uploadCSV(file)
        onReady(sandbox_id, schema_preview)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed")
      } finally {
        setUploading(false)
      }
    },
    [onReady],
  )

  return (
    <div
      className="flex min-h-[260px] cursor-pointer flex-col items-center justify-center gap-4 border-2 border-dashed border-ink/15 bg-white p-10 text-center shadow-panel transition hover:border-leaf/60"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file) void handleFile(file)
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
          if (file) void handleFile(file)
        }}
      />

      <div className="grid h-14 w-14 place-items-center bg-mist text-leaf">
        {uploading ? <FileSpreadsheet className="h-7 w-7 animate-pulse" /> : <UploadCloud className="h-7 w-7" />}
      </div>

      <div>
        <p className="text-base font-semibold text-ink">
          {uploading ? "Creating Daytona sandbox..." : "Drop a CSV file here"}
        </p>
        <p className="mt-1 text-sm text-ink/55">
          {uploading ? "Uploading and profiling your data" : "or click to browse"}
        </p>
      </div>

      {error && <p className="max-w-md text-sm text-clay">{error}</p>}
    </div>
  )
}

