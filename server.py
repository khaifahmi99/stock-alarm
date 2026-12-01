import json
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get('DATA_DIR') or ROOT / 'data')
DIST_DIR = ROOT / 'web' / 'dist'

WATCHLISTS = (
    {'id': 'us', 'name': 'US', 'currency': 'USD', 'file': ROOT / 'watchlist-us.json'},
    {'id': 'au', 'name': 'AU', 'currency': 'AUD', 'file': ROOT / 'watchlist-au.json'},
)

app = FastAPI(title='Stock Alarm', docs_url=None, redoc_url=None)


def read_json(path):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return None


def build_watchlist(config):
    source = read_json(config['file']) or {}
    run = read_json(DATA_DIR / f"{config['id']}.json") or {}
    run_entries = run.get('entries') or {}
    comparison_symbols = run.get('comparison') or {}

    entries = []
    for item in source.get('watchlist') or []:
        symbol = (item.get('symbol') or '').upper()
        run_entry = run_entries.get(symbol) or {}
        thresholds = item.get('thresholds') or {}
        reached = run_entry.get('reached') or {}

        entries.append({
            'symbol': symbol,
            'market': item.get('market'),
            'currency': config['currency'],
            'thresholds': {
                'lower': thresholds.get('lower') or [],
                'upper': thresholds.get('upper') or [],
            },
            'price': run_entry.get('price'),
            'percentageChange': run_entry.get('percentageChange'),
            'ma50': run_entry.get('ma50'),
            'ma200': run_entry.get('ma200'),
            'valuation': run_entry.get('valuation'),
            'recommendations': run_entry.get('recommendations'),
            'reached': {
                'lower': reached.get('lower') or [],
                'upper': reached.get('upper') or [],
            },
            'error': run_entry.get('error'),
        })

    by_symbol = {entry['symbol']: entry for entry in entries}
    comparison = {
        'lower': [by_symbol[symbol] for symbol in comparison_symbols.get('lower') or [] if symbol in by_symbol],
        'upper': [by_symbol[symbol] for symbol in comparison_symbols.get('upper') or [] if symbol in by_symbol],
    }

    return {
        'id': config['id'],
        'name': config['name'],
        'currency': config['currency'],
        'watchlistFile': config['file'].name,
        'generatedAt': run.get('generatedAt'),
        'entries': entries,
        'comparison': comparison,
    }


@app.get('/api/health')
def health():
    return {'status': 'ok'}


@app.get('/api/watchlists')
def list_watchlists():
    return {'watchlists': [build_watchlist(config) for config in WATCHLISTS]}


@app.get('/api/watchlists/{watchlist_id}')
def get_watchlist(watchlist_id: str):
    for config in WATCHLISTS:
        if config['id'] == watchlist_id:
            return build_watchlist(config)
    raise HTTPException(status_code=404, detail='Watchlist not found')


if DIST_DIR.exists():
    app.mount('/', StaticFiles(directory=DIST_DIR, html=True), name='web')
else:
    @app.get('/')
    def index():
        return JSONResponse({
            'message': 'Web build not found. Run `npm run build` inside ./web to serve the dashboard.',
        })
