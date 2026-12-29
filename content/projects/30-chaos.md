@@ project | chaos | Break it on purpose | 420 | mini | systems | sd-reliability
@@ summary
Build a small shop with four services, attack it with a chaos button, and watch on a live dashboard whether your protections hold.
@@ stack
Docker Compose, Python or Go, k6, Toxiproxy
@@ skills
Timeouts, retries, circuit breakers, load tests, reading graphs
@@ body
Large companies switch off their own servers on purpose, to see what happens. This is called **chaos engineering**. It's the best way to understand reliability, and it's great fun.

```diagram
= Toxiproxy sits on the lines and makes them slow or cuts them. Your dashboard shows who suffers.
k: user | k6 / fake customers | 0,0.5
s: server | Shop | 1.2,0.5
x: no | Toxiproxy / chaos here | 2.4,0.5!
p: money | Payment | 3.6,0
r: search | Suggestions | 3.6,1
d: client | Dashboard | 1.2,1.6
k -> s
s -> x
x -> p
x -> r
s --> d: metrics
```

[Toxiproxy](https://github.com/shopify/toxiproxy) stands between your services and adds delays or cuts connections on command. [k6](https://grafana.com/docs/k6/latest/) plays hundreds of customers.

## Work like a scientist

1. Write down what's normal: "p99 under 300 ms, no failed orders"
2. **Predict** what will happen: "if recommendations are slow, the shop stays fast"
3. Break it
4. Compare. Being wrong is the point: now you've learned something

> Run this only against your own system, on your own computer.
@@ milestones
## A shop to break
- [ ] Build a shop service that needs payment and recommendations, as simple as possible
- [ ] Start everything with one command
- [ ] Write a k6 test with 50 customers, and note p50, p99 and errors
> Done when: you know your normal numbers.

## Break it without protection
- [ ] Make recommendations three seconds slow. Write your prediction first
- [ ] Cut the connection to payment
- [ ] Restart a service in the middle of a test
- [ ] Take a picture of the graph each time
> Done when: you've seen one slow service take the whole shop down.

## Protect it
- [ ] Add timeouts, and repeat the three experiments
- [ ] Add retries with random pauses. Find the case in which they make it **worse**
- [ ] Add a circuit breaker, and a shop page without recommendations
- [ ] Limit how many requests may wait
> Done when: the shop keeps selling while recommendations are down.

## Show it
- [ ] Build a page with live graphs and buttons for each kind of chaos
- [ ] Write a table: experiment, prediction, before, after
> Done when: a visitor presses a button and sees the system recover by itself.
@@ stretch
- Two copies of the shop behind a load balancer, and one of them dies
- Let the computer choose a random failure every minute while you watch
- Write the report of an outage as companies do: what happened, why, what changes
@@ judge
- Which protection helped most? Which did nothing?
- What would still take the shop down?
