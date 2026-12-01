# Stock-Alarm Project

## Overview

Stock-Alarm monitors a watchlist of stocks and checks their prices against configurable
upper and lower thresholds. Each run writes the latest comparison to disk, and a
self-hosted web dashboard displays the watchlist, thresholds, and the most recent
threshold crossings.

There is **no email integration and no authentication**. The dashboard is intended to
run on a trusted home server or private network. If you expose it to the internet, put
it behind a reverse proxy with authentication or a VPN.

## Features

- [x] Lower threshold
- [x] Upper threshold
- [x] Multiple thresholds per symbol
- [x] Web dashboard with the latest threshold comparison
- [x] Watchlist and threshold overview with prices, moving averages, and valuation data
- [x] Optional MongoDB price history
- [x] Configurable via `watchlist-us.json` and `watchlist-au.json`
- [x] Docker Compose setup with a built-in weekday scheduler

## Stack

- Python 3.12 - data collection (`yfinance`) and API server (`FastAPI`)
- Vite + React + TypeScript + shadcn/ui - dashboard
- Docker Compose - dashboard, collector, and shared data volume
- MongoDB (optional) - historical price storage

## Getting Started

### Prerequisites

- Docker + Docker Compose (recommended for a home server), or
- Python 3.12+ and Node.js 22+ for a manual install

### Docker (recommended)

```bash
cp example.env .env   # optional
docker compose up -d --build
```

Open http://localhost:8000. This starts two containers from the same image:

- `web` - FastAPI serving the built dashboard and API on port `8000`
- `collector` - runs `main.py` on a weekday UTC schedule (14:30 US, 02:30 AU by default)

Run data is written to `./data` on the host and shared by both containers.

Useful commands:

```bash
docker compose logs -f web
docker compose logs -f collector

# run a check immediately (shares the same ./data volume)
docker compose run --rm collector python main.py watchlist-us.json
docker compose run --rm collector python main.py watchlist-au.json

# rebuild after pulling changes
docker compose up -d --build

# stop everything
docker compose down
```

The collector schedule and published port can be changed in `.env`:

```dotenv
PORT=8000
US_CHECK_HOUR_UTC=14
US_CHECK_MINUTE_UTC=30
AU_CHECK_HOUR_UTC=2
AU_CHECK_MINUTE_UTC=30
```

Because the dashboard has no authentication, keep port `8000` on your LAN/VPN or put
the container behind an authenticating reverse proxy if you expose it to the internet.

### Manual installation

```bash
git clone https://github.com/khaifahmi99/stock-alarm.git
cd stock-alarm

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cd web
npm install
npm run build
cd ..
```

Copy the example environment file if you want to enable MongoDB or choose a custom data
directory:

```bash
cp example.env .env
```

### Collecting data

```bash
python main.py watchlist-us.json
python main.py watchlist-au.json
```

Each run writes `data/us.json` or `data/au.json` (configurable with `DATA_DIR`) and
prints the same threshold comparison that was previously emailed.

### Running the dashboard

```bash
uvicorn server:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000. The API endpoints are:

- `GET /api/watchlists` - all watchlists with the latest run merged in
- `GET /api/watchlists/{id}` - a single watchlist (`us` or `au`)
- `GET /api/health`

The server serves the built dashboard from `web/dist`. If that directory does not exist
yet, run `npm run build` inside `web/`.

### Development

Run the API and the Vite dev server in separate terminals:

```bash
# terminal 1
uvicorn server:app --reload --port 8000

# terminal 2
cd web
npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:8000`.

## Scheduling

The Docker `collector` service handles scheduling automatically. If you are running
without Docker, use `cron` (or a systemd timer) on the home server instead:

```cron
30 14 * * 1-5 cd /path/to/stock-alarm && .venv/bin/python main.py watchlist-us.json
30 2 * * 1-5 cd /path/to/stock-alarm && .venv/bin/python main.py watchlist-au.json
```

The dashboard reads the latest `data/*.json` file on each request, so a refresh in the
browser shows the newest run without rebuilding the web app.

The GitHub Actions workflows still run the collector, but their generated `data/` files
are not committed. If you want the home-server dashboard to show those runs, either run
the collector on the home server (recommended) or sync the `data/` directory from the
workflow runner.

## Configuring the Database (Optional)

MongoDB stores the price of every symbol for every run. This is an opt-in feature and is
enabled by providing `DATABASE_URL` in the environment variables.

1. Set `DATABASE_URL` in `.env`.
2. Run `prisma db push` to provision the collection in the database.

## Watchlist format

```json
{
  "watchlist": [
    {
      "market": "NASDAQ",
      "symbol": "AAPL",
      "thresholds": {
        "lower": [275, 300],
        "upper": [400, 500]
      }
    }
  ]
}
```

Watchlists are validated by `.github/workflows/watchlist-validator.yml` against
`schema/schema.json`.

## Contributing

Contributions are welcome! If you have suggestions, feature requests, or bug reports,
please create an issue or submit a pull request.

## License

TODO: Fill this one
