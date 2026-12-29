@@ phase | systems | System design | python
System design is deciding how the parts of a large application fit together, and knowing what each choice costs. Most courses only show diagrams. Here you see the diagram, play with it, and then **build** the important part in Python, so that you know why it works. The last part puts everything together in complete designs that you know from daily life.
@@ part | Foundations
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

```figure estimate
```

## Numbers to know roughly

| Action | Time |
|---|---|
| Read from memory | 100 nanoseconds |
| Read from an SSD | 100 microseconds |
| Round trip inside a data centre | 0.5 milliseconds |
| Round trip between continents | 150 milliseconds |

```figure latency
```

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

```diagram
= One click, five stops. DNS comes first, and the rest happens on one connection.
b: client | Browser | 0,0.5
d: search | DNS / name to address | 0,1.7
c: cloud | CDN / images, scripts | 1.5,0
l: balancer | Load balancer | 1.5,1
a: server | App server | 2.4,1
p: db | Database | 3.4,1
b -> d: 1 where?
b -> c: static files
b -> l: 2 HTTPS
l -> a: 3
a -> p: 4 data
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

```figure percentiles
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
@@ lesson | sd-realtime | Live updates | 45
A normal web request is a question and an answer. But a chat message, a driver's position or a football score arrives when nobody asked. How does the server reach the browser?

```diagram
= Three ways to get news to a browser. Start at the top, and move down only when you need to.
a: client | Browser | 0,0
b: server | Polling / ask every 5 s | 2,0
c: client | Browser | 0,1
d: server | SSE / one way | 2,1
e: client | Browser | 0,2
f: server | WebSocket / both ways | 2,2
a -> b: anything new?
b --> a: no... no... yes!
d -> c: event, event, event
e <-> f: messages in both directions
```

| Way | How it works | Good for | Price |
|---|---|---|---|
| Polling | The client asks again and again | Things that change every minute | Wasted requests, and news arrives late |
| Long polling | The server holds the question open until there's an answer | Old networks where nothing else works | A held connection for each user |
| Server-sent events | One long HTTP response that never ends | Feeds, progress bars, AI answers word by word | One direction only |
| WebSocket | A connection that both sides use freely | Chat, games, shared documents | You build reconnecting, and load balancing gets harder |

AI chat apps use server-sent events: you send one question, and the answer streams back. Nobody needs a WebSocket for that.

## The hard part is reconnecting

Phones lose their connection in lifts and tunnels. What happens to messages in between? Give every event a **growing number**. The client remembers the last number it saw, and on reconnecting it says: "I have everything up to 41." The server sends 42 and later. Server-sent events have this built in, with a header called `Last-Event-ID`.

The server can't keep events forever. If a client was away too long, tell it so, and let it load the whole state again.

## Many servers, many connections

One server can hold tens of thousands of quiet connections, because an open connection costs memory, not much work. But Asha may be connected to server 1 and Ravi to server 7. When she writes to him, server 1 must reach server 7:

```diagram
= Connections live on different servers, so messages travel through a shared channel.
a: phone | Asha | 0,0
s1: server | Server 1 | 1,0
p: queue | Pub/sub / for example Redis | 2,0.5
s7: server | Server 7 | 1,1
r: phone | Ravi | 0,1
a -> s1: send
s1 -> p: publish
p -> s7: deliver
s7 -> r: push
```

Each server subscribes to the channels of the people connected to it. This is **publish and subscribe**: the sender doesn't know who listens.

When a server restarts, all its clients reconnect at the same moment. Let them wait a **random** time first, or the crowd knocks over the next server.
@@ exercise
Build the part of a server that lets clients catch up. `Channel(keep)` remembers only the last `keep` events:

- `publish(data)`: store the event and return its number. The first is 1, and numbers grow by one
- `since(last)`: return a dict for a client that has seen everything up to `last`. Normally `{"reset": False, "events": [(number, data), ...]}` with the later events. If events are missing that the client never saw, return `{"reset": True, "events": []}`, so that it reloads everything
@@ starter
class Channel:
    def __init__(self, keep):
        self.keep = keep
        self.events = []  # (number, data)
        self.last = 0

    def publish(self, data):
        return 0

    def since(self, last):
        return {"reset": False, "events": []}


c = Channel(keep=3)
for text in ["a", "b", "c", "d"]:
    c.publish(text)
print(c.since(2))
print(c.since(0))
@@ tests
def _c(n=4, keep=3):
    c = Channel(keep)
    for i in range(1, n + 1): c.publish(f"e{i}")
    return c
check("numbers start at 1 and grow", lambda: [_c(0).publish("x"), _c(4).publish("x")], [1, 5])
check("catching up", lambda: _c().since(2), {"reset": False, "events": [(3, "e3"), (4, "e4")]})
check("nothing new", lambda: _c().since(4), {"reset": False, "events": []})
check("exactly at the edge: nothing was missed", lambda: _c().since(1), {"reset": False, "events": [(2, "e2"), (3, "e3"), (4, "e4")]})
check("away too long", lambda: _c().since(0), {"reset": True, "events": []})
check("a new channel", lambda: Channel(3).since(0), {"reset": False, "events": []})
check("only the last ones are kept", lambda: len(_c(50).events), 3)
@@ solution
class Channel:
    def __init__(self, keep):
        self.keep = keep
        self.events = []  # (number, data)
        self.last = 0

    def publish(self, data):
        self.last += 1
        self.events.append((self.last, data))
        self.events = self.events[-self.keep:]
        return self.last

    def since(self, last):
        oldest = self.events[0][0] if self.events else self.last + 1
        if last < oldest - 1:
            return {"reset": True, "events": []}
        return {"reset": False, "events": [e for e in self.events if e[0] > last]}


c = Channel(keep=3)
for text in ["a", "b", "c", "d"]:
    c.publish(text)
print(c.since(2))
print(c.since(0))
@@ hint
Look at the oldest event you still have. If the client has seen the one just before it, nothing is missing. So the client needs a reset only when `last` is smaller than `oldest - 1`.
@@ quiz
? An AI answer should appear word by word. What fits best?
- Polling every second
+ Server-sent events
- A WebSocket, always
> The data flows one way, over plain HTTP, and browsers reconnect by themselves.
? Why give every event a growing number?
+ A client can say what it saw last, and get only the rest
- To encrypt it
- To make it smaller
> Without a number, a client that reconnects either misses events or gets some twice.
? A server with 50,000 connections restarts. What's the danger?
- The messages become public
+ All clients reconnect at the same moment and overload the others
- Nothing, connections are free
> Clients should wait a random time before they try again.
@@ lesson | sd-auth | Logins, sessions and tokens | 45
Nearly every design has a user in it. There are two questions, and people mix them up:

- **Authentication:** who are you?
- **Authorisation:** are you allowed to do this?

A login answers the first. Every single request must answer the second.

## Storing passwords

Never store a password, not even encrypted. Store a **slow hash** with a random **salt** for each user. Slow, because an attacker who steals the table wants to try billions of guesses. Salted, so that two users with the same password have different hashes.

```python run
import hashlib, os

def hash_password(password, salt=None):
    salt = salt or os.urandom(16)
    return salt, hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 100_000)

salt, stored = hash_password("correct horse")
print("salt  ", salt.hex())
print("stored", stored.hex()[:32], "...")
print("right password:", hash_password("correct horse", salt)[1] == stored)
print("wrong password:", hash_password("wrong horse", salt)[1] == stored)
```

This shows the idea. In a real project use a tested library with **Argon2id** or **bcrypt**, or let a login service do it.

## Staying logged in

HTTP forgets you after each request, so the browser must bring a proof every time.

```diagram
= Two kinds of proof. A session is looked up, a signed token is only checked.
b: client | Browser | 0,0.5
s: server | App server | 1.4,0.5
d: cache | Session store / look it up | 2.8,0
k: key | Signing key / check the maths | 2.8,1
b -> s: cookie or token
s -> d: session ID
s -> k: signed token
```

**Session:** the server stores "random ID → user 7" and gives the browser the ID in a cookie. Logging someone out means deleting one row.

**Signed token** (such as a JWT): the server writes "user 7, valid until 15:00" and signs it. Any server with the key can check it without asking a database. The price: you can't take it back. It stays valid until it expires.

| | Session | Signed token |
|---|---|---|
| Each request | One lookup | No lookup |
| Log out at once | Easy | Hard: needs a list of blocked tokens |
| Fits | Websites | Calls between services |

A common mix is a token that lives for minutes, plus a long-lived **refresh token** that's stored and can be cancelled.

> For a normal website, use a session in a cookie marked `HttpOnly`, `Secure` and `SameSite=Lax`. It's simpler, and you can log people out.

## "Sign in with Google"

With **OAuth 2.0 and OpenID Connect**, the user logs in at Google. Google sends them back to you with a short-lived code. Your **server** exchanges the code for the user's identity. You never see the password, and there's none to steal from you.

## The bug that's everywhere

`GET /orders/1042` checks that you're logged in, but not that order 1042 is **yours**. Change the number, and you read a stranger's order. This is among the most common serious bugs in web APIs. Put the owner into the query itself: `WHERE id = ? AND user_id = ?`.
@@ exercise
Build a signed token, the idea behind a JWT:

- `sign(user, expires, key)`: return a text of the form `user.expires.signature`. The signature is the HMAC-SHA256 of `user.expires` with the key, as hex
- `verify(token, now, key)`: return the user if the signature is right and `now` is before `expires`. Otherwise return `None`. It must never raise an error, whatever text arrives

`user` contains no dots, `expires` and `now` are whole numbers. Use `hmac.compare_digest` to compare signatures.
@@ starter
import hashlib
import hmac


def sign(user, expires, key):
    return ""


def verify(token, now, key):
    return None


t = sign("asha", 1000, "secret")
print(t)
print(verify(t, 999, "secret"))
@@ tests
T = lambda: sign("asha", 1000, "k1")
check("the format", lambda: (T().split(".")[:2], len(T().split(".")[2])), (["asha", "1000"], 64))
check("a valid token", lambda: verify(T(), 999, "k1"), "asha")
check("expired", lambda: verify(T(), 1000, "k1"), None)
check("another key", lambda: verify(T(), 999, "k2"), None)
check("changed user", lambda: verify(T().replace("asha", "ravi"), 999, "k1"), None)
check("changed expiry", lambda: verify(T().replace("1000", "9999"), 5000, "k1"), None)
check("nonsense never raises", lambda: [verify(x, 1, "k1") for x in ("", "a", "a.b", "a.b.c", "a.b.c.d", "é.1.ü")], [None] * 6)
@@ solution
import hashlib
import hmac


def signature(text, key):
    return hmac.new(key.encode(), text.encode(), hashlib.sha256).hexdigest()


def sign(user, expires, key):
    text = f"{user}.{expires}"
    return f"{text}.{signature(text, key)}"


def verify(token, now, key):
    parts = token.split(".")
    if len(parts) != 3:
        return None
    user, expires, given = parts
    expected = signature(f"{user}.{expires}", key)
    if not hmac.compare_digest(expected.encode(), given.encode()):
        return None
    return user if now < int(expires) else None


t = sign("asha", 1000, "secret")
print(t)
print(verify(t, 999, "secret"))
@@ hint
Check the signature **before** you use anything else in the token. Once it's right, you know that you wrote `expires` yourself, so `int()` is safe. `compare_digest` refuses text with special characters, so compare bytes: `.encode()` both sides.
@@ quiz
? What's the main disadvantage of a signed token without a store?
- It's slow to check
+ You can't take it back before it expires
- It needs a cookie
> Nobody is asked when it's checked, so nobody can say no.
? Why should a password hash be slow?
+ It makes guessing from a stolen table expensive
- It saves memory
- It makes logins safer for the browser
> One login hardly notices 100 ms. A billion guesses do.
? A user is logged in and asks for `/orders/1042`. What must you still check?
- The browser version
+ That order 1042 belongs to this user
- Nothing
> Being logged in says who you are, not what you may see.
@@ part | Data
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

```figure btree
```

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
@@ lesson | sd-storage | How databases store data | 50
You know that an index makes reading fast. But how does a database write 100,000 rows a second and lose none? The answer is one trick, used nearly everywhere: **write to the end of a file**. A disk is far faster at adding to the end than at changing places all over.

