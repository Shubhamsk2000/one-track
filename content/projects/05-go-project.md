@@ project | go-project | URL shortener in Go | 600 | mini | go | go-http
@@ summary
A small web service that contains most ideas of the next stage.
@@ stack
Go, net/http, SQLite, httptest
@@ skills
HTTP design, interfaces, background work, load testing
@@ body
Build a service that turns long links into short ones. It is small, and yet it contains most ideas of the next stage. You will come back to it there and ask what breaks at a million users.

```flow
Browser > Your Go server > SQLite file
```

## What it must do

- `POST /links` with `{"url": "https://..."}` answers `{"code": "aZ3k9Q"}`
- `GET /{code}` redirects to the long URL
- `GET /links/{code}/stats` gives the number of visits
- Links survive a restart

## Design questions to answer before you code

1. How do you make codes? Random, or a counter turned into letters? What if two are the same?
2. How many codes are possible with 6 characters out of 62? (62⁶, about 57 billion)
3. Redirect with **301** (permanent, browsers remember it) or **302** (temporary, every visit reaches you)? What does each do to your visit count?
4. What if someone shortens `javascript:alert(1)`? Allow only `http` and `https`.

Write your answers in the notes below. There are trade-offs, and naming them is the real skill.

## Useful pieces

Storage: `database/sql` with the driver `modernc.org/sqlite`, which needs no C compiler. Random codes: `crypto/rand`. Always pass values to SQL as parameters (`WHERE code = ?`), never by joining strings, or users can inject their own SQL.
@@ milestones
## A service with a store
- [ ] `go mod init shortener`, git, and a server with `GET /health`
- [ ] Define a `Store` interface, and an in-memory version with tests
- [ ] Add the create and redirect handlers, with `httptest` tests for good and bad input
- [ ] Validate the URL: only http and https, and a maximum length
> Done when: bad URLs get a clear error, and the tests cover it.

## Keep the data
- [ ] Write a SQLite `Store` that passes the same tests as the in-memory one
- [ ] Handle a code collision: a unique column, and a retry
- [ ] Count visits without slowing the redirect: a buffered channel and one goroutine that writes
> Done when: links survive a restart, and a slow counter doesn't slow the redirect.

## Ready for traffic
- [ ] Add timeouts, request logging, and a clean stop on Ctrl+C with `server.Shutdown`
- [ ] Run everything with `go test -race ./...`
- [ ] Load-test it with a tool such as `hey` or `wrk`, and write down the requests per second and the slowest 1%
> Done when: you know its requests per second and its slowest 1%.
@@ stretch
- Links that expire
- Custom codes, with a check for reserved words
- A QR code for every link
@@ judge
- Does the server keep serving redirects if counting is slow?
- What do you lose if it crashes at the worst moment? Is that acceptable for visit counts? For the links?
- Could a second developer run it from your README?
@@ resume
Built a URL shortener in Go with SQLite storage, asynchronous visit counting and graceful shutdown; sustained [N] requests/s at [X] ms p99.
@@ linkedin
A URL shortener looks like a weekend project. It's also a good way to learn what a web service really needs.

Mine is written in Go. Counting visits happens in the background, so that it never slows a redirect.

{result}

Next step: running it on several servers, and breaking it on purpose.

Code: {repo}
@@ reddit
r/golang
URL shortener as a learning project: background counting and a shared test suite for two stores

The in-memory store and the SQLite store pass the same tests through one interface. Visits go through a buffered channel to a single writer.

{result}

I'd appreciate comments on the shutdown order: server first, then the counter.

{repo}
