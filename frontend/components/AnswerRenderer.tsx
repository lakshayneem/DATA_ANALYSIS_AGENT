"use client"

import type { ReactNode } from "react"

type Block =
  | { type: "heading"; text: string; level: 2 | 3 }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }

function isSeparator(line: string) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line)
}

function isTableStart(lines: string[], index: number) {
  return lines[index]?.includes("|") && isSeparator(lines[index + 1] || "")
}

function splitCells(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim())
}

function isNumericCell(value: string) {
  return /^-?[$₹€£]?\s*\d[\d,]*(\.\d+)?%?$/.test(value.trim())
}

function parseAnswer(text: string): Block[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n")
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: string[] = []

  const flushParagraph = () => {
    if (!paragraph.length) return
    blocks.push({ type: "paragraph", text: paragraph.join(" ") })
    paragraph = []
  }

  const flushList = () => {
    if (!list.length) return
    blocks.push({ type: "list", items: list })
    list = []
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()

    if (!line) {
      flushParagraph()
      flushList()
      continue
    }

    if (isTableStart(lines, i)) {
      flushParagraph()
      flushList()
      const headers = splitCells(lines[i])
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitCells(lines[i]))
        i += 1
      }
      i -= 1
      blocks.push({ type: "table", headers, rows })
      continue
    }

    if (line.startsWith("### ")) {
      flushParagraph()
      flushList()
      blocks.push({ type: "heading", level: 3, text: line.slice(4).trim() })
      continue
    }

    if (line.startsWith("## ")) {
      flushParagraph()
      flushList()
      blocks.push({ type: "heading", level: 2, text: line.slice(3).trim() })
      continue
    }

    const bullet = line.match(/^[-*]\s+(.+)$/)
    if (bullet) {
      flushParagraph()
      list.push(bullet[1])
      continue
    }

    flushList()
    paragraph.push(line)
  }

  flushParagraph()
  flushList()
  return blocks
}

function renderInline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }
    return part
  })
}

export default function AnswerRenderer({ content }: { content: string }) {
  const blocks = parseAnswer(content)

  return (
    <div className="space-y-3 text-sm leading-relaxed text-[rgb(var(--text))]">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const className =
            block.level === 2
              ? "text-base font-semibold text-[rgb(var(--text))]"
              : "text-sm font-semibold text-[rgb(var(--text))]"
          return (
            <div key={index} className={className}>
              {renderInline(block.text)}
            </div>
          )
        }

        if (block.type === "list") {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5 text-[rgb(var(--text-soft))]">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ul>
          )
        }

        if (block.type === "table") {
          return (
            <div key={index} className="overflow-x-auto border border-[rgb(var(--line))]">
              <table className="min-w-full border-collapse bg-[rgb(var(--panel-soft))] text-left text-xs">
                <thead className="bg-[rgb(var(--panel-lift))] text-[rgb(var(--muted))]">
                  <tr>
                    {block.headers.map((header, cellIndex) => (
                      <th key={cellIndex} className="border-b border-[rgb(var(--line))] px-3 py-2 font-semibold">
                        {renderInline(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="odd:bg-[rgba(var(--text),0.015)]">
                      {block.headers.map((_, cellIndex) => {
                        const value = row[cellIndex] || ""
                        return (
                          <td
                            key={cellIndex}
                            className={`border-b border-[rgb(var(--line))] px-3 py-2 align-top text-[rgb(var(--text-soft))] last:border-b-0 ${
                              isNumericCell(value) ? "text-right tabular-nums" : ""
                            }`}
                          >
                            {renderInline(value)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }

        return (
          <p key={index} className="text-[rgb(var(--text-soft))]">
            {renderInline(block.text)}
          </p>
        )
      })}
    </div>
  )
}