## First, write it down

Before a database changes anything, it adds a line to a **write-ahead log**: "row 7 becomes 30". If the power fails, it reads the log after restarting and finishes the work. That's how a confirmed write survives a crash, the D in ACID.

## Two families

**B-tree:** the data stays sorted in blocks, and a change goes to its place. PostgreSQL, MySQL and SQLite work like this.

```figure btree
```

**LSM tree** (log-structured merge tree): never change anything in place. Collect writes in memory, sorted. When that's full, write it out as one sorted file that never changes again. Cassandra, RocksDB and ScyllaDB work like this.

```diagram
= How an LSM tree writes. Everything goes to the end of something, so writing is fast.
w: client | A write | 0,0
l: file | Log / for crashes | 1,1
m: cache | Memtable / sorted, in memory | 1,0
s: file | Sorted files / never changed | 2,0
c: worker | Compaction / merges files | 2,1
w -> m: 1
w -> l: 1
m -> s: 2 when full
c <-> s: 3 later
```

Reading must look in memory first, then in the files, **newest first**, because an old file may hold an old value. That's more work, so there are two helpers. **Compaction** merges files in the background and drops old values. A **Bloom filter** for each file says quickly "it's certainly not in here" (you'll build one in a later lesson).

How do you delete from a file that can't change? You write a marker, a **tombstone**, that says "gone". Compaction removes both later.

| | B-tree | LSM tree |
|---|---|---|
| Reading | Fast and steady | Slower: several places to look |
| Writing | Good | Very fast |
| Typical use | Shops, banks, most apps | Messages, sensor data, logs, events |

## Rows or columns?

For "show me order 42", it's good to have all fields of one row together. For "average price of 500 million orders" you need one field of every row. **Column stores** such as ClickHouse, BigQuery and DuckDB keep each column by itself. They read only what the question needs, and similar values side by side compress very well.

- **OLTP:** many small reads and writes, the work of an app. Use a row store
- **OLAP:** a few huge questions, the work of analysis. Use a column store

So companies copy data from the app's database to a second one for analysis. It also keeps a heavy report from slowing down the shop.
@@ exercise
Build a tiny LSM tree, `TinyLSM(limit)`:

- `put(key, value)` and `delete(key)`: write to `self.memory`, a dict. A delete stores `GONE`. When the memory holds `limit` keys, move it into a new sorted segment
- `get(key)`: return the newest value, or `None` if it's missing or deleted
- `compact()`: merge all segments into one, keep only the newest value of each key, and drop deleted keys. Memory stays as it is

`self.segments` is a list of sorted lists of `(key, value)`, the oldest first.
@@ starter
GONE = object()


class TinyLSM:
    def __init__(self, limit):
        self.limit = limit
        self.memory = {}
        self.segments = []  # oldest first, each a sorted list of (key, value)

    def put(self, key, value):
        pass

    def delete(self, key):
        self.put(key, GONE)

    def get(self, key):
        return None

    def compact(self):
        pass


db = TinyLSM(limit=2)
db.put("b", 1)
db.put("a", 2)
db.put("b", 3)
print(db.get("b"), db.segments)
@@ tests
def _db(*ops, limit=2):
    d = TinyLSM(limit)
    for k, v in ops: d.delete(k) if v == "del" else d.put(k, v)
    return d
check("read from memory", lambda: _db(("a", 1)).get("a"), 1)
check("a full memory becomes a sorted segment", lambda: (lambda d: (d.segments, d.memory))(_db(("b", 1), ("a", 2))), ([[("a", 2), ("b", 1)]], {}))
check("the same key twice fills only one place", lambda: len(_db(("a", 1), ("a", 2)).segments), 0)
D = lambda: _db(("a", 1), ("b", 1), ("a", 2), ("c", 1), ("b", "del"), ("d", 0))
check("the newest value wins", lambda: D().get("a"), 2)
check("a deleted key is gone", lambda: D().get("b"), None)
check("a value of 0 is a value", lambda: D().get("d"), 0)
check("missing", lambda: D().get("zzz"), None)
def _comp():
    d = D(); d.put("e", 5); d.compact(); return d.segments, d.memory, d.get("a"), d.get("b"), d.get("e")
check("compaction", _comp, ([[("a", 2), ("c", 1), ("d", 0)]], {"e": 5}, 2, None, 5))
@@ solution
GONE = object()


class TinyLSM:
    def __init__(self, limit):
        self.limit = limit
        self.memory = {}
        self.segments = []  # oldest first, each a sorted list of (key, value)

    def put(self, key, value):
        self.memory[key] = value
        if len(self.memory) >= self.limit:
            self.segments.append(sorted(self.memory.items(), key=lambda pair: pair[0]))
            self.memory = {}

    def delete(self, key):
        self.put(key, GONE)

    def get(self, key):
        for part in [self.memory, *map(dict, reversed(self.segments))]:
            if key in part:
                value = part[key]
                return None if value is GONE else value
        return None

    def compact(self):
        merged = {}
        for segment in self.segments:
            merged.update(segment)
        alive = [(k, v) for k, v in merged.items() if v is not GONE]
        self.segments = [sorted(alive, key=lambda pair: pair[0])]


db = TinyLSM(limit=2)
db.put("b", 1)
db.put("a", 2)
db.put("b", 3)
print(db.get("b"), db.segments)
@@ hint
In `get`, stop at the **first** place that has the key, even if it holds `GONE`. If you search on, you find an old value and the deleted key comes back to life. In `compact`, go from old to new and let `dict.update` overwrite.
@@ quiz
? Why are writes to an LSM tree so fast?
- It skips the disk completely
+ It only adds to the end of files and never changes them in place
- It writes only half of the data
> Sorting happens in memory, and the disk does what it's best at.
? What's a tombstone?
+ A marker that says a key was deleted
- A broken disk block
- The oldest segment
> Files never change, so a delete must be written as news.
? You need the average of one column over a billion rows. What fits?
- A row store with an index on every column
+ A column store
- A cache
> It reads one column, not the whole rows.
@@ lesson | sd-cache | Caching | 50
A **cache** keeps the results of slow work in a fast place. Because a few items usually get most of the traffic, even a small cache can take most of the load.

```diagram
= Cache-aside. Most requests stop at the cache, and only a miss pays for the slow way.
a: server | App | 0,0.5
c: cache | Cache / 1 ms | 1.5,0
d: db | Database / 20 ms | 1.5,1
a -> c: 1 look here
a -> d: 2 only on a miss
d --> c: 3 keep it
```

The **hit rate** decides everything. At 90%, the average is 0.9 × 1 + 0.1 × 21 = 3 ms, and the database sees a tenth of the reads.

```figure hitrate
```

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
@@ lesson | sd-search | Search | 45
`WHERE text LIKE '%coffee%'` reads every row. With 10 million documents that takes many seconds, and it can't tell a good match from a poor one. Search engines turn the question around.

## The inverted index

A book's index doesn't list pages with their words. It lists words with their pages. An **inverted index** does the same:

```diagram
= Left, what you store. Right, what you search. Each word knows its documents.
d1: file | Doc 1 / cold coffee | 0,0
d2: file | Doc 2 / hot tea | 0,1
d3: file | Doc 3 / hot coffee | 0,2
x: worker | Split into words | 1,1
c: search | coffee / 1, 3 | 2.2,0
h: search | hot / 2, 3 | 2.2,1
t: search | tea / 2 | 2.2,2
d1 -> x
d2 -> x
d3 -> x
x -> c
x -> h
x -> t
```

To find `hot coffee`, take the list of each word and keep what's in both: only document 3. The lists are sorted, so that's fast even for millions of entries.

## Words need cleaning

"Coffees", "coffee," and "COFFEE" should all match. The same steps run on the documents **and** on the question: lower case, split, remove punctuation, and often cut endings (**stemming**).

## Which result comes first?

Two ideas get you far:

- **Term frequency:** a page that says "coffee" five times is probably more about coffee than one that says it once
- **Rarity:** in `the coffee`, the word "coffee" tells you much and "the" tells you nothing. Rare words count for more

Together they're called **TF-IDF**. The formula used in practice, **BM25**, adds that the tenth "coffee" counts less than the second, and that long documents get no unfair advantage.

```python run
import math

docs = {1: "cold coffee recipe", 2: "the hot tea", 3: "the hot coffee and the coffee house"}
words = {d: text.split() for d, text in docs.items()}

def score(query, d):
    total = 0
    for w in query.split():
        n = sum(w in ws for ws in words.values())
        if n:
            total += words[d].count(w) / len(words[d]) * math.log(1 + len(docs) / n)
    return total

for d in sorted(docs, key=lambda d: -score("hot coffee", d)):
    print(f"{score('hot coffee', d):.2f}  {docs[d]}")
```

## Where search stands in a system

The search index is a **copy**. The truth stays in your database, and changes flow over:

```diagram
= Search is a second view of your data, a few seconds behind.
a: server | App | 0,0
d: db | PostgreSQL / the truth | 1,0
q: queue | Changes | 2,0
s: search | Search index / a copy | 2,1
a -> d: write
d -> q: 
q -> s: update
a -> s: search
```

So a new product may take a second to be found. If the index breaks, build it again from the database.

Start with the full-text search **in** PostgreSQL. It's good enough for many products, and it's always up to date. Move to Elasticsearch, OpenSearch or a similar tool when you need typo tolerance, filters with counts, or hundreds of searches a second.

**Autocomplete** is a different problem. For each beginning (`cof`), prepare the ten best completions in advance and keep them in memory. People type fast, so you have about 100 ms.

Search by **meaning**, where "how do I get my money back" finds "refund policy", needs embeddings. That's in the AI stage. Good systems use both together.
@@ exercise
Build a small search engine, `Index()`:

- `add(doc_id, text)`: words are runs of letters and digits, in lower case. Adding the same ID again **replaces** the old text
- `search(query)`: the IDs of documents that contain **all** words of the query. Sort by how often the query's words occur in total, the highest first, and by ID where that's equal. An empty query finds nothing

Use an inverted index: a dict from each word to a dict `{doc_id: count}`.
@@ starter
import re


def words(text):
    return re.findall(r"\w+", text.lower())


class Index:
    def __init__(self):
        self.lists = {}  # word -> {doc_id: count}

    def add(self, doc_id, text):
        pass

    def search(self, query):
        return []


i = Index()
i.add(1, "Cold coffee")
i.add(2, "Hot coffee, very hot!")
print(i.search("hot COFFEE"))
@@ tests
def _i():
    i = Index()
    for d, t in [(1, "Cold coffee"), (2, "Hot coffee, very hot!"), (3, "Hot tea and coffee"), (4, "tea")]: i.add(d, t)
    return i
check("one word", lambda: _i().search("tea"), [3, 4])
check("all words must match, best first", lambda: _i().search("hot COFFEE"), [2, 3])
check("no match", lambda: _i().search("coffee milk"), [])
check("an empty query", lambda: _i().search("  "), [])
def _re():
    i = _i(); i.add(2, "Green tea, tea, tea"); return i.search("hot"), i.search("tea"), i.search("green")
check("adding again replaces", _re, ([3], [2, 3, 4], [2]))
check("it is an inverted index", lambda: _i().lists["hot"], {2: 2, 3: 1})
@@ solution
import re


def words(text):
    return re.findall(r"\w+", text.lower())


class Index:
    def __init__(self):
        self.lists = {}  # word -> {doc_id: count}

    def add(self, doc_id, text):
        for docs in self.lists.values():
            docs.pop(doc_id, None)
        for word in words(text):
            docs = self.lists.setdefault(word, {})
            docs[doc_id] = docs.get(doc_id, 0) + 1

    def search(self, query):
        found = [self.lists.get(word, {}) for word in set(words(query))]
        if not found:
            return []
        common = set(found[0]).intersection(*found[1:])
        return sorted(common, key=lambda d: (-sum(docs[d] for docs in found), d))


