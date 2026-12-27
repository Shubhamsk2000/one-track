@@ phase | systems | System design | python
System design is deciding how the parts of a large application fit together, and knowing what each choice costs. Most courses only show diagrams. Here you **build** the important parts, in Python, so that you know why they work.
@@ lesson | sd-method | How to think about a design | 45
A design question is open: "design a chat app". There's no single right answer. There are good reasons and bad ones. Use the same six steps every time.

1. **Requirements.** What must it do? What is out of scope? Pick three to five features.
2. **Qualities.** How many users? How fast? May it lose data? May it show old data for a moment?
3. **Estimate.** Requests per second, storage, bandwidth. Rough numbers are enough.
4. **API and data.** What does a client send? What do you store, and how is it looked up?
5. **Simple design.** The fewest boxes that work. Follow one request through them.
6. **Break it.** What fails first at 10 times the load? What if this box dies? Fix that, and name the cost.

Most people jump to step 5 and draw boxes. The first four steps decide which boxes you need.

## Estimating

There are 86,400 seconds in a day, about 10⁵. So **1 million requests a day is about 12 per second**. Peaks are often two to five times the average.

```python run
daily_users = 10_000_000
reads_each = 20
writes_each = 1
seconds = 86_400

print(f"reads:  {daily_users * reads_each / seconds:,.0f} per second")
print(f"writes: {daily_users * writes_each / seconds:,.0f} per second")
print(f"storage: {daily_users * writes_each * 1_000 * 365 / 1e12:.1f} TB a year at 1 KB each")
```

What does this tell you? Reads are 20 times writes, so caching will help a lot. The writes are within reach of one good database. Storage grows by a few terabytes a year, so plan for that, but not today.

## Numbers to know roughly

| Action | Time |
|---|---|
| Read from memory | 100 nanoseconds |
| Read from an SSD | 100 microseconds |
| Round trip inside a data centre | 0.5 milliseconds |
| Round trip between continents | 150 milliseconds |

These are orders of magnitude, not exact values. The lesson in them: memory is about a thousand times faster than disk, and distance is expensive.

## Every choice has a price

There is no "best" database or architecture. Practise this sentence: **"I choose X because we need A. It costs us B, which is acceptable because C."** If you can't fill in B, you don't understand X yet.
@@ exercise
Write `estimate(daily_users, reads_per_user, writes_per_user, bytes_per_write, peak_factor)`. It returns a dict with:

- `read_qps` and `write_qps`: the average per second, rounded to whole numbers with `round`
- `peak_read_qps`: the average reads times the peak factor, rounded only at the end
- `storage_gb_per_year`: with 1 GB = 10⁹ bytes and 365 days, rounded
- `read_heavy`: `True` if there are at least 10 reads per write
@@ starter
def estimate(daily_users, reads_per_user, writes_per_user, bytes_per_write, peak_factor):
    return {}


# A photo app: 5 million users a day, 50 views and 1 upload each, 200 KB per photo
print(estimate(5_000_000, 50, 1, 200_000, 3))
@@ tests
R = lambda: estimate(5_000_000, 50, 1, 200_000, 3)
check("average reads", lambda: R()["read_qps"], 2894)
check("average writes", lambda: R()["write_qps"], 58)
check("peak reads", lambda: R()["peak_read_qps"], 8681)
check("storage per year in GB", lambda: R()["storage_gb_per_year"], 365000)
check("read heavy", lambda: (R()["read_heavy"], estimate(1000, 5, 5, 10, 2)["read_heavy"]), (True, False))
@@ solution
def estimate(daily_users, reads_per_user, writes_per_user, bytes_per_write, peak_factor):
    day = 86_400
    reads = daily_users * reads_per_user / day
    writes = daily_users * writes_per_user / day
    yearly_bytes = daily_users * writes_per_user * bytes_per_write * 365
    return {
        "read_qps": round(reads),
        "write_qps": round(writes),
        "peak_read_qps": round(reads * peak_factor),
        "storage_gb_per_year": round(yearly_bytes / 1e9),
        "read_heavy": reads_per_user >= 10 * writes_per_user,
    }


# A photo app: 5 million users a day, 50 views and 1 upload each, 200 KB per photo
print(estimate(5_000_000, 50, 1, 200_000, 3))
@@ hint
Keep the unrounded average in a name, and round only when you build the dict. 365,000 GB is 365 TB a year. That number alone tells you photos don't belong in a normal database.
@@ quiz
? About how many requests per second is 100 million a day?
- 120
+ 1,200
- 12,000
> One million a day is about 12 per second, so 100 million is about 1,200.
? What do you do first with "design a chat app"?
- Choose a database
- Draw the servers
+ Ask what it must do and for how many people
> Requirements decide everything that follows.
? What is missing from "we use a cache because it is fast"?
- A brand name
+ What it costs, such as showing old data, and why that is fine here
- The programming language
> A design decision is a trade. State both sides.
@@ lesson | sd-request | The life of a request | 40
Someone types `shop.example/cart` and presses Enter. Knowing each step tells you where time goes, and where things break.

```flow
Browser > DNS > TCP + TLS > Load balancer > App server > Database
```

1. **DNS** turns the name into an IP address. The answer is cached for a while.
2. **TCP** opens a connection, and **TLS** encrypts it. This costs a couple of round trips before any data moves, which is why connections are reused.
3. A **load balancer** picks one of several servers.
4. The **app server** checks who you are, applies the rules and asks for data.
5. The **database** finds it.
6. The answer travels back.

A **CDN** is a set of servers around the world that keep copies of images, scripts and videos near users. It shortens the most expensive part: distance.

## Latency and throughput

**Latency** is how long one request takes. **Throughput** is how many you handle per second. A wider road raises throughput but doesn't shorten the trip.

They're connected by **Little's law**: *requests in progress = arrival rate × time each takes*. At 200 requests per second taking 0.5 seconds each, 100 are always in progress. If the database slows down to 2 seconds, it becomes 400, and you may run out of connections. That's how a slow part brings down a healthy one.

## Averages lie

If 99 requests take 10 ms and one takes 5 seconds, the average is 60 ms. That describes nobody. Use **percentiles**: p50 is the middle, p99 is the value that 99% of requests stay at or below.

```python run
times = [10] * 98 + [3000, 5000]
print("average", sum(times) / len(times))
times.sort()
print("p50", times[49], " p99", times[98])
```

A page that makes 50 calls meets a slow 1% call often: 1 − 0.99⁵⁰ is about 40% of page loads.

## Designing an API

- Use nouns for things: `GET /orders/42`, `POST /orders`
- `GET` must never change anything. Browsers and crawlers repeat it freely
- Return lists in **pages**. Prefer "give me 20 after this ID" (a cursor) to "skip 100,000", which makes the database walk past them all
- Plan for change: adding fields is safe, renaming or removing them breaks clients

For live updates, a client can **poll** (ask again and again: simple but wasteful), receive **server-sent events** (one way, from server to client), or use a **WebSocket** (both ways, and the server must keep each connection open).
@@ exercise
Write two tools you will use on every system you measure:

- `percentile(times, p)`: sort the times and return the one at rank `ceil(p / 100 * n)`, counting from 1 (this is the "nearest rank" method). Don't change the input list
- `page(items, after_id, limit)`: cursor pagination. `items` are dicts sorted by `"id"`. Return a dict with `"items"`, the next `limit` items whose id is greater than `after_id`, and `"next"`, the id to pass next time, or `None` if there is nothing more
@@ starter
import math


