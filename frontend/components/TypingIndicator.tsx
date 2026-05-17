export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 pl-2 text-sm text-[rgb(var(--muted))]">
      <span className="h-2 w-2 animate-typing-dot bg-[rgb(var(--accent))] [animation-delay:0ms]" />
      <span className="h-2 w-2 animate-typing-dot bg-[rgb(var(--accent))] [animation-delay:140ms]" />
      <span className="h-2 w-2 animate-typing-dot bg-[rgb(var(--accent))] [animation-delay:280ms]" />
    </div>
  )
}
