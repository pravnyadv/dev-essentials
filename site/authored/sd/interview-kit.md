# estimation-drills | Estimation Drills | 2 | 20
Twelve short drills that turn daily users into requests per second, storage, bandwidth and servers. Each one states its assumptions, works the arithmetic in numbered steps with the unit on every line, and ends with the design choice the number supports. Read only the Assume line, work the drill on paper, then read the steps.

## How the drills work
Round every input to a power of ten and accept an answer within a factor of two. A day is 86,400 seconds. We round it to 100,000 because dividing by it is easy. That rounding is about 16 percent too big, so every per-second rate in this lesson comes out about 14 percent too small, which is inside the factor of two we accept. Multiply an average by a **peak factor** of 2 to 5 before sizing anything, because servers must hold the busiest minute, not the daily mean. Use decimal units throughout (1 KB is 1,000 bytes), since disks and links are sold that way; binary units are 2.4 percent larger per step, which never changes a decision at this precision.

The method is four lines: users times actions gives a daily total, the total divided by 100,000 gives an average per second, the average times the peak factor gives the design rate, and the design rate divided by what one machine handles gives a machine count. Storage adds copies, bandwidth converts bits and bytes once, and availability converts nines into minutes. Every assumption below is invented and marked assume. The [back-of-the-envelope lesson](/sd/docs/foundations/back-of-envelope) and the [latency lesson](/sd/docs/foundations/latency-and-throughput) give the method and the numbers this file drills.

Network speed is quoted in bits (Mbit/s, a lowercase b) and storage in bytes (MB, a capital B). One byte is 8 bits. Keep this table beside the drills. It holds every conversion they need.

| Quantity | Rounded value | Why |
| --- | --- | --- |
| Seconds in a day | 100,000, exact 86,400 | The rounding reads 16 percent high and makes division by hand easy. |
| Seconds in a month | 2,500,000 | 30 days x 86,400 s is 2.59 million, rounded down to 2.5 million. |
| Two to the tenth | 1,024, about a thousand | Binary sizes sit 2.4 percent above decimal at each step. |
| Two to the twentieth | about a million | One MiB is about one MB. |
| Two to the thirtieth | about a billion | One GiB is about one GB. |
| Two to the fortieth | about a trillion | One TiB is about one TB. |
| KB, MB, GB, TB, PB | 1,000, 1,000,000, 1,000,000,000, 1,000,000,000,000, 1,000,000,000,000,000 bytes | Decimal throughout, matching how capacity is sold. |
| bits to bytes | divide by 8 | A 100 Mbit/s link carries 12.5 MB per second. |
| bytes to bits | multiply by 8 | A 3.2 MB per second upload needs 25.6 Mbit/s. |
| Gbit/s to GB/s | divide by 8 | 1 Gbit/s carries 125 MB per second. |

```mermaid The estimate is one chain, and each link is a single multiplication
flowchart TD
  U[20 million daily users] --> M[30 messages each per day]
  M --> R[600 million messages a day]
  R --> Q[6000 messages per second average]
  Q --> P[18000 messages per second at peak]
  P --> S[about 18 servers before headroom]
  class Q focus
```

## The twelve drills

**Drill 1. Chat traffic.**
Assume 20 million daily active users, each sending 30 messages a day, and a peak factor of 3.

1. Messages per day: 20,000,000 users x 30 messages = 600,000,000 messages per day.
2. Average rate: 600,000,000 messages per day / 100,000 s per day = 6,000 messages per second.
3. Peak rate: 6,000 messages per second x 3 = 18,000 messages per second.

The conclusion: 18,000 writes a second at peak needs a partitioned log or a sharded store, not one database server.

**Drill 2. Photo storage.**
Assume 10 million daily active users, 2 uploads each per day, 3 MB per upload once thumbnails are counted, and 3 copies kept.

1. Uploads per day: 10,000,000 users x 2 uploads = 20,000,000 uploads per day.
2. Bytes per day before copies: 20,000,000 uploads x 3 MB = 60,000,000 MB, which is 60 TB per day.
3. Per year: 60 TB per day x 365 days = 21,900 TB, about 22 PB per year.
4. With copies: 22 PB x 3 = 66 PB per year.

The conclusion: 66 PB a year is object storage with lifecycle rules and a CDN, not rows in a database.

**Drill 3. Video egress.**
Assume 5 million viewers watching at the same moment, 5 Mbit/s per stream, and every byte served from our own servers.

1. Peak egress, the data leaving our servers: 5,000,000 viewers x 5 Mbit/s = 25,000,000 Mbit/s.
2. In Gbit/s: 25,000,000 Mbit/s / 1,000 = 25,000 Gbit/s.
3. In Tbit/s: 25,000 Gbit/s / 1,000 = 25 Tbit/s.
4. Bytes in one hour: 25 Tbit/s x 3,600 s = 90,000 Tbit, and 90,000 Tbit / 8 = 11,250 TB, about 11 PB per hour.

The conclusion: 25 Tbit/s of egress is CDN traffic, and no origin fleet in one place serves it.

**Drill 4. URL shortener reads and cache.**
Assume 100 million redirects a day, 1 million new links a day, 80 percent of redirects hitting 20 percent of links, links living 30 days on average, and 200 bytes per cache entry with key, target and overhead.

1. Reads: 100,000,000 redirects per day / 100,000 s per day = 1,000 reads per second.
2. Writes: 1,000,000 links per day / 100,000 s per day = 10 writes per second.
3. Read to write ratio: 1,000 reads per second / 10 writes per second = 100 reads per write.
4. Links in 30 days: 1,000,000 links per day x 30 days = 30,000,000 links.
5. Hot set: 20 percent of 30,000,000 links = 6,000,000 links.
6. Cache size: 6,000,000 entries x 200 bytes = 1,200,000,000 bytes = 1.2 GB.

The conclusion: a 1.2 GB cache serves 80 percent of reads, so one small in-memory store sits in front of the database.

**Drill 5. Servers from peak traffic.**
Assume 30,000 requests per second at peak, 1,500 requests per second per server at full CPU, a 50 percent headroom rule, and one spare server for N+1.

1. Servers at target: 30,000 requests per second / 1,500 per second = 20 servers.
2. Headroom of 50 percent: 20 servers x 2 = 40 servers.
3. N+1: 40 servers + 1 = 41 servers, rounded to 42 so two zones hold 21 each.
4. Lose one zone: 21 servers carry 30,000 requests per second, which is 30,000 / 21 = about 1,430 per server, or 95 percent of full CPU. To keep the 50 percent rule through a zone loss you need 40 servers in each zone, 80 in all.

The conclusion: a floor of 42 servers survives losing a server but not a zone at the 50 percent rule. Decide which failure you plan for, then say so; the number is 42 or 80, not the 20 the division gives first.

**Drill 6. Log volume.**
Assume 2,000 servers, 500 log lines per second per server, 1 KB per line, 7 days kept hot, and 3 copies.

1. One server: 500 lines per second x 1 KB per line = 500 KB per second.
2. Fleet: 2,000 servers x 500 KB per second = 1,000,000 KB per second = 1 GB per second.
3. Per day: 1 GB per second x 100,000 s = 100,000 GB = 100 TB per day.
4. Hot storage: 100 TB per day x 7 days x 3 copies = 2,100 TB, about 2.1 PB.

The conclusion: 100 TB a day means sampling debug logs and sending older days to cheap storage.

**Drill 7. Timeline cache memory.**
Assume 100 million active users, 300 post ids per timeline, 17 bytes per entry (assume an 8-byte post id plus a score and flags), and 50 percent overhead for the cache's own bookkeeping.

1. One timeline: 300 entries x 17 bytes = 5,100 bytes, about 5 KB.
2. All timelines: 100,000,000 timelines x 5 KB = 500,000,000 KB = 500 GB.
3. With overhead: 500 GB x 1.5 = 750 GB.

The conclusion: 750 GB fits a few cache machines, but only if timelines are kept for recently active users.

**Drill 8. Peak against average.**
Assume 1 billion requests a day, a peak factor of 5, and servers built for the daily average.

1. Average: 1,000,000,000 requests per day / 100,000 s per day = 10,000 requests per second.
2. Peak: 10,000 requests per second x 5 = 50,000 requests per second.
3. Shortfall at peak: 50,000 requests per second - 10,000 requests per second = 40,000 requests per second.
4. Backlog after one minute: 40,000 requests per second x 60 s = 2,400,000 requests waiting.

