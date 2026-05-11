import Image from "next/image"

export default function ChartDisplay({ base64 }: { base64: string }) {
  return (
    <div className="overflow-hidden border border-ink/10 bg-white shadow-panel">
      <Image
        src={`data:image/png;base64,${base64}`}
        alt="Generated chart"
        width={1200}
        height={800}
        className="h-auto w-full"
        unoptimized
      />
    </div>
  )
}

