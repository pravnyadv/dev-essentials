# availability-and-redundancy | Availability, Nines and Failover | 1 | 12
Availability is the share of time a service works, and it is counted in nines. You get more of it by removing single points of failure and by running spare copies that can take over.

## Availability in numbers
Availability is uptime as a percentage of total time. People count it in nines: a service with 99.99 percent availability has four nines.

$$ \text{availability} = \frac{\text{uptime}}{\text{uptime} + \text{downtime}} $$

Each extra nine cuts the allowed downtime by ten. This table shows what you may lose per year and per 30-day month.

| Availability | Downtime per year | Downtime per 30-day month |
| --- | --- | --- |
| 99 percent (two nines) | about 3.65 days | about 7.2 hours |
| 99.9 percent (three nines) | about 8 h 46 min | about 43 min |
| 99.99 percent (four nines) | about 52.6 min | about 4.3 min |
| 99.999 percent (five nines) | about 5.3 min | about 26 s |

Three nines allow about 1 minute 26 seconds of downtime per day. Four nines allow about 8.6 seconds. Google's SRE book makes a useful point here: past a certain level users cannot tell the difference, because their phone or network fails more often than your service does. Extra nines cost a lot, so choose the number your users need.

## Components in sequence and in parallel
A request usually passes through several parts, such as a load balancer, an app server and a database. If every part must work, the parts are in sequence, and the chances multiply.

$$ A_{\text{total}} = A_1 \times A_2 \times \dots \times A_n $$

Two parts at 99.9 percent each give $0.999 \times 0.999 = 0.998$, so 99.8 percent. A chain is always weaker than its weakest link.

```mermaid In sequence every part must work, so the total is the product of all three
flowchart LR
  A[Load balancer 99.99] --> B[App server 99.9]
  B --> C[(Database 99.9)]
  class B warn
  class C warn
```

If a request succeeds when any one of several copies works, the copies are in parallel. Now the chance that all of them fail is what counts.

$$ A_{\text{total}} = 1 - (1 - A_1)(1 - A_2) \dots (1 - A_n) $$

Two copies at 99.9 percent give $1 - 0.001 \times 0.001 = 0.999999$, which is 99.9999 percent. Redundancy is how you buy nines.

```mermaid In parallel the request fails only when both copies fail at once
flowchart TD
  LB[Load balancer] --> A1[App server 1]
  LB --> A2[App server 2]
  A1 --> DB[(Primary database)]
  A2 --> DB
  DB -.->|replicates| R[(Replica)]
  class LB bad
  class DB bad
```

Even here the load balancer and the primary database are each still one copy, which the red boxes mark.

## Failover patterns
A single point of failure (SPOF) is any part whose loss takes the whole service down. You find them by asking of each box in the diagram: what happens if this dies? The cure is a spare copy and a rule for switching to it, called fail-over. Two patterns are common.

With active-passive fail-over, only the active server handles traffic. The two servers exchange heartbeats, which are small "I am alive" messages. If the heartbeats stop, the passive server takes over the active one's IP address and carries on. Downtime depends on whether the spare is already running (hot standby) or has to boot first (cold standby). You may also see this called master-slave fail-over.

With active-active, both servers take traffic and share the load. If the servers are public, DNS must list both public IPs. If they are internal, the calling code must know about both. You may also see it called master-master. The data side of this is covered in [replication](/sd/docs/data/replication). The traffic side is covered in [load balancers](/sd/docs/scaling/load-balancing), and note that a single load balancer is itself a SPOF.

Both patterns have a cost. Fail-over adds hardware and complexity. And if the server that died had accepted writes that had not yet been copied to its partner, those writes are lost.

## Zones and regions
A server dies, a rack loses power, a whole data centre floods. Cloud providers group data centres into availability zones (one or more data centres with separate infrastructure, within one area) and regions (separate areas). Spreading copies across zones survives a building failure. Spreading across regions survives a regional outage, but costs more and makes data replication slower.

## A worked example: three nines or four
Invented numbers. A shop has one load balancer (99.99 percent), one app server (99.9 percent) and one database (99.9 percent), all in sequence.

1. Multiply: $0.9999 \times 0.999 \times 0.999 = 0.9979$, so 99.79 percent.
2. Downtime per year is $0.0021 \times 525{,}600$ minutes, about 1,100 minutes or 18 hours. That is not even three nines.
3. Add a second app server and a database replica. Each pair is in parallel: $1 - 0.001^2 = 0.999999$.
4. Now the chain is $0.9999 \times 0.999999 \times 0.999999 = 0.999898$, which is 99.9898 percent. That is about 54 minutes a year, just short of four nines (52.6 minutes). Three nines are easy now, and four nines are one small step away.

These are upper bounds. The formula assumes the spare takes over at once, loses no data and can carry the whole load alone. A slow or failing switch-over costs you some of the nines you just calculated.

The load balancer is now the weakest link, so it needs a spare next. Try these numbers in the demo above.

## What goes wrong: the standby that never worked
A team runs active-passive. The active database dies on a Friday night and the passive one takes over, but it crashes in minutes because nobody tested it under real load. Its disk is small and its config is a year old. The symptom is a failover that happens on paper and an outage in practice. You confirm it by checking the standby's history: when did it last serve real traffic? Fix it by running fail-over drills on purpose, or by going active-active so both sides always carry load. Also remember the parallel formula assumes independent failures. Two servers on the same power strip or sharing one bad config push fail together.

## When more redundancy is the wrong tool
Redundancy does not help against bugs that every copy shares, such as a bad deploy or a corrupt record replicated to all nodes. It also does not help a hobby project where an hour of downtime is fine. There, one box and good backups are cheaper and simpler. Spend on nines only where the cost of downtime is higher than the cost of the spare.

## Common mistake
Adding a second server and claiming the nines doubled, while the load balancer, the database or the DNS record in front of it is still a single copy.

```resources
article | System Design Primer: Availability patterns | https://github.com/donnemartin/system-design-primer#availability-patterns | Donne Martin | The fail-over, replication and nines material this lesson adapts, with tables for three and four nines.
article | Embracing Risk (Google SRE book) | https://sre.google/sre-book/embracing-risk/ | Google SRE | Explains why chasing extra reliability has a cost and why users stop noticing past a point.
article | Availability (karanpratapsingh system-design) | https://github.com/karanpratapsingh/system-design#availability | Karan Pratap Singh | A longer nines table, shown for comparison.
```

```quiz
A request passes through two services in sequence, each 99.9 percent available. What is the total? | About 99.8 percent ; About 99.9999 percent ; About 99.95 percent | 0 | In sequence the chances multiply: 0.999 times 0.999 is about 0.998.
Which change raises availability the most for a service with one database? | Buy a bigger single database server ; Add a replica that can take over ; Add more app servers in front of it | 1 | A second database copy in parallel removes the single point of failure, and the formula shows the gain.
Your chain is LB 99.99, app 99.9, DB 99.9. You add a second app server only. What is the new weakest link? | The app tier, still at 99.9 percent ; The load balancer at 99.99 percent ; The lone database at 99.9 percent | 2 | The app tier becomes 99.9999 percent, so the lone database at 99.9 percent is now the lowest.
```

```interview
Explain what a single point of failure is and how you find one. | A single point of failure is any part whose loss takes the whole service down. I find them by asking of each box in the diagram what happens if this dies. The cure is a spare copy and a rule for switching to it, called fail-over. A design with two app servers can still have one load balancer and one primary database, and those are the parts to look at next.
When would you choose active-active over active-passive, and what does each cost? | With active-passive only the active server takes traffic, and the passive one takes over the active one's IP address when heartbeats stop, so downtime depends on whether the spare is hot or cold. With active-active both servers take traffic and share the load, so a switch-over is not the risky moment and both sides always carry real load. Active-active costs more, and if the servers are public DNS must list both public IPs, or the calling code must know both when they are internal. Both patterns add hardware and complexity, and writes the dead server accepted but had not copied to its partner are lost.
A standby database took over on Friday night and crashed within minutes. What do you check? | I would check the standby's history, starting with when it last served real traffic. In the example its disk was small and its config was a year old, so it died under real load and the failover happened only on paper. The fix is to run fail-over drills on purpose, or to go active-active so both sides always carry load. I would also check that the two servers do not share a power strip or a bad config, since the parallel formula assumes independent failures.
```

```story
At 2 a.m. the only server in a small shop's data centre loses a disk. The owner has backups, but restoring takes six hours and the sale is on. A second, cheaper server running as a hot standby would have cut that to a minute. Availability is decided long before the outage, by what you built ahead of time.
```

```adapted
The System Design Primer | https://github.com/donnemartin/system-design-primer | CC BY 4.0
```

# timeouts-and-retries | Timeouts, Retries and Backoff | 2 | 12
Every call over a network can hang or fail, so each one needs a timeout and a careful retry plan. Done badly, retries turn a small problem into an outage.

## Why every remote call needs a timeout
A call to another service can take longer than expected, or never finish. While the caller waits, it holds a thread, a connection and memory. The AWS Builders' Library says a client should set a timeout on any remote call, covering both the time to connect and the time to get a response. Without it, a slow dependency slowly uses up every thread you have, and your service goes down with it.

Choosing the value is the hard part. AWS suggests starting from the downstream service's latency numbers. Pick a rate of false timeouts (healthy calls that take longer than the limit and are cut off) you can live with, such as 0.1 percent, and use the matching percentile, here p99.9 (the time that 99.9 percent of requests beat). See [latency and throughput](/sd/docs/foundations/latency-and-throughput) for percentiles. Too high and you waste resources while waiting. Too low and healthy calls time out, get retried, and add traffic. Pad the number when p99.9 sits close to the median, or when the client is far away across the internet.

## Retries
```card Retry
Problem | A call to another service fails for a moment because of a network blip, a restart or a short overload.
Solution | Send the same request again after a delay that grows with each try, with a cap on tries and a random jitter added to the wait.
Use when | The failure is transient, the call is idempotent and only one layer of the stack retries.
Avoid when | The error is permanent (a 400 or 404, not a 429), the call has side effects without an idempotency key, or the server has signalled overload and the work is optional.
```

Many failures are partial (some requests fail) or transient (they fail for a moment). Sending the same request again often works. But the AWS article calls retries selfish: the client spends more of the server's time to raise its own chance of success. When the server is overloaded, that extra load can delay recovery long after the original fault is gone.

Retries across layers multiply. If the web tier, the API tier and the service tier each make up to 3 tries, one user click can reach the bottom with $3 \times 3 \times 3 = 27$ calls. A try is any attempt, including the first, so three tries per layer means two retries. AWS's example of a five-deep stack, which counts three tries per layer, gives 243 times the load on the database. The usual advice is to retry at one place in the stack, and to let the other layers fail fast.

## Backoff and jitter
Backoff means waiting between tries, with the wait growing exponentially: 100 ms, 200 ms, 400 ms and so on, up to a cap. That alone is not enough. If 1,000 clients fail together, they all wait the same time and all come back together. The AWS Architecture Blog shows that jitter, a random delay, spreads those calls out. In its simulation of 100 contending clients, adding jitter cut the number of calls by more than half and finished sooner than plain backoff.

```python
import random, time

def call_with_retries(fn, tries=4, base=0.1, cap=5.0):
    for attempt in range(tries):
        try:
            return fn()
        except TransientError:
            if attempt == tries - 1:
                raise
            time.sleep(random.uniform(0, min(cap, base * 2 ** attempt)))
```

This is "full jitter": sleep a random time between zero and the capped exponential value.

The upper bound of the wait as failures pile up, with base 0.1 s and cap 5 s. The code above allows 4 tries, so it sleeps only after failures 1 to 3. Full jitter picks a random time between 0 and the bound.

| Failure number | Upper bound of the wait |
| --- | --- |
| 1 | 0.1 s |
| 2 | 0.2 s |
| 3 | 0.4 s |
| 4 | 0.8 s |
| 5 | 1.6 s |
| 6 | 3.2 s |
| 7 and later | 5 s (the cap) |

```mermaid With jitter, two clients that failed together retry at different moments
sequenceDiagram
  participant A as Client A
  participant B as Client B
  participant S as Service
  A->>S: try 1 at 0 s
  B->>S: try 1 at 0 s
  S-->>A: error
  S-->>B: error
  Note over A,B: A picks 0.03 s, B picks 0.08 s
  A->>S: retry at 0.03 s
  S-->>A: ok
  B->>S: retry at 0.08 s
  S-->>B: ok
```

## Budgets and idempotency
A retry budget caps retries as a share of traffic, for example 10 percent, using a token bucket (see [rate limiting](/sd/docs/reliability/rate-limiting)). While tokens last, calls retry. When they run out, retries drop to a low fixed rate or stop. AWS says it added this kind of local limit to its SDK in 2016.

Retrying a call with side effects is only safe if it is idempotent, meaning doing it twice has the same effect as once. A timeout does not tell you whether the work happened. Payment APIs fix this with an idempotency key: the client sends a unique id, and the server returns the stored result for a repeated id. See [delivery guarantees](/sd/docs/async/delivery-guarantees).

## A worked example: 27 calls from one click
Invented numbers. A database can handle 1,000 queries per second and normally gets 400 from other traffic. A slow disk makes it reject half its queries.

1. Each of 3 layers tries up to 3 times, so one failing click causes up to 27 queries.
2. Under the fault, many clicks fail all the way down. If 100 clicks per second hit the failing path, the failing path adds up to 2,700 queries per second on top of the 400 normal ones, about 3,100 against a limit of 1,000.
3. That is far above its limit, so more queries fail and more retries happen.
4. With retries only in the top layer, the same 100 clicks add at most 300, so the database sees about 700, under its limit, and it can recover.
5. The top layer is not free: a retry there repeats work the lower layers already did. Pick one layer, and make the others fail fast.

