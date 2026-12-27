@@ project | miniredis | Build your own Redis | 480 | mini | systems | sd-cache
@@ summary
An in-memory key-value server that the real redis-cli can talk to, with expiry, eviction and persistence.
@@ stack
Go, TCP sockets, RESP protocol, redis-benchmark
@@ skills
Network protocols, concurrency, memory limits, benchmarking honestly
@@ body
You used a cache in the last lesson. Now build one that real Redis clients accept. It's less work than it sounds, because the protocol is simple text, and it's a strong project to talk about: everyone knows Redis, few know how it works.

```flow
redis-cli > TCP connection > Parse command > Shared map > Reply
```

## The protocol

A command arrives as a list of strings, each with its length in front. `SET name Ada` looks like this on the wire, with `\r\n` at the end of every line:

```text
*3        three parts follow
$3        the next one has 3 bytes
SET
$4
name
$3
Ada
```

Replies start with a character for their type:

| Reply | Meaning |
|---|---|
| `+OK` | short text |
| `-ERR unknown command` | an error |
| `:42` | a number |
| `$3` then `Ada` | a string of 3 bytes |
| `$-1` | nothing there |

The complete description is short: [Redis protocol specification](https://redis.io/docs/latest/develop/reference/protocol-spec/). Read lengths first and then exactly that many bytes with `io.ReadFull`, because values may contain line breaks.

You need the Redis tools for testing. On Ubuntu: `sudo apt install redis-tools`.
@@ milestones
## Speak the protocol
- [ ] Listen on port 6380 and start one goroutine per connection
- [ ] Write a parser that reads from a `bufio.Reader`. Test it with normal, split and broken input
- [ ] Refuse absurd lengths, so that one client can't make you allocate 10 GB
- [ ] Answer `PING`, and reply with an error for unknown commands
> Done when: `redis-cli -p 6380 ping` prints PONG.

## Store things
- [ ] Add `SET`, `GET`, `DEL`, `EXISTS` and `INCR` on a map behind a mutex
- [ ] Add `SET key value EX seconds`, `EXPIRE` and `TTL`
- [ ] Expire on read, and also clean up in the background. Explain in the README why you need both
- [ ] Test `INCR` from 100 goroutines with `-race`. The total must be exact
> Done when: a key with `EX 1` is gone after a second, and its memory too.

## Survive limits and restarts
- [ ] Add a maximum memory or key count, and evict the least recently used
- [ ] Write each change to an append-only file, and replay it at start
- [ ] Kill the process with `kill -9` while writing. Start it again: what's missing, and why?
- [ ] Let the user choose when to sync to disk: always, each second or never
> Done when: you can say exactly how much data each setting can lose.

## Measure
- [ ] Run `redis-benchmark -p 6380 -t set,get -n 100000 -c 50 -q` against yours, then against real Redis
- [ ] Find your slowest spot with `pprof`, improve it, and measure again
- [ ] Try pipelining with `-P 16`. Explain the difference
- [ ] Write it up: a table, what you tried, and what didn't help
> Done when: your README shows before, after and real Redis side by side.
@@ stretch
- Split the map into 16 parts with a lock each, and measure whether it helps
- Add `PUBLISH` and `SUBSCRIBE`
- Compact the append-only file while the server is running
@@ judge
- Real Redis runs commands on a single thread. Why is it still so fast?
- Which of your choices would be wrong for a database, but are fine for a cache?
@@ resume
Implemented a Redis-compatible in-memory store in Go (RESP protocol, TTL, LRU eviction, append-only persistence), reaching [N] requests/s, [X]% of Redis on the same machine.
@@ linkedin
I wanted to know what happens after you type SET in Redis, so I built my own.

It speaks the real protocol, so redis-cli and redis-benchmark work with it. It has expiry, eviction and a log that survives a restart.

What I measured: {result}

The most surprising part: [what surprised you].

Code and write-up: {repo}
@@ reddit
r/golang
I wrote a small Redis-compatible server to learn how caches work

It supports GET, SET with EX, INCR, TTL, LRU eviction and an append-only file. redis-cli and redis-benchmark work against it. It's a learning project, not a replacement for anything.

Numbers from my machine, with the commands to reproduce them in the README: {result}

What I'd like to discuss: [one real question, such as lock sharding or fsync].

{repo}
