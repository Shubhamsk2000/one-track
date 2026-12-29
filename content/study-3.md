@@ study | sd-method
= Start any design with requirements and numbers
= Estimate traffic and storage in two minutes
* book | System Design Interview, by Alex Xu | Chapter 2, on estimation, and Chapter 3, on a framework for interviews | https://bytebytego.com/ | Paid. The four-step method in chapter 3 is close to the one here
* book | Designing Data-Intensive Applications | The opening chapters, on reliability, scalability and maintainability | https://dataintensive.net/ | See how load and performance are described with numbers
* lecture | MIT 6.824 | Lecture 1, Introduction | https://www.youtube.com/watch?v=cQP8WApzIQQ | Robert Morris on why distributed systems are hard, and when to avoid them
? What's the first question, before any diagram?
! What must it do, for how many people, and what may never go wrong? Without that, every diagram is right.
? Why is an estimate that's wrong by a factor of two still useful?
! It decides between one machine and a hundred. A factor of two rarely changes that.
---
A system is **scalable** only with respect to something. *Designing Data-Intensive Applications* asks you to describe the load first, with the numbers that matter for this system: requests per second, the share of reads, or followers per user.

Then ask two questions. If the load doubles and the machines stay the same, what gets worse? If the load doubles and the speed has to stay the same, what must I add? The answers are the start of a design. And remember the cheapest option: a single good machine carries more than most people think.

@@ study | sd-request
= Follow a request through every layer, with rough times
= Use percentiles in place of averages
* book | Designing Data-Intensive Applications | The part on describing performance, in the opening chapters | https://dataintensive.net/ | Why response time is a distribution, not a number
* paper | Dean and Barroso, The Tail at Scale | The whole article, a few pages | https://research.google/pubs/the-tail-at-scale/ | See what happens to the slowest 1% when a page needs 100 servers
* book | Google SRE Book | Chapter 4, Service Level Objectives | https://sre.google/sre-book/service-level-objectives/ | Free online. How to choose a target you can keep
? A page calls 100 services, and each is slow in 1% of cases. How many pages are slow?
! About 63%. The chance that all 100 are fast is 0.99¹⁰⁰, which is about 37%.
? May you average the p99 of ten servers?
! No. Percentiles can't be averaged. Combine the raw counts, for example as histograms, and calculate again.
---
The slowest requests often belong to your **best** customers: they have the most data, so their pages take longest. An average hides them.

*The Tail at Scale* shows how this grows. The more services a page needs, the more likely it is that at least one is slow today. You can't remove all causes, so you design around them: send a second request if the first takes unusually long, show the page without the slow part, or keep heavy background work away from the servers that answer people.

@@ study | sd-database
= Read a query plan, and add the right index
= Explain what a transaction promises, and what it doesn't
* book | Use The Index, Luke | Anatomy of an SQL Index | https://use-the-index-luke.com/sql/anatomy | Free online, written for developers. Then the chapter on the where clause
* book | Designing Data-Intensive Applications | Storage and Retrieval, and Transactions | https://dataintensive.net/ | Compare B-trees with log-structured storage
* lecture | CMU 15-445, Intro to Database Systems | The lectures on tree indexes | https://www.youtube.com/@CMUDatabaseGroup | The channel holds complete courses. Choose the latest one
? You have an index on `(country, city)`. Does it help to search by city?
! Hardly. It's sorted by country first, like a phone book by surname. You'd need an index that starts with city.
? Why not an index on every column?
! Each write must update every index. They cost space and write speed, so each one needs a query that it serves.
---
An index is a second, sorted copy of some columns that points to the rows. In a **B-tree** each step chooses between hundreds of branches, so a few steps are enough for millions of rows. That's why the time hardly grows with the table.

Transactions have a surprise. "Isolated" doesn't mean the same everywhere. Most databases don't use the strictest level by default, because it's slower. Two transactions can each read a valid state, each make a valid change, and together break a rule. The book calls one such case **write skew**: two doctors both sign off, because each sees that the other is still on call.