The conclusion: size capacity for the peak and use the average only for storage and cost.

**Drill 9. The cost of three copies.**
Assume 40 TB of new data a day, 3 copies, everything kept for a year, and storage costing an invented 0.02 dollars per GB per month.

1. Per day: 40 TB per day x 3 copies = 120 TB per day.
2. Per year: 120 TB per day x 365 days = 43,800 TB, about 44 PB.
3. Average stored over the year, since data builds up from zero: 44 PB / 2 = 22 PB.
4. In GB: 22 PB x 1,000,000 GB per PB = 22,000,000 GB.
5. Average monthly bill over the year: 22,000,000 GB x 0.02 dollars = 440,000 dollars.
6. In the last month the full 44 PB is stored, so that month costs 2 x 440,000 = 880,000 dollars.

The conclusion: replication triples the bill, so tiering old copies to cheaper storage saves more than any code change.

**Drill 10. Shards from size.**
Assume 12 TB today, 4 TB of growth a month, a 2 TB working limit per shard, and 12 months of planning plus 50 percent headroom.

1. Size in 12 months: 12 TB + 4 TB x 12 months = 12 TB + 48 TB = 60 TB.
2. With headroom: 60 TB x 1.5 = 90 TB.
3. Shards: 90 TB / 2 TB per shard = 45 shards.

The conclusion: 45 shards makes the shard key a year-one decision, so pick one that spreads writes and plan for 64 before you need them.

**Drill 11. Consumers for a burst.**
Assume a campaign sends 50 million notifications in 10 minutes, one consumer handles 500 messages a second, and the queue may drain over the 5 minutes after it.

1. Burst rate: 50,000,000 messages / 600 s = 83,333 messages per second.
2. Consumers to keep up: 83,333 messages per second / 500 per second = 167 consumers (166.67 rounded up).
3. If the queue absorbs the burst and drains over 15 minutes: 50,000,000 messages / 900 s = 55,556 messages per second, and 55,556 / 500 = 112 consumers.

The conclusion: 112 consumers meet the 15-minute drain. Scale to 167 only if the burst must clear as fast as it arrives.

**Drill 12. Nines and downtime.**
Assume 365 days a year and no leap day.

1. Seconds per year: 365 days x 86,400 s = 31,536,000 s.
2. Three nines, 99.9 percent: 31,536,000 s x 0.001 = 31,536 s = 525.6 minutes, about 8.8 hours.
3. Four nines, 99.99 percent: 31,536,000 s x 0.0001 = 3,154 s, about 53 minutes.
4. Five nines, 99.999 percent: 31,536,000 s x 0.00001 = 315 s, about 5.3 minutes.

The conclusion: four nines allows 53 minutes a year, so one 30-minute incident spends most of the budget.

## A worked example: a click pipeline
The click-tracking numbers below use only the table above. Assume a click-tracking pipeline takes 200 million events a day, 400 bytes per event, keeps 90 days, stores 3 copies, and one collector handles 5,000 events a second at target CPU. Assume a peak factor of 4.

1. Average rate: 200,000,000 events per day / 100,000 s per day = 2,000 events per second.
2. Peak rate: 2,000 events per second x 4 = 8,000 events per second.
3. Bytes per day: 200,000,000 events x 400 bytes = 80,000,000,000 bytes = 80 GB per day.
4. Kept for 90 days: 80 GB per day x 90 days = 7,200 GB = 7.2 TB.
5. With copies: 7.2 TB x 3 = 21.6 TB, about 22 TB.
6. Peak bandwidth: 8,000 events per second x 400 bytes = 3,200,000 bytes per second = 3.2 MB per second, and 3.2 MB per second x 8 = 25.6 Mbit/s.
7. Collectors: 8,000 events per second / 5,000 per second = 1.6, so 2 collectors, plus one spare = 3 collectors.

The numbers say this is a small system: 25.6 Mbit/s in, 22 TB stored and 2 busy collectors. A single replicated log with three collectors is enough, and [sharding](/sd/docs/data/sharding) it would be premature.

## What goes wrong: units, peaks and copies
Units are the first failure. A candidate compares 400 MB per second with a 1 Gbit/s link, sees 400 against 1,000 and decides the link has plenty of room. Converted, 400 MB per second is 3,200 Mbit/s, more than three times the link. The fix is to write the unit on every line and convert bits and bytes exactly once, at the top.

The peak is the second. A design sized from the daily average looks cheap and fails at 7 p.m., when traffic is five times the mean. The symptom is a dashboard that is green on a daily graph and a queue that grows every evening. The fix is to state the peak factor as an assumption, multiply before dividing by per-server capacity, and check the busiest minute against it.

Copies are the third. An estimate of 5 TB becomes a 15 TB bill and a full disk, because replication, backups and indexes were not counted. The symptom is a cost or capacity surprise a month after launch, not on day one. The fix is a line at the end of the storage arithmetic that multiplies by every copy, including the backup.

## When estimation is the wrong tool
Stop when the number cannot change the design. If 10 servers and 30 servers both mean one autoscaling group, the third significant digit is wasted time. Stop when a constraint already decides it: a rule about where data may live, a licensed database, or a latency budget that no extra machine fixes. Stop when the measurement exists; real traffic logs beat a guess every time. And stop when the question is correctness, not volume, because a payment needs a transaction at 50 writes a second just as much as at 5,000.

## Common mistake
Reporting one rate with no units and no peak, then designing to it. The symptom is a system sized for the average that falls over in the evening, or a bandwidth number off by a factor of eight because bits were compared with bytes. The fix is to write every rate as a triple (average, peak, unit), say which one the capacity uses, and keep the assumptions beside the arithmetic so the next person can see which guess to change.

```resources
repo | The System Design Primer: Back-of-the-envelope calculations | https://github.com/donnemartin/system-design-primer#back-of-the-envelope-calculations | Donne Martin | The method and the reference tables of powers of two and latency numbers.
article | Google Pro Tip: Use Back-of-the-envelope-calculations to Choose the Best Design | https://highscalability.com/blog/2011/1/26/google-pro-tip-use-back-of-the-envelope-calculations-to-choo.html | High Scalability | Summarises Jeff Dean's advice that an estimate exists to choose between designs.
tool | Numbers Every Programmer Should Know By Year | https://colin-scott.github.io/personal_website/research/interactive_latency.html | Colin Scott | Shows how the standard latency and throughput numbers drift, so trust orders of magnitude only.
docs | Embracing Risk | https://sre.google/sre-book/embracing-risk/ | Google | Explains availability as a budget with a cost, the idea behind the nines drill.
```

```quiz
300 million requests a day, a peak factor of 3. Roughly what peak rate should the fleet hold? | About 900 per second ; About 90,000 per second ; About 9,000 per second | 2 | 300,000,000 / 100,000 = 3,000 a second on average, and 3,000 x 3 = 9,000.
2 million events a day at 500 bytes each, 3 copies, kept a year. About how much storage? | About 1.1 TB ; About 11 TB ; About 110 GB | 0 | 2,000,000 x 500 bytes = 1 GB a day, x 365 = 365 GB, x 3 = about 1.1 TB.
Five nines of availability allows about how much downtime a year? | About 53 minutes ; About 5 minutes ; About 8.8 hours | 1 | 31,536,000 s x 0.00001 = 315 s, about 5.3 minutes.
A link carries 400 MB per second. Is a 1 Gbit/s link enough? | Yes, 400 is well below 1,000 ; No, it needs 3,200 Mbit/s ; Yes, links are counted in bytes | 1 | Multiply bytes by 8: 400 MB per second is 3,200 Mbit/s, or 3.2 Gbit/s.
```

```story
A candidate is asked how many servers a chat app needs and says "a lot, chat is huge". A second candidate multiplies 20 million users by 30 messages, divides by 100,000 seconds for 6,000 a second, triples it for the peak, and divides by 1,000 per server for a first answer of 18, then adds headroom and a spare. The interviewer's next question is about the message store, because the arithmetic moved the conversation to where the difficulty actually is.
```