def percentile(times, p):
    return 0


def page(items, after_id, limit):
    return {"items": [], "next": None}


print(percentile([30, 10, 20], 50))
@@ tests
check("p50", lambda: percentile([30, 10, 20], 50), 20)
check("p99 of 100 values", lambda: percentile(list(range(1, 101)), 99), 99)
check("p100 is the slowest", lambda: percentile([5, 1, 9], 100), 9)
def _same():
    t = [3, 1, 2]; r = percentile(t, 1); return r, t
check("the input is not changed", _same, (1, [3, 1, 2]))
I = [{"id": i} for i in (1, 3, 4, 8, 9)]
check("first page", lambda: page(I, 0, 2), {"items": [{"id": 1}, {"id": 3}], "next": 3})
check("the last full page has no next", lambda: page(I, 4, 2), {"items": [{"id": 8}, {"id": 9}], "next": None})
check("past the end", lambda: page(I, 9, 2), {"items": [], "next": None})
@@ solution
import math


def percentile(times, p):
    ordered = sorted(times)
    rank = math.ceil(p / 100 * len(ordered))
    return ordered[max(rank, 1) - 1]


def page(items, after_id, limit):
    rest = [item for item in items if item["id"] > after_id]
    shown = rest[:limit]
    more = len(rest) > limit
    return {"items": shown, "next": shown[-1]["id"] if more else None}


print(percentile([30, 10, 20], 50))
@@ hint
`sorted(times)` makes a new list, while `times.sort()` changes the original. Rank 1 is position 0. For paging, look at whether more than `limit` items remain, so the last page doesn't promise an empty one.
@@ quiz
? 100 requests arrive per second and each takes 2 seconds. How many are in progress?
- 50
- 100
+ 200
> Little's law: 100 × 2.
? Why look at p99 instead of the average?
+ The average hides the slow requests that real people meet
- p99 is easier to calculate
- The average is always too high
> A few very slow requests vanish in an average.
? What does a CDN mainly reduce?
- Database size
+ Distance between users and static content
- The number of users
> Copies close to the user save long round trips.
@@ lesson | sd-database | Databases and indexes | 55
The database is usually the first thing that struggles. Getting it right gives you more than any clever architecture.

## Relational databases

Data lives in tables, and rows point to each other by ID. Python includes SQLite, so you can try real SQL here:

```python run
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE users  (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE orders (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), total INTEGER);
INSERT INTO users  VALUES (1,'Asha'), (2,'Ravi'), (3,'Meera');
INSERT INTO orders VALUES (1,1,250), (2,1,100), (3,2,75);
""")
for row in db.execute("""
    SELECT u.name, COUNT(o.id), COALESCE(SUM(o.total), 0)
    FROM users u LEFT JOIN orders o ON o.user_id = u.id
    GROUP BY u.id ORDER BY 3 DESC"""):
    print(row)
```

`JOIN` connects tables. `LEFT JOIN` keeps users without orders. `GROUP BY` makes one row per user.

**Store each fact once** (this is called normalisation). If a user's name is copied into every order, renaming means changing thousands of rows, and some will be missed. Copy data on purpose only when reading has to be faster, and accept the extra work of keeping copies equal.

## Indexes

Without an index, finding `user_id = 7` means reading every row. An index is a sorted structure (a **B-tree**) that finds it in a few steps, like the index of a book.

```python run
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, user_id INT, day TEXT, total INT)")
query = "EXPLAIN QUERY PLAN SELECT * FROM orders WHERE user_id = 7 ORDER BY day"
print(db.execute(query).fetchall()[0][3])
db.execute("CREATE INDEX by_user_day ON orders (user_id, day)")
print(db.execute(query).fetchall()[0][3])
```

`SCAN` reads everything. `SEARCH ... USING INDEX` goes straight there. Ask your database for its plan before guessing.

- An index makes reads faster and **every write slower**, because it must be updated too
- In an index on `(user_id, day)`, order matters. It helps when you search by `user_id`, or by `user_id` and `day`, but not by `day` alone. Think of a phone book sorted by surname, then first name

## Transactions

Moving money takes two updates. If the program dies between them, money vanishes. A **transaction** makes them one unit: all or nothing.

This is the A in **ACID**: atomic, consistent (rules always hold), isolated (parallel transactions don't disturb each other), durable (once confirmed, it survives a crash).

## SQL or NoSQL?

| Kind | Example | Good for |
|---|---|---|
| Relational | PostgreSQL | nearly everything; relations and transactions |
| Key-value | Redis | very fast lookups by one key |
| Document | MongoDB | records whose shape varies |
| Wide column | Cassandra | huge write volume, known queries |
| Search | Elasticsearch | full-text search |

> Start with PostgreSQL unless you can name the requirement it can't meet. "It might get big" is not a requirement.
@@ exercise
Complete two functions that work on a SQLite connection with a table `accounts(id, balance)`:

- `transfer(db, src, dst, amount)`: subtract from one and add to the other **in one transaction**. If `src` doesn't have enough money or either account is missing, raise `ValueError` and leave everything unchanged
- `create_index(db)`: there is also a table `orders(id, user_id, status, day)`. Make this query fast with one index: `SELECT * FROM orders WHERE user_id = ? AND status = ? ORDER BY day`

`with db:` starts a transaction that commits at the end, or undoes everything if an error is raised inside. After an `UPDATE`, `cursor.rowcount` tells how many rows changed.
@@ starter
import sqlite3


def transfer(db, src, dst, amount):
    with db:
        db.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (amount, src))


def create_index(db):
    pass


db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER)")
db.execute("INSERT INTO accounts VALUES (1, 100), (2, 0)")
transfer(db, 1, 2, 30)
print(db.execute("SELECT * FROM accounts").fetchall())
@@ tests
import sqlite3 as _s
def _db():
    d = _s.connect(":memory:")
    d.execute("CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER)")
    d.execute("INSERT INTO accounts VALUES (1, 100), (2, 5)"); d.commit(); return d
def _try(*a):
    d = _db()
    try: transfer(d, *a); e = "ok"
    except ValueError: e = "ValueError"
    return e, d.execute("SELECT balance FROM accounts ORDER BY id").fetchall()
check("moves money", lambda: _try(1, 2, 30), ("ok", [(70,), (35,)]))
check("all of it is allowed", lambda: _try(1, 2, 100), ("ok", [(0,), (105,)]))
check("not enough money: nothing changes", lambda: _try(1, 2, 101), ("ValueError", [(100,), (5,)]))
check("missing receiver: nothing changes", lambda: _try(1, 9, 30), ("ValueError", [(100,), (5,)]))
check("missing sender: nothing changes", lambda: _try(9, 2, 30), ("ValueError", [(100,), (5,)]))
def _plan():
    d = _s.connect(":memory:")
    d.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, user_id INT, status TEXT, day TEXT, note TEXT)")
    create_index(d)
    p = " ".join(r[3] for r in d.execute("EXPLAIN QUERY PLAN SELECT * FROM orders WHERE user_id = 1 AND status = 'x' ORDER BY day"))
    return ("USING INDEX" in p or "USING COVERING INDEX" in p) and "user_id=? AND status=?" in p.replace("status=? AND user_id=?", "user_id=? AND status=?"), "TEMP B-TREE" not in p