@@ study | sd-cache
= Add a cache, and say how old its data may be
= Prevent a crowd of requests when an entry expires
* docs | Amazon Builders' Library | Caching challenges and strategies | https://aws.amazon.com/builders-library/caching-challenges-and-strategies/ | When a cache turns from a helper into a dependency
* paper | Nishtala and others, Scaling Memcache at Facebook | Sections 2 and 3 | https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf | Look for leases. They solve two problems at once
* lecture | MIT 6.824 | Cache Consistency: Memcached at Facebook | https://pdos.csail.mit.edu/6.824/schedule.html | Lecture 16 in the schedule. Read the paper first
? After a change, should you delete the cache entry or update it?
! Usually delete it. With updates, two changes can arrive in the wrong order, and the old value stays.
? The hit rate falls from 99% to 98%. Is that bad?
! The database now gets twice as many requests: 2% in place of 1%. Watch the misses, not the hits.
---
A cache is a bet that yesterday's answer still holds. So begin with the question: **how wrong may it be, and for how long?** Prices in a shop window can be a minute old. The balance before a payment can't.

A cache also hides load. Your database may have been built for the 1% that gets through. If the cache restarts empty, everything arrives at once and the database falls over. Builders of large systems therefore test the empty cache on purpose. If the system can't survive that, the cache is a required part, and needs the same care as the database.

@@ study | sd-scaling
= Explain why stateless servers are easy to multiply
= Show why consistent hashing moves few keys
* book | System Design Interview, by Alex Xu | Chapter 1, Scale From Zero to Millions of Users, and Chapter 5, Consistent Hashing | https://bytebytego.com/ | Chapter 1 adds one part at a time. Draw it along
* paper | DeCandia and others, Dynamo | Section 4, on partitioning | https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf | How consistent hashing was used at Amazon, and what they changed
* book | Google SRE Book | Chapter 21, Handling Overload | https://sre.google/sre-book/handling-overload/ | What a server should do when more arrives than it can take
? Where should a login session live, if there are ten servers?
! Outside of them: in a shared store, or in a signed token at the client. Then any server can answer.
? Why give each server many points on the ring?
! With one point each, the parts are very uneven. With hundreds, they even out, and the load of a failed server spreads over all the others.
---
There are two ways to grow: a **bigger** machine or **more** machines. The bigger one is simpler, and right for longer than most people expect. More machines are needed when one isn't enough, or when it mustn't matter if one dies.

The trouble isn't the servers. It's the state. Code can be copied to a hundred machines in a minute, data can't. So the usual design pushes state to the edges: many identical servers that know nothing, in front of a few systems that remember everything. These few get most of the attention.

@@ study | sd-distributed
= Name what you lose when a copy lags behind
= Calculate when reads and writes overlap in a quorum
* lecture | Martin Kleppmann, Cambridge | 5.1 Replication, and 5.2 Quorums | https://www.youtube.com/playlist?list=PLeKd45zvjcDFUEv_ohr_HdUFe97RItdiB | Short, very clear videos. Units 1 and 2 are a good start as well
* book | Designing Data-Intensive Applications | Replication, and Partitioning (called Sharding in the 2nd edition) | https://dataintensive.net/ | The heart of the book. Take a week for each
* paper | DeCandia and others, Dynamo | The complete paper | https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf | Afterwards you'll recognise its ideas in many databases
? Someone posts a comment, reloads, and it's gone. What happened?
! They read from a copy that hadn't received it yet. For their own data, read from the leader, or from a copy that's recent enough.
? Does W + R > N guarantee that you always read the latest value?
! It makes sure that the groups overlap. Failed writes, simultaneous writes and clock differences still leave gaps.
---
In a distributed system you can't tell a **dead** computer from a **slow** one. Both are silent. Everything difficult follows from that: you must decide after some time, and you may be wrong.