```interview
How do you turn daily active users into a server count in under a minute | I multiply users by actions per day to get requests per day, divide by about 100,000 seconds to get the average per second, and multiply by a peak factor such as 3. I divide that by what one server handles at its target CPU, then add headroom and a spare. I write the unit on every line so bits and bytes cannot get mixed. The answer only has to pick a design, so I stop once the choice is clear.
When does a number not decide the design | When the answer does not change between two options, or when a constraint decides it first, such as a rule about where data may live, a licensed database, or a latency budget that extra servers cannot fix. I still estimate once to know the size of the problem. Then I say out loud that the decision rests on the constraint, not the arithmetic.
Your estimate said 12 servers and production needs 40. What happened | Most often I sized for the daily average and missed the peak, or I used a per-server figure from a benchmark that does not match the real request mix. I check the busiest minute against the mean and compare the per-server capacity with real CPU and latency under load. Then I correct the peak factor and the capacity number and write both into the design. The next estimate starts from measured values, not a guess.
```

```adapted
The System Design Primer | https://github.com/donnemartin/system-design-primer | CC BY 4.0
```

# mock-prompts | Eight Mock Interviews | 3 | 25
Eight full design prompts to practise on, each with a model answer of about two minutes of speech that opens only after you have said your own. A self-score sheet turns the answer into a number, and one worked example shows how to mark it. Six prompts are solved in More Designs or Full Systems. Read a solved lesson after you score yourself, not before.

## How to use this
1. Set a 45-minute timer and put every reference away.
2. Read one prompt and spend the first five minutes on users, scale and scope, writing two numbers.
3. Draw the high-level design while speaking, one box at a time, as if an interviewer were in the room.
4. When the timer rings, open the model answer and score yourself on the sheet before reading the explanation.
5. Write down the row you scored lowest on, and aim your next practice at that row.

Saying it aloud matters more than drawing it neatly. A silent candidate discovers the gaps at the same moment the interviewer does, and there is no time left to fix them.

```mermaid The 45-minute budget, with the deep dive taking the largest block
flowchart TD
  T[0 to 2 min clarify requirements] --> N[2 to 5 min estimate numbers]
  N --> A[5 to 10 min API and data model]
  A --> H[10 to 20 min high level design]
  H --> D[20 to 32 min deep dive]
  D --> F[32 to 38 min failure and scale]
  F --> R[38 to 42 min trade-offs aloud]
  R --> W[42 to 45 min summary]
  class D focus
```

## Self-score sheet
Score each row from 0 to 2. The sheet is out of 14, and a rough pass is 10.

| Part of the answer | 0 | 1 | 2 |
| --- | --- | --- | --- |
| Requirements and scope | No questions, or scope left vague | Asked about users and scale but missed what is out | Named the users, the core actions, what is out of scope and the constraint that matters |
| Numbers | No numbers, or numbers with no units | One rate or size, without the peak or the derivation | Two numbers with labelled assumptions, units and the step from users to load |
| API and data model | Hand-waved an API and a table | Endpoints or a schema, but not both | The few endpoints and the key fields, with the id that makes lookups work |
| High level design | Components named with no arrows | A diagram with one link left unexplained | Every component has a job and every arrow has a reason |
| Deep dive | Stayed at the box level | Explained one part after prompting | Picked the part that decides the design and went two levels down unprompted |
| Failure and scale | Said to add more servers | Named one failure and no fix | Named a failure, its symptom, the fix and what the user sees |
| Trade-offs spoken aloud | Claimed the design has no downsides | Named a trade-off when asked | Named the alternative, its cost and why this choice wins here |

## The eight prompts
The prompts are in Interview practice below, with the model answer folded away. Each line is a full 45-minute design, so say your answer first and open the model only when the timer rings. The subjects are photo sharing, notifications, search autocomplete, ticket booking without a double sale, an API rate limiter, file sync, payments and a chat-with-your-docs assistant.

Six are solved in More Designs and Full Systems: [notifications](/sd/docs/more-designs/notification-system), [autocomplete](/sd/docs/more-designs/search-autocomplete), [rate limiter](/sd/docs/more-designs/rate-limiter-design), [payments](/sd/docs/more-designs/payment-system), [ticket booking](/sd/docs/more-designs/ticket-booking) and [chat with your docs](/sd/docs/full-systems/llm-rag-system). Photo sharing and file sync are not solved in the track. For the general parts, see [rate limiting](/sd/docs/reliability/rate-limiting) and [caching patterns](/sd/docs/caching/cache-patterns).

## A worked example: scoring one candidate answer
An imagined candidate takes the ticket booking prompt. Here is how the answer scores.

1. Requirements and scope, 2 out of 2 points. They asked about events, seat holds, payment and refunds, and put refunds out of scope.
2. Numbers, 1 out of 2 points. They said 200,000 buyers and 10,000 seat map reads a second, but never counted the writes or the peak.
3. API and data model, 1 out of 2 points. They gave two endpoints and no seat state or unique key.
4. High level design, 2 out of 2 points. Every box had a job: gateway, seat service, SQL per event, payment service, expiry worker.
5. Deep dive, 1 out of 2 points. They described the hold, but only after the interviewer asked how expiry works.
6. Failure and scale, 0 out of 2 points. Their answer to two buyers picking the same seat was "we add more servers".
7. Trade-offs spoken aloud, 1 out of 2 points. They named a waiting room (a page that queues buyers and lets them into the shop at a fixed rate) when asked, but not its cost.

Total: 2 + 1 + 1 + 2 + 1 + 0 + 1 = 8 of 14, which is 57 percent and below the pass line of 10. The sheet says what to fix: the failure row is a zero and the numbers row is a one. Both rows share a symptom: the answer never looked at the write path, where seats are decided. The candidate practises conditional updates and hold expiry before the next prompt.

## What goes wrong: how candidates lose the room
The first failure is drawing before asking. Boxes appear at minute two, the interviewer steers, and the candidate spends the next 40 minutes defending a design for the wrong scope. The symptom is a diagram that grows while the requirements stay unstated. The fix is to ask three questions and write two numbers before any box.

The second failure is numbers without units or a peak. "Ten thousand requests" is not a rate, and a design sized from the daily mean fails in the evening. The symptom is a diagram with no figure at the bottleneck. The fix is the drill habit: average, peak and unit, on one line.

The third failure is a design with no failure story. "Add more servers" answers capacity, not a dead node, a lost cache or a duplicated payment. The fix is one rehearsed sentence per design: what breaks, what the user sees, and the one change that limits the damage.

The fourth failure is silence. A candidate who thinks without speaking gives the interviewer nothing to score, even when the thinking is good. Say the assumption, say the trade-off, and say when you are choosing between two options.

## When mock interviews are the wrong tool
A mock measures what you can already do; it does not teach the material. If you cannot yet explain why a cache needs invalidation, read that lesson first, because the mock will only show the gap again. Mocks are also a poor fit when the target role does not run design interviews, since a take-home or a coding round rewards different practice. And memorising a model answer defeats the point: the next prompt has different numbers, and a recalled script stalls at the first follow-up. Use the sheet to find the weakest row, then practise that row, not the whole interview, until it moves.

## Common mistake
Practising by reading model answers and never speaking a full answer. The symptom is a design that feels familiar on the page and collapses at minute 25, with no numbers on the board and no answer for the failure question. The fix is to say the answer first, score it second, and read the model answer last, with the timer running.

```resources
docs | Idempotent requests | https://docs.stripe.com/api/idempotent_requests | Stripe | A real payments API accepting an idempotency key so a retried charge happens once, the core of the payments prompt.
docs | Sharing objects with presigned URLs | https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html | Amazon Web Services | The standard way to let a client upload straight to object storage, used by the photo and document prompts.
docs | Throttling pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/throttling | Microsoft Azure Architecture Center | The throttling pattern behind the rate limiter prompt: per-tenant limits, token bucket against fixed window, and 429 with Retry-After.
article | Rewriting the heart of our sync engine | https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine | Dropbox | Dropbox on why sync is hard: offline clients, moves and a data model with stable file ids, the problems behind the file sync prompt.
docs | Constraints | https://www.postgresql.org/docs/current/ddl-constraints.html | PostgreSQL | The unique constraint that stops one seat being sold twice, the last defence in the ticket prompt.
docs | Embracing Risk | https://sre.google/sre-book/embracing-risk/ | Google | Frames reliability as a budget with a cost, which backs the availability and failure rows.
```

