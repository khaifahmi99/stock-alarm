import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/format'

interface ThresholdBadgeProps {
  value: number
  currency: string
  crossed: boolean
  direction: 'lower' | 'upper'
}

export function ThresholdBadge({
  value,
  currency,
  crossed,
  direction,
}: ThresholdBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        'font-normal tabular-nums',
        crossed &&
          direction === 'lower' &&
          'border border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400',
        crossed &&
          direction === 'upper' &&
          'border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
      )}
    >
      {formatCurrency(value, currency, { maximumFractionDigits: 2 })}
    </Badge>
  )
}
