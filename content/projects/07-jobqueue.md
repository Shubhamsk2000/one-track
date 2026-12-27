@@ project | jobqueue | Job queue on PostgreSQL | 360 | mini | systems | sd-queues
@@ summary
A background job system with retries, priorities and a dead-letter list, using only a database.
@@ stack
Python, PostgreSQL, psycopg, Docker
@@ skills
Row locking, at-least-once delivery, idempotency, crash recovery
@@ body
Many products run their background work on the database they already have, and it carries them a long way. You will build that, then try hard to break it. The transcription platform later uses this same design.

```flow
Web app adds a job > jobs table > Workers claim one each > Done, retry or dead
```

## The one query that matters

Two workers must never take the same job. `FOR UPDATE SKIP LOCKED` tells PostgreSQL to lock the row, and to step over rows that someone else has locked:

```text
UPDATE jobs
SET status = 'running', attempts = attempts + 1,
    locked_until = now() + interval '60 seconds'
WHERE id = (
    SELECT id FROM jobs
    WHERE (status = 'queued' AND run_at <= now())
       OR (status = 'running' AND locked_until < now())
    ORDER BY priority DESC, run_at
    FOR UPDATE SKIP LOCKED
    LIMIT 1
)
RETURNING id, kind, payload, attempts;
```

The second condition is the safety net. If a worker dies, its lock time runs out and another worker takes over. That also means a job **can run twice**, so every job must be safe to repeat.

## Setup

```bash
docker run --name jobs-db -e POSTGRES_PASSWORD=dev -p 127.0.0.1:5432:5432 -d postgres:17
```

```bash
pip install "psycopg[binary]" pytest
```
@@ milestones
## Claim and finish
- [ ] Create the `jobs` table: id, kind, payload (jsonb), status, priority, attempts, run_at, locked_until, last_error
- [ ] Write `enqueue(kind, payload)` and a worker loop that claims, runs and marks as done
- [ ] Queue 1,000 jobs, start 4 workers, and prove that each ran exactly once
- [ ] Remove `SKIP LOCKED` and measure again. What changed?
> Done when: you have the timing with and without it.

## Fail well
- [ ] On an error, set `run_at` into the future with growing pauses plus some randomness
- [ ] After five attempts, move the job to `dead` with the error text
- [ ] Extend `locked_until` during long jobs (a heartbeat)
- [ ] A slow worker may finish after its lock ran out. Make sure it can't overwrite the newer result: check `attempts` when you save
> Done when: `kill -9` on a worker in the middle of a job loses nothing.

## Run it like a service
- [ ] Add an idempotency key, so that queueing twice creates one job
- [ ] Finish the current job on SIGTERM, then stop
- [ ] Add a small status command: queued, running, dead, and the age of the oldest job
- [ ] Add an index that fits the claim query. Check with `EXPLAIN ANALYZE` on 100,000 rows
> Done when: you can deploy a new version of the worker while jobs are running.
@@ stretch
- Wake workers at once with `LISTEN` and `NOTIFY`, in place of asking every second
- Recurring jobs with a cron-like schedule
- A page that lists dead jobs, with a retry button
@@ judge
- At what load would you change to a dedicated queue, and which number would tell you?
- Why is the age of the oldest job a better alarm than the number of jobs?
@@ resume
Built a PostgreSQL-backed job queue in Python with SKIP LOCKED claiming, leases, exponential backoff and idempotency keys; processed [N] jobs/s with zero lost jobs under forced worker crashes.
@@ linkedin
Do you need Kafka? For my project, one SQL query was enough.

I built a background job queue on PostgreSQL. SKIP LOCKED lets many workers share a table without waiting for each other. Then I killed workers at random to see what would break.

{result}

Code: {repo}
@@ reddit
r/PostgreSQL
A job queue with SKIP LOCKED: what happened when I killed workers at random

I built a small queue to understand leases and at-least-once delivery. The bug I didn't expect was a slow worker finishing after its lease had run out, and overwriting the newer result.

{result}

Is there anything in the claim query or the index you'd change?

{repo}