check("the index is used for searching and sorting", _plan, (True, True))
@@ solution
import sqlite3


def transfer(db, src, dst, amount):
    with db:
        taken = db.execute(
            "UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?",
            (amount, src, amount),
        )
        if taken.rowcount != 1:
            raise ValueError("sender is missing or does not have enough")
        given = db.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (amount, dst))
        if given.rowcount != 1:
            raise ValueError("receiver is missing")


def create_index(db):
    db.execute("CREATE INDEX orders_lookup ON orders (user_id, status, day)")


db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER)")
db.execute("INSERT INTO accounts VALUES (1, 100), (2, 0)")
transfer(db, 1, 2, 30)
print(db.execute("SELECT * FROM accounts").fetchall())
@@ hint
Put the check inside the update: `... WHERE id = ? AND balance >= ?`. If no row changed, raise `ValueError` inside the `with` block and SQLite undoes the rest. For the index: first the columns you compare with `=`, then the one you sort by.
@@ quiz
? What does an extra index cost?
- Nothing
+ Slower writes and more storage
- Slower reads
> Every insert or update must also update the index.
? There is an index on `(country, city)`. Which search can't use it well?
- country = 'IN'
- country = 'IN' and city = 'Pune'
+ city = 'Pune'
> It is sorted by country first, so cities are scattered through it.
? The program crashes between two updates in one transaction. What is in the database?
+ Neither update
- The first update
- Both updates
> Atomic means all or nothing.
@@ lesson | sd-cache | Caching | 50
A **cache** keeps the results of slow work in a fast place. Because a few items usually get most of the traffic, even a small cache can take most of the load.

```flow
App > Cache (hit: 1 ms) > Database (miss: 20 ms)
```

The **hit rate** decides everything. At 90%, the average is 0.9 × 1 + 0.1 × 21 = 3 ms, and the database sees a tenth of the reads.

## Cache-aside: the usual pattern

1. Look in the cache. Found? Return it.
2. Not found: read the database, store the result with an expiry time (**TTL**), and return it.
3. When data changes: write to the database, then **delete** the cached copy.

Why delete rather than update? If two writes happen together, their cache updates can land in the wrong order and leave an old value there. A delete is always safe: the next read fetches the truth.

## What can go wrong

| Problem | What happens | A fix |
|---|---|---|
| Stale data | users see the old value | delete on write, and a TTL as a safety net |
| Stampede | a popular entry expires and 1,000 requests hit the database | let only one rebuild it while others wait |
| Expiry wave | many entries expire at the same moment | add a random amount to each TTL |
| Cold start | an empty cache after a restart | warm it up, or let traffic in slowly |

> Before adding a cache, ask: how old may this data be? A product description: an hour. A bank balance: zero. Then ask whether an index would solve it, because an index never shows old data.

## When it is full

Something has to go. **LRU** throws out the item that was used *least recently*. It's a good default, because what was used lately is likely to be used again.

To do this fast you need quick lookup **and** order. Python's `OrderedDict` has both:

```python run
from collections import OrderedDict
d = OrderedDict(a=1, b=2, c=3)
d.move_to_end("a")               # a is now the newest
print(list(d))
print(d.popitem(last=False))     # remove the oldest
```

Caches exist at every level: in the browser, in the CDN, in your process, in a shared server such as Redis, and in the database itself. The closer to the user, the faster, and the harder to clear.
@@ exercise
Build `LRUCache(capacity, load)`:

- `get(key)`: return the cached value. On a miss, call `load(key)`, store the result and return it
- using an item makes it the most recently used
- when there are more than `capacity` items, drop the least recently used
- `invalidate(key)`: forget the key; do nothing if it isn't there
- count `hits` and `misses` as attributes

Remember that `None` can be a real value: "this user doesn't exist" is worth caching too.
@@ starter
from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity, load):
        self.capacity = capacity
        self.load = load
        self.items = OrderedDict()
        self.hits = 0
        self.misses = 0

    def get(self, key):
        return self.load(key)

    def invalidate(self, key):
        pass


cache = LRUCache(2, lambda key: key.upper())
print(cache.get("a"), cache.get("a"), cache.hits, cache.misses)
@@ tests
def _mk(cap, f=lambda k: k * 10):
    calls = []
    def load(k): calls.append(k); return f(k)
    return LRUCache(cap, load), calls
def _basic():
    c, calls = _mk(2); return c.get(1), c.get(1), calls, c.hits, c.misses
check("the second read comes from the cache", _basic, (10, 10, [1], 1, 1))
def _evict():
    c, calls = _mk(2); [c.get(k) for k in (1, 2, 1, 3, 1, 2)]; return calls
check("drops the least recently USED", _evict, [1, 2, 3, 2])
def _inv():
    c, calls = _mk(2); c.get(1); c.invalidate(1); c.invalidate(99); c.get(1); return calls
check("invalidate forces a reload", _inv, [1, 1])
def _none():
    c, calls = _mk(2, lambda k: None); c.get(1); c.get(1); return calls
check("caches None as well", _none, [1])
def _size():
    c, calls = _mk(3); [c.get(k) for k in range(50)]; return len(c.items)
check("never exceeds its capacity", _size, 3)
@@ solution
from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity, load):
        self.capacity = capacity
        self.load = load
        self.items = OrderedDict()
        self.hits = 0
        self.misses = 0

    def get(self, key):
        if key in self.items:
            self.hits += 1
            self.items.move_to_end(key)
            return self.items[key]
        self.misses += 1
        value = self.load(key)
        self.items[key] = value
        if len(self.items) > self.capacity:
            self.items.popitem(last=False)
        return value

    def invalidate(self, key):
        self.items.pop(key, None)


cache = LRUCache(2, lambda key: key.upper())
print(cache.get("a"), cache.get("a"), cache.hits, cache.misses)
@@ hint
Ask `if key in self.items`, not `if self.items.get(key)`, or a cached `None` looks like a miss. On a hit, call `move_to_end`. After storing, remove the oldest with `popitem(last=False)` if there are too many.
@@ quiz
? Data changed. What is the safe thing to do with the cached copy?
+ Delete it after writing the database
- Update it before writing the database
- Wait for users to complain
> The next read loads the fresh value. Parallel updates to the cache can land in the wrong order.
? A popular entry expires and a thousand requests hit the database at once. What is it called?
- Cold start
+ A cache stampede
- Eviction
> Let one request rebuild the entry while the others wait or get the old value.
? Which data should you not serve from a cache with a one-hour TTL?
- A product photo
- A list of countries
+ The balance used to approve a payment
> A decision about money needs the current value.
@@ lesson | sd-scaling | Scaling out and load balancing | 50
When one server isn't enough, you have two ways:

- **Scale up:** a bigger machine. Simple, no code changes, but there's a limit, and it's still one machine that can fail
- **Scale out:** more machines. Nearly no limit, and it survives failures, but now you have a distributed system

Scale up first. It's cheaper than your time for longer than most people think.

## Stateless servers

To scale out, any server must be able to handle any request. So servers can't keep anything important in their own memory or disk. Sessions go to a shared store such as Redis, files to object storage such as S3, and data to the database. Then you can add, remove or restart servers freely.

```flow
Users > Load balancer > Many identical app servers > Shared cache and database
```

## Choosing a server