i = Index()
i.add(1, "Cold coffee")
i.add(2, "Hot coffee, very hot!")
print(i.search("hot COFFEE"))
@@ hint
Sets do the work: `set(a).intersection(b, c)` keeps what's in all. Sort with a tuple as the key: the negative count first, then the ID. For replacing, first remove the ID from every list. Real engines mark the old version as deleted instead.
@@ quiz
? What does an inverted index map?
- Documents to their words
+ Words to the documents that contain them
- Words to their translation
> So a search touches only the lists of its own words.
? Why does a rare word count for more?
+ It says more about what the document is about
- It's longer
- It's faster to find
> "The" is in every document, so it separates nothing.
? The search index is lost. What do you do?
- Restore the users' passwords
+ Build it again from the main database
- Tell the users that their data is gone
> The index is a copy. The truth is elsewhere.
@@ lesson | sd-sketch | Counting with almost no memory | 40
How many **different** people watched this video? The exact answer means remembering every ID: a billion viewers at 8 bytes is 8 GB, for one video. But does it matter whether it was 1,003,000 or 1,009,000?

If a small error is fine, you need a tiny part of the memory. These structures appear in databases, browsers and nearly every large system.

## Bloom filter: have I seen this before?

A row of bits, all 0. To add a word, hash it three ways and set those three bits. To check a word, look at its three bits. If one is 0, the word was **definitely** never added. If all are 1, then **maybe**: others may have set them.

```figure bloom
```

It never misses something that was added, and it needs about 10 bits for each entry at 1% false alarms, however long the entries are.

```diagram
= A Bloom filter saves the expensive question. The database is asked only on a maybe.
u: user | New name / asha7 | 0,0
b: cache | Bloom filter / in memory | 1,0
d: db | Users | 2,0
f: ok | Free | 1,1
u -> b: taken?
b -> d: maybe
b -> f: +definitely not
```

An LSM database keeps one for each file, so it doesn't open files that can't have the key. You can't delete from a simple Bloom filter, because a bit may belong to several words.

## HyperLogLog: how many different ones?

Throw a coin and count how many heads come in a row. If someone tells you "my best was 10 in a row", you guess they threw it about a thousand times. HyperLogLog does this with hashes: a hash that starts with 10 zeros is rare, so you've probably seen about 2¹⁰ different values. It keeps the record of many small groups and combines them.

It counts **billions of different items with about 2% error in 1.5 KB** or so. And two counters can be merged: Monday's and Tuesday's give the different visitors of both days, with nobody counted twice. Redis has it built in as `PFADD` and `PFCOUNT`.

## Count-min sketch: how often did each one come?

A table with a few rows of counters. Each item adds one to one counter in each row, chosen by a hash. To read, take the **smallest** of its counters. Others may have pushed it up, but never down. So the answer may be too high, never too low.

With a small list of the current leaders beside it, you get the **top 10** of a huge stream: trending topics, the most requested pages, the customer who sends too much.

| Question | Structure | The error |
|---|---|---|
| Was it there? | Bloom filter | Sometimes yes when it's no |
| How many different? | HyperLogLog | About 1 to 2% either way |
| How often? | Count-min sketch | Sometimes too high |

> Say the error aloud and say why it's fine. For view counts it is. For money it never is.
@@ exercise
Build a Bloom filter, `Bloom(bits, hashes)`:

- `add(word)`: set the word's positions
- `word in bloom`: `True` for maybe, `False` for definitely not. In Python that's the method `__contains__`
- `self.bits` is a list of 0 and 1

Position number `i` of a word is the SHA-256 of the text `f"{i}:{word}"`, read as a number from hex, modulo the number of bits. `i` runs from 0 to `hashes - 1`.

Then write `best_size(n, error)`: the bits needed for `n` entries, from the formula −n × ln(error) / (ln 2)², rounded **up**.
@@ starter
import hashlib
import math


class Bloom:
    def __init__(self, bits, hashes):
        self.bits = [0] * bits
        self.hashes = hashes

    def add(self, word):
        pass

    def __contains__(self, word):
        return False


def best_size(n, error):
    return 0


b = Bloom(1000, 3)
b.add("asha")
print("asha" in b, "ravi" in b)
print(best_size(1_000_000, 0.01) / 8 / 1e6, "MB")
@@ tests
def _b():
    b = Bloom(2000, 5)
    for i in range(200): b.add(f"in{i}")
    return b
check("everything added is found", lambda: (lambda b: all(f"in{i}" in b for i in range(200)))(_b()), True)
check("few false alarms", lambda: (lambda b: sum(f"out{i}" in b for i in range(2000)) < 60)(_b()), True)
check("an empty filter knows nothing", lambda: "x" in Bloom(10, 3), False)
check("only 0 and 1, and at most 1000 bits set", lambda: (lambda b: (set(b), 500 < sum(b) <= 1000))(_b().bits), ({0, 1}, True))
def _pos():
    b = Bloom(97, 2); b.add("asha"); import hashlib as h
    return [i for i, x in enumerate(b.bits) if x] == sorted({int(h.sha256(f"{i}:asha".encode()).hexdigest(), 16) % 97 for i in range(2)})
check("the positions follow the rule", _pos, True)
check("size for a million entries at 1%", lambda: best_size(1_000_000, 0.01), 9585059)
@@ solution
import hashlib
import math


class Bloom:
    def __init__(self, bits, hashes):
        self.bits = [0] * bits
        self.hashes = hashes

    def positions(self, word):
        for i in range(self.hashes):
            digest = hashlib.sha256(f"{i}:{word}".encode()).hexdigest()
            yield int(digest, 16) % len(self.bits)

    def add(self, word):
        for p in self.positions(word):
            self.bits[p] = 1

    def __contains__(self, word):
        return all(self.bits[p] for p in self.positions(word))


def best_size(n, error):
    return math.ceil(-n * math.log(error) / math.log(2) ** 2)


b = Bloom(1000, 3)
b.add("asha")
print("asha" in b, "ravi" in b)
print(best_size(1_000_000, 0.01) / 8 / 1e6, "MB")
@@ hint
Write one helper that yields the positions of a word. Then `add` sets them, and `__contains__` is `all(...)` over them. `int(text, 16)` reads hex. `math.log` is the natural logarithm, and `math.ceil` rounds up.
@@ quiz
? A Bloom filter says no. What do you know?
+ The item was never added
- The item was probably never added
- Nothing
> At least one of its bits is 0, and adding it would have set that bit.
? What's special about two HyperLogLog counters?
- They must have the same visitors
+ You can merge them, and nobody is counted twice
- They're exact together
> So you store one a day and combine any range of days.
? Where may you not use an estimate?
- Views of a video
- Trending topics
+ The balance of an account
> State the error, and ask who is hurt by it.
@@ part | Growing
@@ lesson | sd-scaling | Scaling out and load balancing | 50
When one server isn't enough, you have two ways:

- **Scale up:** a bigger machine. Simple, no code changes, but there's a limit, and it's still one machine that can fail
- **Scale out:** more machines. Nearly no limit, and it survives failures, but now you have a distributed system

Scale up first. It's cheaper than your time for longer than most people think.

## Stateless servers

To scale out, any server must be able to handle any request. So servers can't keep anything important in their own memory or disk. Sessions go to a shared store such as Redis, files to object storage such as S3, and data to the database. Then you can add, remove or restart servers freely.

```diagram
= The servers in the middle know nothing by themselves, so any of them can answer, and any may die.
u: user | Users | 0,1
b: balancer | Load balancer | 1,1
s1: server | Server 1 | 2,0
s2: server | Server 2 | 2,1
s3: no | Server 3 / down | 2,2!
c: cache | Sessions, cache | 3,0.4
d: db | Database | 3,1.6
u -> b
b -> s1
b -> s2
b --> s3: !skip
s1 -> c
s2 -> d
```

## Choosing a server

- **Round robin:** take turns. Fine when requests are similar
- **Least connections:** the one that's least busy. Better when some requests are slow
- **By hash of a key:** the same user always goes to the same server. Useful for caches

```figure balancer
```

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

```figure ring
```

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

```diagram
= All writes go to one place. Reads spread over the copies, which are a moment behind.
a: server | App | 0,1
l: db | Leader | 1.4,1
f: db | Follower 1 | 2.7,0.3
g: db | Follower 2 | 2.7,1.7
a -> l: writes
l --> f: copy
l --> g: copy
f -> a: reads
```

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

```diagram
= The shard key sends each user to one place. More users means more shards.
a: server | App / find user 42 | 0,1
r: key | Router / hash of user_id | 1.2,1
x: db | Shard A | 2.5,0
y: db | Shard B | 2.5,1+
z: db | Shard C | 2.5,2
a -> r
r --> x
r -> y: +42 lives here
r --> z
```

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
@@ lesson | sd-consensus | Who's in charge? Leaders and locks | 50
Many designs contain a quiet assumption: "only one worker does this". One leader takes writes. One job sends the monthly invoice. How do several computers agree on **who**, when each may crash and messages get lost?

## Why it's hard

You can't tell a dead computer from a slow one. If you replace a leader that was only slow, you have **two**. Both accept writes, and the data splits. This is called **split brain**.

The rescue is a **majority**. Out of five computers, a decision needs three. Two different groups of three always share at least one member, and that one won't agree to both. If a network failure cuts five into two and three, only the three can go on.

That's why these groups have **odd** sizes. Four survive only one failure, just like three.

## Raft, in one picture

**Raft** is the method behind etcd (which runs Kubernetes), Consul and many databases. Time is divided into numbered **terms**, with at most one leader in each:

```figure raft
```

1. The leader sends a heartbeat all the time
2. A follower that hears nothing for a while starts a new term and asks for votes. The waiting times are **random**, so that usually only one starts
3. With a majority it's the leader. Whoever sees a higher term steps down
4. Each change goes to the followers first. It counts as **committed** once a majority has it

You'll hardly ever write Raft for work. But you'll use systems that are built on it, for facts that need one correct answer. That costs speed: every write waits for a majority, so keep only small, important things there.

## Locks that expire

A **distributed lock** says "worker 1 has this job". If worker 1 dies, the lock would stay forever, so it's a **lease**: it ends after 30 seconds unless renewed.

And here's the trap that even experienced people miss:

```diagram
= A lease alone isn't safe. The number on each lock lets the storage refuse the late one.
a: worker | Worker 1 / slept too long | 0,0!
l: lock | Lock service | 1,1
b: worker | Worker 2 | 0,2
s: db | Storage / last seen: 34 | 2.2,1
a -> l: gets 33
b -> l: gets 34
b -> s: +write, number 34
a -> s: !write, number 33: refused
```

Worker 1 gets the lock and then freezes for a minute, for example in a garbage collection pause. The lease ends and worker 2 gets the lock. Then worker 1 wakes up, **still believes it has the lock**, and writes.

The cure is a **fencing token**: a number that grows with each lock. The storage remembers the highest number it has seen, and refuses anything older.

## Don't trust clocks

Clocks on different computers differ, often by milliseconds and sometimes by seconds. So "the later timestamp wins" can throw away the newer write. Use **counters** for order wherever you can, such as the term, the token, or a version number in the row.

> Before you add a lock, ask if you can do without. A unique constraint in the database, or `UPDATE ... WHERE version = 7`, solves many of these cases with a tool you already have.
@@ exercise
Build the pair that makes locks safe. Times are passed in as numbers.

`LockService(ttl)`:
- `acquire(owner, now)`: if the lock is free or has expired, give it to `owner` until `now + ttl` and return a new token. Tokens are 1, 2, 3 and so on. If someone else holds it, return `None`. If the owner still holds it, extend it and return the **same** token

`Storage()`:
- `write(value, token)`: accept only a token that's at least as high as the highest seen. Return `True` or `False`, and keep the value in `self.value`

A lock is expired when `now` has **reached** its end.
@@ starter
class LockService:
    def __init__(self, ttl):
        self.ttl = ttl
        self.owner = None
        self.until = 0
        self.token = 0

    def acquire(self, owner, now):
        return None


class Storage:
    def __init__(self):
        self.value = None
        self.highest = 0

    def write(self, value, token):
        self.value = value
        return True


