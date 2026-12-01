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
import type { WatchlistEntry } from '@/types'

interface WatchlistTableProps {
  entries: WatchlistEntry[]
  watchlistFile: string
}

export function WatchlistTable({
  entries,
  watchlistFile,
}: WatchlistTableProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Watchlist &amp; thresholds</CardTitle>
        <CardDescription>
          Configured thresholds from{' '}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            {watchlistFile}
          </code>
          . Crossed thresholds are highlighted.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {entries.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            This watchlist is empty.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Ticker</TableHead>
                <TableHead>Market</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Lower thresholds</TableHead>
                <TableHead>Upper thresholds</TableHead>
                <TableHead>MA50</TableHead>
                <TableHead>MA200</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((item) => (
                <TableRow key={item.symbol}>
                  <TableCell className="pl-4">
                    <TickerLink symbol={item.symbol} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.market ?? '—'}
                  </TableCell>
                  <TableCell>
                    <PriceCell item={item} />
                  </TableCell>
                  <TableCell>
                    <ThresholdList
                      values={item.thresholds.lower}
                      reached={item.reached.lower}
                      currency={item.currency}
                      direction="lower"
                    />
                  </TableCell>
                  <TableCell>
                    <ThresholdList
                      values={item.thresholds.upper}
                      reached={item.reached.upper}
                      currency={item.currency}
                      direction="upper"
                    />
                  </TableCell>
                  <TableCell>
                    <MaCell
                      price={item.price}
                      average={item.ma50}
                      currency={item.currency}
                    />
                  </TableCell>
                  <TableCell>
                    <MaCell
                      price={item.price}
                      average={item.ma200}
                      currency={item.currency}
                    />
                  </TableCell>
                  <TableCell className="pr-4">
                    <StatusBadge item={item} />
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

function ThresholdList({
  values,
  reached,
  currency,
  direction,
}: {
  values: number[]
  reached: number[]
  currency: string
  direction: 'lower' | 'upper'
}) {
  if (values.length === 0) {
    return <span className="text-xs text-muted-foreground">None</span>
  }

  return (
    <div className="flex max-w-64 flex-wrap gap-1">
      {values.map((value) => (
        <ThresholdBadge
          key={value}
          value={value}
          currency={currency}
          crossed={reached.includes(value)}
          direction={direction}
        />
      ))}
    </div>
  )
}

function StatusBadge({ item }: { item: WatchlistEntry }) {
  if (item.error) {
    return (
      <Badge variant="destructive" title={item.error}>
        Error
      </Badge>
    )
  }

  if (item.price === null || item.price === undefined) {
    return <Badge variant="secondary">No data</Badge>
  }

  const below = item.reached.lower.length > 0
  const above = item.reached.upper.length > 0

  if (below && above) {
    return (
      <Badge
        variant="outline"
        className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
      >
        Both
      </Badge>
    )
  }

  if (below) {
    return <Badge variant="destructive">Below</Badge>
  }

  if (above) {
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      >
        Above
      </Badge>
    )
  }

  return <Badge variant="outline">In range</Badge>
}
