export type ColumnType = "NUM" | "TEXT" | "DATE"

export type ValueCount = {
  value: string
  count: number
}

export type ColumnProfile = {
  name: string
  type: ColumnType
  nullCount: number
  uniqueCount: number
  topValues: ValueCount[]
  min?: number
  max?: number
  mean?: number
  median?: number
  stddev?: number
  histogram?: number[]
  earliest?: string
  latest?: string
}

export type DatasetProfile = {
  filename: string
  size: number
  headers: string[]
  rows: string[][]
  columns: ColumnProfile[]
  rowCount: number
  columnCount: number
  totalNulls: number
  character: string
  highlights: string[]
}

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]

    if (char === '"' && quoted && next === '"') {
      cell += '"'
      index += 1
      continue
    }

    if (char === '"') {
      quoted = !quoted
      continue
    }

    if (char === "," && !quoted) {
      row.push(cell.trim())
      cell = ""
      continue
    }

    if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1
      row.push(cell.trim())
      if (row.some((value) => value.length > 0)) rows.push(row)
      row = []
      cell = ""
      continue
    }

    cell += char
  }

  row.push(cell.trim())
  if (row.some((value) => value.length > 0)) rows.push(row)
  return rows
}

function toNumber(value: string): number | null {
  const cleaned = value.replace(/[$₹€£,%\s]/g, "").replace(/,/g, "")
  if (!cleaned || cleaned === "-" || cleaned === ".") return null
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : null
}

function toDate(value: string): number | null {
  if (!value || /^\d+(\.\d+)?$/.test(value)) return null
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? null : parsed
}

function inferType(values: string[]): ColumnType {
  const sample = values.filter(Boolean).slice(0, 250)
  if (sample.length === 0) return "TEXT"

  const numeric = sample.filter((value) => toNumber(value) !== null).length / sample.length
  if (numeric >= 0.85) return "NUM"

  const dates = sample.filter((value) => toDate(value) !== null).length / sample.length
  if (dates >= 0.75) return "DATE"

  return "TEXT"
}

function median(values: number[]) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

function histogram(values: number[], min: number, max: number) {
  const buckets = Array.from({ length: 8 }, () => 0)
  if (min === max) {
    buckets[0] = values.length
    return buckets
  }

  values.forEach((value) => {
    const index = Math.min(7, Math.floor(((value - min) / (max - min)) * 8))
    buckets[index] += 1
  })
  return buckets
}

function topValues(values: string[]): ValueCount[] {
  const counts = new Map<string, number>()
  values.filter(Boolean).forEach((value) => counts.set(value, (counts.get(value) || 0) + 1))
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([value, count]) => ({ value, count }))
}

function profileColumn(name: string, values: string[]): ColumnProfile {
  const type = inferType(values)
  const nullCount = values.filter((value) => !value).length
  const uniqueCount = new Set(values.filter(Boolean)).size
  const base = { name, type, nullCount, uniqueCount, topValues: topValues(values) }

  if (type === "NUM") {
    const numericValues = values.map(toNumber).filter((value): value is number => value !== null)
    const min = Math.min(...numericValues)
    const max = Math.max(...numericValues)
    const mean = numericValues.reduce((sum, value) => sum + value, 0) / Math.max(1, numericValues.length)
    const variance =
      numericValues.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / Math.max(1, numericValues.length)
    return {
      ...base,
      min,
      max,
      mean,
      median: median(numericValues),
      stddev: Math.sqrt(variance),
      histogram: histogram(numericValues, min, max),
    }
  }

  if (type === "DATE") {
    const dateValues = values.map(toDate).filter((value): value is number => value !== null).sort((a, b) => a - b)
    return {
      ...base,
      earliest: dateValues[0] ? new Date(dateValues[0]).toLocaleDateString() : undefined,
      latest: dateValues[dateValues.length - 1] ? new Date(dateValues[dateValues.length - 1]).toLocaleDateString() : undefined,
    }
  }

  return base
}

function datasetCharacter(columns: ColumnProfile[]) {
  const numeric = columns.filter((column) => column.type === "NUM").length
  const dates = columns.filter((column) => column.type === "DATE").length
  const text = columns.length - numeric - dates

  if (numeric >= text && numeric >= dates) return "mostly numeric operational data"
  if (text >= numeric && text >= dates) return "mostly categorical or descriptive data"
  if (dates > 0) return "time-aware analytical data"
  return "mixed structured data"
}

function buildHighlights(columns: ColumnProfile[], rowCount: number, totalNulls: number) {
  const highlights: string[] = []
  const numeric = columns.filter((column) => column.type === "NUM")
  const highNull = [...columns].sort((a, b) => b.nullCount - a.nullCount).find((column) => column.nullCount > 0)
  const date = columns.find((column) => column.type === "DATE")
  const wideCategory = columns
    .filter((column) => column.type === "TEXT")
    .sort((a, b) => b.uniqueCount - a.uniqueCount)[0]

  highlights.push(`${numberFormat.format(rowCount)} rows are ready for sandbox-backed analysis.`)
  if (numeric[0]) highlights.push(`${numeric.length} numeric columns can support ranking, outlier, and correlation questions.`)
  if (date?.earliest && date.latest) highlights.push(`${date.name} spans ${date.earliest} to ${date.latest}.`)
  if (wideCategory) highlights.push(`${wideCategory.name} has ${numberFormat.format(wideCategory.uniqueCount)} unique values.`)
  if (highNull) highlights.push(`${highNull.name} has the most blanks: ${numberFormat.format(highNull.nullCount)}.`)
  if (totalNulls === 0) highlights.push("No blank cells were detected in the parsed preview.")

  return highlights.slice(0, 5)
}

export function formatNumber(value: number | undefined) {
  if (value === undefined || Number.isNaN(value)) return "-"
  return numberFormat.format(value)
}

export function buildDatasetProfile(file: File, text: string): DatasetProfile {
  const parsed = parseCSV(text)
  const headers = (parsed[0] || []).map((header, index) => header || `Column ${index + 1}`)
  const rows = parsed.slice(1).map((row) => headers.map((_, index) => row[index] || ""))
  const columns = headers.map((header, index) => profileColumn(header, rows.map((row) => row[index] || "")))
  const totalNulls = columns.reduce((sum, column) => sum + column.nullCount, 0)

  return {
    filename: file.name,
    size: file.size,
    headers,
    rows,
    columns,
    rowCount: rows.length,
    columnCount: headers.length,
    totalNulls,
    character: datasetCharacter(columns),
    highlights: buildHighlights(columns, rows.length, totalNulls),
  }
}

export function compareValues(a: string, b: string, type: ColumnType) {
  if (type === "NUM") return (toNumber(a) ?? Number.NEGATIVE_INFINITY) - (toNumber(b) ?? Number.NEGATIVE_INFINITY)
  if (type === "DATE") return (toDate(a) ?? Number.NEGATIVE_INFINITY) - (toDate(b) ?? Number.NEGATIVE_INFINITY)
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
}
