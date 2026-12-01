import os
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.abspath(__file__))

JOBS = (
    {
        'name': 'US',
        'watchlist': os.environ.get('US_WATCHLIST', 'watchlist-us.json'),
        'hour': int(os.environ.get('US_CHECK_HOUR_UTC', '14')),
        'minute': int(os.environ.get('US_CHECK_MINUTE_UTC', '30')),
    },
    {
        'name': 'AU',
        'watchlist': os.environ.get('AU_WATCHLIST', 'watchlist-au.json'),
        'hour': int(os.environ.get('AU_CHECK_HOUR_UTC', '2')),
        'minute': int(os.environ.get('AU_CHECK_MINUTE_UTC', '30')),
    },
)


def next_run(job, now):
    candidate = now.replace(
        hour=job['hour'],
        minute=job['minute'],
        second=0,
        microsecond=0,
    )
    if candidate <= now:
        candidate += timedelta(days=1)
    while candidate.weekday() >= 5:
        candidate += timedelta(days=1)
    return candidate


def run_job(job):
    print(
        f'[SCHEDULER] Starting {job["name"]} check ({job["watchlist"]})',
        flush=True,
    )
    result = subprocess.run(
        [sys.executable, os.path.join(ROOT, 'main.py'), job['watchlist']],
        cwd=ROOT,
    )
    print(
        f'[SCHEDULER] {job["name"]} check finished with exit code {result.returncode}',
        flush=True,
    )


def main():
    print('[SCHEDULER] Collector started (UTC, weekdays only)', flush=True)
    for job in JOBS:
        print(
            f'[SCHEDULER] {job["name"]}: {job["watchlist"]} at '
            f'{job["hour"]:02d}:{job["minute"]:02d} UTC',
            flush=True,
        )

    while True:
        now = datetime.now(timezone.utc)
        job = min(JOBS, key=lambda item: next_run(item, now))
        run_at = next_run(job, now)
        wait_seconds = max(1, int((run_at - now).total_seconds()))
        print(
            f'[SCHEDULER] Next run: {job["name"]} at {run_at.isoformat()} '
            f'({wait_seconds}s)',
            flush=True,
        )
        time.sleep(wait_seconds)
        run_job(job)


if __name__ == '__main__':
    main()
