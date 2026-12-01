import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

import { formatCurrency } from '@/lib/format'

interface MaCellProps {
  price: number | null
  average: number | null
  currency: string
}

export function MaCell({ price, average, currency }: MaCellProps) {
  if (average === null || average === undefined) {
    return <span className="text-muted-foreground">—</span>
  }

  const above = price !== null && price !== undefined && price > average

  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      {price !== null && price !== undefined ? (
        above ? (
          <ArrowUpRight className="size-3.5 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <ArrowDownRight className="size-3.5 text-red-600 dark:text-red-400" />
        )
      ) : null}
      {formatCurrency(average, currency)}
    </span>
  )
}