locks, store = LockService(ttl=30), Storage()
first = locks.acquire("worker 1", 0)
second = locks.acquire("worker 2", 31)
print(first, second)
print(store.write("from 2", second), store.write("late, from 1", first), store.value)
@@ tests
def _l(*calls):
    s = LockService(30); return [s.acquire(o, t) for o, t in calls]
check("the first one gets token 1", lambda: _l(("a", 0)), [1])
check("someone else has to wait", lambda: _l(("a", 0), ("b", 29)), [1, None])
check("free again when the lease ends", lambda: _l(("a", 0), ("b", 30)), [1, 2])
check("renewing keeps the token and extends", lambda: _l(("a", 0), ("a", 20), ("b", 40), ("b", 50)), [1, 1, None, 2])
check("coming back after expiry is a new lock", lambda: _l(("a", 0), ("a", 30)), [1, 2])
def _w(*writes):
    s = Storage(); return [s.write(v, t) for v, t in writes], s.value
check("a late writer is refused", lambda: _w(("new", 2), ("late", 1)), ([True, False], "new"))
check("the same holder may write again", lambda: _w(("x", 2), ("y", 2)), ([True, True], "y"))
@@ solution
class LockService:
    def __init__(self, ttl):
        self.ttl = ttl
        self.owner = None
        self.until = 0
        self.token = 0

    def acquire(self, owner, now):
        held = self.owner is not None and now < self.until
        if held and self.owner != owner:
            return None
        if not held:
            self.owner = owner
            self.token += 1
        self.until = now + self.ttl
        return self.token


class Storage:
    def __init__(self):
        self.value = None
        self.highest = 0

    def write(self, value, token):
        if token < self.highest:
            return False
        self.highest = token
        self.value = value
        return True


locks, store = LockService(ttl=30), Storage()
first = locks.acquire("worker 1", 0)
second = locks.acquire("worker 2", 31)
print(first, second)
print(store.write("from 2", second), store.write("late, from 1", first), store.value)
@@ hint
First work out one fact: is the lock held right now? Then there are three cases: held by someone else, held by this owner, or free. Only the last one makes a new token.
@@ quiz
? How many of 5 servers may fail before a majority system stops?
- 1
+ 2
- 4
> Three are still a majority of five.
? What does a fencing token protect against?
- Hackers
+ A worker that writes although its lock has expired
- A full disk
> The storage refuses numbers that are older than what it has seen.
? Why avoid "the later timestamp wins"?
+ Clocks on different machines differ, so the newer write can lose
- Timestamps need too much space
- Databases can't store them
> Counters give an order that everybody agrees on.
@@ lesson | sd-queues | Queues and idempotency | 50
A user orders something. You must charge the card, send an email, update the warehouse and create an invoice. If the user waits for all of it, they wait on the slowest part, and one broken email server blocks sales.

```diagram
= The user waits only for the left side. The rest happens in its own time.
u: client | Browser | 0,0
a: server | App | 1,0
d: db | Orders | 1,1
q: queue | Queue | 2,0
e: worker | Email | 3,0
i: worker | Invoice | 3,1
w: worker | Warehouse | 2,1
u <-> a: order, OK
a -> d: 1 save
a -> q: 2 add job
q -> e
q -> i
q -> w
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
@@ lesson | sd-streams | Event logs and streams | 45
A queue forgets a message once it's done. An **event log** keeps it: "order 17 was placed at 10:02". The same event can then feed the invoice, the warehouse, the statistics, and a service that nobody has thought of yet.

## How a log works

**Apache Kafka** is the best-known one. A **topic** is split into **partitions**, and each is a file that only grows. A reader remembers how far it got, its **offset**.

```diagram
= One topic, three partitions, two independent groups of readers.
p: server | Producers | 0,1
a: queue | Partition 0 | 1,0
b: queue | Partition 1 | 1,1
c: queue | Partition 2 | 1,2
i: worker | Invoices 1 | 2.3,0
j: worker | Invoices 2 | 2.3,1
s: search | Statistics | 2.3,2
p -> a: 
p -> b: key: user 7
p -> c: 
a -> i
b -> j
c -> j
c --> s
b --> s
a --> s
```

- **Order** is kept inside a partition, not across them. Send everything about one user with the same **key**, and it lands in the same partition, in order
- Within a **group**, each partition has one reader. So the number of partitions limits how many can work in parallel
- Another group reads the same events at its own pace
- Made a mistake? Fix the code, set the offset back, and read again

Why is it fast? It adds to the end of files, sends messages in batches, and doesn't track each message. The same trick as in the storage lesson.

## Counting something that never ends

"Clicks per minute" sounds easy. But phones lose their connection, and a click from 10:00:58 arrives at 10:01:20. So there are two times: **event time**, when it happened, and **processing time**, when it reached you. Count by event time:

```figure windows
```

When may you close the minute 10:00? You can't know that nothing more will come. So you choose a **watermark**: "I assume that everything up to 10:01 is here once I've seen an event from 10:01:30." Waiting longer is more exact, waiting less is faster. For what arrives after that: drop it, or correct the number.

## Batch or stream?

**Batch** works through a pile, such as every night. It's simple and easy to repeat. **Streams** work all the time, and results are seconds old. Most reports don't need seconds. Ask what someone would do differently with a fresher number, and use batch if the answer is "nothing".

## Do you need Kafka?

| You need | Use |
|---|---|
| Send an email in the background | A queue, or a table in PostgreSQL |
| Several teams that react to the same events | A log such as Kafka |
| Read old events again | A log |
| 100,000 events a second | A log |

Kafka is a system that somebody has to run. Choose it for a reason from this table, not because everyone draws it.
@@ exercise
Count events in one-minute windows by event time, with a watermark. `Windows(size, wait)`:

- `add(when, key)`: an event that happened at second `when`. Its window starts at `when // size * size`. The watermark is the highest `when` seen so far, minus `wait`. Return a list of the windows that this event closes: those whose **end** is at or before the watermark, the oldest first, each as `(start, {key: count})`
- An event for a window that's already closed is not counted. It adds one to `self.late`

Judge whether an event is late **before** it moves the watermark.
@@ starter
class Windows:
    def __init__(self, size, wait):
        self.size = size
        self.wait = wait
        self.open = {}       # start -> {key: count}
        self.newest = None   # highest event time seen
        self.late = 0

    def add(self, when, key):
        return []


w = Windows(size=60, wait=30)
for when, key in [(10, "home"), (50, "cart"), (70, "home"), (55, "home"), (95, "home"), (20, "cart")]:
    print(when, key, w.add(when, key))
print("late:", w.late)
@@ tests
def _w(*events, size=60, wait=30):
    w = Windows(size, wait); return [w.add(*e) for e in events], w.late
check("nothing closes too early", lambda: _w((10, "a"), (70, "a"), (89, "a")), ([[], [], []], 0))
check("closes when the watermark reaches the end", lambda: _w((10, "a"), (90, "a")), ([[], [(0, {"a": 1})]], 0))
check("an event that is a little late still counts", lambda: _w((10, "a"), (70, "a"), (50, "b"), (95, "a")), ([[], [], [], [(0, {"a": 1, "b": 1})]], 0))
check("too late", lambda: _w((10, "a"), (95, "a"), (20, "a")), ([[], [(0, {"a": 1})], []], 1))
check("several windows close at once, the oldest first", lambda: _w((10, "a"), (70, "b"), (300, "c")), ([[], [], [(0, {"a": 1}), (60, {"b": 1})]], 0))
check("late for a window that never had an event", lambda: _w((300, "a"), (10, "a")), ([[], []], 1))
@@ solution
class Windows:
    def __init__(self, size, wait):
        self.size = size
        self.wait = wait
        self.open = {}       # start -> {key: count}
        self.newest = None   # highest event time seen
        self.late = 0

    def add(self, when, key):
        start = when // self.size * self.size
        if self.newest is not None and start + self.size <= self.newest - self.wait:
            self.late += 1
            return []
        counts = self.open.setdefault(start, {})
        counts[key] = counts.get(key, 0) + 1
        self.newest = when if self.newest is None else max(self.newest, when)
        watermark = self.newest - self.wait
        done = sorted(s for s in self.open if s + self.size <= watermark)
        return [(s, self.open.pop(s)) for s in done]


w = Windows(size=60, wait=30)
for when, key in [(10, "home"), (50, "cart"), (70, "home"), (55, "home"), (95, "home"), (20, "cart")]:
    print(when, key, w.add(when, key))
print("late:", w.late)
@@ hint
A window is closed when its start plus the size is at or below the watermark. Use that one rule twice: to judge the new event with the **old** watermark, and to find what closes with the new one. `dict.pop(s)` removes and returns.
@@ quiz
? What's the main difference between a log and a queue?
- A log is always slower
+ A log keeps events, so several groups can read them, and read them again
- A queue has no order
> The reader remembers its position. The log doesn't delete on reading.
? How do you keep all events of one customer in order?
+ Use the customer ID as the key, so that they land in one partition
- Use only one consumer group
- Sort all partitions each hour
> Order holds only inside a partition.
? A click happened at 10:00:58 and arrived at 10:01:20. Which minute does it belong to?
+ 10:00
- 10:01
- Neither
> Count by event time. The watermark decides how long you wait for it.
@@ lesson | sd-services | One app or many services? | 45
At some point someone says: "We should use microservices." Sometimes that's right. Often it turns a program that worked into a distributed system that doesn't.

## Start with one

A **monolith** is one program with one database. A call between two parts takes nanoseconds and can't fail. One transaction covers everything. You can find any bug with one debugger. Big companies ran like this for years, and some still do.

**Microservices** are many small programs, each with its own database, that talk over the network. The main reason to use them is **people**: when a hundred developers wait for each other to release, separate services let teams release on their own. The second reason is that one part needs very different machines, such as GPUs.

| You get | You pay |
|---|---|
| Teams release independently | Every call can be slow or fail |
| Parts scale separately | No transactions across services |
| A failure can stay contained | Many logs, versions and deployments |

> Good first answer: a **modular monolith**. One program, but with clear inner borders, so that you can cut a piece out later. Then name the piece you'd cut out first, and why.

If you do split, cut along the **business**, not along the technique. "Orders", "payments" and "stock" are good services. "The database service" isn't. And two services never share tables: otherwise one can't change without breaking the other.

## The front door

With several services, the client shouldn't have to know them all. An **API gateway** receives every request, checks the login and the rate limit once, and passes it on:

```diagram
= The gateway does once what every service would otherwise repeat.
c: phone | App | 0,1
g: shield | API gateway / login, limits | 1,1
o: server | Orders | 2.2,0
p: money | Payments | 2.2,1
s: server | Stock | 2.2,2
c -> g: HTTPS
g -> o
g -> p
g -> s
```

## Without transactions: the saga

An order must reserve stock, take money and book a delivery. These are three services with three databases, and no common transaction. What if the delivery fails after the payment?

A **saga** is a chain of steps in which each has an opposite. If one fails, run the opposites of the finished steps, in reverse:

```diagram
= The delivery can't be booked, so the steps before it are undone, the last one first.
a: server | 1. Reserve stock | 0,0+
b: money | 2. Take money | 1,0+
c: car | 3. Book delivery | 2,0!
d: money | 4. Refund | 1,1
e: server | 5. Release stock | 0,1
a -> b
b -> c
c -> d: !fails
d -> e
```

It isn't a real transaction: for a moment, others see money taken for an order that won't happen. And some things have no opposite, such as an email. Do those **last**.

## Save and tell, safely

A service saves an order and then publishes "order placed". If it crashes in between, nobody ever hears of the order. Write the event into an **outbox** table, **in the same transaction** as the order. A small process reads the table and publishes. It may publish twice after a crash, so receivers must recognise repeats, as you learned with queues.
@@ exercise
Write `run_saga(steps)`. Each step is a tuple `(name, do, undo)` of a text and two functions without arguments.

- Run every `do` in order. If all work, return `{"ok": True, "failed": None, "stuck": []}`
- If a `do` raises an exception, call `undo` for each step that was **completed**, the last one first. Don't undo the step that failed. Return `ok` as `False` and its name in `failed`
- An `undo` may fail as well. Try each **three times** in total. If it still fails, put its name in `stuck` and go on with the others. A person must look at those
@@ starter
def run_saga(steps):
    for name, do, undo in steps:
        do()
    return {"ok": True, "failed": None, "stuck": []}