If you declare the leader dead and it isn't, two leaders accept writes. So real systems demand a majority: of five machines, only one side of a split can have three. That's the idea behind consensus methods such as Raft. You'll rarely write one, but you'll use one in many databases, and now you know why they like odd numbers.

@@ study | sd-queues
= Decide which work belongs in the background
= Make a job safe to run twice
* docs | Stripe | Designing robust and predictable APIs with idempotency | https://stripe.com/blog/idempotency | Short, from people who must never charge twice
* docs | Amazon Builders' Library | Making retries safe with idempotent APIs | https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ | The details: what if the same key arrives with other data?
* book | Designing Data-Intensive Applications | Stream Processing | https://dataintensive.net/ | The comparison of queues with logs, at the start
? Can a queue deliver a message exactly once?
! Not in general, because the confirmation can get lost. You get "at least once", and make the effect happen once by recognising repeats.
? You save an order and then queue the email. The program stops in between. How do you prevent the loss?
! Write the job into the same database, in the same transaction. A separate process passes it on. This is called an outbox.
---
A queue separates two speeds. The sender doesn't have to wait, and the receiver works steadily. But a queue doesn't make anything **faster**. If more arrives than you finish, it only grows, and hides the problem for a while.

So every queue needs an answer to: what happens when it's full? Refuse new work, drop old work, or add workers. A limit that says no early is kinder than a queue that says yes and takes six hours. And measure the age of the oldest job. The length alone tells you little.

@@ study | sd-ratelimit
= Implement a token bucket, and explain its two settings
= Choose what to count: user, key, address or cost
* docs | Stripe | Scaling your API with rate limiters | https://stripe.com/blog/rate-limiters | Four kinds of limits, and which one to build first
* book | System Design Interview, by Alex Xu | Chapter 4, Design a Rate Limiter | https://bytebytego.com/ | Compares the common algorithms with drawings
* book | Google SRE Book | Chapter 21, Handling Overload | https://sre.google/sre-book/handling-overload/ | Why limits by request count can mislead, and what to use
? What are the bucket's size and refill rate for?
! The size allows short bursts. The rate sets the long-term average.
? The limiter's Redis is down. Let requests in, or block them?
! It depends on what you protect. A public page: let them in. Password attempts or paid AI calls: rather block, or fall back to a local limit.
---
Rate limiting is about **fairness** as much as protection. Without it, one customer with a faulty loop takes everything, and all others suffer.

Counting requests is only a stand-in for cost. A search over a million rows and a health check are one request each. Google's SRE book suggests measuring what a request really uses. For AI apps this is obvious: one request may cost a thousand times more than another, so you limit **tokens**. Tell clients their limit, what's left, and when to come back. Good clients then behave by themselves.

@@ study | sd-reliability
= Combine timeout, retry, backoff and circuit breaker
= Define an objective, and know when it's missed
* docs | Amazon Builders' Library | Timeouts, retries, and backoff with jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | Required reading. It explains why randomness helps
* book | Google SRE Book | Chapter 22, Addressing Cascading Failures, and Chapter 6, Monitoring Distributed Systems | https://sre.google/sre-book/addressing-cascading-failures/ | Free online. Follow how one failure becomes many
* book | Release It!, 2nd edition, by Michael Nygard | The chapters on stability antipatterns and patterns | https://pragprog.com/titles/mnee2/release-it-second-edition/ | Paid. Real failures, told like detective stories
? Three layers each try three times. How many calls reach the bottom?
! Up to 27. Retry in one layer only, and limit the share of retries in all traffic.
? Why aim for 99.9% and not 100%?
! Each further nine costs far more, and users can't tell, because their own connection fails more often. The rest is room for change.
---
Large outages are rarely one big failure. A small one gets **amplified**. A server slows down, clients try again, the load doubles, and now all servers are slow. The cause is long gone, but the system stays down, because the retries keep it there.

So the most important protections are the ones that reduce load: give up early, wait longer each time, refuse what you can't finish. Google's book has a useful term, the **error budget**. If your goal is 99.9%, then 0.1% may fail. While some of it is left, you ship new things. Once it's used up, you work on stability.