```quiz
A candidate scores 2, 1, 2, 1, 1, 1, 2 across the seven rows. What is the total, and is it a pass on a 14-point sheet with a pass at 10? | 10 points, a pass ; 8 points, not a pass ; 12 points, a pass | 0 | 2 + 1 + 2 + 1 + 1 + 1 + 2 = 10, which meets the pass line of 10.
The timer shows 20 minutes left and nothing is drawn. What is the best next step? | Spend 10 more minutes on requirements ; Write the schema field by field ; Draw the rough design, then go deep | 2 | The high-level diagram is the spine of the answer, and detail can be added while you draw it.
A candidate says "it needs 20 servers" and nothing else. Which row is most likely a 0 or a 1? | Numbers ; API and data model ; Trade-offs spoken aloud | 0 | There are no units, peak or derivation, which is what the Numbers row scores.
```

```story
A candidate spends 25 minutes perfecting the requirements section, then draws six boxes in the last 12 minutes and never reaches failure. The interviewer's note says "good questions, no design". On the next run the candidate sets a 45-minute timer, writes two numbers in the first five minutes, and finishes the failure question with eight minutes to spare.
```

```interview
Design a photo sharing service with uploads, follows and a home feed | I scope it to uploading a photo, following people and a home feed of photos, with comments and search out of scope. Assume 50 million daily users, 2 uploads each a day at 3 MB with thumbnails, so 100 million uploads a day, about 1,000 a second on average and 3,000 at peak with a factor of 3, which is 300 TB a day before copies, while 40 views per user a day is 20,000 a second and 60,000 at peak. The API is a POST that returns a presigned upload URL, a confirm call after the upload, and GET /feed with a cursor. Bytes go to object storage, a CDN serves them, photo metadata and the follow graph live in SQL sharded by user, and the feed is a cached list of photo ids built by fan-out on write. The hard part is accounts with millions of followers, so I fan out on write for normal accounts. For accounts with millions of followers I skip the fan-out and merge their recent photos into the feed at read time. If the feed cache is lost, every active user rebuilds at once and the database falls over, so I cap concurrent rebuilds and warm the most recent users first. The trade-off is that a precomputed feed makes reads fast but wastes work for followers who never open the app, and I accept it because reads outnumber uploads about 20 to 1.
Design a notification system for in-app, push and email | I scope it to in-app, push and email notifications, per-channel preferences, and no duplicate for one campaign and user. Assume 100 million daily users at 5 notifications each, so 500 million a day, about 5,000 a second on average and 20,000 at peak with a factor of 4, and a marketing campaign adds a 50 million burst on top. The API is POST /notify with a template, data and an idempotency key from the caller, plus GET /notifications with a cursor for the inbox. Each request writes to an inbox store, then a durable queue per channel feeds workers that render the message and call the provider, and a preference service checks quiet hours and opt-outs before anything leaves. The hard part is the burst. The campaign must clear in 15 minutes: 50,000,000 / 900 s = 55,556 messages a second, which is 112 workers at 500 a second each. The normal peak of 20,000 a second needs 40 more, so I size the group at about 150 and let it scale. If the provider times out and retries pile up, duplicate sends follow, so I dedupe on user, template and campaign before the provider call and add a circuit breaker and a per-provider limit. The trade-off is at-least-once delivery with dedupe, because an external push provider does not offer an exactly-once send.
Design search autocomplete that answers in under 100 ms | I scope it to the top 10 suggestions for a prefix, under 100 ms, with spelling correction and personalisation out of scope. Assume 10 million daily users at 3 searches a day and 20 keystrokes per search, one request per keystroke, so 600 million requests a day, about 6,000 a second on average and 30,000 at peak with a factor of 5. Real clients wait a few milliseconds between keystrokes, which cuts this, but I size for the worst case. The API is one call, GET /suggest with the prefix and a limit, returning ten strings with scores. I hold a prefix index in memory, built offline from query logs and scored by frequency and recency, with each node owning a range of prefixes and replicas so a lost node is not a lost feature. The hard part is the 100 ms budget: one round trip, no fan-out, so the index is precomputed and served by the node that owns the prefix. When a breaking-news term floods one prefix range, that node melts, so I replicate hot prefixes and fall back to a shorter prefix when latency crosses a threshold. The trade-off is a batch-built index that is cheap and stable but up to a day stale, which I accept because typing a few letters usually matches a stable term.
Design ticket booking that never sells the same seat twice | I scope it to browsing an event, holding seats for 10 minutes, paying and getting a confirmed ticket, with refunds out of scope. Assume a show with 50,000 seats and 200,000 people buying at once, each refreshing the seat map 3 times a minute, so about 10,000 reads a second. Sold seats are only about 83 writes a second over a 10-minute sale (50,000 / 600 s), but hold attempts are the real write load: in the first minute 200,000 buyers can attempt several thousand holds a second, and most fail the conditional update. The API is POST /holds with event and seat ids, POST /bookings with the hold id and a payment token, and idempotency keys on both. Seat state moves available to held to sold, and the hold is one conditional update in SQL that succeeds only if the row is still available, with a unique constraint on (event, seat) in the orders table as the last defence, so a second sale of the same seat fails. The hard part is the rush: reads run more than 100 times the sales, so the seat map is cached and refreshed, while the few writes that matter stay on one strongly consistent database per event. If a hold expires and is not released, seats vanish from sale, so a sweep job and a hold_expires_at timestamp on the seat row, which counts as available once it passes, put them back and the map shows them again. The trade-off is a waiting room that keeps the database safe but makes arrival order feel unfair, which I prefer to selling one seat twice.
Design an API rate limiter for a public API | I scope it to a per-key limit such as 100 requests a minute across all gateways, with a 429 and a Retry-After header, and billing out of scope. Assume 100,000 requests a second at peak across 200 gateway nodes, which is 500 a second per node, and the counters must agree across nodes. There is no new endpoint: the limiter is middleware, and the response carries the limit, the remaining count and the reset time. I keep a token bucket per key in a shared store, updated with one atomic script, and a small local cache per node to cut round trips for keys clearly under the limit. The hard part is that an exact limit needs a shared counter, which adds a network call on the hot path, while local counters are fast but can overshoot by up to one bucket per node. If the shared store is unavailable, I fail open for read APIs with the local bucket as a backstop and fail closed for expensive writes, and I alert on the fail-open rate. The trade-off is a token bucket that is smooth and cheap against a sliding window log that is exact and memory heavy, and I pick the bucket unless a contract requires the exact count.
Design file sync across devices, Dropbox style | I scope it to syncing a folder across devices, offline edits, version history and sharing links, with real-time co-editing out of scope. Assume 10 million users with 200 files each at 500 KB, so 2 billion files and 1 PB stored before copies, and 1 percent of files change a day, about 20 million changes, or 200 a second on average and 1,000 at peak with a factor of 5. The API is GET /changes with a cursor, POST /commit with the file id, parent version and a list of block hashes, and a long poll or WebSocket for a nudge. Files are split into 4 MB blocks stored by content hash in object storage, so most of our 500 KB files are one block and dedupe works at file level; the saving is large for big files and edits, metadata lives in SQL as path to file id to version plus its block list, and each namespace has an append-only change log with a cursor. The hard part is two devices editing one file offline, where last writer wins silently destroys work, so I keep both versions and surface a conflict to the user. If a device returns after weeks offline with an old cursor, replaying the log would be huge, so I paginate changes and send a full snapshot when the cursor is too old. The trade-off is block-level dedupe, which saves storage and upload bytes but adds a metadata lookup and hash computation on every change.
Design a payments service that charges a card once | I scope it to charging a card once, recording a ledger entry, handling retries and refunds, and receiving provider webhooks, with payouts out of scope. Assume 5 million payments a day, about 50 a second on average and 250 at peak with a factor of 5, and 2 KB of stored record per payment including the audit trail, so 10 GB a day before indexes. The API is POST /payments with an idempotency key from the client, GET /payments by id, and POST /webhooks/provider for the provider's events. The core is our own row written first in a pending state with a unique idempotency key, then the provider call with the same key, then a state change on the webhook, all recorded in a double-entry ledger where every movement has two rows that sum to zero. The hard part is the unknown outcome when the connection drops after the provider charged, so I retry with the same key and reconcile against the provider's list rather than guessing. If a webhook arrives twice or out of order, a handler keyed on the provider event id and a state machine that only moves forward keep the ledger correct. The trade-off is a synchronous charge, which gives the user an instant answer but lets a provider outage block checkout, against an async pending state that is resilient but needs reconciliation and careful wording in the UI.
Design a chat-with-your-docs assistant that answers from uploaded files | I scope it to uploading documents, asking questions and getting an answer with citations, with writing back into the documents out of scope. Assume 100,000 users with 100 documents each at 20 pages and 500 tokens a page, so 10 million documents and 100 billion tokens, which at a 500-token chunk is 200 million vectors, each 1,536 numbers of 4 bytes, about 6 KB, so 1.2 TB of index, while 20 questions a day per user is about 20 a second on average and 100 at peak. The API is POST /documents for a presigned upload and POST /ask with a conversation id and question, returning a streamed answer with chunk ids as citations. Ingestion extracts text, chunks it, embeds each chunk and stores vectors tagged with tenant, document and access control; a question is embedded, the top 20 chunks for that tenant are fetched, reranked, and the best 5 go into the prompt with their ids. The hard part is permission and freshness: an index that ignores who may read a document leaks data, and a deleted document must stop appearing, so filters apply on every query and deletions mark chunks as deleted. If the model answers with no supporting chunk, I require a citation and return "not found in your documents" when the best score is low, logging the question as a retrieval gap. The trade-off is a larger top-k with reranking, which raises recall but adds latency and cost per question, and I tune it against an eval set rather than by feel.
```