- **Round robin:** take turns. Fine when requests are similar
- **Least connections:** the one that's least busy. Better when some requests are slow
- **By hash of a key:** the same user always goes to the same server. Useful for caches

The balancer asks every server regularly "are you healthy?" and stops sending traffic to the ones that don't answer. Who balances the balancer? You run two, with one ready to take over. In the cloud, this is done for you.

## The trouble with modulo

To spread keys over cache servers you might write `server = hash(key) % number_of_servers`. Watch what happens when you add one:

```python run
import hashlib
def h(text): return int(hashlib.md5(text.encode()).hexdigest(), 16)

keys = [f"user{i}" for i in range(10_000)]
moved = sum(h(k) % 4 != h(k) % 5 for k in keys)
print(f"{moved / len(keys):.0%} of keys moved to another server")
```

About 80% of the cache is suddenly in the wrong place, and the database gets all those reads.

## Consistent hashing

Imagine a clock face. Hash each **server** to a position on it, and each **key** as well. A key belongs to the first server found going clockwise.

If you add a server, it takes over only the stretch just before it. With 5 servers instead of 4, only about a fifth of the keys move.

With one position each, some servers get large stretches by bad luck. So each server gets many positions, called **virtual nodes**. This idea is used in distributed caches and databases such as Cassandra.