@@ study | sd-news
= Work through a complete design in 45 minutes
= Explain why most real systems mix both ways of building a feed
* book | System Design Interview, by Alex Xu | Chapter 11, Design a News Feed System | https://bytebytego.com/ | Try it on paper for 30 minutes first, then compare
* book | Designing Data-Intensive Applications | The social network example, in the opening chapters | https://dataintensive.net/ | The same problem, with load numbers
* docs | System Design Primer | Questions with solutions | https://github.com/donnemartin/system-design-primer | Free. Do one a week, aloud and with a timer
? Someone with 50 million followers posts. What do you do?
! Don't copy it to everyone. Fetch the posts of such accounts when a feed is read, and mix them in.
? Is a feed that's ten seconds old a problem?
! Rarely. Say so early in the discussion, because it opens much simpler designs.
---
The news feed is a famous example because it shows the most basic decision in data systems: do the work when **writing** or when **reading**? A cache, an index and a finished feed are all work done in advance, so that reading becomes cheap.

The answer depends on the ratio, and the ratio isn't the same for all. For most accounts, preparing is right. For a few with many followers it isn't. So real systems use both. Remember the pattern: when a design suffers from a few extreme cases, treat those differently, and leave the rest simple.

@@ study | sd-realtime
= Choose between polling, server-sent events and WebSockets
= Let a client reconnect without losing or repeating events
* video | Hello Interview | Real-Time Collaboration Explained | https://www.youtube.com/watch?v=EX5uZV3Tzss | 16 minutes. How several people can edit the same thing at once
* docs | Slack Engineering | Real-time Messaging | https://slack.engineering/real-time-messaging/ | How the connections of a well-known chat app are organised
* video | System Design School | Server-Sent Events vs WebSockets | https://www.youtube.com/watch?v=X_DdIXrmWOo | 6 minutes, a short comparison
? Why is it harder to restart a server with WebSockets than one with normal requests?
! It holds connections that would break. Let it stop taking new ones, ask clients to move over a few minutes, and only then stop it.
? When is polling the right answer?
! When a delay of a minute is fine. It needs no special servers, works everywhere, and can be cached.
---
Being "live" has levels. A stock price for a trader, a chat message, a delivery status and a daily report all want different speeds. Ask how old the information may be before somebody **does** something different. The answer is often "a few seconds", and that opens much cheaper designs.

The second idea is **state against events**. You can send "the score is now 2:1" or "team A scored". The first can be repeated or lost without harm, because the next one corrects it. The second must arrive exactly once. If you may choose, send the state.

@@ study | sd-auth
= Explain sessions and tokens, with the price of each
= Check in every request whether this person may see this thing
* docs | OWASP | Password Storage Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html | The current advice on which method and which settings
* docs | OWASP | Session Management Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html | Look up the cookie settings before you ship a login
* docs | oauth.net | OAuth 2.0 | https://oauth.net/2/ | The overview. Read about the authorization code flow with PKCE
? A customer reports a stolen laptop. Can you log it out?
! With sessions: delete the row. With signed tokens alone: no, not before they expire. That's why their life is short and the refresh token is stored.
? Two services inside your network talk to each other. Do they need to prove who they are?
! Yes. If one is broken into, an open network lets the attacker reach all others. This idea is called zero trust.
---
Security isn't a box in the diagram. It's a question on every arrow: who's calling, how do I know, and what may they do? If you go through your drawing once with this question, you find most problems.

And think about what a **successful** attack would bring. If someone steals the password table, a slow hash limits the harm. If someone takes over the search service, it should only be able to read public data. This way of thinking, giving each part only what it needs, is called **least privilege**. It costs little when you start with it, and much when you add it later.

