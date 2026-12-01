import os
import time
import json
import math
import argparse
import asyncio
from numbers import Real

from dotenv import load_dotenv
load_dotenv()
from prisma import Prisma

from ticker.api import get_prices, get_tickers, get_recommendations, get_percentage_change, get_moving_averages, get_valuation_measures

DATABASE_URL = os.environ.get('DATABASE_URL') or None
DATA_DIR = os.environ.get('DATA_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')


def parse_watchlist(file_path):
    try:
        with open(file_path) as f:
            data = json.load(f)

        watchlist = []
        for item in data['watchlist']:
            watchlist.append(item)

        return watchlist
    except Exception as e:
        print(f'[ERROR] Error parsing watchlist: {e}')
        return []

def build_default_recommendations():
    return {
        'strongBuy': 0,
        'buy': 0,
        'hold': 0,
        'sell': 0,
        'strongSell': 0,
        'total': 0,
    }

def watchlist_key(file_path):
    name = os.path.splitext(os.path.basename(file_path))[0]
    if name.startswith('watchlist-'):
        return name[len('watchlist-'):]
    return name

def json_safe(value):
    '''Convert numpy/pandas values (and NaN/Inf) into JSON serialisable values.'''
    if isinstance(value, dict):
        return {key: json_safe(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_safe(item) for item in value]
    if value is None or isinstance(value, (str, bool)):
        return value
    if isinstance(value, Real):
        number = float(value)
        return None if math.isnan(number) or math.isinf(number) else number
    try:
        number = float(value)
        return None if math.isnan(number) or math.isinf(number) else number
    except (TypeError, ValueError):
        return str(value)

def write_run_data(file_path, entries, lower_selected, upper_selected, skip=False):
    if skip:
        print('[DEBUG] Skipping write_run_data(skip = True)')
        return

    key = watchlist_key(file_path)
    os.makedirs(DATA_DIR, exist_ok=True)
    destination = os.path.join(DATA_DIR, f'{key}.json')

    payload = {
        'generatedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'watchlist': os.path.basename(file_path),
        'entries': entries,
        'comparison': {
            'lower': [item['symbol'] for item in lower_selected],
            'upper': [item['symbol'] for item in upper_selected],
        },
    }

    with open(destination, 'w') as f:
        json.dump(json_safe(payload), f, indent=2, allow_nan=False)

    print(f'[WEB] Wrote latest run data to {destination}')

async def open_database(skip = False):
    if skip:
        print('[DEBUG] Skipping open_database(skip = True)')
        return None

    if DATABASE_URL is None:
        print('[WARN] Database config not set')
        return None

    db = Prisma()
    await db.connect()

    print('[DB] Connected to database')
    return db

async def save_ticker(db, symbol, price, recommendations, percentage_change, ma50, ma200, skip = False):
    if skip:
        print('[DEBUG] Skipping save_ticker(skip = True)')
        return None

    if db is None:
        return None

    try:
        await db.stock.create({
            'symbol': symbol,
            'price': price,
            'percentageChange': percentage_change,

            'strongBuy': recommendations['strongBuy'],
            'buy': recommendations['buy'],
            'hold': recommendations['hold'],
            'sell': recommendations['sell'],
            'strongSell': recommendations['strongSell'],
            'total': recommendations['total'],

            'ma50': ma50,
            'ma200': ma200,
        })
    except Exception as e:
        print(str(e))
        print(f'[DB] Error saving ticker for [{symbol}] to database')
        return False

    print(f'[DB] Saved ticker for [{symbol}] to database')
    return True

async def close_database(db, skip = False):
    if skip:
        print('[DEBUG] Skipping close_database(skip = True)')
        return False

    if db is None:
        return False

    await db.disconnect()
    print('[DB] Disconnected from database')
    return True

async def main(file_path, skip = False) -> None:
    if skip:
        print('[INFO] "Skip" token found')
    print(f"[INFO] Input File: {file_path}")
    print("")

    timestamp_iso = time.strftime('%Y-%m-%d %H:%M:%S')
    print(f'[{timestamp_iso}] Stock Price Alert')
    watchlist = parse_watchlist(file_path)

    upper_selected = []
    lower_selected = []
    errors = []

    run_entries = {}

    db = await open_database(skip = skip)
    symbols = [item['symbol'] for item in watchlist]

    tickers = get_tickers(symbols)

    prices = get_prices(tickers)
    recommendation_list = get_recommendations(tickers)
    percentage_changes = get_percentage_change(tickers)
    moving_averages = get_moving_averages(tickers)
    valuation_measures = get_valuation_measures(tickers)

    for item in watchlist:
        symbol = item['symbol'].upper()
        price = prices.get(symbol)
        percentage_change = percentage_changes.get(symbol)

        recommendations = recommendation_list.get(symbol, build_default_recommendations())
        moving_average = moving_averages.get(symbol, {'ma50': None, 'ma200': None})
        ma50 = moving_average['ma50']
        ma200 = moving_average['ma200']
        valuation = valuation_measures.get(symbol)
        reached = {'lower': [], 'upper': []}

        entry = {
            'price': price,
            'percentageChange': percentage_change,
            'ma50': ma50,
            'ma200': ma200,
            'valuation': valuation,
            'recommendations': recommendations,
            'reached': reached,
        }

        try:
            if price is not None:
                change_display = percentage_change * 100 if percentage_change is not None else 'N/A'
                print(f'[{symbol}] Price: ${price}, Change (%): {change_display}')

                await save_ticker(db, symbol, price, recommendations, percentage_change, ma50, ma200, skip = skip)

                upper_thresholds = item['thresholds']['upper']
                lower_thresholds = item['thresholds']['lower']

                print(f'[{symbol} (${price})] Checking price change (lower)')
                lower_threshold_count = len(lower_thresholds)
                if lower_threshold_count > 0:
                    threshold_reached = []
                    for threshold in lower_thresholds:
                        if price <= threshold:
                            print(f'Price has dropped below threshold (${threshold})')
                            threshold_reached.append(threshold)
                        else:
                            print(f'Above threshold (${threshold}), ignoring...')
                    if len(threshold_reached) > 0:
                        reached['lower'] = threshold_reached
                        lower_selected.append({
                            'symbol': symbol,
                            'price': price,
                            'thresholds_reached': threshold_reached,
                            'thresholds_configured': lower_thresholds,
                            'ma50': ma50,
                            'ma200': ma200,
                            'valuation': valuation,
                        })

                print(f'[{symbol} (${price})] Checking price change (upper)')
                upper_threshold_count = len(upper_thresholds)
                if len(upper_thresholds) > 0:
                    threshold_reached = []
                    for threshold in upper_thresholds:
                        if price >= threshold:
                            print(f'Price has risen above threshold (${threshold})')
                            threshold_reached.append(threshold)
                        else:
                            print(f'Below threshold (${threshold}), ignoring...')
                    if len(threshold_reached) > 0:
                        reached['upper'] = threshold_reached
                        upper_selected.append({
                            'symbol': symbol,
                            'price': price,
                            'thresholds_reached': threshold_reached,
                            'thresholds_configured': upper_thresholds,
                            'ma50': ma50,
                            'ma200': ma200,
                            'valuation': valuation,
                        })

                print('---------------------------------------------------------------')
            else:
                print(f'[{symbol}] Price data is unavailable. Skipping ticker and recording an error instead of failing the run.')
                entry['error'] = 'Price data unavailable'
                errors.append({ 'symbol': symbol, 'error': 'Price data unavailable', 'fatal': False })

        except Exception as e:
            print(f'[{symbol}] Internal error: {e}')
            entry['error'] = 'Internal Error'
            errors.append({ 'symbol': symbol, 'error': 'Internal Error', 'stack': str(e), 'fatal': True })

        run_entries[symbol] = entry
        time.sleep(5)

    await close_database(db, skip = skip)

    lower_selected.sort(key=lambda x: len(x['thresholds_reached']) / len(x['thresholds_configured']), reverse=True)
    upper_selected.sort(key=lambda x: len(x['thresholds_reached']) / len(x['thresholds_configured']), reverse=True)

    if len(lower_selected) > 0 or len(upper_selected) > 0:
        print(f'[WEB] {len(lower_selected)} stock(s) dropped below and {len(upper_selected)} stock(s) rose above their thresholds')
    else:
        print('No stocks reached the threshold')

    write_run_data(file_path, run_entries, lower_selected, upper_selected, skip = skip)

    if len(errors) > 0:
        fatal_errors = [error for error in errors if error.get('fatal', True)]
        if len(fatal_errors) > 0:
            print('[FIN] Fail')
            raise Exception('Fatal error(s) found')
        print('[WARN] Completed with recoverable ticker errors')
        print('[FIN] Success')
        return

    print('[FIN] Success')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='A program that parse the stock data based on the provided list')

    parser.add_argument('file_path', type=str, help='The file path of the stocklist')
    parser.add_argument('skip_token', type=bool, nargs='?', default=False, help='The skip token (optional). Default to False')

    args = parser.parse_args()

    asyncio.run(main(args.file_path, skip = args.skip_token))
