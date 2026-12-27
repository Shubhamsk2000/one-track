@@ project | sd-project | Make your shortener survive | 720 | milestone | systems | sd-news
@@ summary
Three servers, a cache and a database that keep working while you switch parts of them off.
@@ stack
Go, Docker Compose, nginx, Redis, PostgreSQL, Prometheus
@@ skills
Scaling out, caching, failure testing, capacity planning
@@ body
Take your Go URL shortener and prepare it for load and failure. You'll run a small distributed system on your own machine with Docker, and break it on purpose. Few things teach as much.

```flow
Load tester > nginx > 3 copies of your server > Redis > PostgreSQL
```

## First, the paper version

Write a design document of one or two pages with the six steps: 100 million new links a month, and 100 reads for each write. Estimate, choose, and state the cost of each choice. Only then build.

## Then build it with Docker Compose

A `compose.yaml` describes all services, and one command starts them:

```bash
docker compose up --build
```

The services find each other by name: your app connects to `redis:6379` and `postgres:5432`. Read the [Compose documentation](https://docs.docker.com/compose/) first.
@@ milestones
## Milestone 1: design on paper
- [ ] Write the design document, and commit it as `DESIGN.md`
> Done when: every choice has a stated cost, and the numbers add up.

## Milestone 2: several copies
- [ ] Write a `Dockerfile` for the server, and run one copy with Compose
- [ ] Replace SQLite with PostgreSQL, using your existing `Store` interface and tests
- [ ] Run three copies behind nginx, and check that no state is left in any one server
> Done when: you can stop any one server, and no user loses anything.

## Milestone 3: cache and limits
- [ ] Add Redis as cache-aside for redirects, with a TTL and some randomness
- [ ] Add a rate limit for creating links, shared through Redis
- [ ] Add metrics: request count, errors, p50 and p99, and the cache hit rate
> Done when: the cache hit rate is on a dashboard.

## Milestone 4: break it
- [ ] Load-test with and without the cache. Record both in a table
- [ ] Kill one app server under load. Do users notice?
- [ ] Stop Redis under load. Redirects must continue, only slower. Fix it until they do
- [ ] Write a one-page report: what broke, why, and what you changed
> Done when: your report has numbers for before and after each fix.
@@ stretch
- A read replica for statistics
- Run it on Kubernetes with `kind`
- Inject delays with Toxiproxy, and watch what times out
@@ judge
- For each box, can you say what happens when it dies, because you tried it?
- Do your measurements match your estimate? If not, why?
- Could you explain each choice with "I choose X because A, it costs B"?

This report is excellent material for job interviews. It shows evidence, not only diagrams.
@@ resume
Scaled a Go URL shortener to three replicas behind nginx with Redis caching and PostgreSQL: [N] redirects/s at [X] ms p99, [Y]% cache hit rate.
Ran failure tests (server and cache loss under load) and fixed the weaknesses found, bringing failed requests from [before]% to [after]%.
@@ linkedin
I built a small distributed system, then switched parts of it off under load.

Three servers, a cache, a database. The design looked fine on paper. Then I stopped Redis.

{result}

What I learned: a cache that everything depends on isn't a cache, it's a second database without backups.

Design document, load tests and failure report: {repo}
@@ reddit
r/ExperiencedDevs
I broke my own URL shortener on purpose. Here's what failed first

Three Go servers behind nginx, with Redis and PostgreSQL. I stopped each part under load and wrote down what users would have seen.

{result}

The report and scripts are in the repo. Which failure would you test next?

{repo}
