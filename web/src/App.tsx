import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ChartLine,
  Clock,
  List,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react'

import { ComparisonCard } from '@/components/comparison-card'
import { StatCard } from '@/components/stat-card'
import { WatchlistTable } from '@/components/watchlist-table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { fetchWatchlists } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import type { Watchlist } from '@/types'

function App() {
  const [watchlists, setWatchlists] = useState<Watchlist[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    setRefreshing(true)
    try {
      const data = await fetchWatchlists()
      setWatchlists(data)
      setError(null)
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Something went wrong while loading the dashboard.',
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const latestRun = useMemo(() => {
    if (!watchlists) return null
    return watchlists.reduce<string | null>((latest, watchlist) => {
      if (!watchlist.generatedAt) return latest
      if (!latest) return watchlist.generatedAt
      return new Date(watchlist.generatedAt) > new Date(latest)
        ? watchlist.generatedAt
        : latest
    }, null)
  }, [watchlists])

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ChartLine className="size-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold leading-tight">
                Stock Alarm
              </h1>
              <p className="text-xs text-muted-foreground">
                Watchlist and threshold monitor
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:block">
              {latestRun
                ? `Updated ${formatDateTime(latestRun)}`
                : 'Waiting for first run'}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={refreshing || loading}
            >
              <RefreshCw className={refreshing ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {error ? (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>Could not load the dashboard</AlertTitle>
            <AlertDescription>
              <p>{error}</p>
              <p>
                Make sure the API is running (
                <code className="rounded bg-muted px-1 py-0.5">
                  uvicorn server:app
                </code>
                ).
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => void load()}
              >
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {loading ? (
          <LoadingState />
        ) : watchlists && watchlists.length > 0 ? (
          <Tabs defaultValue={watchlists[0].id} className="gap-6">
            <TabsList>
              {watchlists.map((watchlist) => (
                <TabsTrigger key={watchlist.id} value={watchlist.id}>
                  {watchlist.name}
                  <span className="text-muted-foreground">
                    {watchlist.entries.length}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
            {watchlists.map((watchlist) => (
              <TabsContent
                key={watchlist.id}
                value={watchlist.id}
                className="space-y-6"
              >
                <WatchlistView watchlist={watchlist} />
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>No watchlists found</CardTitle>
              <CardDescription>
                Add a watchlist file such as{' '}
                <code className="rounded bg-muted px-1 py-0.5">
                  watchlist-us.json
                </code>{' '}
                to the project root.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Once a run completes, the latest comparison will show up here.
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}

function WatchlistView({ watchlist }: { watchlist: Watchlist }) {
  const hasRun = Boolean(watchlist.generatedAt)
  const lowerCount = watchlist.comparison.lower.length
  const upperCount = watchlist.comparison.upper.length

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Watchlist"
          value={watchlist.entries.length}
          hint="symbols tracked"
          icon={List}
        />
        <StatCard
          label="Crossings"
          value={lowerCount + upperCount}
          hint="in the latest run"
          icon={Activity}
        />
        <StatCard
          label="Below threshold"
          value={lowerCount}
          hint="at or below a lower bound"
          icon={TrendingDown}
          iconClassName="bg-red-500/10 text-red-600 dark:text-red-400"
        />
        <StatCard
          label="Above threshold"
          value={upperCount}
          hint="at or above an upper bound"
          icon={TrendingUp}
          iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" />
          Latest run: {formatDateTime(watchlist.generatedAt)}
        </span>
        <span aria-hidden="true">·</span>
        <span>{watchlist.watchlistFile}</span>
      </div>

      {!hasRun ? (
        <Alert>
          <TriangleAlert />
          <AlertTitle>No run data yet</AlertTitle>
          <AlertDescription>
            Run{' '}
            <code className="rounded bg-muted px-1 py-0.5">
              python main.py {watchlist.watchlistFile}
            </code>{' '}
            to collect prices and generate the first comparison. The watchlist
            and thresholds below come straight from the JSON file.
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold">Latest comparison</h2>
          <p className="text-sm text-muted-foreground">
            Threshold crossings detected in the most recent collector run.
          </p>
        </div>
        <div className="space-y-6">
          <ComparisonCard
            kind="lower"
            items={watchlist.comparison.lower}
            currency={watchlist.currency}
            hasRun={hasRun}
            watchlistFile={watchlist.watchlistFile}
          />
          <ComparisonCard
            kind="upper"
            items={watchlist.comparison.upper}
            currency={watchlist.currency}
            hasRun={hasRun}
            watchlistFile={watchlist.watchlistFile}
          />
        </div>
      </section>

      <WatchlistTable
        entries={watchlist.entries}
        watchlistFile={watchlist.watchlistFile}
      />
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[5.5rem] w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-10 w-56" />
      <div className="space-y-6">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  )
}

export default App
