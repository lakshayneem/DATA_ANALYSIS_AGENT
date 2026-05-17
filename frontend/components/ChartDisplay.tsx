import Image from "next/image"
import { Download } from "lucide-react"

export default function ChartDisplay({ base64 }: { base64: string }) {
  const src = `data:image/png;base64,${base64}`

  return (
    <div className="group relative overflow-hidden border border-[rgb(var(--line))] bg-[rgb(var(--panel))] shadow-[var(--shadow-panel)]">
      <Image
        src={src}
        alt="Generated chart"
        width={1200}
        height={800}
        className="h-auto w-full"
        unoptimized
      />
      <a
        href={src}
        download="analysis-chart.png"
        className="absolute right-3 top-3 grid h-9 w-9 place-items-center border border-[rgb(var(--line))] bg-[rgba(var(--panel),0.9)] text-[rgb(var(--text))] opacity-0 backdrop-blur transition hover:border-[rgb(var(--accent))] hover:text-[rgb(var(--accent))] group-hover:opacity-100"
        title="Download chart"
      >
        <Download className="h-4 w-4" />
      </a>
    </div>
  )
}