# design-follow-ups | Follow-Up Questions for Classic Designs | 3 | 20
An interviewer asks a follow-up after your first pass to see whether the design still works when one assumption changes. This lesson lists five probes for each classic design in the track, with the answers the lesson already supports and a label where you have to reason instead.

## How to use this list
Read the design first, then answer its probes out loud without looking. A probe is a follow-up question that tests one part of a design, such as what changes at ten times the load or what happens when one component fails. Each answer below is two to four sentences, which is about the length of a good spoken reply. Where a lesson does not contain the fact, the answer says what to reason about and is marked as reasoning.

## URL shortener
The design and its numbers are in [Design a URL Shortener](/sd/docs/case-studies/url-shortener).

**Scale 10x. What changes at ten times the load?** Ten times the averages is 40 writes and 400 reads a second. The lesson puts 4 writes a second on one write master, so say you would measure that primary's real limit before sharding, while the read side stays a cache and replica problem.

**Key service failure. The key service dies. What happens to writes?** Each Write API holds a block of 1,000 numbers and hands them out locally, so writes continue until the block runs out, and a crashed server loses only the rest of its block. The lesson does not say what happens when the service itself is down, so reason about it: blocks absorb the first minutes, then writes stall unless you run a second service.

**Consistency. Two links must never share a key. What enforces that?** The shortlink column is the primary key, so its index also enforces uniqueness. Counter blocks cannot collide; hash and truncate can, at about a 0.01 percent chance with 360 million links against 3.5 trillion keys, so that path checks the row and retries, roughly 18,000 times over three years.

**Cost. Where does the money go at rest?** The Primer's 1.27 KB row gives about 450 GB in three years, which the lesson calls an upper bound; at 500 bytes a row it is about 180 GB. The cache holds a million links in 500 MB, so storage is cheap and the database choice is about operations, not size.

**Abuse. What stops someone enumerating every link?** Counter keys are sequential, so anyone can estimate how many links exist; scramble the number with a secret-keyed shuffle before base62 encoding. The lesson does not cover spam destinations, so reason about blocklists and a limit on creation per account, since an open redirect is useful to an attacker; see [rate limiting](/sd/docs/reliability/rate-limiting).

## News feed
The design is in [Design a News Feed](/sd/docs/case-studies/news-feed).

**Scale 10x. What changes at ten times the load?** That is 60,000 posts, 600,000 fan-out deliveries and 1,000,000 reads a second, and 54 PB of new content in three years. One SQL master already cannot take the write volume at 6,000 posts a second, so sharding or NoSQL comes before this, and the fan-out queue becomes the thing you watch.

**Cache failure. The timeline cache cluster is lost. What happens?** Millions of users open the app with no cached timeline and each one triggers a rebuild from SQL. Limit the number of concurrent rebuilds, warm timelines for users active in the last 30 days first, and put timeouts and backoff on the rebuild calls; rebuild reads can go to read replicas, but the rebuild volume still needs the concurrency cap.

**Consistency. A user posts, then refreshes. Is the post there?** Fan-out is asynchronous, so the post can appear a moment later. A slow fan-out can also reorder replies relative to the post, which the lesson mitigates by re-ordering at serve time. Pagination uses a cursor, so new posts do not make page 2 repeat page 1.

**Cost. What dominates the bill?** About 5.4 PB in three years at about 10 KB a post with media (our reasoning: media is most of that), so the files go in an object store. The lesson's other levers are a cap of 300 ids per timeline (about 5 KB per user and 510 GB for 100 million users), timelines only for users active in 30 days, one month of posts, and an in-memory search cluster.

**Changed requirement. Rank the feed by real-time signals.** Precomputation resists this, because the order changes on every read. The lesson's answer is to fetch candidate posts and rank them at read time, keeping the cached id lists as the candidate source.

## Chat system
The design is in [Design a Chat System](/sd/docs/case-studies/chat-system).

**Scale 10x. What changes at ten times the messages and connections?** That is 200,000 messages a second on average and 600,000 at peak, 4 TB a day, 1.46 PB a year, and 200 million connections, which needs about 2,000 servers at 100,000 sockets each. The design's shape holds; partition size and reconnect storms are what break first.

**Server failure. One connection server dies. What happens?** Its 100,000 clients reconnect, re-authenticate and sync history at once, which can overload the servers that remain. The fix is random backoff, a connection limit per server and a rolling deploy that drains a server slowly. Messages were stored before delivery, so nothing is lost.

**Ordering. Two messages in the same millisecond. Which is first?** Snowflake-style ids sort by time, but only within clock error, so ids from different machines in one millisecond are ordered by machine id. Use a per-conversation counter when exact order matters, at the cost of one owner per conversation. Clients sync with "give me messages after the last id I have".

**Cost. Storage and presence both grow with history. What do you trim?** At 146 TB a year, partitions need a bound: the lesson uses a bucket of about 10 days on top of the channel key. Presence is cheaper if you stop broadcasting: 20 million heartbeats every 30 seconds is about 667,000 a second, so send status only to people with that chat open.

**Changed requirement. Groups grow from 10 people to 10,000.** Writing one copy per member becomes the fan-out problem from the news feed. Store once per group and let each member read from the group log using their own last-seen id.

## Web crawler
The design is in [Design a Web Crawler](/sd/docs/case-studies/web-crawler).

**Scale 10x. What changes at ten times the pages?** Multiplying the lesson's figures by 10 (my estimate, not in the lesson): 16,000 pages a second, 20 PB a month, 64 Gbit/s of download, and a seen-URL filter of about 12.5 GB (10 billion URLs at 10 bits each). At one request per second per host that is 16,000 hosts in flight. My estimate is that the per-host scheduler and the DNS cache become the limits; the lesson only says per-host delays and DNS can limit you first.

**Worker failure. A crawler worker crashes after taking a link. What happens?** The loop removes the link from `links_to_crawl` and then inserts it into `crawled_links`, so a crash between the two loses it. The lesson does not cover this gap; reason about a lease or a mark-in-progress state so a retry can pick the link up.

**Dedupe consistency. How exact is duplicate detection?** The Bloom filter is approximate: at 10 bits per URL it wrongly skips about 1 percent of new URLs. Content signatures catch mirrors, with a Jaccard score above about 0.9 treated as a duplicate, and URLs are normalized first. The trade is deliberate, since an exact check costs a lookup per link.

**Cost. What is the expensive part?** About 72 PB over three years and 6.4 Gbit/s at current rates. My estimate: the biggest lever is not fetching duplicates or low-value pages at all, using the Bloom filter and per-host caps, rather than buying cheaper storage.

**Abuse and politeness. How do you avoid being the attacker?** If all 1,600 requests a second hit one small site, that is an attack, so obey robots.txt (cache it at most 24 hours, allow on 4xx, disallow on 5xx) and allow one request per second per host. The frontier becomes a priority layer feeding per-host queues, and traps are capped by URL length, depth and pages per host.

## Scaling to millions
The design is in [Scale to Millions of Users](/sd/docs/practice/scale-to-millions).

**Scale 10x. What breaks first?** Ten times the Primer's numbers is 4,000 writes and 400,000 reads a second, and 360 TB in three years. Without a cache that is 200 replicas at 2,000 reads each; with a 95 percent hit rate it is 20,000 misses and 10 replicas. One primary is unlikely to take 4,000 writes, so sharding or NoSQL moves up the list (reasoning, since the lesson does not size the primary).

