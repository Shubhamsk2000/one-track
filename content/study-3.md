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
= Lead a complete design discussion in 45 minutes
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
