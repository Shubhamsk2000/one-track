@@ project | gateway | LLM gateway in Go | 2100 | milestone | ai | ai-production
@@ summary
One endpoint in front of several model providers, with limits, budgets, caching and automatic failover.
@@ stack
Go, Redis, PostgreSQL, Prometheus, Grafana, Docker
@@ skills
Streaming proxies, token budgets, circuit breakers, observability, load testing
@@ body
When a company has more than one AI feature, it needs one place that answers: who spends what, who may use which model, and what happens when a provider is down. That's a gateway. It's pure infrastructure, and it joins your Go, system design and AI stages in one project. Plan about 35 hours.

```flow
Your apps > Gateway: login, limits, cache > Router > Provider A, provider B or a local model
```

## What it must do

- One API for all apps, with an own key for each app
- Pass streaming answers on without delay
- Limits by requests **and** tokens, and a monthly budget for each key
- Move to another provider when one fails, before the first word was sent
- Show cost, speed and errors for each app and model

## The hard parts

- **You don't know the cost before the answer ends.** Reserve an estimate, then correct it with the real usage
- **After the first word you can't start over.** The user has already seen half an answer
- **A client that leaves must stop the upstream call**, or you pay for text that nobody reads. Pass on `r.Context()`
- **A server-wide `WriteTimeout` cuts long streams.** Set deadlines for each request with `http.ResponseController`

## Develop without paying

Write a **fake provider** first: a small Go server that streams words with adjustable speed, and fails on command. All load tests run against it. Without it, you can't test failures, and a load test would cost real money.
@@ milestones
## Milestone 1: a proxy that streams (6 h)
- [ ] Write `DESIGN.md`: the API, the data, and what happens when each part fails
- [ ] Build the fake provider: speed, delay and error rate can be set
- [ ] Write a `Provider` interface, with one version for the fake and one for a real API
- [ ] Pass the stream on, and flush after each piece
- [ ] Stop the upstream call when the client leaves. Prove it with a test
> Done when: the time to the first token through the gateway is at most a few milliseconds longer than without it.

## Milestone 2: keys, limits and budgets (8 h)
- [ ] Keys for each app. Store only a hash, and show the key once
- [ ] Token bucket in Redis, written as a Lua script so that it's one atomic step
- [ ] Reserve estimated tokens at the start, and settle with the real number at the end
- [ ] Monthly budget: a warning at 80%, and a stop at 100%
- [ ] Decide: if Redis is down, do you let requests through or refuse them? Write down why
- [ ] Test with 200 requests at once. The budget must not be passed by more than the amount you state
> Done when: the usage table and the provider's own numbers agree.

## Milestone 3: stay up (7 h)
- [ ] Timeouts for connecting, for the first token and for a stalled stream
- [ ] Retry only before the first token, and only for temporary errors
- [ ] A circuit breaker for each provider, using the one from the reliability lesson
- [ ] Failover to a second provider or a local model. Tell the client which one answered
- [ ] Finish open streams before shutting down
> Done when: you switch a provider off under load, and new requests continue.

## Milestone 4: see everything (6 h)
- [ ] Prometheus metrics: requests, errors, time to first token, total time, tokens, cost, open streams
- [ ] A Grafana dashboard that answers: who spends the most, and is anything broken?
- [ ] A request ID through all logs. Don't log prompts by default, and explain why
- [ ] Cache for identical requests, kept apart for each app. Measure the hit rate
> Done when: a friend finds the cause of a problem you created, using the dashboard alone.

## Milestone 5: prove it (5 h)
- [ ] Load test with 50, 200 and 1,000 streams at the same time
- [ ] Record the added delay (p50, p99), memory for each stream, and the breaking point
- [ ] Find the first bottleneck with `pprof`, fix it, and measure again
- [ ] Write a script that anyone can run to repeat the test
> Done when: every number in the README comes from that script.

## Milestone 6: publish (3 h)
- [ ] README: the problem, a diagram, a quick start in under five minutes, the numbers and the limits
- [ ] A small image from a multi-stage Dockerfile, and a release with a changelog
- [ ] Compare it fairly with an existing gateway. When should people use that one?
- [ ] Write an article about the most difficult bug
> Done when: a stranger runs it from the README, and tells you what was unclear.
@@ stretch
- Route by difficulty: simple requests to a cheap model, and measure what that does to quality
- Speak the message format of a second provider on the way in
- An admin page for keys and budgets
@@ judge
- What does your gateway add in delay, and is it worth it?
- What's the worst thing someone could do with a stolen app key?
- Would you recommend it to a company of five people? Of five hundred?
@@ resume
Designed and built an LLM gateway in Go serving [N] concurrent streams with [X] ms p99 added latency: streaming proxy, per-key token budgets, caching and multi-provider failover.
Implemented atomic token-bucket limits in Redis with reserve-and-settle accounting, keeping budget overshoot under [Y]% at 200 concurrent requests.
Verified resilience by disabling a provider under load: [Z]% of new requests succeeded through circuit-breaker failover.
@@ linkedin
What happens to your AI feature when the model provider goes down?

I built a gateway in Go to find out. It sits between apps and model providers. It handles limits and budgets, and moves to another provider when one fails.

Three things that were harder than I expected:
- you only know what a request cost after it's finished
- once the first word is out, you can't switch provider
- if a user closes the tab, the model keeps writing unless you stop it

{result}

Code, design document and load test: {repo}
Demo: {demo}
@@ reddit
r/golang
I wrote an LLM gateway in Go: notes on streaming, cancellation and token budgets

It's a learning project that turned out useful. It proxies streams, limits by tokens with a Redis script, and fails over between providers.

Load test against a fake provider, with the script in the repo: {result}

Things I got wrong first: a server-wide WriteTimeout that cut long streams, and not passing the request context upstream.

If you need something proven, use an existing gateway. The README has a comparison.

{repo}