def broken():
    raise RuntimeError("no drivers today")


print(run_saga([
    ("stock", lambda: print("reserve stock"), lambda: print("release stock")),
    ("payment", lambda: print("take money"), lambda: print("refund")),
]))
@@ tests
def _run(fail=None, undo_fails={}):
    log, tries = [], {}
    def step(n):
        def do():
            log.append("do " + n)
            if n == fail: raise ValueError(n)
        def undo():
            tries[n] = tries.get(n, 0) + 1
            if tries[n] <= undo_fails.get(n, 0): raise ValueError("undo " + n)
            log.append("undo " + n)
        return n, do, undo
    return run_saga([step(n) for n in "abc"]), log, tries
check("everything works", lambda: _run()[:2], ({"ok": True, "failed": None, "stuck": []}, ["do a", "do b", "do c"]))
check("undo in reverse, without the failed step", lambda: _run("c")[:2], ({"ok": False, "failed": "c", "stuck": []}, ["do a", "do b", "do c", "undo b", "undo a"]))
check("the first step fails", lambda: _run("a")[:2], ({"ok": False, "failed": "a", "stuck": []}, ["do a"]))
check("an undo that works at the third try", lambda: _run("c", {"b": 2}), ({"ok": False, "failed": "c", "stuck": []}, ["do a", "do b", "do c", "undo b", "undo a"], {"b": 3, "a": 1}))
check("an undo that never works doesn't stop the others", lambda: _run("c", {"b": 99}), ({"ok": False, "failed": "c", "stuck": ["b"]}, ["do a", "do b", "do c", "undo a"], {"b": 3, "a": 1}))
@@ solution
def try_undo(undo, attempts=3):
    for _ in range(attempts):
        try:
            undo()
            return True
        except Exception:
            pass
    return False


def run_saga(steps):
    finished = []
    for name, do, undo in steps:
        try:
            do()
        except Exception:
            stuck = [n for n, u in reversed(finished) if not try_undo(u)]
            return {"ok": False, "failed": name, "stuck": stuck}
        finished.append((name, undo))
    return {"ok": True, "failed": None, "stuck": []}


def broken():
    raise RuntimeError("no drivers today")


print(run_saga([
    ("stock", lambda: print("reserve stock"), lambda: print("release stock")),
    ("payment", lambda: print("take money"), lambda: print("refund")),
]))
@@ hint
Keep a list of finished steps with their `undo`. Put the three attempts into a function of their own that returns `True` or `False`. Real systems also store the progress, so that a crash in the middle can continue.
@@ quiz
? What's the best reason for microservices?
- They're modern
+ Many teams need to release without waiting for each other
- They make calls faster
> They solve a problem of people. Technically they add work.
? What replaces a transaction across services?
+ A saga: steps with opposites that undo them
- A faster network
- A larger database
> For a moment the state is mixed, so plan for that.
? You save an order, then crash before publishing the event. What prevents this?
- Publishing first
+ An outbox table that's written in the same transaction
- A second gateway
> The order and the event are saved together, or not at all.
@@ part | Staying up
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

```figure bucket
```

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

```diagram
= The three states of a breaker, and what moves it from one to the next.
c: ok | Closed / calls go through | 0,0+
o: no | Open / fails at once | 2,0!
h: clock | Half-open / one test call | 1,1
c -> o: !too many failures
o -> h: after a while
h -> c: +it worked
h -> o: !it failed
```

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
@@ part | Famous designs
@@ lesson | sd-url | Design a link shortener | 50
The best first design: small enough for an hour, with real decisions inside. Do each step on paper before you read it.

## 1. Requirements

Turn a long address into a short one. Opening the short one leads to the long one. Perhaps: an own name, an expiry date, click counts. Out of scope: accounts and payments.

## 2. Qualities

Redirects must be fast (p99 under 100 ms) and nearly always work, because a dead link breaks someone else's page. A new link must work **at once** for the person who made it.

## 3. Numbers

100 million new links a month is about 40 per second. With 100 redirects for each link, that's 4,000 per second, and perhaps 12,000 at peak. At 500 bytes each, a year adds 600 GB.

**One database can hold this. The reads want a cache.** You've just decided half of the design.

## 4. API and data

- `POST /links` with the long address, returns the short one
- `GET /{code}` answers with a redirect
- `links(code PRIMARY KEY, url, owner_id, created_at, expires_at)`

**301 or 302?** A 301 is permanent: browsers remember it and never ask you again. That's cheap, but you see no clicks and can't change the target. A 302 comes back to you every time. If you want statistics, use 302, and say so.

## 5. Where does the code come from?

This is the heart of the question. Seven characters from `a-z A-Z 0-9` give 62⁷, about 3.5 trillion codes. Enough.

| Way | Good | Bad |
|---|---|---|
| Hash the address, take 7 characters | Same address, same code | Collisions: check and try again |
| Random code | Simple, can't be guessed | Collisions are rare, but you must handle them |
| Counter, written in base 62 | Never a collision | Codes can be guessed one after the other, and who runs the counter? |

A central counter sounds like a bottleneck. The trick is to hand out **ranges**: each server takes 1,000 numbers at a time and uses them from memory. If it crashes, some numbers are never used. Nobody minds.

## IDs without a central place

Many systems need unique IDs on many machines. **Snowflake** IDs, invented at Twitter, put three things into one 64-bit number:

```diagram
= One number, three parts. No two machines can make the same ID, and later IDs are larger.
t: clock | 41 bits / milliseconds | 0,0
m: server | 10 bits / which machine | 1,0
s: queue | 12 bits / counter | 2,0
i: key | ID / sorts by time | 1,1
t -> i
m -> i
s -> i
```

They sort by time, which databases like: new rows go to the end of the index. **UUID version 7** has the same advantage in a standard format. The older version 4 is fully random, so inserts land all over the index.

## 6. The design, and breaking it

```diagram
= Reading and writing take different ways, because there are 100 times as many reads.
u: client | Browser | 0,0.5
b: balancer | Load balancer | 1,0.5
a: server | App servers | 2,0.5
c: cache | Cache / popular links | 3.5,0
d: db | Database | 3.5,1
u -> b
b -> a
a -> c: 1
a -> d: 2 on a miss
```

*A link goes viral.* One cache entry gets everything. Keep the hottest links in each app server's own memory for a few seconds.

*Someone tries every code.* Rate limit, and use random codes for anything that shouldn't be found.

*Your service leads to a fraud page.* Check new addresses against a list of known bad ones, and make links easy to switch off. Abuse is easy to forget, and every public service meets it.

*Counting clicks slows the redirect.* Put the event into a queue, answer first, count later.
@@ exercise
Build both kinds of ID.

- `encode(n)`: write a whole number in base 62 with the alphabet `0-9a-zA-Z`, in that order. `encode(0)` is `"0"`
- `decode(code)`: the way back
- `Snowflake(machine, clock)`: `clock()` returns milliseconds. `next_id()` returns `time << 22 | machine << 12 | counter`. The counter starts at 0 in each new millisecond and counts up within the same one. After 4,096 IDs in one millisecond, call `clock()` until the time moves on. If the clock went **backwards**, raise `RuntimeError`
@@ starter
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"


def encode(n):
    return ""


def decode(code):
    return 0


class Snowflake:
    def __init__(self, machine, clock):
        self.machine = machine
        self.clock = clock
        self.last = -1
        self.counter = 0

    def next_id(self):
        return 0


print(encode(125), decode("21"))
@@ tests
check("encode", lambda: [encode(n) for n in (0, 9, 10, 61, 62, 125)], ["0", "9", "a", "Z", "10", "21"])
check("there and back", lambda: all(decode(encode(n)) == n for n in (0, 1, 61, 62, 3843, 999_999_999_999)), True)
check("7 characters are enough for 3 trillion", lambda: len(encode(3_000_000_000_000)), 7)
def _s(*times, machine=5):
    it = iter(times); s = Snowflake(machine, lambda: next(it)); return s
def _parts(i): return i >> 22, i >> 12 & 1023, i & 4095
def _three():
    s = _s(100, 100, 101); return [_parts(s.next_id()) for _ in range(3)]
check("time, machine and counter", _three, [(100, 5, 0), (100, 5, 1), (101, 5, 0)])
def _full():
    s = _s(*[7] * 4098, 8); ids = [s.next_id() for _ in range(4097)]; return len(set(ids)), _parts(ids[-1]), ids == sorted(ids)
check("a full millisecond waits for the next", _full, (4097, (8, 5, 0), True))
def _back():
    s = _s(100, 99); s.next_id(); return s.next_id()
raises("a clock that goes backwards", _back, RuntimeError)
@@ solution
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"


def encode(n):
    code = ""
    while True:
        n, rest = divmod(n, 62)
        code = ALPHABET[rest] + code
        if n == 0:
            return code


def decode(code):
    n = 0
    for char in code:
        n = n * 62 + ALPHABET.index(char)
    return n


class Snowflake:
    def __init__(self, machine, clock):
        self.machine = machine
        self.clock = clock
        self.last = -1
        self.counter = 0

    def next_id(self):
        now = self.clock()
        if now < self.last:
            raise RuntimeError("the clock went backwards")
        if now > self.last:
            self.counter = 0
        else:
            self.counter += 1
            if self.counter == 4096:
                while now == self.last:
                    now = self.clock()
                self.counter = 0
        self.last = now
        return now << 22 | self.machine << 12 | self.counter


print(encode(125), decode("21"))
@@ hint
Base 62 works like base 10: `divmod(n, 62)` gives the rest of the number and the last digit. In `next_id`, treat three cases: earlier than last time, later, and the same millisecond. The counter has 12 bits, so 4,095 is its highest value.
@@ quiz
? You want click statistics. Which redirect do you use?
- 301, permanent
+ 302, temporary
- Either, it makes no difference
> After a 301 the browser goes straight to the target and you never hear of it.
? How do ten servers share a counter without asking each time?
+ Each takes a range of numbers and uses it from memory
- They take turns every second
- They each start at 0
> A crash wastes part of a range. That costs nothing.
? Why do databases like IDs that sort by time?
- They're shorter
+ New rows go to the end of the index and don't land all over it
- They're secret
> Random IDs touch a different block of the B-tree each time.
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