@@ study | sd-storage
= Say why one database writes faster and another reads faster
= Tell row stores from column stores by the question they answer
* book | Designing Data-Intensive Applications | Storage and Retrieval | https://dataintensive.net/ | The best explanation anywhere of both families. Chapter 4 in the second edition
* lecture | CMU 15-445 | Intro to Database Systems, Fall 2025, the lectures on storage | https://www.youtube.com/playlist?list=PLSE8ODhjZXjYMAgsGH-GtY5rJYZ6zjsd5 | A complete university course. Start with the storage lectures
* docs | Discord | How Discord Stores Trillions of Messages | https://discord.com/blog/how-discord-stores-trillions-of-messages | A real move between two databases of the LSM kind, with the reasons
? Why does an LSM database sometimes get slow for no visible reason?
! Compaction runs in the background and uses the disk. If writes come faster than it can merge, reads have to look in more and more files.
? Your reports slow down the shop. What do you do?
! First, run them on a copy of the database. If they grow, move the data to a column store and update it regularly.
---
Every storage method is a deal between three costs: **reading**, **writing** and **space**. A B-tree reads well and pays when writing. An LSM tree writes well and pays when reading. You can shift the balance, but no one gets all three.

It helps to ask what the disk really does. An app changes 20 bytes, the database writes a log entry, later a whole block, and later copies it again while merging. One small write may turn into ten on the disk. This is called **write amplification**, and it explains many surprises when a system grows.

@@ study | sd-search
= Explain an inverted index and how results are ranked
= Keep a search index in step with the main database
* video | Hello Interview | DB Indexing: B-tree, Geospatial, Inverted Index, and more | https://www.youtube.com/watch?v=BHCSL_ZifI0 | 14 minutes. Puts this index beside the others you know
* docs | Peter Norvig | How to Write a Spelling Corrector | https://norvig.com/spell-correct.html | "Did you mean...?" in a few lines of Python. A pleasure to read
? How do you split a search index over many machines?
! By document. Each machine searches its part, and one collects the best results. Splitting by word would overload the machine that holds the common words.
? A user saves a note, searches for it, and finds nothing. What do you say?
! The index is a few seconds behind. Show them their own new note directly from the database, or wait for the index in this one case.
---
Finding matches is the easy half. **Order** is what makes a search good, because hardly anyone looks at the second page.

So how do you know if a change made it better? You collect real questions and the results people wanted, and measure how often those come near the top. You'll meet the same idea in the AI stage as evaluation. Search engineers did it decades earlier. Clicks help too, but carefully: people click what's at the top **because** it's at the top.

@@ study | sd-sketch
= Choose the right structure for "seen before", "how many different" and "how often"
= Say how large the error is, and why it's acceptable
* docs | Sam Rose | Bloom Filters | https://samwho.dev/bloom-filters/ | An interactive explanation, beautifully made. Ten minutes well spent
* video | Hello Interview | Top-K System Design Interview Breakdown | https://www.youtube.com/watch?v=y-tA2NW4LNY | 92 minutes. The most viewed videos, solved exactly and with estimates
* docs | Redis | Probabilistic data types | https://redis.io/docs/latest/develop/data-types/probabilistic/ | See which ones you can use tomorrow without building anything
? You keep a HyperLogLog for each day. How do you get the visitors of a month?
! Merge the 30 and count. Adding the 30 numbers would be wrong, since most people came on several days.
? Can you remove an entry from a Bloom filter?
! Not from a simple one. A bit may belong to several entries. There are variants that count, and they need more space.
---
These structures show a way of thinking that applies far beyond them: **trade exactness for resources, on purpose, and with a known limit**. A poll asks a thousand people, not a country. A video call drops details in place of stopping.

The professional part is the known limit. "It's roughly right" isn't enough. "It's within 2%, and the product shows it rounded anyway" is a decision that others can check. That sentence separates engineering from guessing.

