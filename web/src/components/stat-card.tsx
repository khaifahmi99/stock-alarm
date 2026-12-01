import type { LucideIcon } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  hint?: string
  icon: LucideIcon
  iconClassName?: string
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  iconClassName,
}: StatCardProps) {
  return (
    <Card size="sm">
      <CardContent className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[0.7rem] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-2xl font-semibold tabular-nums">{value}</p>
          {hint ? (
            <p className="text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground',
            iconClassName,
          )}
        >
          <Icon className="size-4" />
        </span>
      </CardContent>
    </Card>
  )
}