```diagram
= Posting does the work once. Reading then only picks up what's ready.
a: user | Author | 0,0
p: server | Post service | 1,0
d: db | Posts | 1,1
q: queue | Queue | 2,0
w: worker | Fan-out workers | 3,0
c: cache | Ready-made feeds | 3,1
f: server | Feed service | 2,1.7
r: user | Reader | 0,1.7
a -> p: post
p -> d: save first
p -> q
q -> w
w -> c: add the ID
r -> f: open feed
f -> c: read
f --> d: big authors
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
@@ lesson | sd-chat | Design a chat app | 55
A chat app like WhatsApp brings together connections that stay open, people who are offline, and messages that must never get lost.

## 1 to 3. Requirements, qualities, numbers

One-to-one and group chats up to 500 people. Delivery to phones that are offline. Ticks for delivered and read. Out of scope: calls, and stories.

A message should arrive in under half a second and must **never** be lost. Messages within a chat appear in the same order for everyone.

500 million people a day, 40 messages each: 20 billion a day, about 230,000 per second. At 200 bytes each that's 4 TB a day. **This needs many machines, and a database made for writing.**

## 4. Data

- `messages(chat_id, seq, sender_id, text, sent_at)`, with the key `(chat_id, seq)`. All messages of a chat lie together, sorted. Reading the last 50 is one short scan
- `members(chat_id, user_id, last_delivered, last_read)`

`seq` is a counter **for each chat**: 1, 2, 3. It gives an order that everyone agrees on, without trusting phone clocks. And ticks become simple: "Ravi has read up to 41" is one number, not a mark on every message.

Split by `chat_id`. Then one chat lives in one place, and its counter is easy.

## 5. The design

```diagram
= A message is saved first, confirmed second, delivered third.
a: phone | Asha | 0,0
g: server | Chat server 1 | 1,0
s: worker | Message service | 2,0
d: db | Messages / by chat | 3,0
w: search | Who is where? | 2,1
h: server | Chat server 9 | 1,1
r: phone | Ravi | 0,1
n: cloud | Push service | 1,2
p: phone | Tom, offline | 0,2
a -> g: 1 send
g -> s: 2
s -> d: 3 save
s -> w: 4 find
w -> h: 5
h -> r: 6 deliver
w --> n: not online
n --> p: wake up
```

1. Asha's phone holds a WebSocket to some chat server
2. The message service gives the message its number and **saves it**. Only now does Asha get her first tick
3. A small table in memory knows which server holds Ravi's connection. The message goes there and down to his phone. His phone confirms, and that's the second tick
4. Tom is offline. Nothing special is stored for him: the message is in the database already. A push notification wakes his phone. When it connects, it says "chat 7, I have everything up to 38", and gets the rest

> Notice step 4. Offline isn't a special case. Every reconnect is the same question: what came after number X? You built this in the lesson on live updates.

## What if the confirmation gets lost?

Asha is in a tunnel. Her message was saved, but the confirmation never came, so her phone sends it again. Without care, Ravi sees it twice. So the phone gives each message its **own random ID** before sending. The server sees a known ID and returns the number it already gave.

## 6. Break it

*A group of 500.* Save the message once, then notify 500 members. It's the news feed question again, but the groups are small, so pushing is fine. For channels with a million readers, let the clients fetch.

*A chat server dies with 50,000 connections.* The phones reconnect elsewhere, after a random wait. Nothing is lost, because the server held only connections, no messages.

*"Online" status.* If everybody hears of everyone's status, that's more traffic than the chat. Send it only to people who have that chat open, and let it be a few seconds old.

*End-to-end encryption.* The server then sees only scrambled text. So searching must happen on the phone, and a new phone needs a backup. Mention it: it changes what the server can do.
@@ exercise
Build the heart of the message service, `Chat(members)`:

- `send(sender, client_id, text)`: give the message the next number, starting at 1, and return it. If this sender already sent this `client_id`, store nothing and return the **old** number. The same `client_id` from someone else is a different message
- `sync(user, after)`: all messages with a number greater than `after`, as `(seq, sender, text)`. This also records that the user has everything that was returned
- `read(user, seq)`: the user has read up to `seq`. It can only go up
- `ticks(seq)`: for the message with this number, return `"read"` if all **other** members have read it, else `"delivered"` if all others have received it, else `"sent"`. Whoever has read a message has also received it
@@ starter
class Chat:
    def __init__(self, members):
        self.members = set(members)
        self.messages = []   # (seq, sender, text)
        self.seen_ids = {}   # (sender, client_id) -> seq
        self.delivered = {m: 0 for m in members}
        self.last_read = {m: 0 for m in members}

    def send(self, sender, client_id, text):
        return 0

    def sync(self, user, after):
        return []

    def read(self, user, seq):
        pass

    def ticks(self, seq):
        return "sent"


c = Chat(["asha", "ravi"])
print(c.send("asha", "x1", "Hi!"), c.send("asha", "x1", "Hi!"))
print(c.sync("ravi", 0), c.ticks(1))
@@ tests
def _c(*members):
    return Chat(members or ("a", "b"))
def _send():
    c = _c(); return [c.send("a", "1", "x"), c.send("a", "2", "y"), c.send("a", "1", "x"), c.send("b", "1", "z")], len(c.messages)
check("numbers, and no message twice", _send, ([1, 2, 1, 3], 3))
def _two():
    c = _c(); c.send("a", "1", "x"); c.send("b", "1", "y"); return c
check("sync returns what is missing", lambda: (_two().sync("b", 1), _two().sync("b", 2)), ([(2, "b", "y")], []))
def _ticks():
    c = _c(); s = c.send("a", "1", "x"); out = [c.ticks(s)]; c.sync("b", 0); out.append(c.ticks(s)); c.read("b", s); out.append(c.ticks(s)); return out
check("sent, delivered, read", _ticks, ["sent", "delivered", "read"])
def _group():
    c = _c("a", "b", "c"); s = c.send("a", "1", "x"); c.sync("b", 0); c.read("b", s); one = c.ticks(s); c.sync("c", 0); return one, c.ticks(s)
check("a group waits for everybody", _group, ("sent", "delivered"))
def _down():
    c = _two(); c.read("b", 1); c.read("b", 0); return c.ticks(1)
check("reading implies receiving, and never goes back", _down, "read")
def _old():
    c = _two(); c.sync("b", 0); c.sync("b", 2); c.sync("b", 0); return c.delivered["b"]
check("an empty answer does not lower what was delivered", _old, 2)
@@ solution
class Chat:
    def __init__(self, members):
        self.members = set(members)
        self.messages = []   # (seq, sender, text)
        self.seen_ids = {}   # (sender, client_id) -> seq
        self.delivered = {m: 0 for m in members}
        self.last_read = {m: 0 for m in members}

    def send(self, sender, client_id, text):
        key = (sender, client_id)
        if key not in self.seen_ids:
            seq = len(self.messages) + 1
            self.messages.append((seq, sender, text))
            self.seen_ids[key] = seq
        return self.seen_ids[key]

    def sync(self, user, after):
        new = [m for m in self.messages if m[0] > after]
        if new:
            self.delivered[user] = max(self.delivered[user], new[-1][0])
        return new

    def read(self, user, seq):
        self.last_read[user] = max(self.last_read[user], seq)
        self.delivered[user] = max(self.delivered[user], seq)

    def ticks(self, seq):
        sender = self.messages[seq - 1][1]
        others = self.members - {sender}
        if all(self.last_read[m] >= seq for m in others):
            return "read"
        if all(self.delivered[m] >= seq for m in others):
            return "delivered"
        return "sent"


c = Chat(["asha", "ravi"])
print(c.send("asha", "x1", "Hi!"), c.send("asha", "x1", "Hi!"))
print(c.sync("ravi", 0), c.ticks(1))
@@ hint
Each member has just two numbers: received up to, and read up to. `max(old, new)` makes sure they never go down. For ticks, find the sender of the message, take the other members, and use `all(...)`.
@@ quiz
? When does the sender get the first tick?
- When the phone sends the message
+ When the server has saved it
- When the other person opens the chat
> Before that, a crash could lose it, and the tick would be a lie.
? Why does each chat have its own counter?
+ It gives one order for everybody, and "read up to 41" is a single number
- To count the chats
- Because databases need it
> Phone clocks differ. A counter doesn't.
? How does a phone that was offline get its messages?
- The server keeps a separate copy for it
+ It asks for everything after the last number it has
- The sender sends them again
> The same request works after a tunnel, a restart, or a week away.
@@ lesson | sd-tickets | Design a ticket shop | 50
50,000 seats, 2 million people, sales start at 10:00. A shop like Ticketmaster is about one thing: many people want the **same row** at the same moment, and it may be sold only once.

## 1 to 3. Requirements, qualities, numbers

See events, choose seats, pay. **A seat is never sold twice.** That's stricter than anything in the news feed. Looking at the seat map may be a few seconds old. Buying may not.

So this system has two halves with opposite needs. Looking: enormous, may be stale, so cache it. Buying: small, must be exact, so use one database with transactions. Seeing that is half of the design.

## 4 and 5. The seat, step by step

Paying takes minutes. You can't keep a database lock for that long, and you can't let two people type their card number for the same seat. So there's a state in between: **held**.

```diagram
= The life of a seat. A hold ends by itself, so a closed browser never blocks a seat.
f: ok | Free | 0,0+
h: clock | Held / for 10 minutes | 1.3,0
s: money | Sold | 2.6,0
f -> h: choose
h -> s: paid
h -> f: time is up
```

The hold is **one statement**, and that's what makes it safe:

```sql
UPDATE seats SET holder = 'asha', held_until = now() + interval '10 minutes'
WHERE id = 'A12' AND sold = false
  AND (holder IS NULL OR held_until < now());