@@ study | sd-consensus
= Explain why a majority prevents two leaders
= Make a lock safe with a lease and a fencing token
* docs | The Secret Lives of Data | Raft: Understandable Distributed Consensus | https://thesecretlivesofdata.com/raft/ | An animated walk through Raft. Start here
* lecture | Diego Ongaro, author of Raft | Designing for Understandability: The Raft Consensus Algorithm | https://www.youtube.com/watch?v=vYp4LYbnnW8 | One hour, by the person who invented it
* docs | Martin Kleppmann | How to do distributed locking | https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html | Where the fencing example comes from. Short and convincing
? You have two data centres. Why does a majority system want a third place?
! With two, losing the larger half stops everything. A third, even a tiny one that only votes, breaks the tie.
? Why not keep all of your data in etcd?
! Every write waits for a majority, and all data has to fit on each member. It's made for small, important facts, such as who the leader is.
---
There's a deep reason for all this trouble: in a network, you never know **what the others know**. If you send "attack at dawn" and get no reply, did the message get lost, or the answer? This is an old puzzle, called the two generals' problem, and it has no perfect solution.

Practical systems don't solve it. They choose which mistake they prefer. A majority system prefers to **stop** over being wrong. Others prefer to go on and clean up later. Neither is better. A shopping cart and a bank account deserve different answers, and now you can say why.

@@ study | sd-streams
= Tell a log from a queue, and say when each fits
= Count by event time, and decide what to do with late events
* video | ByteByteGo | System Design: Why is Kafka fast? | https://www.youtube.com/watch?v=UNUz1-msbOM | 5 minutes. Two ideas explain nearly all of it
* docs | Jay Kreps | The Log: What every software engineer should know | https://www.linkedin.com/blog/engineering/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying | Long, famous, and worth an evening. By one of the creators of Kafka
* book | Designing Data-Intensive Applications | Stream Processing | https://dataintensive.net/ | Windows, clocks and joins, in depth
? One customer sends 40% of all events. What happens to a topic keyed by customer?
! One partition gets 40% of the work, and its reader falls behind. Split that customer's key into several, and give up the order for them.
? Your statistics were wrong for a week because of a bug. What does a log allow you to do?
! Fix the code, set the offset back a week, and calculate everything again.
---
A database shows how things **are**. A log shows how they **became** so. From the log, you can always build the current state again, but never the other way round. So some systems treat the log as the truth, and tables, caches and search indexes as views that can be rebuilt. This is called **event sourcing**.

It's powerful where history matters, as in banking. It's also more work: old events stay forever, so you must be able to read formats from five years ago. Use it for the part that needs it, not for the whole system.

@@ study | sd-services
= Give a fair answer to "monolith or microservices?"
= Undo a half-finished process with a saga
* docs | Martin Fowler | Monolith First | https://martinfowler.com/bliki/MonolithFirst.html | One page. The argument for starting with one program
* lecture | Sam Newman | Monolith Decomposition Patterns | https://www.youtube.com/watch?v=9I9GdSQ1bbM | 44 minutes, by the author of *Building Microservices*. How to split step by step
* video | Hello Interview | Distributed Transactions Explained | https://www.youtube.com/watch?v=DOFflggE_0Q | 15 minutes, on two-phase commit and sagas
* docs | microservices.io | Pattern: Saga | https://microservices.io/patterns/data/saga.html | And the pages it links to, such as the transactional outbox
? Two services need the same customer data. May they share the table?
! Better not. Then nobody can change it without asking the other. One service owns it, and the other asks or keeps its own copy from events.
? How do you find out why a request was slow when it passed through eight services?
! With tracing. The first one gives the request an ID, everyone passes it on and logs their time. A tool draws the whole path.
---
There's an old observation, **Conway's law**: systems end up looking like the organisation that builds them. Four teams that hardly talk will build four programs that hardly fit. So the question about services is really a question about teams. A group of six has little to gain from twelve services.

Splitting also isn't a one-way decision. Teams have merged services again and saved both money and trouble. What protects you in either case is clear borders inside the code. If you can't draw them in one program, a network between the parts won't help.

