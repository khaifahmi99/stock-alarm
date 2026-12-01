import { TrendingDown, TrendingUp } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { MaCell } from '@/components/ma-cell'
import { PriceCell } from '@/components/price-cell'
import { ThresholdBadge } from '@/components/threshold-badge'
import { TickerLink } from '@/components/ticker-link'
import { formatCompactCurrency, formatNumber } from '@/lib/format'
import type { WatchlistEntry } from '@/types'

interface ComparisonCardProps {
  kind: 'lower' | 'upper'
  items: WatchlistEntry[]
  currency: string
  hasRun: boolean
  watchlistFile: string
}

export function ComparisonCard({
  kind,
  items,
  currency,
  hasRun,
  watchlistFile,
}: ComparisonCardProps) {
  const isLower = kind === 'lower'
  const Icon = isLower ? TrendingDown : TrendingUp

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon
            className={
              isLower
                ? 'size-4 text-red-600 dark:text-red-400'
                : 'size-4 text-emerald-600 dark:text-emerald-400'
            }
          />
          {isLower ? 'Dropped below threshold' : 'Rose above threshold'}
          <Badge variant="secondary" className="tabular-nums">
            {items.length}
          </Badge>
        </CardTitle>
        <CardDescription>
          {isLower
            ? 'Price at or below at least one configured lower threshold.'
            : 'Price at or above at least one configured upper threshold.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {items.length === 0 ? (
          <EmptyComparison
            hasRun={hasRun}
            watchlistFile={watchlistFile}
            kind={kind}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Ticker</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Threshold</TableHead>
                <TableHead>MA50</TableHead>
                <TableHead>MA200</TableHead>
                <TableHead>Mkt Cap</TableHead>
                <TableHead>Trailing P/E</TableHead>
                <TableHead>Forward P/E</TableHead>
                <TableHead>P/B</TableHead>
                <TableHead className="pr-4">EV/EBITDA</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.symbol}>
                  <TableCell className="pl-4">
                    <TickerLink symbol={item.symbol} />
                    <p className="text-xs text-muted-foreground">
                      {item.market ?? '—'}
                    </p>
                  </TableCell>
                  <TableCell>
                    <PriceCell item={item} />
                  </TableCell>
                  <TableCell>
                    <div className="flex max-w-56 flex-wrap items-center gap-1">
                      <Badge variant="outline" className="tabular-nums">
                        {item.reached[kind].length}/
                        {item.thresholds[kind].length}
                      </Badge>
                      {item.reached[kind].map((threshold) => (
                        <ThresholdBadge
                          key={threshold}
                          value={threshold}
                          currency={currency}
                          crossed
                          direction={kind}
                        />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <MaCell
                      price={item.price}
                      average={item.ma50}
                      currency={currency}
                    />
                  </TableCell>
                  <TableCell>
                    <MaCell
                      price={item.price}
                      average={item.ma200}
                      currency={currency}
                    />
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatCompactCurrency(
                      item.valuation?.marketCap,
                      currency,
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatNumber(item.valuation?.trailingPE)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatNumber(item.valuation?.forwardPE)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatNumber(item.valuation?.priceToBook)}
                  </TableCell>
                  <TableCell className="pr-4 tabular-nums">
                    {formatNumber(item.valuation?.evToEbitda)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

function EmptyComparison({
  hasRun,
  watchlistFile,
  kind,
}: {
  hasRun: boolean
  watchlistFile: string
  kind: 'lower' | 'upper'
}) {
  return (
    <div className="border-t px-4 py-8 text-center">
      <p className="text-sm font-medium">
        {hasRun
          ? `No symbols crossed a ${kind} threshold in the latest run.`
          : 'No run recorded yet.'}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {hasRun ? (
          'The most recent comparison will appear here when a threshold is reached.'
        ) : (
          <>
            Run <code className="rounded bg-muted px-1 py-0.5">python main.py {watchlistFile}</code> to populate this dashboard.
          </>
        )}
      </p>
    </div>
  )
}