```mermaid Calls reaching the bottom service from one failing request when every layer tries 3 times
xychart-beta
  x-axis "layers that retry" [1, 2, 3, 4, 5]
  y-axis "calls at the bottom" 0 --> 260
  bar [3, 9, 27, 81, 243]
```

## What goes wrong: the retry storm
A dependency has a 30 second blip. Every client waits 1 second, then 2, then 4 between tries, so the spikes land 1, 3, 7 and 15 seconds after the first failure (the waits add up). The dependency recovers, but is hit by thousands of clients in the same instant, falls over again, and repeats. The symptom is request spikes at regular intervals, visible on a per-second graph. Confirm it by looking at call counts per second to the dependency: spikes at those times (always one less than a power of two) point to clients retrying in lockstep. Fix it with jitter, one retry layer and a budget. The [Retry Storm antipattern](/sd/docs/antipatterns/retry-storm-and-no-caching) lesson shows the same collapse in code, with the measurements that expose it.

```mermaid Without jitter, every client retries at the same instant and the recovering service is hit again
sequenceDiagram
  participant A as Client A
  participant B as Client B
  participant S as Service
  A->>S: try 1 at 0 s
  B->>S: try 1 at 0 s
  S-->>A: error
  S-->>B: error
  Note over A,B: both wait exactly 1 s
  A->>S: retry at 1 s
  B->>S: retry at 1 s
  Note over S: spike hits a service that was just recovering
```

## When retries are the wrong tool
Do not retry errors that mean the request itself is wrong, such as 400 or 404, because the same request will fail the same way. A 429 means slow down, so retry only after the wait the server asks for. Do not retry non-idempotent calls without an idempotency key. Do not retry when the server says it is overloaded and the work is optional. For failures that last minutes, a [circuit breaker](/sd/docs/reliability/circuit-breakers) or a queue is better.

## Common mistake
Adding retries to every layer of the stack and a fixed sleep, without jitter, a cap or a budget.

```resources
article | Timeouts, retries, and backoff with jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | Amazon Builders' Library | Covers timeouts picked from p99.9, retry multiplication across layers, token-bucket retry limits and idempotency.
article | Exponential Backoff And Jitter | https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ | AWS Architecture Blog | Simulates full, equal and decorrelated jitter and shows jitter cuts client work sharply.
article | Retry Strategies for System Failures | https://bytebytego.com/guides/how-do-we-retry-on-failures | ByteByteGo | A short picture guide to linear and exponential backoff, with and without jitter.
```

```quiz
Three layers each try a call up to 3 times. How many calls can the bottom service see per user request? | 9 calls ; 27 calls ; 243 calls | 1 | Retries multiply across layers: 3 times 3 times 3 is 27.
1,000 clients fail at once and all retry after exactly 2 s, then 4 s. What goes wrong? | The waits grow too slowly ; They all hit the service at the same moments again ; The timeout fires too early | 1 | With identical waits the clients stay in lockstep, so every retry wave lands together. Jitter breaks that up.
A payment call timed out. Which makes a retry safe? | An idempotency key on the request ; A longer timeout on the next try ; Retrying right away without any delay | 0 | The key lets the server spot a repeat and not charge twice.
```

```interview
Explain how you choose a timeout value for a remote call. | I start from the downstream service's latency numbers. I pick a rate of false timeouts I can live with, such as 0.1 percent, and use the matching percentile, here p99.9, which is the time that 99.9 percent of requests beat. I pad the value when p99.9 sits close to the median, or when the client is far away across the internet. Too low and healthy calls are cut off and retried, which adds traffic, while too high wastes resources while waiting.
When is a retry the wrong thing to do? | I do not retry an error that means the request itself is wrong, such as a 400 or a 404, because the same request will fail the same way. A 429 means slow down, so I retry only after the wait the server asks for. I do not retry a call with side effects without an idempotency key, and I do not retry when the server says it is overloaded and the work is optional. For failures that last minutes, a circuit breaker or a queue fits better.
After a dependency blip, request spikes keep landing on it at regular intervals. What do you check? | I would look at call counts per second to the dependency and check how the clients space their retries. In the lesson the clients waited 1, 2 and 4 seconds between tries, so the spikes landed 1, 3, 7 and 15 seconds after the first failure, always one less than a power of two. That points to clients retrying in lockstep, so the dependency recovers and is knocked over again in the same instant. The fix is jitter, one retry layer and a budget.
```

```story
A checkout service has a bad minute, and every client retries on the same schedule. The database comes back up, then gets hit by ten times its normal traffic at once and dies again. The outage that should have lasted one minute lasts forty. A random delay and a retry limit are tiny changes that stop this loop.
```

# rate-limiting | Rate Limiting | 2 | 12
A rate limiter caps how many requests a client can make in a time window. It protects a service from abuse, from one noisy customer and from surprise cost.

## Why limit
Stripe's engineering post lists the cases. One user causes a traffic spike and you must stay up for everyone else. A script has a bug and floods you by accident. Someone attacks on purpose. Low-priority traffic should not crowd out critical traffic. Limits work when clients can spread their requests out, and Stripe says clients almost always can. Separately, limits cap cost, since autoscaling a service to absorb abuse turns into a bill. The [Throttling pattern](/sd/docs/cloud-architecture/bulkhead-throttling-health) applies the same idea from the server side, deciding what to slow or refuse when the service itself runs short of capacity.

## The algorithms
```card Rate Limiting
Problem | One client, a buggy script or an attacker can use so much capacity that everyone else is slowed or locked out.
Solution | Count requests per client in a time window or with a token bucket, and reject extra requests with HTTP 429 and a Retry-After header.
Use when | Clients can spread their requests out, and you need to protect shared capacity or cost.
Avoid when | The whole system is overloaded (shed load instead), traffic cannot be spread out, or the attack comes from many sources that each stay under the limit.
```

Five common designs, with different trade-offs. Names vary between sources.

| Algorithm | How it works | Strength | Weakness |
| --- | --- | --- | --- |
| Token bucket | A bucket holds up to N tokens and refills at a steady rate. Each request takes one. | Allows bursts, tiny state | Two knobs to tune |
| Leaky bucket | Requests fill a bucket that drains at a fixed rate. A full bucket rejects or delays new ones. | Smooth, steady output | Bursts wait or drop; queue memory |
| Fixed window | Count requests per clock window, such as per minute. | Simplest, cheap | Double traffic at window edges |
| Sliding window log | Store a timestamp per request and count those in the last window. | Exact | Memory grows with traffic |
| Sliding window counter | Weigh the previous window's count plus the current one. | Cheap and smooth | Approximate |

Stripe uses a token bucket for its rate limiters, backed by Redis, with one bucket per user. Each request takes a token, tokens drip back in, and an empty bucket means rejection. The demo above lets you step through one.

```mermaid A token bucket refills lazily, then takes one token per allowed request
flowchart TD
  R[Request arrives] --> T[Add tokens earned since last request]
  T --> C{Token left?}
  C -->|yes| A[Take one token and allow]
  C -->|no| X[Reject with 429]
  class A good
  class X bad
```

```python
import time

class TokenBucket:
    def __init__(self, capacity, refill_per_sec):
        self.capacity, self.rate = capacity, refill_per_sec
        self.tokens, self.last = capacity, time.monotonic()

    def allow(self):
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False
```

The bucket refills lazily, when a request arrives, so no timer is needed.

## Sharing the count and what to return
With many servers, each server counting alone lets a client exceed the global limit. So the counter lives in a shared store such as Redis. The trap is a race: two servers read "1 token left" at the same moment, both allow, and both write 0. Make the check and the decrement one atomic step, for example a single Redis script or an atomic increment.

```mermaid Without an atomic step two servers both spend the last token
sequenceDiagram
  participant S1 as Server 1
  participant S2 as Server 2
  participant R as Redis
  S1->>R: read tokens
  S2->>R: read tokens
  R-->>S1: 1 left
  R-->>S2: 1 left
  S1->>R: write 0, allow
  S2->>R: write 0, allow
  Note over S1,S2: 2 requests passed, 1 token existed
```

Putting the limiter in the [gateway](/sd/docs/scaling/reverse-proxies-and-gateways) means the work happens once, before your code runs.

When you reject, send HTTP 429 (Too Many Requests) with a Retry-After header that says how many seconds to wait. Stripe's post also discusses 503 for load shedding. The message should say what to do next. Stripe also advises failing open: if the limiter or Redis breaks, let traffic through.

## A worked example: bucket of 5, refill 2 per second
Invented numbers. Capacity 5 tokens, refill 2 tokens per second, bucket starts full.

1. At 0 s, a burst of 6 requests arrives. The first 5 pass and the bucket is empty. The sixth gets a 429.
2. At 1 s, 2 tokens have returned. If three requests arrive then, two pass and the third gets a 429.
3. After 10 quiet seconds, the bucket refills to 5 (the cap), not 20.
4. Over any long period the client averages 2 requests per second, with bursts of up to 5.

Compare a fixed window of 100 per minute. A client sends 100 requests at 0:59 and 100 more at 1:00. Both windows allow it, yet the server saw 200 in two seconds. For a sliding window counter, Cloudflare's example with a limit of 50 per minute: 42 requests last minute, 18 so far this minute, 15 seconds in. The estimate is the previous minute's count, scaled by how much of that minute still overlaps the last 60 seconds, plus this minute's count so far. 15 seconds in, 45 of the previous 60 seconds still overlap, so the weight is 45/60 = 0.75. The estimate is $42 \times 0.75 + 18 = 49.5$. At 30 seconds in, the weight would be 0.5 and the estimate $42 \times 0.5 + 18 = 39$. One more request in the next second pushes the estimate to about 50 and the limiter starts rejecting.

The same two bursts through a fixed window and a token bucket, both set to 100 per minute (the bucket holds 100, starts full at 0:59 and refills about 1.67 per second).

| Time | Requests sent | Pass a fixed window | Pass a token bucket |
| --- | --- | --- | --- |
| 0:59 | 100 | 100 | 100 |
| 1:00 | 100 | 100, a new window just opened | 1, about 1.67 tokens came back |
| Total passed | 200 | 200 | 101 |

## What goes wrong: the limiter takes the API down
A new limiter reads counters from Redis on every request. Redis slows down and each API call now waits on it, so the limiter becomes the outage. Another case: a bug sets limits too low and rejects paying customers. Symptoms are a spike in 429s or latency matching Redis latency. Stripe's advice maps to the fixes: catch errors so the limiter fails open, and give the Redis call a short timeout (a few milliseconds) so slowness counts as an error too. Keep a kill switch, a flag that turns the limiter off without a deploy, track how often each limiter triggers, and dark launch it first so you can see what it would block.

## When rate limiting is the wrong tool
A limiter treats each client by its own rate, so it cannot see overall health. If the whole system is overloaded, you need [load shedding](/sd/docs/reliability/circuit-breakers) that looks at server state. A per-client limiter does little for traffic that cannot be spread out, such as a flash sale where every customer arrives at once. A token bucket with a larger capacity absorbs a short burst, but a sustained surge needs more capacity or a queue. A per-client limit also does not stop a large distributed attack where each source stays under the limit, so you add a limit on total load for the endpoint.