(Why `md5` and not Python's `hash()`? For strings, `hash()` gives different results each time Python starts. All your servers must agree. We need spread here, not security.)
@@ exercise
Build `HashRing(vnodes=100)` with:

- `add(server)`: place the server at `vnodes` positions, using `position(f"{server}#{i}")`
- `remove(server)`: take all of them away
- `get(key)`: the server responsible for the key, or `None` if the ring is empty

Keep a sorted list of positions. `bisect.bisect(positions, x)` finds where `x` would go, without checking them all.
@@ starter
import bisect
import hashlib


def position(text):
    return int(hashlib.md5(text.encode()).hexdigest(), 16)


class HashRing:
    def __init__(self, vnodes=100):
        self.vnodes = vnodes
        self.positions = []  # sorted
        self.owner = {}      # position -> server

    def add(self, server):
        pass

    def remove(self, server):
        pass

    def get(self, key):
        return None


ring = HashRing()
for name in ["a", "b", "c"]:
    ring.add(name)
print([ring.get(f"user{i}") for i in range(6)])
@@ tests
K = [f"user{i}" for i in range(5000)]
def _r(names, v=100):
    r = HashRing(v); [r.add(n) for n in names]; return r
check("an empty ring", lambda: _r([]).get("x"), None)
check("the same key, the same server", lambda: (_r("abc").get("k") == _r("cab").get("k"), _r("abc").get("k") in set("abc")), (True, True))
def _spread():
    r = _r("abcd"); c = {}
    for k in K: c[r.get(k)] = c.get(r.get(k), 0) + 1
    return len(c) == 4 and min(c.values()) > 5000 / 4 * 0.6
check("the load is spread fairly", _spread)
def _add():
    r = _r("abcd"); before = {k: r.get(k) for k in K}; r.add("e")
    moved = [k for k in K if r.get(k) != before[k]]
    return 0.08 < len(moved) / len(K) < 0.35, all(r.get(k) == "e" for k in moved)
check("adding a server moves only a small part, and only to it", _add, (True, True))
def _rm():
    r = _r("abcd"); before = {k: r.get(k) for k in K}; r.remove("b")
    return all(r.get(k) == before[k] for k in K if before[k] != "b"), "b" in {r.get(k) for k in K}
check("removing a server leaves the other keys alone", _rm, (True, False))
@@ solution
import bisect
import hashlib


def position(text):
    return int(hashlib.md5(text.encode()).hexdigest(), 16)


class HashRing:
    def __init__(self, vnodes=100):
        self.vnodes = vnodes
        self.positions = []  # sorted
        self.owner = {}      # position -> server

    def add(self, server):
        for i in range(self.vnodes):
            p = position(f"{server}#{i}")
            bisect.insort(self.positions, p)
            self.owner[p] = server

    def remove(self, server):
        self.positions = [p for p in self.positions if self.owner[p] != server]
        self.owner = {p: s for p, s in self.owner.items() if s != server}

    def get(self, key):
        if not self.positions:
            return None
        i = bisect.bisect(self.positions, position(key))
        return self.owner[self.positions[i % len(self.positions)]]


ring = HashRing()
for name in ["a", "b", "c"]:
    ring.add(name)
print([ring.get(f"user{i}") for i in range(6)])
@@ hint
`bisect.insort(list, x)` inserts and keeps the list sorted. In `get`, a key after the last position must wrap around to the first, because it is a circle: use `i % len(self.positions)`.
@@ quiz
? Why should app servers be stateless?
+ Any server can then handle any request, so you can add or lose servers freely
- Stateless code is shorter
- State is not allowed in the cloud
> Shared state lives in a database, cache or object store.
? With 9 servers and consistent hashing, you add a tenth. About how many keys move?
- 90%
- 50%
+ 10%
> Only the new server's share, about 1 in 10.
? What are virtual nodes for?
- Saving memory
+ Spreading the load more evenly
- Encrypting keys
> Many positions per server smooth out bad luck in the hashing.
@@ lesson | sd-distributed | Replication, sharding and consistency | 50
Now the data itself has to live on several machines. There are two different reasons, with two different tools.

## Replication: copies of the same data

One **leader** takes the writes, and **followers** copy them. Reads can go to any copy. If the leader dies, a follower takes over.

The catch is **replication lag**. You save your profile, the next page reads from a follower that's half a second behind, and your change seems lost. A common fix: for a short time after a user writes, send that user's reads to the leader ("read your own writes").

- **Synchronous** copying: the write waits for the follower. Nothing is lost, but writes are slower and stop if the follower is down
- **Asynchronous** copying: the write returns at once. It's fast, but a crash can lose the last moments

## Sharding: different data on each machine

When writes or size exceed one machine, split the data. Each part is a **shard**. The **shard key** decides everything:

| Shard by | Result |
|---|---|
| `user_id` (hashed) | even spread; one user's data is together |
| date | all of today's writes hit one shard: a **hot spot** |
| country | uneven sizes |

Queries that include the shard key are fast. Others must ask every shard. Transactions across shards are difficult. So shard **last**: first indexes, then a cache, then replicas, then a bigger machine.

## CAP, in plain words

Networks break. When two halves of your system can't talk, you must choose:

- **Consistency:** refuse to answer rather than risk a wrong answer. For payments and stock
- **Availability:** answer with what you have, even if it's old. For feeds and like counts

You don't choose once for the whole system. You choose for each feature.

**Eventual consistency** means: if writes stop, all copies become equal after a while. That's fine for a like count and not for an account balance.

## Quorums

Keep N copies. A write waits for W of them, a read asks R of them. If **R + W > N**, the two groups overlap, so at least one copy in every read has the newest value.

```python run
N = 3
for W, R in [(1, 1), (2, 2), (3, 1)]:
    print(f"W={W} R={R}", "overlap: sees the latest" if R + W > N else "may read old data")
```

With N=3, W=2, R=2, one machine can fail and everything still works. (Real systems have more special cases, such as writes that reach only some copies, but this is the core.)
@@ exercise
Build a store with quorums. You get a list of `Replica` objects. Each may be down, and then raises `ConnectionError`.

- `QuorumStore(replicas, w, r)`
- `put(key, value, version)`: write to all replicas that are reachable. If fewer than `w` succeeded, raise `RuntimeError`
- `get(key)`: ask the replicas until `r` have answered. Return the value with the **highest version**, or `None` if none of them has it. If fewer than `r` can answer, raise `RuntimeError`
- **read repair:** after a `get`, write the newest value to those replicas you asked that had an older one or none
@@ starter
class Replica:
    def __init__(self):
        self.data = {}   # key -> (version, value)
        self.up = True

    def read(self, key):
        if not self.up:
            raise ConnectionError
        return self.data.get(key)          # (version, value) or None

    def write(self, key, version, value):
        if not self.up:
            raise ConnectionError
        self.data[key] = (version, value)


class QuorumStore:
    def __init__(self, replicas, w, r):
        self.replicas, self.w, self.r = replicas, w, r

    def put(self, key, value, version):
        pass

    def get(self, key):
        return None


store = QuorumStore([Replica(), Replica(), Replica()], w=2, r=2)
store.put("name", "Asha", version=1)
print(store.get("name"))
@@ tests
def _s(w=2, r=2):
    rs = [Replica() for _ in range(3)]; return rs, QuorumStore(rs, w, r)
def _rw():
    rs, s = _s(); s.put("k", "v", 1); return s.get("k"), s.get("nope")
check("write, then read", _rw, ("v", None))
def _one():
    rs, s = _s(); rs[0].up = False; s.put("k", "v", 1); return s.get("k")
check("works with one replica down", _one, "v")
def _two():
    rs, s = _s(); rs[0].up = rs[1].up = False; s.put("k", "v", 1)
raises("a write fails with two down", _two, RuntimeError)
def _twor():
    rs, s = _s(); s.put("k", "v", 1); rs[0].up = rs[1].up = False; s.get("k")
raises("a read fails with two down", _twor, RuntimeError)
def _stale():
    rs, s = _s(); s.put("k", "old", 1); rs[0].up = False; s.put("k", "new", 2); rs[0].up = True
    return s.get("k"), rs[0].data["k"]
check("the newest version wins, and the old copy is repaired", _stale, ("new", (2, "new")))
def _miss():
    rs, s = _s(); rs[0].up = False; s.put("k", "v", 1); rs[0].up = True; s.get("k"); return rs[0].data.get("k")
check("a copy that missed the write is repaired", _miss, (1, "v"))
@@ solution
class Replica:
    def __init__(self):
        self.data = {}   # key -> (version, value)
        self.up = True

    def read(self, key):
        if not self.up:
            raise ConnectionError
        return self.data.get(key)          # (version, value) or None

    def write(self, key, version, value):
        if not self.up:
            raise ConnectionError
        self.data[key] = (version, value)


class QuorumStore:
    def __init__(self, replicas, w, r):
        self.replicas, self.w, self.r = replicas, w, r

    def put(self, key, value, version):
        written = 0
        for replica in self.replicas:
            try:
                replica.write(key, version, value)
                written += 1
            except ConnectionError:
                pass
        if written < self.w:
            raise RuntimeError(f"only {written} of {self.w} writes succeeded")

    def get(self, key):
        answers = []  # (replica, what it had)
        for replica in self.replicas:
            if len(answers) == self.r:
                break
            try:
                answers.append((replica, replica.read(key)))
            except ConnectionError:
                pass
        if len(answers) < self.r:
            raise RuntimeError("not enough replicas answered")
        found = [answer for _, answer in answers if answer is not None]
        if not found:
            return None
        newest = max(found, key=lambda answer: answer[0])
        for replica, answer in answers:
            if answer is None or answer[0] < newest[0]:
                try:
                    replica.write(key, *newest)
                except ConnectionError:
                    pass
        return newest[1]


store = QuorumStore([Replica(), Replica(), Replica()], w=2, r=2)
store.put("name", "Asha", version=1)
print(store.get("name"))
@@ hint
In `get`, collect pairs of (replica, answer) so you know whom to repair. A replica that answers `None` still counts as an answer. Find the newest with `max(found, key=lambda a: a[0])`.
@@ quiz
? You save a change, reload, and see the old value. Most likely cause?
+ The read went to a follower that lags behind
- The database lost the write
- The index is missing
> Send a user's reads to the leader for a short time after they write.
? Which shard key creates a hot spot for a log of events?
- A hash of the event ID
+ The current date
- A hash of the user ID
> All of today's writes would go to one shard.
? With N=5 and W=3, what is the smallest R that always overlaps?
- 2
+ 3
- 5
> R + W must be greater than N, so R must be at least 3.
@@ lesson | sd-queues | Queues and idempotency | 50
A user orders something. You must charge the card, send an email, update the warehouse and create an invoice. If the user waits for all of it, they wait on the slowest part, and one broken email server blocks sales.

```flow
Web request > Save order > Queue > Workers (email, invoice, warehouse)
```

Do what the user needs **now**, and put the rest in a **queue**. Workers take jobs at their own speed.

- **Decoupling:** the email service can be down for ten minutes and nothing is lost
- **Smoothing:** a sudden peak becomes a longer queue instead of a crash
- **Scaling:** more jobs, more workers

The price: results come later, there's one more system to run, and you must watch the queue's length. If jobs arrive faster than they're done, the queue grows forever. Set a maximum, and slow down or refuse new work when you reach it. That's called **backpressure**.

## Queue or log?

- A **job queue** (RabbitMQ, SQS): each job goes to one worker and is then deleted
- A **log** (Kafka): messages stay for a set time, and many independent readers each keep their own place. Order holds only within one partition

## Things arrive twice

A worker takes a job, does it, and crashes before saying "done". The queue doesn't know, so it gives the job to someone else. Most queues therefore promise **at-least-once** delivery. Duplicates are normal, not rare.

So make your work **idempotent**: doing it twice has the same effect as doing it once.

- `SET status = 'paid'` is idempotent. `balance = balance - 100` is not
- For the rest, give each operation a unique **idempotency key**, record it when it's done, and skip it if you see it again

The same applies to payment APIs. The client creates the key, so if the network dies and it retries, the customer is charged once.

> The record of the key and the effect itself must be saved **in the same transaction**. Otherwise a crash between them brings the problem back.

## When a job keeps failing

Retry a few times, waiting longer each time. After that, move it to a **dead-letter queue** for a person to look at. Without one, a single bad message can block everything behind it.
@@ exercise
Write `Worker(handler, max_attempts)` with a method `run(jobs)`. Each job is a dict with an `"id"` and other data, and `jobs` may contain the same job twice.

- Call `handler(job)` for each job in order
- A job whose ID has already **succeeded** is skipped
- If the handler raises an error, put the job at the back of the queue, until it has been tried `max_attempts` times in total. Then add it to `self.dead` once
- `self.done` is a list of the IDs that succeeded, in order. It must remember them across several calls of `run`
- Skip duplicates of a job that is already dead
@@ starter
from collections import deque


class Worker:
    def __init__(self, handler, max_attempts=3):
        self.handler = handler
        self.max_attempts = max_attempts
        self.done = []
        self.dead = []

    def run(self, jobs):
        queue = deque(jobs)
        while queue:
            job = queue.popleft()
            # queue.append(job) puts it at the back


w = Worker(lambda job: print("charging", job["amount"]))
w.run([{"id": "a", "amount": 100}, {"id": "a", "amount": 100}])
print(w.done)
@@ tests
def _w(fail=None, n=3):
    fail = dict(fail or {}); calls = []
    def h(j):
        calls.append(j["id"])
        if fail.get(j["id"], 0) > 0: fail[j["id"]] -= 1; raise RuntimeError("x")
    return Worker(h, n), calls
J = lambda s: [{"id": c} for c in s]
def _dup():
    w, c = _w(); w.run(J("aba")); return c, w.done
check("a duplicate has no second effect", _dup, (["a", "b"], ["a", "b"]))
def _again():
    w, c = _w(); w.run(J("a")); w.run(J("ab")); return c
check("remembers across runs", _again, ["a", "b"])
def _retry():
    w, c = _w({"a": 1}); w.run(J("ab")); return c, w.done
check("a failed job goes to the back and is retried", _retry, (["a", "b", "a"], ["b", "a"]))
def _dead():
    w, c = _w({"a": 99}); w.run(J("ab")); return c.count("a"), [j["id"] for j in w.dead], w.done
check("gives up after three attempts", _dead, (3, ["a"], ["b"]))
def _deaddup():
    w, c = _w({"a": 99}); w.run(J("aa")); return c.count("a"), len(w.dead)
check("a duplicate of a failing job adds no attempts", _deaddup, (3, 1))
@@ solution
from collections import deque


class Worker:
    def __init__(self, handler, max_attempts=3):
        self.handler = handler
        self.max_attempts = max_attempts
        self.done = []
        self.dead = []
        self.finished = set()  # succeeded or dead
        self.attempts = {}

    def run(self, jobs):
        queue = deque(jobs)
        while queue:
            job = queue.popleft()
            key = job["id"]
            if key in self.finished:
                continue
            try:
                self.handler(job)
            except Exception:
                self.attempts[key] = self.attempts.get(key, 0) + 1
                if self.attempts[key] >= self.max_attempts:
                    self.dead.append(job)
                    self.finished.add(key)
                else:
                    queue.append(job)
            else:
                self.done.append(key)
                self.finished.add(key)


w = Worker(lambda job: print("charging", job["amount"]))
w.run([{"id": "a", "amount": 100}, {"id": "a", "amount": 100}])
print(w.done)
@@ hint
Keep two things on `self`: a set of finished IDs (succeeded or dead) and a dict of attempts per ID. Check the set first. `try / except / else` separates failure from success clearly.
@@ quiz
? What does at-least-once delivery mean for your code?
- Nothing special
+ It must cope with receiving the same message twice
- Messages may be lost
> A worker can crash after the work but before confirming it.
? Which operation is idempotent?
+ Set the order's status to "shipped"
- Add 10 points to the user
- Send a text message
> Doing it again changes nothing.
? The queue grows all day. What does it mean?
- The queue is broken
+ Work arrives faster than it is done
- Messages are duplicated
> Add workers, make jobs faster, or limit what comes in.
@@ lesson | sd-ratelimit | Rate limiting | 45
A rate limit says how often someone may call you. It protects you from overload, abuse and bugs in other people's loops. In AI apps, it also protects your bill, because each call costs money.

When the limit is reached, answer **429 Too Many Requests** with a `Retry-After` header.

## Ways to count

- **Fixed window:** 100 per minute, counter reset every minute. Simple. Its weakness: 100 requests at 0:59 and 100 more at 1:00 is 200 in two seconds
- **Sliding log:** remember the time of each request in the last 60 seconds. Exact, but uses memory for each request
- **Token bucket:** the usual choice

## Token bucket

Picture a bucket that holds up to 10 tokens and gets 2 new ones each second. Each request takes one. If it's empty, the request is refused.

So short bursts are fine (up to 10), and the long-term average can't pass 2 per second. You store just two numbers per user: the tokens and the time of the last update.

You don't need a timer to fill the bucket. Work out what should have been added when the next request comes:

```python run
capacity, rate = 10, 2
tokens, last = 0, 100.0

now = 103.0                                   # three seconds later
tokens = min(capacity, tokens + (now - last) * rate)
print(tokens)
```

This trick, calculating state on demand rather than updating it all the time, is useful in many places.

## With many servers

If each of 10 servers keeps its own counters, a user gets 10 times the limit. Keep the counters in a shared store such as Redis. And do the check and the update as **one atomic step** (a Lua script in Redis). Otherwise two servers can both read "1 token left", and both allow the request.

What if Redis is down? Either allow everything (**fail open**: users are happy, you're unprotected) or refuse everything (**fail closed**: safe, but you're offline). For most apps, open is right. For login attempts, closed.

## What to limit by

By user or API key when there is a login. By IP address otherwise, but remember that a whole office can share one. For expensive operations, limit by **cost**: a request that uses 10 times the resources takes 10 tokens.
@@ exercise
Build `RateLimiter(capacity, rate, now)`:

- each `user` has their own bucket, which starts full
- `allow(user, cost=1)`: returns `(True, 0)` and takes `cost` tokens if there are enough. Otherwise it returns `(False, seconds)`, where `seconds` is how long until there will be enough, and takes nothing
- a request that costs more than the capacity can never succeed: raise `ValueError`

`now()` returns the time in seconds.
@@ starter
import time


class RateLimiter:
    def __init__(self, capacity, rate, now=time.monotonic):
        self.capacity = capacity
        self.rate = rate
        self.now = now
        self.buckets = {}  # user -> (tokens, last update)

    def allow(self, user, cost=1):
        return (True, 0)


limiter = RateLimiter(capacity=2, rate=1)
print([limiter.allow("asha")[0] for _ in range(4)])
@@ tests
class _C:
    t = 100.0
    def __call__(self): return self.t
def _l(cap=3, rate=2):
    c = _C(); return c, RateLimiter(cap, rate, c)
def _burst():
    c, l = _l(); return [l.allow("u")[0] for _ in range(4)]
check("a burst up to the capacity", _burst, [True, True, True, False])
def _wait():
    c, l = _l(); [l.allow("u") for _ in range(3)]; return l.allow("u"), l.allow("u", 2)
check("says how long to wait", _wait, ((False, 0.5), (False, 1.0)))
def _refill():
    c, l = _l(); [l.allow("u") for _ in range(3)]; c.t += 1; return [l.allow("u")[0] for _ in range(3)]
check("refills over time", _refill, [True, True, False])
def _cap():
    c, l = _l(); l.allow("u"); c.t += 1000; return [l.allow("u")[0] for _ in range(4)]
check("never holds more than the capacity", _cap, [True, True, True, False])
def _part():
    c, l = _l(1, 1); l.allow("u"); c.t += 0.5; a = l.allow("u")[0]; c.t += 0.5; return a, l.allow("u")[0]
check("refused requests don't lose progress", _part, (False, True))
def _users():
    c, l = _l(1); l.allow("a"); return l.allow("b")[0]
check("users are separate", _users, True)
raises("an impossible cost", lambda: _l()[1].allow("u", 4), ValueError)
@@ solution
import time


class RateLimiter:
    def __init__(self, capacity, rate, now=time.monotonic):
        self.capacity = capacity
        self.rate = rate
        self.now = now
        self.buckets = {}  # user -> (tokens, last update)

    def allow(self, user, cost=1):
        if cost > self.capacity:
            raise ValueError("cost is larger than the bucket")
        now = self.now()
        tokens, last = self.buckets.get(user, (self.capacity, now))
        tokens = min(self.capacity, tokens + (now - last) * self.rate)
        allowed = tokens >= cost
        if allowed:
            tokens -= cost
        self.buckets[user] = (tokens, now)
        if allowed:
            return (True, 0)
        return (False, (cost - tokens) / self.rate)


limiter = RateLimiter(capacity=2, rate=1)
print([limiter.allow("asha")[0] for _ in range(4)])
@@ hint
First refill: `min(capacity, tokens + passed * rate)`. Then decide. Always save the refilled tokens **together with** the new time, also when you refuse. The waiting time is the missing tokens divided by the rate.
@@ quiz
? What is the weakness of a fixed window counter?
- It needs too much memory
+ Twice the limit can pass around the reset
- It cannot be shared
> A full window's worth just before the reset, and another just after.
? A token bucket has capacity 20 and rate 5 per second. What is allowed?
+ Bursts of 20, and 5 per second in the long run
- Exactly 5 every second and never more
- 100 per second
> The capacity sets the burst; the rate sets the average.
? Ten servers each count on their own. What happens to a limit of 100?
- It stays 100
+ A user may get up to 1,000
- It becomes 10
> The counters need to be shared, and updated atomically.
@@ lesson | sd-reliability | Staying up when things fail | 50
With enough machines, something is always broken. A reliable system isn't one where nothing fails. It's one where failures stay small.

## The four basics

1. **Timeouts** on every network call. Without one, a stuck service holds your threads until you're stuck too
2. **Retries**, but only for temporary failures, only for idempotent operations, and only a few
3. **Backoff with jitter:** wait 1, 2, 4 seconds, each with a random part. Without the randomness, all clients retry at the same moment and knock the service down again
4. **Circuit breakers**, explained below

Watch out for multiplied retries. If three layers each try 3 times, one click becomes 27 calls to a service that's already struggling. Retry in one layer only.

```python run
import random
random.seed(4)
for attempt in range(5):
    limit = min(30, 1 * 2 ** attempt)
    print(f"attempt {attempt + 1} failed, wait {random.uniform(0, limit):.1f}s (at most {limit}s)")
```

## Circuit breaker

If a service has failed the last five times, call number six will probably fail as well, after making your user wait for the timeout. A breaker works like the one in your home:

- **Closed:** normal. Count failures in a row
- **Open:** after too many, fail immediately without calling. The service gets room to recover
- **Half-open:** after a while, let one call through. If it works, close. If not, open again

While it is open, give the user something: cached data, a simpler page, or an honest message. This is **graceful degradation**. A shop whose recommendations are down should still sell.

## Seeing what happens

You can't fix what you can't see. Three kinds of signals:

- **Metrics:** numbers over time. Start with traffic, errors, latency (p50 and p99), and how full things are
- **Logs:** what happened, as structured data with a **request ID**, so that you can follow one request everywhere
- **Traces:** where the time went, across services

Set a target, called an **SLO**: "99.9% of requests succeed, measured over 30 days". That allows about 43 minutes of failure a month, your **error budget**. If there's budget left, ship features. If it's gone, work on stability. Alert on what users feel, not on every high CPU.

```python run
for target in [99, 99.9, 99.99]:
    print(f"{target}% allows {30 * 24 * 60 * (100 - target) / 100:.1f} minutes of failure in 30 days")
```

## Availability adds up

If a request needs three services, each up 99.9% of the time, you get 0.999³ = 99.7%. Every needed dependency lowers it. Two independent copies raise it. So ask about every box in your design: *what happens when this one dies?*
@@ exercise
Build `CircuitBreaker(threshold, cooldown, now)` with a method `call(f)`:

- **closed:** run `f()` and return its result. If it raises an error, pass the error on, and count it. A success resets the count. After `threshold` failures in a row, open
- **open:** raise `CircuitOpen` at once, without running `f`. When `cooldown` seconds or more have passed since it opened, become half-open
- **half-open:** let one call through. Success closes the breaker. Failure opens it again, for a whole new cooldown

Keep the attribute `state` up to date: `"closed"` or `"open"`.
@@ starter
import time


class CircuitOpen(Exception):
    pass


class CircuitBreaker:
    def __init__(self, threshold, cooldown, now=time.monotonic):
        self.threshold = threshold
        self.cooldown = cooldown
        self.now = now
        self.state = "closed"

    def call(self, f):
        return f()


breaker = CircuitBreaker(threshold=2, cooldown=30)
print(breaker.call(lambda: "fine"))
@@ tests
class _C:
    t = 0
    def __call__(self): return self.t
def _bad(): raise KeyError("down")
def _do(b, f):
    try: return b.call(f)
    except CircuitOpen: return "OPEN"
    except KeyError: return "fail"
def _b():
    c = _C(); return c, CircuitBreaker(2, 30, c)
def _open():
    c, b = _b(); return [_do(b, _bad) for _ in range(3)], b.state
check("opens after two failures", _open, (["fail", "fail", "OPEN"], "open"))
def _reset():
    c, b = _b(); _do(b, _bad); _do(b, lambda: 1); _do(b, _bad); return b.state
check("a success resets the count", _reset, "closed")
def _nocall():
    c, b = _b(); _do(b, _bad); _do(b, _bad); n = []; _do(b, lambda: n.append(1)); return n
check("does not call while open", _nocall, [])
def _recover():
    c, b = _b(); _do(b, _bad); _do(b, _bad); c.t = 29; x = _do(b, lambda: 1); c.t = 30; return x, _do(b, lambda: 2), b.state
check("recovers after the cooldown", _recover, ("OPEN", 2, "closed"))
def _re():
    c, b = _b(); _do(b, _bad); _do(b, _bad); c.t = 30; x = _do(b, _bad); c.t = 59; y = _do(b, lambda: 1); c.t = 60; return x, y, _do(b, lambda: 1)
check("one failure in half-open opens it for a full cooldown", _re, ("fail", "OPEN", 1))
def _after():
    c, b = _b(); _do(b, _bad); _do(b, _bad); c.t = 30; _do(b, lambda: 1); _do(b, _bad); return b.state
check("counts from zero after recovering", _after, "closed")
@@ solution
import time


class CircuitOpen(Exception):
    pass


class CircuitBreaker:
    def __init__(self, threshold, cooldown, now=time.monotonic):
        self.threshold = threshold
        self.cooldown = cooldown
        self.now = now
        self.state = "closed"
        self.failures = 0
        self.opened_at = None

    def call(self, f):
        trial = False
        if self.state == "open":
            if self.now() - self.opened_at < self.cooldown:
                raise CircuitOpen("not calling, the service was failing")
            trial = True  # half-open: this one call decides
        try:
            result = f()
        except Exception:
            self.failures += 1
            if trial or self.failures >= self.threshold:
                self.state = "open"
                self.opened_at = self.now()
            raise
        self.state = "closed"
        self.failures = 0
        return result


breaker = CircuitBreaker(threshold=2, cooldown=30)
print(breaker.call(lambda: "fine"))
@@ hint
Remember `failures` and `opened_at`. When open and the cooldown has passed, let the call through and note that it is a trial. A failed trial sets `opened_at` to now. Use a bare `raise` to pass the original error on.
@@ quiz
? Why add randomness to retry waits?
- To make testing harder
+ So that clients don't all retry at the same moment
- To make the average wait shorter
> Synchronised retries hit a recovering service like a wave.
? What does an open circuit breaker do?
+ Fails at once without calling the service
- Lets all calls through
- Restarts the service
> Users don't wait for a timeout, and the service gets room to recover.
? Your target is 99.9% over 30 days. How much failure is that?
- About 4 minutes
+ About 43 minutes
- About 7 hours
> 0.1% of 43,200 minutes.
@@ lesson | sd-news | Worked example: a news feed | 60
Let's use the six steps on a classic: people post, follow others, and see a feed of recent posts. Before you read each part, stop and write down your own answer. That's where the learning happens.

## 1. Requirements

Post a text. Follow someone. See the newest posts of the people you follow. Out of scope: comments, ads, ranking by interest.

## 2. Qualities

10 million daily users. The feed must open fast (p99 under 200 ms). A post may take a few seconds to appear. Losing a post is not acceptable.

## 3. Estimate

Each user opens the feed 10 times a day and posts 0.2 times.

- Feed reads: 100 million a day, about 1,200 per second, perhaps 5,000 at peak
- Posts: 2 million a day, about 23 per second

There are 50 reads for each write. **So do the work when writing, not when reading.** This one number shapes the whole design.

## 4. API and data

- `POST /posts`, `POST /follows`, `GET /feed?after=<cursor>`
- `posts(id, author_id, text, created_at)`, index on `(author_id, created_at)`
- `follows(follower_id, author_id)`, an index for each direction

## 5. Simple design, two ways

**Pull:** when you open the feed, find everyone you follow, fetch their latest posts, and merge. Posting is cheap. Reading is expensive, and it's done 50 times more often.

**Push (fan-out on write):** when someone posts, put the post's ID in the ready-made feed of every follower. Reading is one lookup. Posting costs one write for each follower.

```flow
Author > Post service > Database > Queue > Fan-out workers > Feed cache
Reader > Feed service > Feed cache > Post cache
```

The post is saved to the database **first**, then the queue does the rest. If a worker crashes, the job runs again. Adding the same ID twice to a sorted set changes nothing, so the work is idempotent.

## 6. Break it

*Someone with 20 million followers posts.* Push means 20 million writes for a single post, and minutes of delay. The answer is a **hybrid**: push for normal authors, pull for the few with huge audiences, and merge the two when reading.

*The feed cache dies.* Feeds can be rebuilt with the pull method. Slower, but nothing is lost, because the cache is never the only copy.

*Memory.* 10 million feeds of 500 IDs of 8 bytes is 40 GB of raw IDs, and several times that with overhead. A few cache servers. Keep only IDs, not whole posts, and only for active users.

*Deleting a post.* Don't search millions of feeds. Skip missing posts when reading.

> Notice the shape of each answer: a problem, a change, and what the change costs.

## Now practise the same way

Take 30 minutes for each, on paper: a **chat app** (how does a message reach a phone that's offline?), a **ticket shop** (how do you avoid selling one seat twice?), a **file storage service** (how do you upload 5 GB over a weak connection?). Write them up in your notes with the six headings.
@@ exercise
Build the hybrid feed. `FeedService(big)`, where an author with `big` followers or more counts as big:

- `follow(user, author)`
- `post(author, post_id)`: IDs grow over time, so a higher ID is newer. For a normal author, push to each follower's feed. For a big one, only store the post with the author
- `feed(user, limit)`: the newest post IDs first, merged from the pushed feed and the big authors that the user follows, without duplicates
- `writes`: counts pushes into feeds, one for each follower and post

To keep it simple, someone who starts to follow a normal author sees only that author's later posts. An author can become big between posts: earlier posts stay pushed, later ones are pulled, and nothing may appear twice.
@@ starter
class FeedService:
    def __init__(self, big):
        self.big = big
        self.followers = {}  # author -> set of users
        self.following = {}  # user -> set of authors
        self.posts = {}      # author -> list of post IDs
        self.feeds = {}      # user -> list of pushed post IDs
        self.writes = 0

    def follow(self, user, author):
        pass

    def post(self, author, post_id):
        pass

    def feed(self, user, limit):
        return []


s = FeedService(big=3)
s.follow("asha", "ravi")
s.post("ravi", 1)
print(s.feed("asha", 10))
@@ tests
def _n():
    s = FeedService(3); s.follow("a", "x"); s.follow("a", "y"); s.post("x", 1); s.post("y", 2); s.post("z", 3); return s
check("newest first, only from people you follow", lambda: _n().feed("a", 10), [2, 1])
check("the limit", lambda: _n().feed("a", 1), [2])
check("someone who follows nobody", lambda: _n().feed("new", 5), [])
def _big():
    s = FeedService(3); [s.follow(u, "star") for u in "abc"]; s.follow("a", "x")
    s.post("star", 1); s.post("x", 2); s.post("star", 3); return s.feed("a", 10), s.feed("b", 10), s.writes
check("big authors are pulled, not pushed", _big, ([3, 2, 1], [3, 1], 1))
def _grow():
    s = FeedService(2); s.follow("a", "x"); s.post("x", 1); s.follow("b", "x"); s.post("x", 2); return s.feed("a", 10), s.writes
check("an author who becomes big: no duplicates", _grow, ([2, 1], 1))
def _twice():
    s = FeedService(2); s.follow("a", "x"); s.follow("a", "x"); s.post("x", 1); return s.feed("a", 5), s.writes
check("following twice counts once", _twice, ([1], 1))
@@ solution
class FeedService:
    def __init__(self, big):
        self.big = big
        self.followers = {}  # author -> set of users
        self.following = {}  # user -> set of authors
        self.posts = {}      # author -> list of post IDs
        self.feeds = {}      # user -> list of pushed post IDs
        self.writes = 0

    def is_big(self, author):
        return len(self.followers.get(author, ())) >= self.big

    def follow(self, user, author):
        self.followers.setdefault(author, set()).add(user)
        self.following.setdefault(user, set()).add(author)

    def post(self, author, post_id):
        self.posts.setdefault(author, []).append(post_id)
        if self.is_big(author):
            return
        for user in self.followers.get(author, ()):
            self.feeds.setdefault(user, []).append(post_id)
            self.writes += 1

    def feed(self, user, limit):
        ids = set(self.feeds.get(user, ()))
        for author in self.following.get(user, ()):
            if self.is_big(author):
                ids.update(self.posts.get(author, ())[-limit:])
        return sorted(ids, reverse=True)[:limit]


s = FeedService(big=3)
s.follow("asha", "ravi")
s.post("ravi", 1)
print(s.feed("asha", 10))
@@ hint
`d.setdefault(key, set())` returns the existing value or stores a new one. In `feed`, collect IDs into a **set** to avoid duplicates, then sort in reverse and cut to the limit.
@@ quiz
? Why does this feed do its work when writing?
+ There are about 50 reads for every write
- Writing is always cheaper
- Reads cannot use a database
> Work done once per post is saved on every read.
? What is the problem with pushing for an author with 20 million followers?
- Their posts are too long
+ One post causes 20 million writes
- Followers can't be counted
> So their posts are pulled when someone reads.
? The feed cache is lost. Why is that not a disaster?
- Caches never fail
+ The posts and follows are in the database, so feeds can be rebuilt
- Users don't need feeds
> A cache should never hold the only copy.