```

The database lets only one of two simultaneous updates win. If it reports one changed row, you have the seat. If zero, someone was faster. No extra lock service is needed.

Reading first and then writing, in two steps, is the classic mistake:

```diagram
= Two people read "free" before either writes. Both think they have the seat.
a: user | Asha / reads: free | 0,0
b: user | Ravi / reads: free | 0,1
d: db | Seat A12 | 1.4,0.5!
a -> d: !holds it
b -> d: !holds it too
```

You can also prevent this with a **version number**: read version 7, then write only `WHERE version = 7`. This is called **optimistic locking**. It fits when conflicts are rare. `SELECT ... FOR UPDATE` locks the row while you work, which is **pessimistic locking**. It fits when conflicts are common and the work is short.

## Paying

The payment service is somebody else's, and it can be slow or answer twice. Send an **idempotency key** with each order, so that a second try doesn't charge again. And what if the hold ends while the payment is running? Extend it once when the payment starts. If the money arrives and the seat is gone after all, refund automatically. It's rare, and exactly the case that people forget.

## 6. Break it: 10:00:00

2 million people press the button in the same second. No database survives that, and nearly all of them can't get a seat anyway.

```diagram
= A waiting room turns a wave into a steady stream.
u: user | 2 million | 0,0
c: cloud | CDN / static pages | 1,0
w: queue | Waiting room | 2,0
s: server | Shop / 5,000 at a time | 2,1
d: db | Seats / one per event | 1,1
u -> c
c -> w
w -> s: let some in
s -> d
```

A **waiting room** gives each person a place in line and lets in only as many as the shop can serve. It's fairer, too. The page itself comes from a CDN, so refreshing costs you nothing.

*One event is much hotter than the rest.* Split the data by event. The hot one has its own database, and the others don't notice.

*Bots.* Limit seats for each account, and give places in the line at random to all who came before 10:00. Then being a millisecond faster brings nothing.
@@ exercise
Build the seat logic, `Seats(names, hold)`. Times are passed in as numbers, and a hold is over when `now` has **reached** its end.

- `hold(user, seats, now)`: hold **all** the given seats or none. Return `True` or `False`. A seat can be held if it isn't sold and nobody else holds it at the moment. Holding your own seats again renews the time. An unknown seat means `False`
- `buy(user, seats, order_id, now)`: sell the seats if this user holds all of them at the moment. Return `True` or `False`. If this `order_id` already succeeded, return `True` and change nothing
- `free(now)`: the sorted names of all seats that anyone could take
@@ starter
class Seats:
    def __init__(self, names, hold):
        self.time = hold
        self.seats = {n: {"holder": None, "until": 0, "sold": False} for n in names}
        self.orders = set()

    def hold(self, user, seats, now):
        return False

    def buy(self, user, seats, order_id, now):
        return False

    def free(self, now):
        return []


s = Seats(["A1", "A2", "A3"], hold=600)
print(s.hold("asha", ["A1", "A2"], 0), s.hold("ravi", ["A2", "A3"], 5))
print(s.free(5), s.free(600))
@@ tests
S = lambda: Seats(["A1", "A2", "A3"], 600)
def _hold():
    s = S(); return s.hold("a", ["A1", "A2"], 0), s.hold("b", ["A2", "A3"], 5), s.free(5)
check("all or nothing", _hold, (True, False, ["A3"]))
def _end():
    s = S(); s.hold("a", ["A1"], 0); return s.hold("b", ["A1"], 599), s.hold("b", ["A1"], 600), s.buy("a", ["A1"], "o1", 601)
check("a hold ends by itself", _end, (False, True, False))
def _renew():
    s = S(); s.hold("a", ["A1"], 0); return s.hold("a", ["A1"], 500), s.hold("b", ["A1"], 700)
check("renewing your own hold", _renew, (True, False))
def _buy():
    s = S(); s.hold("a", ["A1"], 0); return s.buy("b", ["A1"], "o1", 1), s.buy("a", ["A1", "A2"], "o2", 1), s.buy("a", ["A1"], "o3", 1), s.hold("b", ["A1"], 9999), s.free(9999)
check("only the holder buys, and only what they hold", _buy, (False, False, True, False, ["A2", "A3"]))
def _twice():
    s = S(); s.hold("a", ["A1"], 0); return s.buy("a", ["A1"], "o1", 1), s.buy("a", ["A1"], "o1", 5000)
check("the same order again is fine", _twice, (True, True))
def _late():
    s = S(); s.hold("a", ["A1"], 0); return s.buy("a", ["A1"], "o1", 600), s.free(600)
check("too late to pay", _late, (False, ["A1", "A2", "A3"]))
check("an unknown seat", lambda: S().hold("a", ["A1", "Z9"], 0), False)
@@ solution
class Seats:
    def __init__(self, names, hold):
        self.time = hold
        self.seats = {n: {"holder": None, "until": 0, "sold": False} for n in names}
        self.orders = set()

    def holder(self, name, now):
        seat = self.seats[name]
        return seat["holder"] if now < seat["until"] else None

    def hold(self, user, seats, now):
        for name in seats:
            if name not in self.seats or self.seats[name]["sold"]:
                return False
            if self.holder(name, now) not in (None, user):
                return False
        for name in seats:
            self.seats[name].update(holder=user, until=now + self.time)
        return True

    def buy(self, user, seats, order_id, now):
        if order_id in self.orders:
            return True
        for name in seats:
            if name not in self.seats or self.seats[name]["sold"] or self.holder(name, now) != user:
                return False
        for name in seats:
            self.seats[name]["sold"] = True
        self.orders.add(order_id)
        return True

    def free(self, now):
        return sorted(n for n, seat in self.seats.items() if not seat["sold"] and self.holder(n, now) is None)


s = Seats(["A1", "A2", "A3"], hold=600)
print(s.hold("asha", ["A1", "A2"], 0), s.hold("ravi", ["A2", "A3"], 5))
print(s.free(5), s.free(600))
@@ hint
Check **all** seats first and change them only afterwards, or a failure in the middle leaves some held. A small helper that says who holds a seat right now (nobody, if the time is up) makes every other method short.
@@ quiz
? Why isn't "read the seat, then hold it" safe?
- Reading is slow
+ Two people can both read "free" before either writes
- The seat map is cached
> Check and change must be one step, such as an UPDATE with a condition.
? What's the hold with a time limit good for?
+ Nobody else can take the seat while you pay, and a closed browser doesn't block it forever
- It makes payment faster
- It replaces the database
> A database lock would have to stay open for minutes.
? 2 million people arrive in one second for 50,000 seats. What helps most?
- A larger database
- Longer holds
+ A waiting room that lets in only as many as the shop can serve
> Most can't get a seat anyway. Tell them so without touching the database.
@@ lesson | sd-nearby | Design a ride app | 50
"Find a driver near me" sounds like a normal query. It isn't. An index sorts by **one** thing, but a place has two: latitude and longitude. `WHERE lat BETWEEN ... AND lng BETWEEN ...` finds a long strip across the whole country, and then has to search it.

## Cells

Divide the map into cells and give each a name. Finding what's near becomes "look in these nine cells":

```figure geohash
```

- **Geohash** turns a position into a text such as `tdr1y`. Places with the same beginning are close to each other, so a normal index on text works. One more letter means a smaller cell
- A **quadtree** divides a cell into four when it gets too full. So the city centre has small cells and the desert large ones
- **H3**, made at Uber, uses hexagons, because all neighbours of a hexagon are equally far away

PostgreSQL has this with the PostGIS extension, and Redis with `GEOADD` and `GEOSEARCH`. Use those tools, but know what happens inside them.

The trap: two places can be a metre apart and lie in **different** cells. That's why you always read the neighbours, too.

## Numbers

1 million drivers online, each sending its position every 4 seconds: **250,000 writes a second**. But are these valuable? Only the last position matters, and after 4 seconds it's old. So keep it **in memory** and don't write each one to a database. If the memory is lost, it's full again 4 seconds later.

That thought, "how much does it hurt to lose this?", is worth more than any product name.

## The design

```diagram
= Positions are fast and disposable. Trips are slow and precious. They get different homes.
d: car | Driver | 0,0
l: server | Location service | 1.2,0
g: cache | Positions / in memory | 2.5,0
r: phone | Rider | 0,2
t: server | Trip service | 1.2,2
m: worker | Matching | 2.5,1
p: db | Trips / PostgreSQL | 2.5,2
d -> l: every 4 s
l -> g: update cell
r -> t: request a ride
t -> m: find someone
m -> g: who is near?
t -> p: save every step
```

1. The rider asks for a ride. The trip is saved as `requested`
2. Matching reads the nine cells and sorts by **driving time**, not by distance. A river lies between "300 metres away" and "10 minutes away"
3. It offers the trip to the best driver, for 10 seconds. Say no or say nothing, and the next one gets the offer

## 6. Break it

*Two riders, one driver.* This is the ticket shop again: the driver is a seat with a short hold. Use one conditional update, `WHERE driver_id = ? AND status = 'free'`.

*New Year's Eve in the centre.* Thousands of drivers in one cell, and thousands of requests. Use smaller cells there, and split the work by city. A trip in Pune never needs data from Berlin.

*The rider's app shows the car moving.* Send the position every few seconds and let the phone draw the movement in between. It looks smooth, and costs little.

*The driver's phone is in a tunnel for a minute.* Positions need an expiry. A driver who hasn't been heard from for 30 seconds is no longer offered. But a trip that's running goes on.

> Many "different" questions have this shape: restaurants near me, dating apps, delivery, scooters, Pokémon. Places that don't move are the easy version, because you can index them once.
@@ exercise
Build the location service, `Nearby(cell, expiry)`. The map is flat, and all positions are `x` and `y` in kilometres.

- `update(driver, x, y, now)`: the driver is here now. They leave the old cell and enter the new one. A cell is `(x // cell, y // cell)`
- `find(x, y, radius, now)`: the names of all drivers within `radius` (including exactly at the edge), the nearest first, and by name where equal. Skip those not heard from for **more** than `expiry` seconds. The radius is never larger than one cell, so the nine cells are enough
- `self.looked_at` counts how many drivers `find` had to measure in total. It must stay small

`self.cells` is a dict from a cell to a set of names.
@@ starter
import math


class Nearby:
    def __init__(self, cell, expiry):
        self.cell = cell
        self.expiry = expiry
        self.cells = {}    # (column, row) -> set of drivers
        self.where = {}    # driver -> (x, y, time)
        self.looked_at = 0

    def update(self, driver, x, y, now):
        pass

    def find(self, x, y, radius, now):
        return []


n = Nearby(cell=2, expiry=30)
n.update("asha", 1.9, 1, now=0)
n.update("ravi", 2.1, 1, now=0)
n.update("tom", 50, 50, now=0)
print(n.find(1.5, 1, radius=1, now=5), n.looked_at)
@@ tests
def _n(*ds):
    n = Nearby(2, 30)
    for d in ds: n.update(*d)
    return n
A = [("asha", 1.9, 1, 0), ("ravi", 2.1, 1, 0), ("tom", 50, 50, 0)]
check("nearest first, across the border of a cell", lambda: _n(*A).find(1.5, 1, 1, 5), ["asha", "ravi"])
check("the edge counts", lambda: _n(("a", 3, 0, 0)).find(1, 0, 2, 0), ["a"])
check("a circle, not a square", lambda: _n(("a", 1.9, 1.9, 0)).find(0, 0, 2, 0), [])
check("below zero", lambda: _n(("a", -.5, -.5, 0)).find(.5, .5, 2, 0), ["a"])
check("not heard from for too long", lambda: [_n(("a", 0, 0, 0)).find(0, 0, 1, t) for t in (30, 31)], [["a"], []])
def _move():
    n = _n(("a", 0, 0, 0), ("a", 9, 9, 1)); return n.find(0, 0, 2, 1), n.find(9, 9, 2, 1), sum(len(s) for s in n.cells.values())
check("moving leaves the old cell", _move, ([], ["a"], 1))
def _many():
    n = _n(*[(f"d{i}", i % 100 * 2 + 1, i // 100 * 2 + 1, 0) for i in range(5000)]); r = n.find(51, 51, 1, 0); return r, n.looked_at <= 9
check("5,000 drivers, at most 9 measured", _many, (["d2525"], True))
@@ solution
import math


class Nearby:
    def __init__(self, cell, expiry):
        self.cell = cell
        self.expiry = expiry
        self.cells = {}    # (column, row) -> set of drivers
        self.where = {}    # driver -> (x, y, time)
        self.looked_at = 0

    def cell_of(self, x, y):
        return x // self.cell, y // self.cell

    def update(self, driver, x, y, now):
        if driver in self.where:
            old_x, old_y, _ = self.where[driver]
            self.cells[self.cell_of(old_x, old_y)].discard(driver)
        self.cells.setdefault(self.cell_of(x, y), set()).add(driver)
        self.where[driver] = (x, y, now)

    def find(self, x, y, radius, now):
        column, row = self.cell_of(x, y)
        found = []
        for c in (column - 1, column, column + 1):
            for r in (row - 1, row, row + 1):
                for driver in self.cells.get((c, r), ()):
                    self.looked_at += 1
                    dx, dy, seen = self.where[driver]
                    distance = math.dist((x, y), (dx, dy))
                    if distance <= radius and now - seen <= self.expiry:
                        found.append((distance, driver))
        return [driver for _, driver in sorted(found)]


n = Nearby(cell=2, expiry=30)
n.update("asha", 1.9, 1, now=0)
n.update("ravi", 2.1, 1, now=0)
n.update("tom", 50, 50, now=0)
print(n.find(1.5, 1, radius=1, now=5), n.looked_at)
@@ hint
Go through the nine cells with two small loops, `column - 1` to `column + 1` and the same for rows. `math.dist((x1, y1), (x2, y2))` is the distance. Collect `(distance, driver)` pairs, and sorting does the rest.
@@ quiz
? Why isn't one index on latitude enough?
+ It finds a strip around the whole earth, and most of it is far away
- Latitude can't be sorted
- Indexes work only on text
> Cells turn two dimensions into one name that can be looked up.
? Why read the neighbouring cells as well?
- To have more results
+ Someone a metre away may be in the next cell
- To balance the load
> Borders are drawn by the grid, not by reality.
? Where do the positions of a million drivers belong?
- Each one in PostgreSQL, forever
+ In memory, because only the latest matters and it's renewed in seconds
- In the rider's phone
> Trips are different: they're about money, so they go to the database.
@@ lesson | sd-files | Design file storage and video | 55
Dropbox and YouTube are two products with one core: **large files**. A 5 GB file doesn't fit into a normal request, and it should never pass through your app servers.

## Object storage

Photos, videos and backups go to **object storage**, such as Amazon S3. You store a file under a name and get it back by that name. It's cheap, practically endless, and keeps several copies. The **facts** about the file (name, owner, size, where it lies) go into your database.

```diagram
= Your server gives permission, not bytes. The file goes directly to the storage.
u: client | Browser | 0,0.5
a: server | App server | 1.6,0
d: db | Database / names, owners | 2.8,0
s: file | Object storage / the bytes | 1.6,1
c: cloud | CDN | 2.8,1
u -> a: 1 may I upload?
a -> d: 3 note it
u -> s: 2 upload here
s -> c: later: serve
```

The trick is the **signed URL**: your server creates an address that allows one upload to one place, for ten minutes. The browser sends the file there. Your servers never see the bytes, and so ten small ones are enough.

## Cut it into blocks

A connection that breaks after 4.9 of 5 GB mustn't start over. So the client cuts the file into blocks of, say, 4 MB, and names each one after the **hash of its content**:

```figure chunks
```

Three gifts from one idea:

- **Resume:** ask which blocks are missing, and send only those
- **Small changes stay small:** only changed blocks are uploaded
- **No duplicates:** a block that's already there isn't stored again

A file is then just a list: `report.pdf, version 3 = [a91f, 77c2, c4d9, ...]`. An older version is an older list, so history is nearly free.

A weakness to know: insert one byte at the start and **all** fixed blocks shift. Real tools cut where the content itself says so (**content-defined chunking**).

## Syncing between devices

Each change gets a number, and each device asks "what's new since 812?". You know that by now. When two people changed the same file offline, don't guess: keep both, and name one "conflicted copy".

## Video: work once, watch a million times

After an upload, a video is prepared in the background:

```diagram
= Uploading starts a chain of jobs. The video is cut up first, so that many workers can share it.
u: file | Original | 0,0.5
q: queue | Jobs | 1,0.5
w: worker | Convert / 1080p, 720p... | 2,0
t: worker | Preview, subtitles | 2,1
c: cloud | CDN / close to viewers | 3,0.5
u -> q
q -> w
q -> t
w -> c
t -> c
```

Each video becomes several qualities, and each quality many pieces of a few seconds. The player gets a list of them and decides piece by piece:

```figure ladder
```

This is **adaptive streaming** (the formats are called HLS and DASH). It's plain files over HTTP, so a normal CDN can serve it.

## Numbers decide

A million people watching at 5 megabits per second need **5 terabits a second**. No data centre of yours sends that. The CDN *is* the design. And since most views go to few videos, keep these close to people, and let the forgotten ones wait in cheap storage.

Converting is expensive. So make the high qualities only when a video proves popular.
@@ exercise
Write the client and the storage for syncing files.

- `cut(data, size)`: split bytes into blocks of `size`. Return a list of `(name, block)`, where the name is the SHA-256 of the block as hex
- `Store()` with:
  - `missing(names)`: those names that aren't stored yet, in order and **each only once**
  - `put(name, block)`: store it. If the name isn't the hash of the block, raise `ValueError`: the transfer was damaged
  - `save(path, names)`: record a new version of the file and return its number, starting at 1. If any block is missing, raise `ValueError`
  - `load(path, version=None)`: the bytes of that version, or of the newest
- `upload(store, path, data, size)`: send only what's missing, save the version, and return **how many bytes** were sent
@@ starter
import hashlib


def cut(data, size):
    return []


class Store:
    def __init__(self):
        self.blocks = {}  # name -> bytes
        self.files = {}   # path -> list of versions, each a list of names

    def missing(self, names):
        return []

    def put(self, name, block):
        pass

    def save(self, path, names):
        return 0

    def load(self, path, version=None):
        return b""


def upload(store, path, data, size=4):
    return 0


s = Store()
print(upload(s, "a.txt", b"aaaabbbbcccc"))
print(upload(s, "a.txt", b"aaaaXXXXcccc"))
print(s.load("a.txt"), s.load("a.txt", 1))
@@ tests
import hashlib as _h
_n = lambda b: _h.sha256(b).hexdigest()
check("cutting", lambda: cut(b"aaaabb", 4), [(_n(b"aaaa"), b"aaaa"), (_n(b"bb"), b"bb")])
def _up(*datas):
    s = Store(); return [upload(s, "f", d, 4) for d in datas], s
check("only changed blocks are sent", lambda: _up(b"aaaabbbbcccc", b"aaaaXXXXcccc", b"aaaaXXXXcccc")[0], [12, 4, 0])
check("the same block twice in one file is sent once", lambda: _up(b"aaaaaaaabbbb")[0], [8])
check("every version can be read", lambda: (lambda s: (s.load("f"), s.load("f", 1), s.load("f", 2)))(_up(b"aaaabbbb", b"aaaacc")[1]), (b"aaaacc", b"aaaabbbb", b"aaaacc"))
def _res():
    s = Store(); blocks = cut(b"aaaabbbbcccc", 4); s.put(*blocks[0]); return upload(s, "f", b"aaaabbbbcccc", 4)
check("resuming after a broken upload", _res, 8)
raises("a damaged block", lambda: Store().put(_n(b"good"), b"baad"), ValueError)
raises("a file with a missing block", lambda: Store().save("f", [_n(b"x")]), ValueError)
check("versions count from 1", lambda: (lambda s: [s.save("e", []), s.save("e", [])])(Store()), [1, 2])
@@ solution
import hashlib


def digest(block):
    return hashlib.sha256(block).hexdigest()


def cut(data, size):
    blocks = [data[i:i + size] for i in range(0, len(data), size)]
    return [(digest(b), b) for b in blocks]


class Store:
    def __init__(self):
        self.blocks = {}  # name -> bytes
        self.files = {}   # path -> list of versions, each a list of names

    def missing(self, names):
        return [n for n in dict.fromkeys(names) if n not in self.blocks]

    def put(self, name, block):
        if digest(block) != name:
            raise ValueError("the block was damaged on the way")
        self.blocks[name] = block

    def save(self, path, names):
        if self.missing(names):
            raise ValueError("some blocks are missing")
        versions = self.files.setdefault(path, [])
        versions.append(list(names))
        return len(versions)

    def load(self, path, version=None):
        versions = self.files[path]
        names = versions[-1] if version is None else versions[version - 1]
        return b"".join(self.blocks[n] for n in names)


def upload(store, path, data, size=4):
    blocks = cut(data, size)
    by_name = dict(blocks)
    sent = 0
    for name in store.missing([n for n, _ in blocks]):
        store.put(name, by_name[name])
        sent += len(by_name[name])
    store.save(path, [n for n, _ in blocks])
    return sent


s = Store()
print(upload(s, "a.txt", b"aaaabbbbcccc"))
print(upload(s, "a.txt", b"aaaaXXXXcccc"))
print(s.load("a.txt"), s.load("a.txt", 1))
@@ hint
`dict.fromkeys(names)` removes repeats and keeps the order. `dict(list_of_pairs)` turns the result of `cut` into a lookup from name to block. Save the version only **after** all blocks have arrived. Then nobody ever sees half a file.
@@ quiz
? Why does the browser upload directly to object storage?
- It's required by HTTP
+ So that the bytes don't pass through and fill up your app servers
- To hide the file from you
> Your server only checks permission and hands out a signed URL.
? What does naming blocks by their hash give you?
+ Resuming, small updates and no duplicates
- Encryption
- Smaller blocks
> The same content always has the same name.
? How does a video keep playing in a tunnel?
- The server sends it twice
+ The player picks a lower quality for the next piece
- It was downloaded completely before
> Each few seconds are a separate file in several qualities.
@@ lesson | sd-llm | Design a ChatGPT-like service | 55
Here your two courses meet: system design and AI. Two facts make it different from every other web service. One request occupies an expensive machine for **seconds**, and nobody knows in advance how long the answer will be.

## 1 to 3. Requirements, qualities, numbers

Send a message, see the answer appear word by word, keep past chats. The first word should come within a second. After that, words should appear faster than people read.

10 million people a day, 10 messages each: about 1,200 messages per second, and 3,000 at peak. If each takes 8 seconds to write, Little's law says **24,000 answers are being written at the same time**. If one GPU server handles 50 at once, that's about 500 servers. Normal web servers and databases cost next to nothing beside that. **So the whole design is about using GPUs well.**

(The 8 seconds and the 50 are assumptions. Change them, and see how the result moves.)

## 5. The design

```diagram
= Everything left of the queue is a normal web app. Everything right of it is expensive.
u: client | Browser | 0,0
g: shield | Gateway / login, token limit | 1,0
c: server | Chat service | 2,0
d: db | Chats | 3,0
s: lock | Safety checks | 1,1
q: queue | Queue / by priority | 2,1
m: ai | GPU servers / the model | 3,1
u -> g: message
g -> c
c -> d: save
c -> s: check
c -> q
q -> m
```

- The answer **streams** back with server-sent events. People accept 10 seconds if they see something after half a second
- **Save the question first**, then ask the model. If the browser closes, the answer is still finished and stored
- Limit by **tokens**, not by requests, since one request can cost a thousand times more than another
- When it's full, tell people so, or offer a smaller model. An endless wait is worse

## The model has no memory

The model forgets everything between two requests. So each time, you send the whole chat again. Long chats get slower and more expensive, up to the limit of the **context window**. Before that point, cut off the oldest messages or replace them with a summary.

There's a rescue. A model reads the prompt, computes, and keeps the result in the GPU's memory (the **KV cache**). If the next message in this chat reaches the **same** server, it can continue from there. So send a chat back to the same server if possible. For once, a load balancer *should* remember.

## Batches that never stop

A GPU can produce one token for 50 people in nearly the time it needs for one. So requests travel together, like in a bus. But answers have different lengths. With a normal bus, all wait for the longest answer. With **continuous batching**, people get on and off at every stop:

```diagram
= Continuous batching. As soon as one answer is finished, the next request takes its seat.
q: queue | Waiting | 0,0.5
a: ai | Seat 1 / long answer | 1.4,0
b: ai | Seat 2 / just finished | 1.4,1+
o: ok | Done | 2.7,1
q -> b: gets on at once
b -> o
```

This one idea multiplies what a GPU can serve. Tools such as **vLLM** do it for you, and in the exercise you'll build the scheduler.

## 6. Break it

*A model server dies in the middle of an answer.* You have the words so far. Start again elsewhere with the same prompt, or show a "try again" button. The cheap answer is often good enough.

*A new model version is worse.* Send 1% of traffic there first, compare with your **evals**, and be able to go back in a minute.

*Someone uses it to write harmful things.* Check input and output, and log enough to investigate, but think about how long you keep people's private chats.

*The costs explode.* Cache the shared start of prompts, send easy questions to a small model, and limit the length of answers.
@@ exercise
Build the scheduler for continuous batching: `run(requests, seats)`.

`requests` is a list of `(name, arrives, tokens)`, sorted by arrival. Time runs in steps 0, 1, 2 and so on. In each step:

1. Free seats go to waiting requests that have arrived (`arrives <= step`), in order
2. Every request that has a seat gets one token
3. A request with all its tokens leaves. Its seat is free in the **next** step

Return a dict from each name to `(first, last)`: the step of its first token and of its last one. If nothing is running, time still goes on until the next request arrives.
@@ starter
def run(requests, seats):
    result = {}
    return result


print(run([("long", 0, 5), ("short", 0, 1), ("next", 0, 2)], seats=2))
@@ tests
check("one request", lambda: run([("a", 0, 3)], 1), {"a": (0, 2)})
check("a free seat is used at once", lambda: run([("long", 0, 5), ("short", 0, 1), ("next", 0, 2)], 2), {"long": (0, 4), "short": (0, 0), "next": (1, 2)})
check("one seat means one after the other", lambda: run([("a", 0, 2), ("b", 0, 2)], 1), {"a": (0, 1), "b": (2, 3)})
check("a gap with nothing to do", lambda: run([("a", 0, 1), ("b", 5, 2)], 4), {"a": (0, 0), "b": (5, 6)})
check("arriving while others run", lambda: run([("a", 0, 4), ("b", 2, 1)], 2), {"a": (0, 3), "b": (2, 2)})
check("nothing to do", lambda: run([], 3), {})
def _bus():
    r = [(f"r{i}", 0, 10 if i % 4 == 0 else 1) for i in range(16)]; return max(last for _, last in run(r, 4).values()) + 1 < 20
check("faster than fixed batches, which need 40 steps", _bus, True)
@@ solution
def run(requests, seats):
    result = {}
    waiting = list(requests)
    active = {}  # name -> tokens still to come
    step = 0
    while waiting or active:
        while waiting and len(active) < seats and waiting[0][1] <= step:
            name, _, tokens = waiting.pop(0)
            active[name] = tokens
            result[name] = (step, step)
        for name in list(active):
            active[name] -= 1
            if active[name] == 0:
                result[name] = (result[name][0], step)
                del active[name]
        step += 1
    return result


print(run([("long", 0, 5), ("short", 0, 1), ("next", 0, 2)], seats=2))
@@ hint
Keep a dict of what's running, with the tokens still to come. Each step first fills free seats, then takes one token off everybody. Loop over `list(active)`, because you delete from the dict on the way. `waiting.pop(0)` is fine here. For long queues, use `collections.deque`.
@@ quiz
? What dominates the cost of such a service?
- The database
- The web servers
+ The GPUs that run the model
> So the design is about keeping them busy with useful work.
? Why send a chat back to the same model server?
+ It may still have the computed start of the chat in memory
- It knows the user's password
- The load is then even
> The KV cache saves reading the whole chat again.
? What does continuous batching improve?
- The quality of the answers
+ A finished answer's place is used at once, and nobody waits for the longest
- The length of the context
> With fixed batches, short answers sit idle until the longest one ends.
