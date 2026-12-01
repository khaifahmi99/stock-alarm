import type { Watchlist } from '@/types'

interface WatchlistsResponse {
  watchlists: Watchlist[]
}

export async function fetchWatchlists(): Promise<Watchlist[]> {
  const response = await fetch('/api/watchlists', {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(`Could not load watchlists (HTTP ${response.status})`)
  }

  const data = (await response.json()) as WatchlistsResponse
  return data.watchlists ?? []
}