**Primary failure. What happens when the write master dies?** RDS Multi-AZ keeps a standby ready to take over, but in its one-standby form the standby does not serve reads, so read capacity after failover is unchanged. The lesson does not give the data loss window, so say you would measure it and state the acceptable number.

**Replica lag. A user writes, then reads. Can they miss their own change?** The design adds read replicas and moves sessions to the cache, but the lesson does not promise read-your-writes. Reason about routing a user's recent writes to the primary for a short window, or accepting the staleness and saying so.

**Cost. Why not just add replicas?** Every replica must copy every write, and twenty are needed for 40,000 reads without a cache. A cache that answers 95 percent needs one replica plus one for failover, which the lesson calls the cheapest way to remove eighteen of them. The autoscaling group of 4 to 12 servers covers 9,000 requests a second but not 15,000.

**Changed requirement. Traffic becomes spiky and unpredictable.** A policy on average CPU reacts after a few minutes of data and then needs time to boot servers. Raise the minimum before known events, scale on a faster metric, or shed load.

## Query cache
The design is in [Design a Query Cache](/sd/docs/practice/query-cache).

**Scale 10x. What changes at ten times the queries?** That is 40,000 requests a second, and at a 90 percent hit rate the index sees 4,000 a second, ten times today. Add cache machines, shard the index and keep the per-entry math, which does not change.

**Node failure. One of four cache machines dies. What happens?** Consistent hashing moves about 1 in N keys, so a quarter of the entries move and the hit ratio falls. Reasoning from the lesson's figures: 90 percent times 75 percent is about 67.5 percent, so misses rise to roughly 1,300 a second from 400, and the index must absorb that spike.

**Staleness. A page changes under a cached query. How long is the answer wrong?** The design invalidates by TTL only, so the old result lasts until expiry. Shorten the TTL and pay more misses, or invalidate on change, which the lesson does not design (reasoning).

**Cost. Can the cache hold everything?** At 270 bytes per entry, 10 billion unique queries a month would be 2.7 TB, so it cannot. It pays only because traffic is skewed: LRU keeps the hot set, and memory is worth it while that set fits.

**Changed requirement. Results become personalized.** The user must join the key, so sharing disappears and the hit rate falls. Live data expires before reuse. Cache a smaller shared piece such as document snippets, or make the index itself faster.

## Sales rank
The design is in [Design Sales Rank by Category](/sd/docs/practice/sales-rank).

**Scale 10x. What changes at ten times the sales?** That is 4,000 writes and 400,000 reads a second, 400 GB of log a month and about 90 GB for one week. A single warehouse query stops being the easy answer, so MapReduce or a bigger warehouse earns its place, and the transaction store needs sharding.

**Job failure. The hourly job crashes halfway. What do readers see?** With a versioned output table they keep the complete old ranking, and the next run starts from a clean table. Writing in place gives a half-written list, which is why the lesson switches readers in one step and refuses to start a run while another is active.

**Consistency. How stale is the list, and is that allowed?** It is up to an hour old, which is fine for a "this week" list. A live counter for hot products can drift, so the batch stays the source of truth and corrects it.

**Cost. Where is the waste?** The input is small at these numbers: 40 GB a month, about 9 GB a week. The waste is ranking on the read path with `ORDER BY` over the transaction table; precompute the top 100 per category, 100,000 rows, and serve them from memory.

**Changed requirement. Rank within seconds of each sale.** The batch is then the wrong tool. Use a stream with live counters, and keep the batch job as the correction that fixes drift.

## Social graph
The design is in [Design the Data Structures for a Social Graph](/sd/docs/practice/social-graph).

**Scale 10x. What changes at ten times the people?** That is 1 billion users, 50 billion edges, about 400 GB of friend ids and 4,000 searches a second. The graph still needs sharding and a lookup service, with more network calls per ring and more adjacency lists cached.

**Server failure. A person server dies mid-search. What happens?** The ids it holds cannot be fetched, so that search fails or skips a branch. The lesson's honest check adds replicas for availability, and the TAO paper it cites uses leader and follower tiers. A lookup service failure is worse, since every fetch needs it (reasoning).

**Consistency. A friendship changes during a search. Is the path still valid?** The lesson does not promise a snapshot, so the answer can be slightly old. For a displayed chain that is acceptable (reasoning); say that the path is a hint, not a guarantee.

**Cost. Why search from both ends?** A one-sided search to depth 4 can touch 6.4 million people, while two searches of two rings each touch about 5,100. That is roughly 1,250 times less work. Cache high-degree adjacency lists and cap hops or time.

**Changed requirement. Edges get weights, such as travel time.** BFS is then wrong, because it counts hops; use Dijkstra. If you only need friends of friends, an indexed join is simpler; for whole-graph analytics, use a batch graph job.

## Personal finance
The design is in [Design a Personal Finance App](/sd/docs/practice/personal-finance).

**Scale 10x. What changes at ten times the transactions?** That is 20,000 transactions and 2,000 reads a second, 2.5 TB a month and 90 TB in three years. If 30 percent of 300 million accounts refresh daily, that is about 1,040 jobs a second and 3,120 workers at 3 seconds each by Little's law. Shard by user id.

**Worker crash. The queue delivers the same job twice. What goes wrong?** Nothing, if the unique key on account and bank transaction id is there: the second insert is ignored. The monthly total must count only newly inserted rows, or be recomputed from the transactions, or the retry still double counts.

**Consistency. How do you know a total is right?** Compare a user's month sum in `transactions` with `monthly_spending`; if they differ, recompute from the transactions. A manual category override is never re-categorized automatically, so categorization and totals can disagree for different reasons.

**Security. What is the worst thing to leak?** Bank tokens, which is why access goes through OAuth rather than a stored password. The lesson's controls are envelope encryption with a separate key encryption key, a narrow token store, no token logs and an audit of every read.

**Changed requirement. Alerts must fire at the moment of a card payment.** A queue's delay is wrong for that. Use a synchronous call with a timeout, and keep the queue for the daily refresh.

## Consistent hashing
The design is in [Consistent Hashing](/sd/docs/data/consistent-hashing).

**Scale. Adding one server to 40. How many keys move?** The lesson's formula says hash mod N keeps only 1 key in N+1, so 40 of 41 move, about 97.6 percent. A balanced ring moves about 1 in 41, about 2.4 percent, all to the new server.

**Server failure. One server dies. Who takes its keys?** The next server clockwise takes its arc. With virtual nodes those arcs are small and many neighbors share the load; without them, a server owning 45 percent can push its neighbor from 25 to 70 percent and start a cascade.

**Consistency. Does the ring copy data?** No, it only decides placement, so you still need replication for failure. Membership changes also need agreement, which the lesson leaves out; reason about how nodes learn the current ring before trusting the answer.

**Cost. What does adding a server cost?** On a balanced ring, going from 4 to 5 moves about 20 percent of 1 million keys, 200,000, and they all go to the new server. Hash mod N moves 80 percent, 800,000. The other four caches stay warm.

**Changed requirement. You need range queries over keys.** Hashing scrambles order, so a range-partitioned or ordered store fits better. If the server count never changes, plain mod is simpler; exact balance needs a directory service.

## Rate limiting
The design is in [Rate Limiting](/sd/docs/reliability/rate-limiting).

**Scale 10x. What changes at ten times the requests?** Inferred, not from the lesson's numbers: every check in a shared Redis becomes ten times the operations, so shard counters by key. Local buckets cut the Redis load but let each server enforce its own limit.

**Redis failure. The limiter's store goes down. What happens to the API?** Every request waits on Redis, so the limiter becomes the outage. Fail open, give the Redis call a timeout of a few milliseconds, keep a kill switch and dark launch it first so you can see what it would block.

**Race. Two servers see 99 of a limit of 100. What happens?** Both allow, and the count ends at 100 instead of 101, so two requests passed one slot. Make the check and the decrement one atomic step with a Redis script or atomic increment. Per-server counters also let a client exceed a global limit by the number of servers (reasoning).

**Abuse. An attack spreads over thousands of addresses, each under the limit.** A per-client limiter cannot see it, so add a limit on total load for the endpoint. Keying only on IP blocks an office behind one address while bots rotate, so key on API key or user id when you know it.

**Changed requirement. A flash sale brings every customer at once.** A per-client limit does nothing, and a token bucket only absorbs a short burst. Add capacity or a queue, and shed load based on server state rather than client rate.

