import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "AI Data Analyst",
  description: "Analyze CSV data with Daytona sandboxes and an LLM Gateway.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

