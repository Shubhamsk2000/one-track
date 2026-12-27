@@ project | linkcheck | Concurrent link checker | 300 | mini | go | go-sync
@@ summary
Crawl a website, check every link in parallel, and report the broken ones with the page they're on.
@@ stack
Go, goroutines, channels, context, net/http
@@ skills
Worker pools, cancellation, avoiding races and deadlocks
@@ body
This is the classic Go concurrency project, because the hard part is real: workers find new work while they work. So when are you finished?

```flow
Start URL > Queue > 10 workers > Links found > Queue again, if new
```

If you close the queue too early, a worker panics. If you never close it, the program hangs. Solving this once teaches more than ten tutorials.

## The idea that solves it

Count the open jobs. Add one **before** you queue a link, and take one away **after** its page is fully processed. When the count reaches zero, nothing is left and nothing can appear. `sync.WaitGroup` is exactly that counter.

To read links from HTML, use `golang.org/x/net/html`. To turn `../about` into a full address, use `base.Parse(href)` from `net/url`.

> Crawl only a site you own, or a local copy: `python3 -m http.server` in a folder with a few HTML files. If you do check a public site, keep it slow and respect its `robots.txt`.
@@ milestones
## Check one page
- [ ] Fetch a page with an `http.Client` that has a timeout
- [ ] Extract all links and resolve them to full addresses. Drop `mailto:` and fragments
- [ ] Check each link and print the status
- [ ] Test it with `httptest.NewServer`, including a page that returns 404
> Done when: the test finds exactly the broken link you planted.

## Make it concurrent
- [ ] Start a fixed number of workers that read from one channel
- [ ] Keep a visited set behind a mutex, so each URL is checked once
- [ ] Solve the ending with the counter described above
- [ ] Run `go test -race ./...` and fix every report
> Done when: it ends by itself, every time, on a site whose pages link in circles.

## Make it usable
- [ ] Stay on the start domain for crawling, but check external links once
- [ ] Stop cleanly on Ctrl+C with `signal.NotifyContext`, and still print the results so far
- [ ] Limit requests per host, so you don't overload anyone
- [ ] Exit with code 1 if there are broken links, so it can run in CI
- [ ] Measure 1, 5, 10 and 50 workers. Put the table in the README
> Done when: it runs in a GitHub Action on your own site.
@@ stretch
- Retry temporary failures with growing pauses
- Write the results as JSON or as a small HTML report
- Read `robots.txt` and obey it
@@ judge
- Why does more than a certain number of workers stop helping? Where is the limit?
- Can you explain to someone, on paper, why it can't deadlock?
@@ resume
Wrote a concurrent website link checker in Go using a bounded worker pool, context cancellation and per-host limits; checked [N] links in [time] and runs as a CI step.
@@ linkedin
"When is a crawler finished?" sounds like a simple question. It took me an evening.

Workers find new work while they work, so you can't just wait for the queue to be empty. The answer is to count open jobs, not queued ones.

I built this in Go to learn concurrency properly. {result}

Code: {repo}
@@ reddit
r/golang
A small concurrent link checker I wrote to learn worker pools

The part that took longest was termination: workers add to the queue they read from. I count open jobs with a WaitGroup, and close the channel when it reaches zero.

{result}

I'd appreciate a review of the shutdown path.

{repo}