## A worked example: the lost timeline cache
The interviewer asks: "You have drawn the news feed. The timeline cache is lost in a deploy. What happens, and what do you do?"

A full spoken answer: "First I would say what breaks. With 100 million users and 100,000 reads a second, the ones who open the app have no warm timeline, so each one rebuilds: find who they follow, read recent posts from SQL, merge, write back. SQL has never served 100,000 reads a second, because the cache did that work, so latency climbs and rebuilds pile up. I would bound the rebuild rate: warm timelines for users active in the last 30 days first, cap concurrent rebuilds, and add timeouts and backoff so retries do not add to the pile. If the app keeps a copy on the device, I would keep showing it and tell the user the feed may be behind. The trade is freshness for availability, and I would rather show a feed a few minutes old than fail the request. To detect it I would alert on cache hit rate and rebuild rate by shard, not on the deploy event. Before the deploy I would pre-warm a slice of timelines, which is reasoning beyond the lesson but cheap."

## What goes wrong: restarting the design
A candidate hears "what happens if this server dies?" and starts again from requirements, re-asking the size of the system and redrawing the whole diagram. The interviewer learns nothing about the design on the board and loses the thread. The symptom is a follow-up answered with a new first pass. Answer inside the existing design first, then say which step you would revisit if the change is bigger than one component.

## When it is the wrong tool
This list is for rehearsal after you can already run a first pass, not for the interview itself. In the room, listen to the actual probe and answer that one, because a memorised answer can miss the change the interviewer made. It is also the wrong tool for debugging and incident questions, where evidence leads, and for designs whose constraints you have not established. Fifty-five answers do not replace one measured number.

## Common mistake
Answering every probe with "add a cache" or "add replicas", without naming the number that makes it necessary or the new failure it adds. A follow-up is a test of the mechanism, not a request for another box.

```mermaid Follow-up types and where to look in the design for the answer
flowchart TD
  P[Follow-up probe] --> S[Scale 10x]
  P --> F[Component fails]
  P --> C[Consistency]
  P --> A[Abuse or cost]
  P --> R[Requirement changes]
  S --> E[Recheck estimates and bottlenecks]
  F --> D[Redundancy and recovery path]
  C --> W[Write path and read path]
  A --> L[Limits, keys and storage]
  R --> G[Which step of the design changes]
```

```resources
article | How to approach a system design interview question | https://github.com/donnemartin/system-design-primer#how-to-approach-a-system-design-interview-question | Donne Martin | The four steps these probes test, and the questions to ask in the first pass.
docs | Addressing Cascading Failures | https://sre.google/sre-book/addressing-cascading-failures/ | Google SRE | Explains how overload and retries spread through a system, which is the mechanism behind the failure probes.
article | Timeouts, retries, and backoff with jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | Amazon Builders' Library | Covers retry multiplication, retry budgets and jitter, the fixes most failure probes are looking for.
article | Design Docs at Google | https://www.industrialempathy.com/posts/design-docs-at-google/ | Malte Ubl | Shows how goals, non-goals and alternatives are written down, which is what a changed-requirement probe tests.
```

```quiz
A follow-up asks what happens at ten times the traffic. What is the strongest first move? | Redraw the whole design from the requirements ; Add a cache and more replicas in every tier first ; Recheck the numbers and name what breaks first | 2 | The numbers tell you which part breaks, and naming it before adding boxes is what the interviewer is testing.
The interviewer asks why you did not add a cache. What is the strongest answer? | Caches add complexity that a design this size does not need ; Naming a well-known cache product and how it is configured ; The cost of a cache and the load that would justify one | 2 | A follow-up tests whether you know the price of a choice and when it would change.
Your design assumed 4 writes a second and the interviewer says it will be 4,000. What do you do? | Say the design still works as drawn and move on ; Change only the part the new number breaks ; Ask the interviewer to restart with the new number | 1 | A follow-up changes one assumption, so keep what still holds and revise the part the number contradicts.
```

```story
A candidate finishes a chat design and the interviewer asks what happens when one connection server restarts. The candidate starts a new diagram from the requirements, and ten minutes later the first design is still half-erased. Another candidate says "100,000 clients reconnect, so I would add backoff and a slow drain" and keeps the board. Both knew the answer. Only one had practised the follow-up.
```

```interview
Why do interviewers ask follow-ups instead of scoring the first diagram? | The first diagram shows what I can build when nothing goes wrong. A follow-up changes one assumption and shows whether I understand the mechanism behind my own boxes. It also shows whether I can revise instead of defend.
How do you answer a failure probe without restarting the design? | I stay inside the design on the board and name the path that breaks, then the detection and the smallest fix. If the failure is bigger than one component, I say which step I would revisit. That keeps the interviewer oriented and shows I can operate the design I drew.
The interviewer says the read rate is ten times your estimate. What do you say? | I redo the busy number out loud and say which part it breaks. In the news feed, ten times the reads is 1,000,000 a second, which changes the cache and replica count, not the fan-out idea. Then I name the first measurement I would take before adding machines.
```

# rubric-and-tradeoffs | Scoring Rubric and Trade-Off Phrases | 3 | 18
The same design answer reads as mid, senior or staff depending on what it adds. This lesson gives a rubric to practise against, a bank of sentences for stating a trade-off aloud, and the signals an interviewer listens for.

## What each level is expected to do
This rubric is our synthesis from the lessons in this track, not any company's official scorecard. Use it to rehearse one dimension at a time, and expect different interviewers to weight the rows differently.

| Dimension | Mid | Senior | Staff |
| --- | --- | --- | --- |
| Requirements | Restates the prompt and asks two or three scope questions. | Separates functional from non-functional needs and names what is out of scope. | Finds the constraint that decides the design and confirms it before drawing. |
| Estimation | Does one division to get requests per second. | Computes storage, bandwidth and peak against average, and states the assumptions. | Uses the numbers to eliminate a design option and says which figure decides it. |
| Design | Draws a working box diagram for the main flow. | Gives the API and data model, and justifies each box with a requirement. | Chooses boundaries that limit failure and match who owns each service. |
| Depth | Explains one component correctly from input to output. | Goes deep on two or three hard parts and knows their internals. | Finds the non-obvious hard part and quantifies why it is hard. |
| Failure thinking | Names one failure and one retry or fallback. | Traces how a failure spreads, and gives detection plus mitigation. | States the blast radius, the degraded mode (the reduced service kept running while a part is down) and what data may be lost. |
| Trade-offs | Names an alternative to a choice. | States the cost of the choice and the condition to revisit it. | Frames it as a product or cost decision, with the number that would reverse it. |
| Communication | Answers the question that was asked. | Signposts the plan (says it aloud, for example "first numbers, then the design, then failures") and the time spent on each part. | Follows the interviewer's signals, states assumptions, and closes with risks. |

## Trade-off phrases
The shape is: "I chose X over Y because the numbers say Z; the cost is W; I would revisit if V." Each line below fills that shape with a design from this track.

