export interface Thresholds {
  lower: number[]
  upper: number[]
}

export interface Valuation {
  marketCap: number | null
  trailingPE: number | null
  forwardPE: number | null
  priceToBook: number | null
  evToEbitda: number | null
}

export interface Recommendations {
  strongBuy: number
  buy: number
  hold: number
  sell: number
  strongSell: number
  total: number
}

export interface WatchlistEntry {
  symbol: string
  market: string | null
  currency: string
  thresholds: Thresholds
  price: number | null
  percentageChange: number | null
  ma50: number | null
  ma200: number | null
  valuation: Valuation | null
  recommendations: Recommendations | null
  reached: Thresholds
  error: string | null
}

export interface Watchlist {
  id: string
  name: string
  currency: string
  watchlistFile: string
  generatedAt: string | null
  entries: WatchlistEntry[]
  comparison: {
    lower: WatchlistEntry[]
    upper: WatchlistEntry[]
  }
}
