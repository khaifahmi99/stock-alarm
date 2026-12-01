import { ExternalLink } from 'lucide-react'

interface TickerLinkProps {
  symbol: string
}

export function TickerLink({ symbol }: TickerLinkProps) {
  return (
    <a
      href={`https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`}
      target="_blank"
      rel="noreferrer"
      className="group inline-flex items-center gap-1 font-medium hover:underline"
    >
      {symbol}
      <ExternalLink className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </a>
  )
}
