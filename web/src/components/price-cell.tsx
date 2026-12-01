import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

import { formatCurrency, formatPercent } from '@/lib/format'
import type { WatchlistEntry } from '@/types'

export function PriceCell({ item }: { item: WatchlistEntry }) {
  return (
    <div>
      <p className="font-medium tabular-nums">
        {formatCurrency(item.price, item.currency)}
      </p>
      <ChangeText value={item.percentageChange} />
    </div>
  )
}

export function ChangeText({ value }: { value: number | null }) {
  if (value === null || value === undefined) {
    return <p className="text-xs text-muted-foreground">—</p>
  }

  const positive = value >= 0
  const Icon = positive ? ArrowUpRight : ArrowDownRight

  return (
    <p
      className={
        positive
          ? 'inline-flex items-center gap-0.5 text-xs text-emerald-600 dark:text-emerald-400'
          : 'inline-flex items-center gap-0.5 text-xs text-red-600 dark:text-red-400'
      }
    >
      <Icon className="size-3" />
      {formatPercent(value)}
    </p>
  )
}