## Practice the follow-ups
Interviewers rarely stop at the first design. The [follow-up questions for this design](/sd/docs/interview-kit/design-follow-ups#rate-limiting) test scale, failure and trade-offs, each with a short model answer. Try them out loud before you read the answers.

## Common mistake
Limiting by IP address only, which blocks a whole office behind one shared address while a bot with thousands of addresses sails through. Key the limit on who is calling (an API key or user id) when you know it, and fall back to the IP address only for anonymous traffic.

```resources
article | Scaling your API with rate limiters | https://stripe.com/blog/rate-limiters | Stripe | Four limiter types, token bucket on Redis, and the rollout advice: fail open, kill switch, dark launch.
article | How we built rate limiting capable of scaling to millions of domains | https://blog.cloudflare.com/counting-things-a-lot-of-different-things/ | Cloudflare | Explains the sliding window counter with a worked estimate and an accuracy test on 400 million requests.
article | Rate Limiting (karanpratapsingh system-design) | https://github.com/karanpratapsingh/system-design#rate-limiting | Karan Pratap Singh | Compares the five algorithms and distributed problems, for a second view.
```

```quiz
A token bucket holds 5 tokens and refills 2 per second. It is full and 6 requests arrive at once. How many pass? | All six of them ; Two of them ; Five of them | 2 | The bucket holds 5 tokens, so five requests take one each and the sixth is rejected.
Which algorithm lets a client send double the limit around a window boundary? | Fixed window ; Token bucket ; Sliding window log | 0 | A fixed window resets its count at the edge, so full use at the end plus full use at the start doubles it.
A limiter runs `if get(key) < 100: set(key, get(key) + 1); allow`. Two servers run it at once when the count is 99. What can happen? | Redis rejects the second write ; Both allow, and the count ends at 100 instead of 101 ; Both reject the request | 1 | Both read 99 before either writes, so both pass the check and both write 100. Two requests got through for one slot. An atomic increment closes that gap.
```

```interview
Explain how a token bucket works. | A bucket holds up to a set number of tokens and refills at a steady rate, and each request takes one token. An empty bucket means rejection, here with HTTP 429 and a Retry-After header. It allows bursts up to the bucket size while the long-run average stays at the refill rate, which is why a capacity of 5 and a refill of 2 per second gives bursts of 5 and an average of 2. Stripe runs one bucket per user, backed by Redis.
When is a per-client rate limiter the wrong tool, and what do you use instead? | A limiter treats each client by its own rate, so it cannot see overall health, and when the whole system is overloaded I need load shedding that looks at server state. A per-client limit also does little for traffic that cannot be spread out, such as a flash sale where every customer arrives at once. It does not stop a large distributed attack where each source stays under the limit, so I add a limit on total load for the endpoint. A token bucket with a larger capacity absorbs a short burst, but a sustained surge needs more capacity or a queue.
The rate limiter itself started taking the API down. What do you check? | I would look at the limiter's dependency first, for example API latency that matches Redis latency. If the limiter reads counters on every request, Redis slowing down makes every call wait on it, so the limiter becomes the outage. I would confirm it from a spike in 429s or from the latency graphs. The fixes are to catch errors so the limiter fails open, give the Redis call a timeout of a few milliseconds, keep a kill switch and dark launch the limiter first.
```

```story
A customer's script has a bug and loops, sending 5,000 requests per second to a public API. Without a limit, it eats the capacity that every other customer shares, and the autoscaler quietly triples the cloud bill. With a limit of 100 per second the script gets a polite 429 and the bug is found in an hour.
```

# circuit-breakers | Circuit Breakers and Load Shedding | 3 | 12
When a dependency gets slow, callers pile up waiting and the failure spreads. Circuit breakers, bulkheads and load shedding stop that spread by failing fast.

## How a failure spreads
Google's SRE book defines a cascading failure as one that grows over time through positive feedback. One replica fails from overload, so the others take more load and fail too, like dominoes. Slow calls are a common trigger. A caller waiting on a slow dependency holds a thread for the whole wait. By Little's law (threads in use equals request rate times time per request), 100 requests per second at 50 ms uses 5 threads. If the dependency hangs and calls wait 2 seconds, the same traffic needs 200 threads. The pool runs out, and the caller cannot serve even the requests that do not need that dependency.

The AWS Builders' Library adds the key idea: when latency passes the client timeout, a latency problem becomes an availability problem. It separates throughput (all requests arriving) from goodput (the part answered on time and usable). An overloaded server keeps working on requests whose clients already gave up. That wasted work, plus client retries, feeds the overload.

## The circuit breaker
```card Circuit Breaker
Problem | A dependency that is slow or down makes every caller wait, so threads pile up and the failure spreads to healthy features.
Solution | Wrap the call in a breaker that counts failures. After a threshold it opens and fails calls at once, then lets one trial call through after a wait.
Use when | A remote call can fail on its own, and you have a fallback such as a default value or a clear error.
Avoid when | The call is in-process, or it is a primary database with no fallback. A breaker still frees threads there, but users get an error either way, so a timeout and a bulkhead often give most of the benefit with less to tune.
```

Martin Fowler describes the pattern, popularised by Michael Nygard's book Release It. You wrap the remote call in a breaker object that watches for failures. It has three states.

1. Closed: calls pass through. Failures are counted. Normal state.
2. Open: after the failure count hits a threshold, the breaker trips. Calls fail at once, without touching the dependency. This saves the caller's threads and gives the dependency room to recover.
3. Half-open: after a wait, the breaker allows a trial call. If it works, the breaker closes. If it fails, it opens again and the wait restarts.

```mermaid The breaker moves between three states, and only a trial call can close it
stateDiagram-v2
  [*] --> Closed
  Closed --> Open: failures pass threshold
  Open --> HalfOpen: wait time over
  HalfOpen --> Closed: trial call works
  HalfOpen --> Open: trial call fails
  class Open bad
  class Closed good
```

Fowler notes that not every error should trip it, since some are normal business failures. Real breakers often trip on an error rate such as 50 percent rather than a raw count. Fowler says every change in breaker state should be logged, and a trip should raise an alert. A different AWS Builders' Library article, on timeouts and retries, warns that breakers add modal behaviour (they act differently in each state) that is hard to test and can slow recovery, and prefers limiting retries locally with a token bucket.

## Bulkheads, shedding and degrading
A bulkhead splits resources so one failure cannot drain them all, like the sealed sections of a ship. Give each dependency its own thread pool or connection limit. If the payments pool of 20 threads is full, the other 80 threads still serve search.

```mermaid Each dependency gets its own pool, so a hung payments service cannot take the search threads
flowchart LR
  W[Web service] --> P1[Payments pool 20]
  W --> P2[Search pool 80]
  P1 --> PAY[Payments service]
  P2 --> SRCH[Search service]
  class PAY bad
  class P1 warn
```

The [Bulkhead pattern](/sd/docs/cloud-architecture/bulkhead-throttling-health) applies the same idea to tenants and whole instance groups, and that lesson also covers throttling and health probes.

Load shedding means a server rejects excess requests early and cheaply, so it can answer the rest in time. AWS says the goal is low latency for accepted requests, keeping goodput high while only the excess fails. Stripe describes shedders that reserve a share of the fleet for critical requests and drop test traffic first. It adds that shedding must start and stop gradually, or the system flaps between "fine" and "awful".

Graceful degradation does less work per request. Google's chapter gives the example of a search that looks at a cached subset of data when overloaded. Keep that code simple and test it, since a path you never use is often broken.

## A worked example: pool exhaustion
Invented numbers. A web service has 100 worker threads and receives 100 requests per second. Each calls a recommendations service.

1. Healthy: the call takes 50 ms. Threads busy are $100 \times 0.05 = 5$.
2. The recommendations service hangs. The call timeout is 2 s, so threads busy would be $100 \times 2 = 200$. Only 100 exist.
3. After about one second all threads are stuck, and the whole site returns errors, including pages that never use recommendations.
4. With a breaker (opens after 5 failures) and a bulkhead of 10 threads for that call, at most 10 threads are ever stuck. After the breaker opens, calls fail in microseconds and the page shows a default list.

```mermaid Threads busy equal 100 requests per second times the seconds each call waits, so a 2 second hang needs twice the 100 thread pool
xychart-beta
  x-axis [50 ms, 200 ms, 500 ms, 1 s, 2 s]
  y-axis "threads busy" 0 --> 210
  bar "Threads busy" [5, 20, 50, 100, 200]
  line "Pool size" [100, 100, 100, 100, 100]
```

## What goes wrong: the breaker that flaps
A breaker is set with a 1 second open period. The dependency needs 30 seconds to recover, so each half-open trial fails and the breaker reopens. Each trial is a real user request, so that user gets an error, and real users keep hitting errors. Or the threshold is so sensitive that two slow calls trip it for everyone. Symptoms are error rates that rise and fall in a regular rhythm. Confirm it by graphing breaker state changes next to dependency latency. Tune the thresholds, wait longer before each trial, or use a backoff so the wait grows after each failed trial.

## When a breaker is the wrong tool
Breakers guard remote calls that can fail independently. Skip them for in-process code and for calls where failing fast only turns a slow error into a quick error, such as a primary database with no fallback. In those cases, rate limits, [back pressure](/sd/docs/async/back-pressure) and queues may fit better. Shedding also needs load tests: AWS says that if you have not tested far past the break point, assume it will fail in the worst way.

## Common mistake
Adding a breaker with no fallback and no alert, so the dependency is cut off silently and nobody notices for days.

```resources
article | Using load shedding to avoid overload | https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/ | Amazon Builders' Library | Explains goodput versus throughput, wasted work and how shedding keeps accepted requests fast.
article | Addressing Cascading Failures (Google SRE book) | https://sre.google/sre-book/addressing-cascading-failures/ | Google SRE | Describes how overload, retries and slow starts spiral and lists load shedding and degradation as defences.
article | Timeouts, retries, and backoff with jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | Amazon Builders' Library | Warns that circuit breakers add modal behaviour that is hard to test and prefers local retry limits.
article | CircuitBreaker | https://martinfowler.com/bliki/CircuitBreaker.html | Martin Fowler | A short walk through closed, open and half-open states with working code.
article | Scaling your API with rate limiters | https://stripe.com/blog/rate-limiters | Stripe | Shows fleet and worker load shedders that protect critical traffic first.
```

```quiz
A circuit breaker has tripped and its wait time is over. What does it do next? | Lets one trial call decide ; Closes at once and sends all traffic ; Stays open until someone resets it | 0 | Half-open lets a trial call through, closing on success and reopening on failure.
Why does a hung dependency exhaust a thread pool so fast? | Threads are lost whenever calls fail quickly ; Busy threads equal rate times wait ; The pool shrinks when a dependency is slow | 1 | Each request holds a thread for its whole wait, so a longer wait multiplies the threads in use even though the request rate has not changed.
What is the point of a bulkhead? | Retrying a failed call on a second pool ; Rejecting requests from one noisy client ; Capping the threads one dependency can use | 2 | Separate limits per dependency confine the damage to one pool.
```

```interview
Explain how a cascading failure spreads. | Google's SRE book calls it a failure that grows over time through positive feedback. One replica fails from overload, so the others take more load and fail too, like dominoes, and slow calls are a common trigger. A caller waiting on a slow dependency holds a thread for the whole wait, so the pool runs out. Then the caller cannot serve even the requests that do not need that dependency.
When would you skip a breaker in favour of a timeout and a bulkhead? | I would skip it for in-process code and for a primary database with no fallback, because failing fast only turns a slow error into a quick one. A timeout and a bulkhead often give most of the benefit with less to tune. AWS also warns that breakers act differently in each state, which is hard to test and can slow recovery, and prefers a local limit on retries. Where the whole server is overloaded, load shedding and back pressure fit better.
Error rates rise and fall in a regular rhythm, and each trial request returns an error. What do you check? | I would graph breaker state changes next to dependency latency. A breaker with a 1 second open period against a dependency that needs 30 seconds to recover will send each half-open trial into a dependency that is still broken, and each trial is a real user request. The symptom is error rates that rise and fall in a regular rhythm. I would tune the thresholds, wait longer before each trial, or add a backoff so the wait grows after each failed trial.
```

```story
An online store's recommendation box starts timing out at 2 seconds. Within a minute every page hangs, even the checkout, because all the worker threads are waiting on the box. A breaker that shows a default list instead would have kept the store selling while recommendations were fixed.
```

# observability | Logs, Metrics, Traces and SLOs | 2 | 12
Observability lets you ask why a system is misbehaving from the data it emits. Logs, metrics and traces each answer a different question, and SLOs turn that data into a goal you can alert on.

## The three signals
A log is a record of one event, such as "payment failed for order 812 with a timeout". Logs hold the detail and are usually the largest signal by volume. Write them as structured data, such as JSON, so you can search by field. A metric is a number measured over time, such as requests per second or the 99th percentile latency. Metrics are cheap to store and good for graphs and alerts, but they show that something is wrong, not which request. A trace follows one request through many services. Each step is a span with a start time, an end time and a link to its parent span.

Each answers a question. Metrics ask "is something wrong?". Traces ask "where in the path is the time going?". Logs ask "what exactly happened in this step?". You usually move from a metric alert, to a trace, to the logs of the slow span.

The three signals compared.

| Signal | Question | Strength | Weakness |
| --- | --- | --- | --- |
| Metric | Is something wrong? | Cheap to store, good for graphs and alerts | Shows that something is wrong, not which request |
| Trace | Where is the time going? | Follows one request across services | Needs the trace ID passed along on every call |
| Log | What exactly happened in this step? | Holds the detail | Usually the largest signal by volume |

```mermaid An incident usually walks from the metric to the trace to the log line
flowchart TD
  M[Metric alert] --> T[Trace of a slow request]
  T --> S[Slow span]
  S --> L[Logs for that span]
```

## Golden signals
Google's SRE book gives four signals to measure for any user-facing service. Latency is how long requests take, and the book says to track failed requests separately, since a quick error looks good on an average. Traffic is demand, such as requests per second. Errors is the rate of failing requests, including wrong content and responses that break a promise like one-second replies. Saturation is how full the service is, focused on its tightest resource, and many systems slow down before they reach 100 percent.

The book also warns against watching only the average. With an average of 100 ms at 1,000 requests per second, 1 percent of requests may still take 5 seconds. Track percentiles or histograms ([latency and throughput](/sd/docs/foundations/latency-and-throughput)).

## SLIs, SLOs and error budgets
A service level indicator (SLI) is a measurement of how the service is doing, such as the share of requests that succeed in under 300 ms. A service level objective (SLO) is the target for it, such as 99.9 percent over 30 days. The gap is the error budget: the amount of failure you are allowed. While budget remains, you ship features. When it is spent, you slow down and fix reliability.

$$ \text{error budget} = (1 - \text{SLO}) \times \text{period} $$

For 99.9 percent over 30 days: $0.001 \times 43{,}200 \text{ minutes} = 43.2$ minutes, about 43. That is 43.2 minutes if the service is completely down, or the same share of failed requests if it is only partly failing.

## Alerting and tracing across services
The SRE book says to page a human only for something that matters, since noisy pages train people to ignore them. Alert on symptoms users feel, such as high error rate or slow responses, and use causes like CPU as dashboards for diagnosis.

For tracing, a request gets a trace ID at the edge. Every service passes it along in a header and puts it on each span and log line. The OpenTelemetry docs show that all spans in a trace share one trace_id, and a span with no parent is the root. Searching logs by trace ID gives the whole story of one request.

```mermaid One trace ID travels with the request, so the slow span can be found afterwards
sequenceDiagram
  participant U as User
  participant W as Web
  participant O as Orders
  participant P as Payments
  U->>W: checkout, trace abc123
  W->>O: create order, trace abc123
  O->>P: charge card, trace abc123
  P-->>O: timeout after 7 s
  O-->>W: error
  Note over W,P: every span and log line carries abc123
```

The [monitoring types and burn-rate alerts](/sd/docs/reliability/monitoring-and-alerts) lesson shows how to turn an SLO into pages that fire fast on real outages and stay quiet on blips.

## A worked example: spending the budget
Invented numbers. SLO: 99.9 percent of requests succeed over 30 days. Traffic is steady at 1,000 requests per minute, so 43.2 million requests a month.

1. Budget: 0.1 percent of 43.2 million is 43,200 failed requests.
2. A bad deploy fails 20 percent of requests for 15 minutes. That is $1{,}000 \times 0.20 \times 15 = 3{,}000$ failures.
3. That used about 7 percent of the monthly budget.
4. If instead 10 percent of requests fail steadily, that is 100 times the allowed rate of 0.1 percent. The whole month's budget is used up 100 times faster than planned, so it is gone in 720 / 100 = 7.2 hours. That is worth a page.

```mermaid How long a 99.9 percent monthly error budget lasts at a steady failure rate (30 day window of 720 hours)
xychart-beta
  x-axis [0.5 percent fail, 1 percent fail, 5 percent fail, 10 percent fail]
  y-axis "hours until the budget is gone" 0 --> 150
  bar [144, 72, 14.4, 7.2]
```

## What goes wrong: the dashboard that says all is well
The graph shows average latency of 120 ms and green status, while users complain. Behind it, 2 percent of requests take 2 seconds, from one slow database shard, and the other 98 percent take about 80 ms. The average is 0.02 x 2,000 + 0.98 x 80, about 118 ms, so it looks fine, but p99 is 2 seconds. The average hides them. You confirm it with a latency histogram split by shard, and by pulling a slow trace to see the wait. Fix it by alerting on p99 and on the SLO, not on the mean, and by adding the trace ID to error logs so complaints can be matched to requests.

## When heavy observability is the wrong tool
A small internal tool does not need distributed tracing and a 99.95 percent SLO. A few logs and an uptime check are enough, and every extra signal costs money and attention. Beware also of putting a user ID on a metric. A metric is stored once for every different value of its tags (such as endpoint or user ID), so a million users means a million stored time series. Tag by things with a handful of values, such as endpoint or region, and put user IDs in logs instead. Add tracing when you have several services and cannot tell where requests slow down.

## Common mistake
Alerting on every cause, such as high CPU or one failed health check, instead of on what users feel, until the on-call person ignores pages.

```resources
article | Monitoring Distributed Systems (Google SRE book) | https://sre.google/sre-book/monitoring-distributed-systems/ | Google SRE | Defines the four golden signals, symptoms versus causes, and why to watch the tail and not the mean.
article | Embracing Risk (Google SRE book) | https://sre.google/sre-book/embracing-risk/ | Google SRE | Introduces error budgets as a way to balance reliability against shipping speed.
docs | OpenTelemetry Traces | https://opentelemetry.io/docs/concepts/signals/traces/ | OpenTelemetry | Shows spans, trace IDs and parent IDs with JSON examples.
article | Logging, Tracing and Metrics | https://bytebytego.com/guides/logging-tracing-metrics | ByteByteGo | A short picture guide to the three pillars and typical tools.
```

```quiz
A 99.9 percent monthly SLO over 30 days allows about how much downtime? | 4.3 minutes ; 43 minutes ; 7.2 hours | 1 | 0.1 percent of 43,200 minutes is 43.2 minutes.
Average latency is 100 ms, but 1 request in 100 takes 5 seconds. Which alert would catch it? | Average latency over 200 ms ; CPU over 80 percent on each server ; p99 latency over 1 second | 2 | One percent of requests may take seconds while the average looks fine.
Failures run at 10 percent against an SLO that allows 0.1 percent. How fast is the budget burning? | At 100 times the allowed rate ; At about 10 times the allowed rate ; At about the same as the allowed rate | 0 | 10 divided by 0.1 is 100, so a 30 day window of 720 hours is used up in about 7 hours.
```

```interview
Explain what a metric, a trace and a log each answer. | A metric is a number measured over time, cheap to store and good for graphs and alerts, but it shows that something is wrong, not which request. A trace follows one request through many services, and each step is a span with a start time, an end time and a link to its parent. A log is the record of one event and holds the detail, and it is usually the largest signal by volume. The usual path is from a metric alert, to a trace, to the logs of the slow span.
When is heavy observability the wrong spend, and what would you do instead? | A small internal tool does not need distributed tracing and a 99.95 percent SLO, since a few logs and an uptime check are enough and every extra signal costs money and attention. I would also avoid putting a user ID on a metric, because a metric is stored once for every value of its tags, so a million users means a million stored time series. I would tag by things with a handful of values, such as endpoint or region, and put user IDs in logs. I add tracing when there are several services and I cannot tell where requests slow down.
Support can name one slow order, but you cannot find it in the logs. What do you check? | I would check that a trace ID is created at the edge and passed along in a header to every service, on each span and log line. Searching logs by trace ID gives the whole story of one request, so I can find the slow span instead of searching each service by hand. In the example, one span spent seven seconds on one database shard. All spans in a trace share one trace_id, and a span with no parent is the root.
```

```story
Support says checkout is slow for some people, yet every graph is green. An engineer finds one slow order, copies its trace ID, and sees a single span spending seven seconds on one database shard. Without that ID tying the request together across the services, finding it would have meant searching each service's logs by hand.
```

# monitoring-and-alerts | Monitoring Types, Instrumentation and Alerts | 2 | 12
Monitoring means collecting the right data for each question: is it up, is it fast, is it safe, who uses it. This lesson sorts monitoring into five types, then covers what to build into your code and how to turn the data into alerts people trust.

## Five kinds of monitoring
The [observability lesson](/sd/docs/reliability/observability) explains the raw signals. This lesson asks what you point them at. The Azure Architecture Center's monitoring guide splits the job by purpose, and each purpose needs different data and a different reaction. This lesson uses five of its types.

| Type | Question it answers | Typical data | Typical reaction |
| --- | --- | --- | --- |
| Health Monitoring | Is it working right now? | Health endpoints, synthetic users, exceptions | Alert within seconds |
| Availability Monitoring | How much of the time was it working? | Probe results, timeouts, failed connections | Uptime statistics, failover review |
| Performance Monitoring | Is it slowing down before it breaks? | Latency percentiles, queue length, CPU, memory | Scale up, tune, throttle |
| Security Monitoring | Is someone attacking or misusing it? | Sign-in attempts, access to forbidden resources | Block, investigate |
| Usage Monitoring | How do customers use it? | Requests per feature, per user | Capacity planning, billing, quotas |

## Health Monitoring and Availability Monitoring
Health Monitoring answers "is the system running?" quickly. For how to design the probe itself, see the Health Endpoint Monitoring pattern in [Bulkhead, Throttling and Health Endpoint Monitoring](/sd/docs/cloud-architecture/bulkhead-throttling-health). The sources are health endpoints that the application exposes, and synthetic users: scripts that log in, add to cart and check out, and record each step's result. A synthetic user finds a broken checkout at 3 a.m. when no real customer is trying it.

Availability Monitoring is the same raw data viewed over time. A scheduler pings each health endpoint and records success or failure with a timestamp, and the totals become uptime statistics using the formula from the [availability lesson](/sd/docs/reliability/availability-and-redundancy). Write down what counts as downtime, for example "a minute is down if every request in it failed". A feature is only as available as its parts, so track the order database and the payment service separately and combine them.

## Performance Monitoring
Performance often degrades before a component fails, so this is where you catch trouble early. A number is only good or bad against a baseline, so record the system under typical or test load.

Watch two levels. High-level numbers describe user experience: response time per request type, concurrent users and error rate. Low-level numbers describe the machines: memory, threads, CPU, disk and network I/O, and queue length. Plot one against the other: latency that climbs with concurrent users marks a capacity limit. Summarize with percentiles such as p95 and p99 ([latency and throughput](/sd/docs/foundations/latency-and-throughput)), and reduce the detail if monitoring itself slows the system.

## Security Monitoring
Record every sign-in attempt with its result, and what each user did. Then alert on patterns: one account failing to sign in many times in a short window (possible password guessing), one account repeatedly asking for resources it may not touch, or a wave of unauthenticated requests (possibly a denial-of-service attack).

Many organizations pool security data into a security information and event management (SIEM) system. Keep an untouched, timestamped copy in a protected store for investigators, apart from debug logs. See [security basics](/sd/docs/reliability/security-basics) for what to defend.

## Usage Monitoring
Usage Monitoring tracks how customers use features. It shows which parts are hot, which nobody touches, and how much work each customer causes, which feeds capacity planning. In multi-tenant systems (many customers sharing one deployment) it supports billing and quotas and finds noisy neighbors.

## Instrumentation
Instrumentation is the code you add so the system reports on itself, so you can diagnose problems without logging in to a production server. Key habits:

1. Give every request a unique activity ID at the edge and pass it to every service, so records from different machines can be joined.
2. Write timestamps in UTC, and do not rely on them alone to order events across machines, since clocks drift ([clocks and ordering](/sd/docs/distributed/clocks-and-ordering)).
3. Use a fixed schema for log lines, readable by people and parsers.
4. Split logs by purpose, and keep data with different security needs in separate logs.
5. Sample metrics at a sensible rate: too often loads the system, too rarely misses the fault.

OpenTelemetry describes two ways. Code-based instrumentation uses its APIs and SDKs inside your code, such as timers around database calls. Zero-code instrumentation attaches to libraries and the runtime without changing the application.

## Visualization and Alerts
Dashboards layer the data: a top screen with one tile per subsystem, and drill-down screens for details. An alert is a notification that a person must act, sent to an on-call group with a severity, or a trigger for machines such as autoscaling. The observability lesson covers why to alert on symptoms and not causes. What it leaves out is how to alert on an SLO without paging for every blip.

The burn rate is the observed error rate divided by the error rate the SLO allows. A burn rate of 1 spends the budget exactly over the SLO period. Google's SRE workbook chapter on alerting on SLOs recommends several burn rates, each checked over two time windows. The long window shows that enough budget is gone to matter. The short window, about one twelfth as long, shows the problem is still happening, so the alert clears soon after a fix. Its example for a 99.9 percent SLO over 30 days:

- Page at burn rate 14.4 over 1 hour and 5 minutes. That spends 2 percent of the budget.
- Page at burn rate 6 over 6 hours and 30 minutes. That spends 5 percent.
- Open a ticket at burn rate 1 over 3 days and 6 hours. That spends 10 percent.

```mermaid A page needs both the long and the short window over the line
flowchart TD
  E[Error rate measured] --> L{1 h burn over 14.4?}
  L -->|no| N[No page]
  L -->|yes| S{5 min burn over 14.4?}
  S -->|no| N
  S -->|yes| P[Page on-call]
  class P bad
```

An alert fires only when both windows exceed the rate. Very fast burns page within minutes, moderate burns page within hours, and slow leaks become tickets (the workbook calls this multiwindow, multi-burn-rate alerting). Each alert should say what is wrong, who is affected and where to look first.

## A worked example: alerting on burn rate
Invented numbers. The SLO is 99.9 percent of requests succeed over 30 days (720 hours), so the allowed error rate is 0.1 percent.

1. Errors rise to 5 percent. Burn rate = 5 / 0.1 = 50, so the whole budget lasts 720 / 50 = 14.4 hours.
2. One hour at burn rate 14.4 uses 14.4 / 720 = 2 percent of the budget, so 14.4 is the first page line. At 50, the 5-minute average passes 14.4 after about a minute and a half (14.4 / 50 x 5), and the 1-hour average passes it after about 17 minutes (14.4 / 50 x 60). The page needs both, so it fires at about 17 minutes.
3. A one-minute spike to 5 percent lifts the 5-minute average but barely moves the 1-hour one, so it does not page.
4. A steady 0.15 percent error rate is a burn rate of 1.5. It never pages, but it passes the ticket line, so someone looks at it that week.

The table shows when the page fires if errors start at 5 percent (burn rate 50) after a period of zero errors, with the 14.4 line applied to both windows.

| Minutes since errors began | 5-minute burn rate | 1-hour burn rate | Page? |
| --- | --- | --- | --- |
| 1 | 10 | 0.8 | No |
| 5 | 50 | 4.2 | No |
| 10 | 50 | 8.3 | No |
| 17.3 | 50 | 14.4 | Yes, both windows are at the line |
| 30 | 50 | 25 | Yes |

A one-minute spike looks like the first row and then falls away, so it never pages.

## What goes wrong: alert fatigue
A team has 60 alerts and about 40 pages a week, mostly CPU and disk warnings that fix themselves. After a month people mute the channel, and a real database failover pages at 2 a.m. and sits unread for 40 minutes. The symptom is a rising share of pages with no action taken, and incidents that customers find first. Confirm it by counting pages per week and the share that needed a human. Fix it by deleting alerts nobody acted on, moving cause-based alerts to dashboards, and paging on burn.

## When more monitoring is the wrong tool
A prototype with ten users needs an uptime check and error logs, not five monitoring types and a SIEM. Monitoring cannot replace tests, since it finds a bug after users hit it. Without a baseline or SLO, define those first. An alert with no owner and no runbook is noise.

## Common mistake
Adding an alert after each incident until the pager never stops. Every new alert should replace a worse one or be tied to what users feel.

```resources
article | Best practices for monitoring and diagnostics | https://learn.microsoft.com/en-us/azure/architecture/best-practices/monitoring | Microsoft Azure Architecture Center | Describes health, availability, performance, security and usage monitoring, instrumentation, dashboards and alerting.
article | Alerting on SLOs (Google SRE workbook) | https://sre.google/workbook/alerting-on-slos/ | Google SRE | Defines burn rate and recommends multiwindow, multi-burn-rate alerts, with the page and ticket thresholds for a 99.9 percent SLO.
docs | OpenTelemetry instrumentation | https://opentelemetry.io/docs/concepts/instrumentation/ | OpenTelemetry | Explains code-based instrumentation with APIs and SDKs, and zero-code instrumentation that needs no application changes.
```

```quiz
Which monitoring type uses scripted users that run checkout steps on a schedule? | Usage Monitoring ; Health Monitoring ; Security Monitoring | 1 | Synthetic users replay fixed steps and record each result, which shows whether the system works now.
The SLO allows 0.1 percent errors and the service now fails 5 percent of requests. What is the burn rate? | 5 ; 50 ; 500 | 1 | Burn rate is 5 divided by 0.1, which is 50, so a 720 hour budget lasts 14.4 hours.
Why does a burn-rate alert check a short window as well as a long one? | To confirm the errors are still happening, so the alert clears soon after a fix ; To make the alert fire sooner than the long window alone would ; To count only the errors that come from one region | 0 | The long window shows enough budget is gone, and the short window shows the burn has not stopped. The short window does not delay the page. It only ends it sooner.
```

```interview
Explain instrumentation and the habits that make it useful. | Instrumentation is the code I add so the system reports on itself, so I can diagnose a problem without logging in to a production server. I give every request a unique activity ID at the edge and pass it to every service, so records from different machines can be joined. I write timestamps in UTC but do not rely on them alone to order events across machines, since clocks drift. I use a fixed schema for log lines, split logs by purpose and security need, and sample metrics at a sensible rate.
When would you page on burn rate rather than on a cause like high CPU? | I page on what users feel, and burn rate turns the SLO into exactly that. Causes such as CPU and disk belong on dashboards for diagnosis, since 60 alerts and about 40 pages a week train people to mute the channel. Burn rate is the observed error rate divided by the rate the SLO allows, so a page needs both a long window that shows budget is gone and a short one that shows the burn is still happening. A slow leak sits below the page line and becomes a ticket instead.
The on-call engineer muted the channel and a real failover sat unread for 40 minutes. What do you check? | I would count pages per week and the share that needed a human. In the example, 60 alerts produced about 40 pages a week, mostly CPU and disk warnings that fixed themselves, so after a month people muted the channel. The symptom is a rising share of pages with no action taken, and incidents that customers find first. I would delete the alerts nobody acted on, move cause-based alerts to dashboards, and page on burn.
```

```story
A shop's CPU alert fires every night during the batch run, so the on-call phone is on silent by week three. One Saturday the payment provider starts timing out and checkout fails for 30 percent of buyers. The only alert that would have helped was one on checkout errors, and nobody wrote it.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/best-practices/monitoring | CC BY 4.0
```

# security-basics | Security Basics for System Design | 2 | 10
Security is a broad field, but a few habits cover most system-level risk: encrypt data, never trust input, check who is asking and what they may do, and give every part only the access it needs.

## The basics
The System Design Primer keeps its security advice to four short points, and says itself that the section could use updates. They still hold up, and the rest of this lesson adds to them. Encrypt in transit, so data between client and server, and between your services, cannot be read on the wire. Encrypt at rest, so a stolen disk or backup is useless. Sanitize all input, including anything the user can influence, to prevent cross-site scripting (XSS, where an attacker's script runs in another user's browser) and SQL injection (where input is treated as database commands). Use parameterized queries, which keep the SQL text and the values separate, so an input like `' OR '1'='1` is just a string. Follow the principle of least privilege: each user, service and key gets the minimum permission that its job needs.

## Who are you and what may you do
Authentication answers "who are you?" (password, a code, a login via another provider). Authorization answers "what are you allowed to do?" Mixing them up is a classic source of bugs: a logged-in user who can fetch any order by changing the ID in a URL is authenticated but not properly authorized.

There are two common ways to keep a user logged in. With a session, the server stores login state, and the browser holds an opaque ID in a cookie. Deleting a session ends it at once. The store must be shared across servers ([stateless services](/sd/docs/scaling/stateless-services)). With a token such as a JWT (JSON Web Token), the token itself carries the user's claims and a signature. Servers need no lookup, so it scales easily. But a stolen token works until it expires. Revoking one early needs extra machinery, like a blocklist. Keep tokens short-lived, and store passwords only as slow salted hashes such as bcrypt or argon2.

Many systems use two tokens. A short-lived access token (valid for minutes) goes with every request. A longer-lived refresh token is kept by the client and sent only to the auth server to get a new access token. The auth server can refuse a revoked refresh token, so a dismissed user stops getting new access tokens.

```mermaid The API checks a short-lived access token without a lookup, and a refresh token gets a new one
sequenceDiagram
  participant C as Client
  participant A as Auth server
  participant P as API
  C->>A: login with password
  A-->>C: access token 15 min, refresh token
  C->>P: GET /orders with access token
  Note over P: checks signature and expiry, no lookup
  P-->>C: 200 orders
  Note over C: access token expires
  C->>A: send refresh token
  A-->>C: new access token
```

When login is delegated to another provider, or a gateway checks identity for you, see [Federated Identity, Gatekeeper, Valet Key and Quarantine](/sd/docs/cloud-architecture/security-patterns).

## A VPC and network layout
A virtual private cloud (VPC) is a private network you define inside a cloud provider. You choose its address range, and nothing outside reaches it unless you open a path. AWS calls it a logically isolated virtual network much like one in your own data centre.

The address range is a CIDR block: an address, a slash, and the number of fixed leading bits. In 10.0.0.0/16, 16 bits are fixed and 16 are free, so the block holds 2^16 = 65,536 addresses. Split it into /24 subnets, each with 8 free bits and 256 addresses, and you get 65,536 / 256 = 256 subnets. AWS reserves 5 addresses in every subnet (the network address, the router, the DNS server, one held back, and broadcast), so a /24 offers 251 to instances. Other providers reserve their own few.

A subnet is public when its route table points at an internet gateway, the door to the internet. Load balancers and a bastion host (a hardened admin jump server) sit there. A private subnet has no route to that gateway. App servers and databases sit there and reach the internet only through a NAT gateway, which allows outbound connections and starts none from outside.

Copy that layout into at least two availability zones, so one zone failing leaves the other serving. An availability zone is an isolated data centre location inside a region, with its own power and network ([availability and failover](/sd/docs/reliability/availability-and-redundancy)).

Two filters apply. A security group is an allow list attached to an instance or load balancer, and it is stateful, so the reply to an allowed request returns without a rule of its own. A network ACL is an allow and deny list per subnet, and it is stateless, so you allow each direction yourself.

Then keep databases in private subnets with no public address at all. That one rule removes most ways in.

```mermaid Only the load balancer and the NAT gateway sit in public subnets; app servers and databases have no route in from the internet
flowchart TD
  U[Users] --> IGW[Internet gateway]
  IGW --> LB[Load balancer, public subnets in two zones]
  LB --> APP[App servers, private subnets]
  APP --> NAT[NAT gateway, public subnet]
  NAT --> IGW
  APP --> DB[(Database, private subnet, no public address)]
  class NAT warn
  class DB good
```

## Secrets and TLS
Secrets are passwords, API keys and signing keys. Keep them out of source control, and load them from a secrets manager or environment at runtime. Give each service its own key and rotate keys on a schedule, so a leak has an end date.

TLS is the protocol behind HTTPS. As the Primer's load balancer section explains, the load balancer can terminate TLS, decrypting requests and encrypting responses, so backend servers skip that work and you manage certificates in one place. The catch is that traffic inside your network is then plain. For sensitive data, re-encrypt from the load balancer to the servers, or use mutual TLS between services, where both sides prove who they are.

## OWASP Top 10 as a checklist
OWASP (the Open Worldwide Application Security Project) publishes the Top 10, a consensus list of the most critical web risks. The 2025 list is: broken access control, security misconfiguration, software supply chain failures, cryptographic failures, injection, insecure design, authentication failures, software or data integrity failures, security logging and alerting failures, and mishandling of exceptional conditions. Use it as a review checklist. For each item, ask where your system could be exposed. Note that the list changes between editions.

## A worked example: a token that cannot be revoked
Invented numbers. An app issues JWTs valid for 24 hours. An employee is dismissed at 9:00 and their account is disabled.

1. Their laptop still holds a token issued at 8:30, valid until 8:30 the next morning.
2. Every server accepts it, because checking the signature needs no database call, so the account looks disabled only to the login page.
3. Exposure window: 23.5 hours.
4. Change tokens to a 15 minute lifetime with a refresh token the server can revoke. The window is now at most 15 minutes (the 8:30 token would already have expired at 8:45; the worst case is a token issued at 8:59). With server sessions it would be zero, at the cost of one lookup per request.

The same dismissal under three designs. The middle row shows the worst case, a token issued just before the account is disabled.

| Design | How long the old token still works | Lookup per request |
| --- | --- | --- |
| JWT valid for 24 hours | 23.5 hours | None |
| 15 minute access token, revocable refresh token | At most 15 minutes | None |
| Server session | None, deleted at once | One |

## What goes wrong: the key in the repository
A developer commits a cloud access key to a repository, even a private one. It later leaks through a fork or a laptop. Automated scanners find exposed keys quickly. The symptom may be an unexpected bill or data you did not delete. You confirm it by searching history with a secret scanner and checking the cloud audit log for calls from unknown addresses. The fix is to revoke and rotate the key at once, since deleting the file does not remove it from history, then move secrets to a manager.

## When these basics are the wrong tool
These habits are the floor, not the whole job. For payments, health data or regulated systems you need audits and expert review. Rolling your own login, hashing or encryption is the wrong tool: use proven libraries and standards. And a design diagram alone cannot fix security. The top two items on the OWASP list are broken access control and security misconfiguration, which are mistakes in how a system is set up and used.

## Common mistake
Checking that the user is logged in but never checking that the record they requested belongs to them.

```resources
article | System Design Primer: Security | https://github.com/donnemartin/system-design-primer#security | Donne Martin | The short checklist this lesson adapts: encrypt, sanitize, parameterize, least privilege.
docs | OWASP Top 10:2025 | https://owasp.org/Top10/2025/ | OWASP | The current list of ten critical web application risks, from broken access control to mishandled exceptions.
repo | API Security Checklist | https://github.com/shieldfy/API-Security-Checklist | Shieldfy | A checkbox list covering authentication, TLS, input validation and throttling for APIs.
repo | Security guide for developers | https://github.com/FallibleInc/security-guide-for-developers | FallibleInc | A practical guide to hashing, sessions, configuration mistakes and least privilege.
docs | Amazon VPC User Guide: What is Amazon VPC? | https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html | Amazon Web Services | The definition of a VPC and the subnets, route tables, security groups and network ACLs it is built from.
```

```quiz
What does a parameterized query protect against? | Slow queries on large tables ; Cross-site scripting in the browser ; SQL injection | 2 | It sends the SQL text and the values separately, so a value such as ' OR '1'='1 is read as data, not as commands.
A user changes /orders/812 to /orders/813 and sees someone else's order. What failed? | Authorization, no ownership check ; Authentication, since the login was bad ; Encryption at rest on the database | 0 | They were logged in, but the server did not check what they may access.
An app issues 24 hour JWTs. Which change most reduces how long a future stolen token works? | Hash passwords with a stronger algorithm ; Issue 15 minute access tokens with a revocable refresh token ; Store the JWT in a longer-lived cookie | 1 | A short lifetime caps how long any stolen token works, and the server can refuse the refresh token.
```

```interview
Explain the few habits that cover most system-level risk. | Encrypt in transit, so data between the client and the server and between services cannot be read on the wire, and encrypt at rest, so a stolen disk or backup is useless. Sanitize all input to prevent cross-site scripting and SQL injection, and use parameterized queries so an input like ' OR '1'='1 stays a string. Follow least privilege, so each user, service and key gets the minimum permission its job needs. The Primer says itself that this section could use updates, but these points still hold up.
When would you terminate TLS at the load balancer, and what do you have to do then? | The load balancer can terminate TLS, decrypting requests and encrypting responses, so backend servers skip that work and I manage certificates in one place. The catch is that traffic inside my network is then plain. For sensitive data I would re-encrypt from the load balancer to the servers, or use mutual TLS between services, where both sides prove who they are. That extra step is the price of the simpler certificate setup.
The cloud bill shows servers nobody started. What do you check? | I would suspect a cloud access key committed to a repository, even a private one. Automated scanners find exposed keys quickly, and deleting the file does not remove it from history. I would confirm it by searching history with a secret scanner and checking the cloud audit log for calls from unknown addresses. The fix is to revoke and rotate the key at once, then move secrets to a manager and rotate keys on a schedule.
```

```story
A start-up pushes a cloud access key to a private repository by accident. A week later its cloud bill shows thousands of dollars of servers mining coins. A secrets manager and a key limited to one bucket would have turned a disaster into a rotated key and a shrug.
```

```adapted
The System Design Primer | https://github.com/donnemartin/system-design-primer | CC BY 4.0
```

# authentication-and-authorization | Authentication and Authorization: Sessions, OAuth, Passkeys and Permissions | 3 | 14
Every request asks who is asking and what may they do. [Security basics](/sd/docs/reliability/security-basics) covers the floor, including sessions against tokens. This lesson goes deeper: what a JWT carries, how delegated login works, and how permission models scale from roles to relationships.

## What a JWT carries
A JWT is three base64url parts joined by dots: header, payload and signature (RFC 7519). The header names the signing algorithm (`alg`) and token type (`typ`). The payload is a JSON object of claims. The signature covers the first two parts with the issuer's key.

RFC 7519 registers the claims that matter: `iss` the issuer, `sub` the user, `aud` the service it is for, `exp` the moment after which it must not be accepted. `iat` and `jti` add the issue time and a unique id for replay checks.

Base64url is encoding, not encryption. Anyone holding the token can read every claim; only the signature stops changes. Keep secrets out of the payload and no more personal data than a service needs.

## The four JWT mistakes
RFC 8725 collects the attacks. `alg: none` says the token is unsigned, and an old library may skip the signature. Algorithm confusion is subtler: the token says `HS256`, and the library checks a hash using the issuer's RSA public key as the shared secret. That key is public, so an attacker can sign anything. Fix it by allowlisting algorithms and using each key with one algorithm.

The other two gaps are validation. Checking only the signature accepts a token minted for another service. RFC 8725 says a token carrying `aud` must be rejected unless the receiver is named in it, and `exp` and `iss` must be checked too.

Store tokens with care. `localStorage` is readable by any script, so one cross-site scripting bug leaks the token. An `httpOnly` cookie is unreadable by scripts but sent automatically, so add CSRF protection (another site making the browser send a request the user did not intend), usually `SameSite`. Neither fixes a stolen token; short lifetimes and revocation do.

## Delegated login: OAuth, PKCE and OIDC
OAuth 2.0 (RFC 6749) has four roles: the resource owner (the user), the client (your app), the authorization server (issues tokens after login), and the resource server (holds the data). OpenID Connect (OIDC) adds identity to OAuth's access.

In the authorization code flow the client sends the browser to the authorization server with its client id, scope, state and redirect URI. The user signs in there, so the app never sees the password. The server returns a short-lived code through the browser, and the client exchanges it at the token endpoint for an access token. The token stays out of the browser, where history and logs expose it.

PKCE (RFC 7636, "pixy") protects public clients such as mobile and single-page apps, which cannot keep a secret and can have their URL scheme hijacked. The client sends a hash of a random verifier with the authorization request and the raw verifier when redeeming the code, so a stolen code fails.

```mermaid Auth code with PKCE: the code rides the browser, the token does not
sequenceDiagram
  participant B as Browser
  participant C as Client
  participant A as Auth server
  participant R as Resource API
  C->>A: redirect with code_challenge
  B->>A: user signs in
  A-->>B: redirect with code
  B->>C: code
  C->>A: code plus verifier
  A-->>C: access token
  C->>R: request with token
```

The OAuth 2.1 draft drops the implicit flow and the password grant, and makes PKCE the norm; it is still a draft. Client credentials cover service to service: the service authenticates as itself and gets a token with no user.

OIDC adds an ID token, a signed JWT about the user, which the app checks before starting its own session. Single sign-on (SSO) puts many apps behind one identity provider, so the user signs in once. Ending that session does not end app sessions, so plan single logout.

## Passkeys: a key pair per site
A passkey is a WebAuthn credential: the authenticator creates a key pair bound to the site (the relying party) and keeps the private key, on the device or in a synced key store; the server stores the public key. At login the server sends a challenge and the authenticator signs it after a PIN or biometric check.

The browser only uses a credential for its own site, so a lookalike domain gets nothing. That is why passkeys are phishing resistant: no shared secret goes into the wrong page.

## Permission models
Role-based access control (RBAC) assigns users to roles and roles to permissions. It is easy to audit while jobs are stable, but coarse for one-off exceptions.

Attribute-based access control (ABAC) decides from attributes: the user's team, the record's owner, its classification, the time. It is expressive but needs fresh attributes, and "who can read this?" means evaluating the policy for everyone.

Relationship-based access control (ReBAC) stores relationships as tuples. Zanzibar, Google's system, stores lines such as `doc:readme#viewer@user:ann` and `doc:readme#parent@folder:A`, and a check walks the graph: direct tuple, group membership, parent folder. Google reports trillions of ACLs, millions of checks per second, and 95th-percentile latency under 10 ms.

## A worked example: one edit request under three models
Invented numbers: 300 users, 20 teams, 500 folders, 4,000 documents, and two teams per user on average. Ann edits team t1, folder f1 belongs to t1, and document d1 sits in f1.

RBAC: 3 roles times 4 permissions is 12 role-permission rows. Assignments are 300 users times 2 teams, 600 rows. Total 612. A check reads ann's assignment on t1, then the editor permission. A one-off exception needs a role scoped to d1: one exception in a hundred documents is 40 documents, so 40 roles times 4 permission rows adds 160 rows, and the list keeps growing.

ABAC: no grant rows, one policy. A check reads ann's and d1's attributes, then evaluates. Freshness is the catch: with an hour-old directory cache, a role changed 5 minutes ago stays in use for another 55 minutes.

ReBAC: 600 memberships, 40 editor tuples (2 per team), 500 folder parents and 4,000 document parents, so 600 + 40 + 500 + 4,000 = 5,140 tuples. A check for edit(d1, ann) reads d1's parent to f1, f1's parent to t1, then the editor tuple on t1. Three reads, allow. One document share is one tuple, not a new role.

| Model | Stored rows or tuples | Reads per check | Cost of one document exception |
| --- | --- | --- | --- |
| RBAC | 612 | 2 | 40 new roles, 160 rows |
| ABAC | 0 grant rows | 2 attribute reads | one policy edit |
| ReBAC | 5,140 | 3 tuples | 1 tuple |

ReBAC stores 8.4 times more rows (5,140 / 612), but storage is cheap and hierarchy becomes data.

## Where the checks live
Authenticate at the edge (the [Gatekeeper and Federated Identity patterns](/sd/docs/cloud-architecture/security-patterns) cover this), where the gateway validates the session or token and passes identity inward. Authorize close to the data, in the service that owns the record. The gateway cannot know that order 812 belongs to ann; the orders service can.

A central permission service shares one policy and audit trail, at the cost of a network hop per check. Cache decisions briefly, but the rules from [cache invalidation](/sd/docs/caching/cache-invalidation) apply: a cache that outlives a permission change keeps a dismissed user working. Use [cache-aside](/sd/docs/caching/cache-patterns) with a short TTL and drop entries on change.

## What goes wrong: the token that was valid somewhere else
Two services share one issuer. Service A issues tokens for the mobile app with `aud` set to `api-a`. Service B accepts any token from that issuer and checks only the signature. A user sends a token minted for A to B, and B treats it as its own. The same gap appears with `alg: none` and an unchecked `exp`. Confirm it by replaying a token minted for another audience, then allowlist algorithms, pin the issuer's keys, and reject a missing or wrong `aud`, `iss` or `exp`. Log those fields on rejection.

## When a permission model is the wrong tool
RBAC is wrong when access depends on the record's own data, such as region, owner or classification. ReBAC is wrong for a few fixed job roles with no sharing: a tuple store is another service to run, and RBAC answers with one join. ABAC is wrong when the attributes are stale or disputed, because the policy will be confidently incorrect. None replaces authentication or a maintained library.

## Common mistake
Hiding a button is not authorization. The API still accepts the request. Check the permission in the service and return 403, not a filtered page.

```resources
docs | RFC 7519: JSON Web Token (JWT) | https://www.rfc-editor.org/rfc/rfc7519 | IETF | Defines the token format and the iss, sub, aud and exp claims.
docs | RFC 8725: JSON Web Token Best Current Practices | https://www.rfc-editor.org/rfc/rfc8725 | IETF | The attacks (alg none, algorithm confusion) and the validation rules that stop them.
docs | RFC 6749: The OAuth 2.0 Authorization Framework | https://www.rfc-editor.org/rfc/rfc6749 | IETF | The four roles and the authorization code grant.
docs | RFC 7636: Proof Key for Code Exchange | https://www.rfc-editor.org/rfc/rfc7636 | IETF | PKCE for public clients, and the code interception attack it stops.
docs | The OAuth 2.1 Authorization Framework (draft) | https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ | IETF | The draft that drops the implicit and password grants and makes PKCE the norm.
docs | OpenID Connect Core 1.0 | https://openid.net/specs/openid-connect-core-1_0.html | OpenID Foundation | The ID token and the login flow that OIDC adds to OAuth.
docs | Web Authentication Level 3 | https://www.w3.org/TR/webauthn-3/ | W3C | The standard behind passkeys: public key credentials scoped to a site.
paper | Zanzibar: Google's Consistent, Global Authorization System | https://www.usenix.org/conference/atc19/presentation/pang | USENIX ATC 2019 | The relation tuple model and the check that follows relationships, at global scale.
article | OAuth 2.0 Flows | https://bytebytego.com/guides/oauth-20-flows | ByteByteGo | Their illustrated overview of the OAuth 2.0 flows, for a second view.
```

```quiz
A service checks only a token's signature, then accepts one minted for another service. Which claim was ignored? | aud, the intended receiver ; sub, the user's identifier ; jti, the token's unique id | 0 | RFC 8725 requires rejecting a token whose aud does not name the receiver.
In the authorization code flow with PKCE, why does the token skip the browser? | Browsers cannot read JSON tokens ; The client redeems the code over a direct channel ; The code is too long for a URL | 1 | The browser only carries the short-lived code; the client exchanges it with its verifier over TLS.
Ann edits team t1. Doc d1 is in folder f1, which belongs to t1. What does a ReBAC check read? | The role row for ann, then the role's permission row ; Ann's team attribute compared with the team on d1 ; Parent tuples from d1 to f1 to t1, then her editor tuple | 2 | ReBAC walks relationships instead of reading a role table.
```

```interview
Walk me through the authorization code flow with PKCE. | The client sends the browser to the authorization server with its client id, a redirect URI and a hashed random verifier. The user signs in at the server, so the app never sees the password, and the server redirects back with a short-lived code. The browser passes the code to the client, which redeems it at the token endpoint along with the raw verifier, and receives an access token over that direct TLS connection. The split keeps the token out of browser history and logs, and PKCE means an intercepted code is useless without the verifier.
Which JWT mistakes do you see most often? | The worst is trusting the alg header, because alg none and RS256 to HS256 confusion let an attacker sign their own token when the library is not told which algorithms to allow. The next is checking the signature but skipping aud, so a token minted for another service is accepted. exp and iss get missed the same way, and tokens end up in localStorage where any cross-site scripting bug can read them. I would allowlist algorithms, pin the issuer's keys, validate the claims, and keep lifetimes short.
How do you choose between RBAC, ABAC and ReBAC? | I start with RBAC when job functions are stable and permissions are coarse, because it is easy to explain and audit. If access depends on record attributes such as region or classification, ABAC expresses it, but only if the attributes are fresh and owned. When sharing and hierarchy dominate, ReBAC is the better fit because a tuple captures one relationship and a check follows the graph, at the cost of another service to run.
```

```story
A support agent edits an order URL from /orders/812 to /orders/813 and sees a stranger's address. The app knew she was logged in, so it rendered the page. One ownership check in the service that owns orders would have returned 403, and hiding the link would not have helped.
```

# deployment-and-release | Deployment and Release | 2 | 14

A deployment moves a tested change from commit to production without downtime: one artifact built once, containers that keep the runtime identical, and a rollout that replaces old copies a few at a time.

## One build, promoted through the pipeline

A deployment pipeline is the automated stages a change passes through, the CD half of CI/CD: build the image once, unit tests, integration and end to end tests, push to the artifact registry, deploy to staging, promote the same digest to production. A rebuild in production runs different bytes from the ones the tests passed. Google's SRE book builds its release engineering chapter on self-service releases, high velocity and hermetic builds, meaning the same revision gives identical output on any machine. Each stage catches a bad change while it is a red build, not an incident.

```mermaid The image is built once; staging and production pull the same digest from the registry
flowchart TD
  A[Commit and push] --> B[Build image once]
  B --> C[Unit tests]
  C --> D[Integration and end to end tests]
  D --> E[Artifact registry]
  E --> F[Staging, same digest]
  F --> G[Production, same digest]
  class E focus
  class G good
```

## Containers: one image for every environment

A container image packs an application with its runtime, libraries, system packages and files. Kubernetes describes it as an application and all its software dependencies.

An image is built in image layers, one read-only step per base system, package set and code copy, and images sharing a base share those layers. An image digest is a hash of the content and never changes; a tag such as `latest` is a label that can move, so deploy by digest. Images are never edited in place. You build a new one and replace the pods, so a server cannot drift into a state nobody tested.

## The Kubernetes objects a design needs

- A pod is one or more containers that start and stop together on one machine, holding nothing durable.
- A Kubernetes Deployment keeps a replica count of identical pods and owns the switch to a new image.
- A Kubernetes Service is one stable name and address in front of pods that come and go.
- The horizontal pod autoscaler changes the replica count from a metric such as CPU, between a minimum and a maximum ([stateless services](/sd/docs/scaling/stateless-services)).
- Probes: readiness decides traffic, liveness decides a restart, startup allows a slow boot first.

The split matters: a live pod that is not ready stays out of rotation; a stuck one restarts.

## Rollouts: rolling and recreate

A rolling update replaces pods in batches. Max surge bounds the extra pods above the desired count, and max unavailable bounds how far availability may drop. With 10 pods, a surge of 2 and an unavailable of 1, at most 12 exist and at least 9 stay available.

A recreate stops every old pod before starting new ones. No two versions run together, at the cost of downtime.

Canary and blue-green split traffic at the gateway. [Gateways and BFF](/sd/docs/cloud-architecture/gateways-and-bff) covers both, so this lesson does not.

## A worked example: ten pods and a 5 percent canary

Invented numbers, recomputed.

Part one, the rolling update. Desired 10 pods, max surge 2, max unavailable 1, readiness takes 30 seconds. Available means ready pods.

1. Start 2 new pods: old 10 ready, new 0 of 2 ready, total 12, available 10.
2. After 30 seconds both are ready. Available 12, so 3 old pods can stop and leave 9: old 7, new 2, total 9, available 9.
3. Start 3 new, since 12 minus 9 leaves room: old 7, new 5 (2 ready), total 12, available 9.
4. After 30 seconds: available 12, stop 3 old: old 4, new 5, total 9, available 9.
5. Start 3 new: old 4, new 8 (5 ready), total 12, available 9.
6. After 30 seconds: available 12, stop 3 old: old 1, new 8, total 9, available 9.
7. Start 2 new, since the Deployment caps the new count at 10: old 1, new 10 (8 ready), total 11, available 9.
8. After 30 seconds all 10 are ready and the last old pod stops: total 10, available 10.

Four readiness waits, so 4 x 30 = 120 seconds, about 2 minutes. A controller that replaces one pod per wait takes 10 x 30 = 300 seconds; the surge buys the batching. A recreate would leave zero pods for at least 30 seconds.

Part two, the canary. The service takes 2,000 requests a second.

1. Five percent is 100 requests a second to the canary, and 1,900 to the control.
2. The new version fails 20 percent, so the canary produces 20 errors a second.
3. A 30 second window holds 100 x 30 = 3,000 canary requests and 600 failures. The control holds 1,900 x 30 = 57,000 requests; at a 0.1 percent baseline that is 57 failures.
4. The contrast, 20 percent against 0.1 percent, is clear in one window. With 10 seconds to move traffic back, users see about 40 seconds of the bad version, or 800 failed requests.
5. Overall error rate while the canary runs is 20 percent x 5 percent = 1 percent, not 20 percent. A 99.9 percent SLO allows 0.1 percent errors, so 1 percent burns the budget 10 times faster than allowed: 40 seconds uses what 400 seconds of normal running would. The same 40 seconds at 20 percent burns it 200 times faster, the equivalent of 8,000 seconds, about 2.2 hours.

The last number is why canaries are cheap: exposure, not diagnosis, is what users pay for.

## Feature flags: shipping code without turning it on

A feature flag is a switch read at run time that picks a variant for a user. Code deploys dark, then one account, then 1 percent, then everyone, and a bad feature is switched off in seconds. [Designing an experiment platform](/sd/docs/more-designs/experiment-platform) covers how the ruleset reaches every process.

## Database migrations: expand and contract

Data outlives code, so the database is where a deploy most often breaks something. A migration is a versioned schema or data change applied as part of a release. Old and new pods overlap during a rollout, so each change must be backward compatible: old code keeps working against the new schema. The safe pattern is expand and contract, also called parallel change.

1. Add the new column or table and leave the old one; new code writes both.
2. Backfill, then read the new shape while still writing both.
3. After every old pod is gone, in a later release, drop the old column.

Never rename in one step: a rename is a drop plus an add, and an old pod still writes the old name. Dropping a column in the release that stops using it fails the same way, because a rollback brings the old code back without it. [Change data capture](/sd/docs/async/change-data-capture) covers the same constraint for stored events.

## Rollback or roll forward

A rollback redeploys the previous digest: one action, seconds, which is why the last few are kept. A roll-forward ships a fix instead, when the bad version already wrote data the old one cannot read.

Code rolls back; data usually does not, so the destructive step gets its own release.

## Config in the environment, stateless processes, logs as streams

The Twelve-Factor App collects habits that make a service easy to deploy. Config is everything likely to vary between deploys: database addresses, credentials, hostnames. It belongs in environment variables, not code, and the test is whether the repository could be made public today without exposing a credential. Processes are stateless and share nothing; anything that must survive a restart goes to a shared store, and the book calls sticky sessions a violation. Logs are streams: the process writes to standard output, and the platform ships and stores the lines.

## What goes wrong: a liveness probe that restarts the fleet

A team points its liveness probe at the database. Queries slow to 2 seconds, the probe times out after 1 second, and all 10 pods restart with cold caches. The database gets a burst of uncached work, the probes fail again, and a slow read becomes an outage. The Kubernetes docs warn about this: a liveness probe should show that the process itself is stuck, not that a dependency is slow, or a fleet restarts itself into a retry storm ([retries and backoff](/sd/docs/reliability/timeouts-and-retries)). Dependencies belong in readiness. A missing readiness probe is the mirror image: a cold pod takes traffic after every deploy.

## When this pipeline is the wrong tool

- A single virtual machine or a static site does not need a registry and an orchestrator. The pipeline becomes more code than the product.
- A change that cannot have two versions live, such as an incompatible schema change, defeats a rolling update. Use a short maintenance window, or expand and contract first.
- A canary needs traffic. Five percent of 40 requests a second is 2 a second, or 60 in a 30 second window, too few to judge 20 percent failures against noise.
- Environment variables are a poor place for large secrets or whole key files. Use a secrets manager, as [security basics](/sd/docs/reliability/security-basics) describes.

## Common mistake

Deploying the `latest` tag, or rebuilding the image in the production job. A push moves the tag, and a rebuild compiles the branch as it stands, so production no longer runs what the tests passed. Tag the image with the commit, promote that digest, and deploy by digest.

```resources
docs | Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ | Kubernetes | What a Deployment controls, and how maxUnavailable and maxSurge bound a rolling update.
docs | Liveness, Readiness, and Startup Probes | https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/ | Kubernetes | What each probe decides, and why a careless liveness probe causes restarts and cascading failures.
docs | Images | https://kubernetes.io/docs/concepts/containers/images/ | Kubernetes | Images as an application plus its dependencies, and why digests are fixed while tags can move.
article | Release Engineering | https://sre.google/sre-book/release-engineering/ | Google SRE (Dinah McNutt) | Self-service, high velocity and hermetic builds as the basis of release engineering at Google.
article | Canarying Releases | https://sre.google/workbook/canarying-releases/ | Google SRE (Warner and Davidovič) | Release engineering principles, and a canary model where 20 percent errors on 5 percent of traffic adds 1 percent to the overall error rate.
docs | The Twelve-Factor App | https://12factor.net/ | Adam Wiggins | The rules this lesson uses: config in the environment, stateless processes and logs written as a stream.
article | Blue Green Deployment | https://martinfowler.com/bliki/BlueGreenDeployment.html | Martin Fowler | Two identical environments and a router switch, which gives an instant rollback by switching back.
article | Continuous Delivery | https://martinfowler.com/bliki/ContinuousDelivery.html | Martin Fowler | Software that can be released at any time, with push button deployment of any version to any environment.
article | CI/CD Pipeline Explained in Simple Terms | https://bytebytego.com/guides/cicd-pipeline-explained-in-simple-terms | ByteByteGo | An introduction to the pipeline stages a change passes through on its way to production.
```

```quiz
Why does the pipeline build the image only once? | To keep the container registry small ; So production runs the tested bytes ; To make the unit tests run faster | 1 | Rebuilding produces different bytes, so the tests no longer prove anything about what production runs.
A Deployment has 10 pods, maxSurge 2 and maxUnavailable 1. How many pods may exist and how many must stay available? | At most 12 exist, at least 9 available ; At most 11 exist, at least 10 available ; At most 12 exist, at least 10 available | 0 | Surge adds up to 2 above the desired count, and unavailable allows 1 below it.
A new version needs a column that older code does not know about. What goes first? | Drop the old column first, then deploy the new code ; Add the new column, then deploy code that uses it ; Rename the old column outright in the same release | 1 | The expand step adds the new shape while old code keeps working, and the old column is dropped in a later release.
```

```interview
Walk me through what happens from a commit to production. | A commit starts the pipeline, which builds a container image once and runs unit tests, then integration and end to end tests against that image. The image is pushed to a registry under a digest, deployed to staging, and the same digest is promoted to production. Configuration comes from the environment, so the bytes never change between stages. Production therefore runs exactly what was tested, and each stage stops a bad change early.
How does a rolling update avoid downtime? | The Deployment starts new pods above the desired count, bounded by max surge, and only removes old pods while availability stays at or above desired minus max unavailable. With 10 pods, a surge of 2 and an unavailable of 1, there are never more than 12 pods and never fewer than 9 ready. New pods count as available only after their readiness probe passes, which keeps cold pods out of rotation. The cost is that two versions run together, so the schema has to fit both.
A release went bad. Do you roll back or roll forward? | I would roll back first if the previous digest is stored and the data is still readable by the old code, because redeploying is one action and takes seconds. I would roll forward when the new version has already written data the old one cannot parse, such as a required new column, or when the fix is quicker. Either way I would stop the rollout so only a share of users saw the bad version. That is why destructive migrations go in their own release.
```

```story
A team ships a new version on a Friday evening. Each pod answers on its port as soon as the process starts, so Kubernetes marks it ready, but its cache is empty and the first requests take four seconds. Checkout crawls for ten minutes while the caches fill. One readiness endpoint that waited for a warm cache would have kept traffic on the old pods until the new ones could answer at speed.
```

# multi-region-and-dr | Multi-Region and Disaster Recovery | 3 | 13
Disaster recovery is the plan for getting a system back after a whole site or region is lost. Two numbers set the plan: how much data you can lose and how long you can be down. Four standard strategies trade cost against those numbers.

## RPO and RTO
The AWS Well-Architected reliability pillar defines both. The Recovery Time Objective (RTO) is "the maximum acceptable delay between the interruption of service and restoration of service". The Recovery Point Objective (RPO) is "the maximum acceptable time after the last data recovery point". In plain words: RTO is how long you may be down, and RPO is how much recent data you may lose, measured in time.

The pillar warns against "unrealistic recovery objectives, such as zero time to recover or zero data loss", and against objectives stricter than the business needs, which force costlier recovery. Set them per workload from the business impact of downtime and lost data.

## Four strategies
The pillar's REL13-BP02 lists four strategies "in increasing order of cost and complexity, and decreasing order of RTO and RPO". The ranges below are its wording.

| Strategy | RPO | RTO | What runs in the recovery region |
| --- | --- | --- | --- |
| Backup and restore | hours | 24 hours or less | Only backups. You rebuild everything |
| Pilot light | minutes | tens of minutes | Data stores replicated and always on. Application servers not deployed |
| Warm standby | seconds | minutes | A scaled-down but working copy, always running |
| Active-active | near zero | potentially zero | The full workload, serving traffic in several regions |

The same page notes that point-in-time backups (restorable to any chosen moment, not only the time a nightly copy ran) can bring backup-and-restore RPO down to about 5 minutes in some cases. The difference between pilot light and warm standby is that pilot light cannot take traffic until you take action, while warm standby handles traffic at reduced capacity at once.

```mermaid Four strategies, from cheapest and slowest to costliest and fastest
flowchart LR
  A[Backup and restore] --> B[Pilot light]
  B --> C[Warm standby]
  C --> D[Active-active]
  class A warn
  class D good
```

## Replication across regions
Pilot light and above copy data to the recovery region continuously. This copying is almost always asynchronous, because waiting for a confirmation from another continent would slow every write (see [replication](/sd/docs/data/replication)). So the replication lag at the moment of the disaster is your data loss: if the standby is 40 seconds behind, you lose up to 40 seconds of writes. Measure the lag and alarm on it, since it is your live RPO. Replication also copies mistakes. A bad delete reaches the replica seconds later, so the AWS pages say replication does not protect against corruption unless you also keep versions or point-in-time backups.

## Active-active and conflicts
When two regions both accept writes, the same record can be changed in both at once. The reliability pillar says such conflicts "must be avoided or handled, which can be complex". The AWS DR whitepaper names three write designs:

1. Write global: all writes go to one region, and another is promoted if it fails.
2. Write local: each region takes writes, and a conflict is settled by a rule. DynamoDB global tables use last write wins.
3. Write partitioned: each record has one home region, chosen by a key such as user id, so two regions never write the same record.

Last write wins is simple but drops one of the two writes. Per-region ownership avoids conflicts but a user's home region going down needs its own plan. See [consistency models](/sd/docs/distributed/consistency-models) for what readers see meanwhile.

## Moving traffic
Traffic moves by DNS or by anycast. With anycast, one IP address is announced from several regions and the network sends each user to the nearest healthy one, so there is no cached DNS answer to wait out. With DNS, a health check watches the primary and the DNS service stops returning its address. Route 53 health checks run every 10 or 30 seconds and declare failure after a number of consecutive failures you set. After that, clients still hold the old answer until its TTL (time to live, how long an answer may be cached) runs out (see [DNS and the life of a request](/sd/docs/foundations/dns-and-the-request-path)). The whitepaper says AWS Global Accelerator, an anycast service, avoids these DNS caching issues. It also advises caution with automatic failover: a false alarm costs availability and data, so many teams keep a person in the loop and script the steps so the manual start is "like the push of a button". The control plane is the part of a cloud that creates and changes resources (launch an instance, edit a DNS record). The data plane serves requests with what already exists. The whitepaper says to use data plane operations rather than control plane ones during recovery, because the data plane is built to higher availability.

## Drills and failback
A plan that was never run fails at the first surprise. Drill the full failover on a schedule, including restoring from backup. Also plan failback: returning to the primary region after the disaster. The hard part is re-synchronizing data: the recovery region now holds the newest writes, so the old primary must become a replica of it. Some teams make the recovery region the new primary instead.

## Split brain
If the old primary comes back and still believes it is the leader, two regions accept writes and the data diverges. This is the same split brain as in [replication](/sd/docs/data/replication). Fence the old primary (cut its network or storage access) and let only one controller decide who is primary.

## A worked example: pick a strategy
Assume a booking service with an RPO of 5 minutes and an RTO of 15 minutes. Assume the primary region costs 100 units a month: 60 for compute, 30 for the database, 10 for storage and network.

1. Backup and restore: RTO is 24 hours or less. Fails the 15 minute RTO.
2. Pilot light: same steps as warm standby below, except application servers must be launched first. Assume 15 minutes instead of 5 for that: 1.5 + 3 + 4 + 15 + 1 = 24.5 minutes. That misses 15, so pilot light is out.
3. Warm standby: RTO is minutes, RPO is seconds. Fits both.
4. Active-active: fits, but is more than the targets need.

Cost multiples, all assumed. Backup storage only: 3 units, total 103, so 1.03 times. Pilot light: database copy 30 and replication 5, total 135, so 1.35 times. Warm standby: database copy 30, compute at 25 percent of 60 is 15, replication 5, so 50 extra, total 150, 1.5 times. Active-active: a second full region of 100 plus 10 for data transfer, total 210, 2.1 times.

Check warm standby's RTO with assumed steps: health check 30 s interval, 3 failures, 1.5 min. Human decision 3 min. Replica promotion "a few minutes" in the whitepaper, assume 4 min. Scale up 5 min. DNS TTL 60 s, 1 min. Total: 1.5 + 3 + 4 + 5 + 1 = 14.5 minutes. That is inside 15 but with 30 seconds spare, so the drill must prove it. For RPO, alarm when lag passes 60 s, well under 5 minutes. Choice: warm standby at about 1.5 times the cost.

## What goes wrong
The standby region has too little quota, so the scale-up fails. Config or secrets exist only in the primary. The runbook relies on a control plane call that is down in the outage.

## When it is the wrong tool
If the data is cheap to recreate or a day of downtime is acceptable, backups to another region are enough. The Well-Architected page also says multi-AZ in one region protects against data centre loss. Multi-region adds monthly cost for a risk your business may not have. See [availability and redundancy](/sd/docs/reliability/availability-and-redundancy).

## Common mistake
Choosing active-active because it sounds safest, without writing an RPO and RTO first.

```resources
docs | REL13-BP01 Define recovery objectives for downtime and data loss | https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_objective_defined_recovery.html | AWS Well-Architected | Defines RTO and RPO and lists the anti-patterns of arbitrary or unrealistic objectives.
docs | REL13-BP02 Use defined recovery strategies | https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_disaster_recovery.html | AWS Well-Architected | The four strategies with their RPO and RTO ranges, failback and the pilot light versus warm standby difference.
docs | Disaster recovery options in the cloud | https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html | AWS whitepaper | Detail on each strategy, write global, write local and write partitioned, and failover cautions.
docs | How Route 53 determines health check status | https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-determining-health-of-endpoints.html | AWS | Check interval of 10 or 30 seconds and the failure threshold.
docs | Active-active and active-passive failover | https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-types.html | AWS | How DNS failover stops returning unhealthy records.
```

```quiz
A service has an RPO of 5 minutes and replicas run 40 seconds behind. Does it meet the RPO? | No, since any lag breaks the RPO ; Yes, as 40 seconds is under 5 minutes ; Only if replication is synchronous | 1 | Async lag is the data at risk. 40 seconds of lag means at most 40 seconds of writes lost, inside 5 minutes.
Which strategy has an RTO of tens of minutes and keeps only data stores running? | Warm standby with a scaled copy ; Backup and restore only ; Pilot light | 2 | Pilot light keeps replicated data stores on and deploys application servers only at failover.
Two regions both take writes and last write wins. What is the cost? | One of two concurrent writes is dropped ; Reads must wait for both regions to agree ; Writes must go to one region only | 0 | Last writer wins picks one value for a conflicting record, so the other update is lost.
Failover finished, and minutes later some users still hit the dead region. Why? | The standby has not finished promoting its database ; Cached answers last until their TTL runs out ; Health checks declare failure after several misses | 1 | Resolvers and clients keep the old address until the time to live ends, which adds to the RTO.
```

```story
A retailer picks active-active across two regions because it sounds safest. Two customers edit the same address from different regions in the same second, and last write wins quietly drops one edit. The team moves to write partitioned by customer id, so each customer has one home region. During the next drill they fail one region out and find the other cannot absorb its traffic because its instance quota is too low. They raise it before a real outage.
```

```interview
What are RPO and RTO? | RTO is the longest outage the business accepts, and RPO is the most recent data it accepts losing, measured as time. Both come from the business impact, per workload. With asynchronous replication, the lag at the time of failure is the data I lose, so I treat lag as my live RPO.
How do you choose between pilot light and warm standby? | Pilot light keeps only the data stores running and has an RTO of tens of minutes. Warm standby keeps a scaled-down working copy and has an RTO of minutes and an RPO of seconds. I pick the cheapest one that meets the stated RPO and RTO, since each step up costs more every month. I then prove it with a drill.
We failed over and some users still reach the old region. What do you check? | First the DNS TTL, because clients keep a cached answer until it expires. Then the health check settings, since failure is declared only after several consecutive failures. I would also check that the old primary is fenced, so it cannot take writes and cause split brain.
```

# cost-and-capacity | Cost and Capacity Planning | 2 | 12
Capacity planning is deciding how much infrastructure you need before demand arrives. Cost planning is knowing what that infrastructure and the traffic through it will cost. Both start from measurements and a few rounded numbers, and both get revisited as the system grows.

## The capacity loop
Capacity work repeats four steps.

1. Measure. Record current load (requests per second, storage growth) and how much each instance handles before latency degrades.
2. Forecast. Project demand: growth trend, planned launches, seasonal peaks.
3. Add headroom. Leave spare capacity for failures, spikes and the time it takes to add more.
4. Load test. Push the system to the numbers you forecast and confirm it holds. A forecast that was never tested is a guess.

```mermaid The capacity loop repeats, and a load test checks the forecast before real traffic does
flowchart LR
  A[Measure peak and unit cost] --> B[Forecast growth]
  B --> C[Add headroom]
  C --> D[Load test]
  D --> A
```

The loop is the same as [back-of-the-envelope estimates](/sd/docs/foundations/back-of-envelope), only repeated with real measurements instead of assumptions.

## Utilization targets
Running machines at 100 percent leaves no room for a spike, a failed neighbour or a slow deploy, and queues grow sharply near full load. Teams pick a target utilization, such as 60 percent at peak, and size to it. The right number depends on how fast you can add capacity: slow to add means a lower target. Pick it from your own load tests.

## Autoscaling and reserved capacity
Autoscaling adds and removes instances as load changes, so you pay for what you use. It takes time to react, and scale-up can fail if quota or capacity is missing. Reserved or committed capacity is a discount for promising to pay for a baseline over a period. A common mix is to commit to the load that is always there and autoscale the rest. The AWS Well-Architected Framework (AWS's published design guidance) splits advice into pillars, one per quality such as reliability or cost. Its Cost Optimization pillar groups this under selecting the best pricing model and managing demand and supply resources.

## The big cost levers
Compute is the visible line. The surprises are elsewhere.

- Egress is data leaving the provider's network to the internet. It is charged per GB and often becomes the largest line for a service that returns large responses. Compression, caching and a CDN reduce it.
- Cross-AZ and cross-region traffic is charged between zones and regions, so chatty services in different zones add up. The pillar has a best practice, "Plan for data transfer", for this reason.
- Storage tiers: older, rarely read data can sit in a cheaper, slower class of storage.
- Over-provisioned databases: a database sized for last year's peak runs 24 hours a day.
- Log volume: logs are billed on ingest (when they are received) and storage. Logging every request at full detail costs real money.

## Unit cost
A monthly total tells you little. Divide it by what the service delivers, such as cost per million requests or per active user, and you can compare months, features and designs. If total cost doubles while users triple, unit cost fell and the system is healthy. If both double, nothing improved. The pillar's goal is "the best ratio between cost and business value", not the lowest bill.

## A cost estimate method
Extend the back-of-the-envelope method with price lines.

1. Write the traffic: average and peak requests per second, and the seconds in a month.
2. List each cost source: compute, database, storage, egress, logs, cross-AZ.
3. For each, write quantity times unit price. Mark every price "assume" and look up the real one later.
4. Add them, divide by requests to get the unit cost, and recompute.
5. Change one lever and see which line moves most.

## A worked example: a small service
All prices are assumed, not current. Assume 100 requests per second on average and 300 at peak, 30 days a month, an instance that handles 100 requests per second, a 60 percent utilization target, a 20 KB response and 1 KB of logs per request.

Capacity first.
1. Per-instance target load: 100 times 0.6 = 60 requests per second.
2. Instances for peak: 300 / 60 = 5.
3. One spare so a failed instance does not break the target: 6 instances.
4. If one fails, 5 are left with 500 requests per second of capacity against 300, so 60 percent load.

Traffic per month.
5. Seconds: 30 times 24 times 3,600 = 2,592,000.
6. Requests: 100 times 2,592,000 = 259.2 million.

Cost. Assume 730 hours in a month (the traffic figures use a 30-day month, 720 hours, a 1.4 percent difference we ignore).

| Line | Quantity and assumed price | Monthly |
| --- | --- | --- |
| Compute | 6 instances at $0.10 per hour: 6 x 73 | $438.00 |
| Database | 1 at $0.30 per hour: 0.30 x 730 | $219.00 |
| Storage | 500 GB at $0.10 per GB | $50.00 |
| Egress | 259.2 million x 20 KB = 5,184 GB at $0.08 per GB | $414.72 |
| Logs | 259.2 million x 1 KB = 259.2 GB at $0.50 per GB | $129.60 |
| Total | | $1,251.32 |

The sum is 438 + 219 + 50 + 414.72 + 129.60 = 1,251.32. Unit cost: 1,251.32 / 259.2 million requests = about $4.83 per million requests.

Egress is almost as large as compute and is the line one change can cut most, so test that lever. If compression and caching cut response bytes in half, egress is 5,184 / 2 = 2,592 GB, which is $207.36. That saves 414.72 minus 207.36 = $207.36. The new total is 1,251.32 minus 207.36 = $1,043.96, and the unit cost is about $4.03.

Headroom over time. The spare exists so the service stays under the 60 percent target with one instance down. Five instances carry 300 at target, which is already today's peak. Assume peak grows 10 percent a month: 330 after 1 month, so the spare is used up by month 1. Six healthy instances carry 6 x 60 = 360, and 363 after 2 months passes that too. To keep the rule, the seventh instance should be running by month 1. If approval takes a month, ask now.

A commitment. Assume baseline average load needs 100 / 60 = about 2 instances. If a one-year commitment is assumed to give 30 percent off, those two cost 2 x 73 x 0.7 = $102.20 instead of $146.00, saving $43.80 a month, and the other 4 stay on demand (paid by the hour with no commitment).

## What goes wrong
Forecasts that assume today's growth continues miss a launch or a viral event. Autoscaling that reacts in minutes cannot absorb a spike that lasts seconds. A committed baseline gets stranded when the service shrinks: you still pay for it after you stop needing it. A debug log level left on in production multiplies log cost.

## When it is the wrong tool
Detailed planning is wasted on a prototype or a service that costs less than an engineer's day: set a budget alert and move on. For spiky, unpredictable traffic, build headroom and fast scaling rather than a better forecast.

## Common mistake
Sizing for average load. Average here is 100 requests per second, which needs 2 instances, while the peak of 300 needs 5 and a spare. Size for the peak at the utilization target, then look at how much of the day you pay for the idle part.

```resources
docs | AWS Well-Architected Cost Optimization pillar | https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html | AWS | Four areas: cloud financial management, expenditure and usage awareness, cost-efficient resources, continuous optimization.
docs | AWS Well-Architected Framework | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html | AWS | The framework that now holds the pillars' guidance, including cost optimization.
```

```quiz
A service handles 100 requests per second per instance and the utilization target is 60 percent. Peak is 300. How many instances before spares? | 3, since 300 / 100 is exact ; 5, since each takes 60 at target ; 6, since a spare is always added | 1 | 300 / 60 = 5 instances. A spare for one failure would bring it to 6.
Total cost doubles and users triple. What happened to unit cost? | It fell, since cost per user went down ; It doubled along with the total cost ; It rose as users used more of it | 0 | Cost per user went from 1 to 2/3, so each user is cheaper to serve.
Which line is most often a surprise on a service that returns large responses? | Fixed storage charges for stored data ; The monthly fee on the instance type ; Egress, billed per GB sent out | 2 | Data leaving the network is billed per GB, so large responses at high volume make it the biggest line.
Peak is 300 and grows 10 percent a month. With all six instances healthy, the target carries 360. When is it exceeded? | After about 2 months, at 363 ; After 6 months of steady growth ; Never, since 360 is above 300 | 0 | 300 x 1.1 = 330, then 330 x 1.1 = 363, which is over 360.
```

```story
A team launches a small API and sizes it for the average load, two instances. The first marketing email triples traffic for an hour and the service falls over. They redo the plan: size for the peak at a 60 percent target, add a spare, and load test to 300 requests per second. The first bill shows egress as the largest line, so they turn on response compression. Next quarter they report cost per million requests and watch it fall as traffic grows.
```

```interview
How do you plan capacity for a new service? | I measure how much one instance handles before latency degrades, forecast peak load, and divide by a target utilization such as 60 percent to get instance count. I add a spare for failures and room for growth. Then I load test to the forecast, because an untested number is a guess. I revisit it as real traffic arrives.
Autoscaling or reserved capacity? | Both, for different parts. I commit to the baseline load that is always there, because a commitment lowers its price. I autoscale the peak above it, since I only pay while it runs. The trade-off is that a commitment can be stranded if demand shrinks, and autoscaling takes time to react.
The cloud bill doubled this month. How do you find out why? | I break the bill into lines: compute, database, storage, egress, cross-AZ traffic and logs. I look at which line grew and compare it with traffic. Then I compute cost per request to see if it is more traffic or a worse unit cost. Common causes are a larger egress line or a debug log level left on.
```