@@ study | sd-url
= Design a complete small system in 45 minutes
= Compare ways to create unique IDs
* video | Hello Interview | Design Bitly | https://www.youtube.com/watch?v=iUU4O1sWtJA | One hour. Do it alone first, then watch what you missed
* docs | Hello Interview | Design a URL Shortener Like Bitly | https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly | The same as text
* video | ByteByteGo | How Does a URL Shortener Work? | https://www.youtube.com/watch?v=HHUi8F_qAXM | 7 minutes, as a quick repetition
? Two people shorten the same address. Same code or two?
! Two, if each wants own statistics or wants to delete theirs. Say that it's a product question, then decide.
? Your ID counter server crashes and comes back with an old value. How do you prevent repeats?
! Save the start of the next range before you give out the current one. After a crash, continue at the saved value and skip the rest.
---
The problem looks trivial, and that's why it teaches so much. With little to build, you can watch your own **thinking**: did you ask first, did you calculate, did you notice that reading and writing differ by a factor of 100?

It's also a design you can really build. You've already done so in the Go stage. Compare the two: what did the drawing get right, and what did only the running program show you?

@@ study | sd-chat
= Follow a message from one phone to another, also when one is offline
= Use one counter per chat for order, ticks and catching up
* video | Gaurav Sen | WhatsApp System Design | https://www.youtube.com/watch?v=vvhC64hQZMk | 25 minutes. A classic explanation of the parts
* video | Hello Interview | Design WhatsApp | https://www.youtube.com/watch?v=cr6p0n0N-VA | 58 minutes, a complete design
* docs | Discord | How Discord Stores Billions of Messages | https://discord.com/blog/how-discord-stores-billions-of-messages | Why they chose the key `(channel, time bucket)`, and what went wrong
? Why not simply use the time as the order of messages?
! Clocks differ, and two messages can have the same time. The server's counter gives one order for everybody.
? How would you find all chats of one user, if the data is split by chat?
! With a second table that's split by user: `(user_id, chat_id, last_seq)`. The same fact is stored twice, for two different questions.
---
Two ideas from this lesson return in nearly every design. The first: **one number can replace many marks**. "Read up to 41" is smaller, faster and can't contradict itself. Look for such a number whenever you're about to store a flag on every row.

The second: **split the data along the question that's asked most**. A chat app mostly asks "show me this chat", so a chat stays together. Everything that cuts across, such as search or "all my chats", then needs its own copy. There's no split that serves all questions. Choosing which one gets the easy way *is* the design.

@@ study | sd-tickets
= Prevent selling one thing twice, without a lock that stays open
= Turn a sudden wave into a steady stream
* video | Hello Interview | Design Ticketmaster | https://www.youtube.com/watch?v=fhdPyoO6aXI | 59 minutes, and one of the most watched system design videos
* docs | Hello Interview | Design a Ticket Booking Site Like Ticketmaster | https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster | Compare its hold with the one you built
* docs | Stripe | Designing robust and predictable APIs with idempotency | https://stripe.com/blog/idempotency | How to charge exactly once, from people who do it all day
? The payment company says "maybe": the request timed out. Did the customer pay?
! You don't know. Ask again with the same idempotency key, or look up the payment. Never charge with a new key.
? An airline sells 105 tickets for 100 seats. Is that a bug?
! It's a business decision. Being exact costs something, and sometimes a correction afterwards is cheaper. Ask before you assume.
---
**Contention** means that many want the same thing at the same time. More servers don't help, because the bottleneck is the thing itself. There are only a few ways out, and you can list them: make the critical step very short, split the thing (100 tickets in ten groups of ten), put people in a line, or allow overselling and correct it later.

You'll recognise the pattern in the last hotel room, a limited sneaker, the like counter of a famous post, and one driver with two riders. When you notice "everyone wants the same row", say the word contention and go through the list.