1. "I chose a 302 over a 301 because we need click counts; the cost is that every click reaches us; I would revisit if analytics were dropped." [URL shortener](/sd/docs/case-studies/url-shortener)
2. "I chose fan-out on write because reads outnumber posts 100,000 to 6,000 a second; the cost is write amplification; I would revisit for one account with millions of followers." [News feed](/sd/docs/case-studies/news-feed)
3. "I chose WebSockets over polling because 20 million clients polling every 5 seconds is 4 million requests a second; the cost is one stateful socket per user; I would revisit if updates were rare." [Chat](/sd/docs/case-studies/chat-system)
4. "I chose a cache plus one replica over twenty replicas because a 95 percent hit rate leaves 2,000 reads a second; the cost is stale entries until the TTL ends; I would revisit if the hot set outgrew memory." [Scale to millions](/sd/docs/practice/scale-to-millions)
5. "I chose consistent hashing over hash mod N because a reshard from 4 to 5 machines threw away 80 percent of the cache; the cost is a ring to operate; I would revisit if the server count never changed." [Consistent hashing](/sd/docs/data/consistent-hashing)
6. "I chose a token bucket because it allows a burst of 5 while holding a 2 per second average; the cost is two knobs to tune; I would revisit if bursts became sustained load." [Rate limiting](/sd/docs/reliability/rate-limiting)
7. "I chose an hourly batch because a week of sales is about 9 GB and 40,000 reads a second hit a cached table of 100,000 rows; the cost is up to an hour of staleness; I would revisit if a product needed seconds." [Sales rank](/sd/docs/practice/sales-rank)
8. "I chose to search from both ends because a 4-hop path then touches about 5,100 people instead of 6.4 million; the cost is a more complex search; I would revisit if paths were short enough for one side." [Social graph](/sd/docs/practice/social-graph)
9. "I chose a queue over a synchronous bank call because a bank call takes seconds and about 100 refresh jobs a second at 3 seconds each would hold about 300 calls open; the cost is delay; I would revisit for a card-payment alert." [Personal finance](/sd/docs/practice/personal-finance)
10. "I chose a Bloom filter over an exact set because 1 billion URLs fit in 1.25 GB at 1 percent false positives; the cost is skipping about 1 percent of new URLs; I would revisit if an exact list were affordable." [Web crawler](/sd/docs/case-studies/web-crawler)
11. "I chose TTL over invalidation because with a 90 percent hit rate only 400 of 4,000 queries a second reach the index; the cost is stale results until expiry; I would revisit if a page's rank changed often." [Query cache](/sd/docs/practice/query-cache)
12. "I chose to store first and deliver second because 20,000 messages a second must be stored before any delivery attempt, and a delivery failure must not lose one; the cost is one extra write before the tick; I would revisit only if the store could not keep up." [Chat](/sd/docs/case-studies/chat-system)
13. "I chose not to shard yet because the lesson's 4 writes a second fit one primary; the cost is a ceiling I will hit later; I would revisit when the write rate passes the primary's measured limit." [URL shortener](/sd/docs/case-studies/url-shortener)
14. "I chose per-host queues over one priority list because one request a second per site cannot be enforced from a single queue; the cost is a scheduler; I would revisit for a small crawl." [Web crawler](/sd/docs/case-studies/web-crawler)
15. "I chose to count from the transactions table because at 2,000 transactions a second a retried job would double count an incremented total; the cost is a recompute; I would revisit if the month grew too large to sum." [Personal finance](/sd/docs/practice/personal-finance)
16. "I chose virtual nodes because one position per server gave one node 45 percent of the ring; the cost is more metadata; I would revisit if a smarter allocator kept arcs even." [Consistent hashing](/sd/docs/data/consistent-hashing)
17. "I chose to move sessions into the cache because it lets any of 4 to 12 web servers serve any user; the cost is one more store to run; I would revisit if session data outgrew it." [Scale to millions](/sd/docs/practice/scale-to-millions)
18. "I chose to fail open for the limiter (for expensive writes I would fail closed) because a broken Redis must not take the API down; the cost is that some traffic gets through during an outage; I would revisit for a paid endpoint under attack." [Rate limiting](/sd/docs/reliability/rate-limiting)
19. "I chose to cap timelines at 300 ids because 100 million users then need about 510 GB; the cost is a shorter scroll; I would revisit if users read deeper than the cap." [News feed](/sd/docs/case-studies/news-feed)
20. "I chose a grabbable block of 1,000 keys because it keeps the key service off the write path; the cost is skipped numbers after a crash; I would revisit if gaps had to be zero." [URL shortener](/sd/docs/case-studies/url-shortener)

## Signals interviewers read
- A number before a component, because the number is the reason for the component.
- A named bottleneck, not a list of technologies.
- "I would measure that" when a fact is missing, followed by what would be measured.
- A revision in one sentence when the interviewer changes a constraint.
- A clear line between an assumption and a fact.
- A signpost for where the answer is going and how long each part will take.
- A question when a requirement is ambiguous, instead of a silent guess.
- A simple option chosen on purpose, with the reason it is enough.
- A close with the main risk and the first metric to watch.

## A worked example: the 302 answer at three levels
The interviewer asks why the shortener uses a 302 and not a 301.

Mid: "A 302 is temporary, so clients keep coming back to us. That means we can count clicks and change the destination later. A 301 is permanent and browsers may remember it."

Senior: "I chose the 302 because we need click counts, and at 40 reads a second the extra requests are cheap. The cost is that every click reaches our servers, so a CDN cannot answer them without hiding the count. I would revisit if analytics were dropped, or if load grew enough that offloading the redirect mattered more."

Staff: "This is a product decision about counting, not a protocol one. I would confirm it with the person who owns analytics, because the 302 spends a request on every click and blocks a CDN from holding the redirect. At ten times the reads, a few hundred a second becomes a few thousand, and the cost shows up as servers and latency. I would measure how many clicks a sampled count would miss; if the product accepts an estimate, the design can move to a 301 or a short CDN TTL and drop that load. The trigger to change is a product owner accepting approximate counts."

## What goes wrong: performing the level
A candidate learns the staff vocabulary, says "this is a product decision", and gives no number, no owner and no trigger. The interviewer hears a phrase, not judgement. The symptom is a trade-off sentence where the cost could not be measured and the revisit condition never arrives. Confirm it by asking "what number would change your mind?" If the candidate cannot answer, the sentence was decoration.

## When it is the wrong tool
The rubric is for practice and review, not for scoring yourself during the interview, where it pulls attention away from the question. It is the wrong tool for an incident or debugging interview, where evidence leads and a design vocabulary can hide the cause. It is also wrong when you do not know the domain: ask a question instead of performing confidence. The phrase bank fails when it replaces the number, because a template without a figure is filler.

## Common mistake
Saying "it depends" and stopping, or listing two options without choosing. A trade-off is a decision, its cost, and the condition that reverses it.

```mermaid Each level adds evidence to the same answer rather than more boxes
flowchart TD
  A[Same design answer] --> B[Mid names the choice]
  B --> C[Senior adds the cost and a trigger]
  C --> D[Staff adds the owner and the measurement]
  D --> E[Interviewer hears judgement]
  class B good
  class E good
```

```resources
article | How to approach a system design interview question | https://github.com/donnemartin/system-design-primer#how-to-approach-a-system-design-interview-question | Donne Martin | The four steps the rubric scores, and the questions a strong first pass asks.
article | How to Ace a Systems Design Interview | https://web.archive.org/web/20210505130322/https://www.palantir.com/2011/10/how-to-rock-a-systems-design-interview/ | Palantir | A hiring team says the thought process matters more than the final design, which is what the rubric tries to observe.
article | Staff Archetypes | https://staffeng.com/guides/staff-archetypes/ | Will Larson | Describes the kinds of staff-level work that go beyond a senior title, useful for the top column.
article | Design Docs at Google | https://www.industrialempathy.com/posts/design-docs-at-google/ | Malte Ubl | Explains goals, non-goals and alternatives in a design doc, the written form of a trade-off.
```

```quiz
What does a senior answer add to a mid answer on the same choice? | A longer list of components ; The cost and the condition to revisit ; A diagram with more detail in it | 1 | The table's trade-off row gives senior the cost and a revisit condition, while mid only names an alternative.
When is the rubric the wrong tool? | Scoring yourself during the interview ; Reviewing a practice answer afterwards ; Choosing which dimension to rehearse | 0 | In the room it pulls attention from the question; it is a practice and review tool.
Which version is the stronger trade-off sentence? | "I chose a cache because reads dominate and a cache is the usual answer for a read-heavy design like this one" ; "I chose a cache because it worked well for me in the last project I built, and it was quick to add" ; "I chose a cache because 95 percent hits leave 2,000 reads a second; stale entries are the cost" | 2 | It has the number and the cost; add a revisit condition and it is complete.
```

```story
A candidate memorises twenty polished trade-off sentences and uses three of them in a row. Each sounds senior until the interviewer asks what number would change the choice, and none of the three has one. The next candidate uses one plain sentence with the read rate, the cache hit rate and the cost of expiry, and the interviewer writes "senior" next to it.
```

```interview
How do you show senior judgement in a design answer? | I name the choice, the number behind it and what it costs. Then I say what would make me revisit it. That is what turns a diagram into a decision someone can review.
What do you do when a follow-up makes part of your design wrong? | I say so, keep the part that still holds and change the smallest piece the new number breaks. I would rather revise in one sentence than defend a design the numbers no longer support. The interviewer then sees the correction happen, which is the behaviour being scored.
How do you close a design interview? | I state the main risk, the first metric I would watch and one thing I would do differently with more time. That gives the interviewer a summary to score instead of letting the answer end on a detail. It also leaves time to discuss the risk while I am still there to answer.
```