@@ study | sd-nearby
= Search by position with cells and their neighbours
= Decide which data may live in memory only
* video | Hello Interview | Design Uber | https://www.youtube.com/watch?v=lsKU38RKQSo | 63 minutes. The full answer, with the matching in depth
* video | ByteByteGo | Design A Location Based Service | https://www.youtube.com/watch?v=M4lR_Va97cQ | 25 minutes, on geohash and quadtree, for places that don't move
* docs | Redis | Geospatial | https://redis.io/docs/latest/develop/data-types/geospatial/ | Try it: three commands, and you have a nearby search
? Your search finds only two drivers in nine cells. What now?
! Widen it: take the next ring of cells, or larger cells, until there are enough or a limit is reached.
? Should drivers always send their position every 4 seconds?
! No. While waiting at a stand, every 30 is enough. When driving fast, more often. The phone can decide, and its battery will thank you.
---
This design has a **hot and disposable** half and a **cold and precious** half. Positions come 250,000 times a second and are worthless after a moment. Trips come rarely and mustn't be lost. Many systems contain both, and beginners treat them alike: either everything goes into the expensive safe place, or something important lands in memory.

So sort your data early by two questions. How often does it change? How bad is it to lose it? The place to store it nearly follows by itself.

@@ study | sd-files
= Keep large files away from your app servers
= Upload only what changed, and continue after a failure
* video | Hello Interview | Design Dropbox or Google Drive | https://www.youtube.com/watch?v=_UZ1ngy-kOI | 58 minutes. Look at how they handle a file of 50 GB
* video | Hello Interview | Design YouTube | https://www.youtube.com/watch?v=IUrQ5_g3XKs | 43 minutes, on converting and streaming
* docs | Hello Interview | Design a File Storage Service Like Dropbox | https://www.hellointerview.com/learn/system-design/problem-breakdowns/dropbox | As text, for looking things up
? You delete a file. May you delete its blocks?
! Only if no other file or version uses them. Count the uses, or search regularly for blocks that nobody refers to.
? Blocks are shared between all users. Can that reveal something?
! Yes. If an upload finishes at once, someone else already has this file. So many services share blocks only within one account.
---
Naming data by its content, **content addressing**, is one of the most useful ideas in computing. Git does it for every file and commit. Docker does it for image layers. A name that comes from the content can never be wrong or out of date, so it can be cached forever.

You see it in web apps, too: `app.4f3a9c.js` has a hash in its name, and browsers may keep it for a year. If the file changes, the name changes. The hardest problem of caching, knowing when something is old, simply disappears.

@@ study | sd-llm
= Estimate how many GPUs a chat service needs
= Explain streaming, batching and why the model forgets
* video | Aced, formerly Exponent | Design ChatGPT, a mock interview | https://www.youtube.com/watch?v=I9-PUPYZyiw | 35 minutes. Note what you would have answered differently
* docs | Eugene Yan | Patterns for Building LLM-based Systems and Products | https://eugeneyan.com/writing/llm-patterns/ | Long and excellent. Read about evals, caching and guardrails
* video | Gaurav Sen | A.I. Engineering Playlist | https://www.youtube.com/playlist?list=PLMCXHnjXnTnt-aA0yHoa6QcVdQ0Mu3g9j | 14 videos that connect system design with AI
? Two numbers describe the speed: time to the first word, and words per second after that. Which matters more?
! For a chat, the first. For a program that needs the whole answer, the total. They pull in different directions, because larger batches raise throughput and delay the first word.
? Someone closes the browser in the middle of an answer. Should the model stop?
! Usually yes, since each token costs money. But if they come back expecting the answer, let it finish. Decide on purpose, because the default is often neither.
---
Most services scale along with the number of **requests**. This one scales with the number of **tokens**, and you don't know that number when the request arrives. So limits, prices and queues all have to work with guesses that are corrected afterwards.

It's also a rare case in which **waiting in a line** can be right. An idle GPU costs nearly as much as a busy one. A short queue keeps them full, and people notice little if the words then flow quickly. Finding the balance between a full machine and a short wait is what the teams who run these services do all day.
