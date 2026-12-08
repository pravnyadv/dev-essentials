# notification-system | Design a Notification System | 3 | 15
A notification system sends push messages, SMS and email to users on behalf of other services, through third-party providers. The hard parts are not the sending. They are respecting each user's preferences, keeping duplicates rare, keeping a marketing campaign from delaying a login code, and surviving a provider that fails.

## Use cases and constraints
In scope: other services ask us to notify a user from a template ("order shipped"), we choose the channels the user allows, we respect quiet hours (a window, such as 22:00 to 07:00 local time, when non-urgent messages wait), we send through external providers, and we record what happened to each message. Out of scope: an in-app inbox, running our own email servers (SMTP is the protocol email servers use) or phone-network gateways, and click analytics.

Constraints: a login code (an OTP, one-time password) must arrive in seconds. A marketing message may arrive an hour late. A message should almost never go out twice. A provider outage must not lose messages. Providers cap how fast we may send, and SMS costs money per message.

## Estimates
All numbers are assumptions.

1. Volume: 50 million daily users at 4 notifications each is 200 million a day.
2. Average rate: 200,000,000 divided by 86,400 seconds is about 2,315 a second.
3. Peak at 10 times average: about 23,100 a second.
4. Channel mix: 80% push, 15% email, 5% SMS. That is 160 million, 30 million and 10 million a day (they add to 200 million).
5. Peak per channel: push about 18,500 a second, email about 3,500, SMS about 1,157.
6. Push workers: at an assumed 500 sends a second per worker, 18,500 divided by 500 is 37, so run 40.
7. SMS vendor limit: at an assumed 500 a second per vendor account, 1,157 divided by 500 is 2.3, so 3 accounts or a queue that absorbs the peak.
8. SMS cost: 10,000,000 a day at an assumed $0.01 each is $100,000 a day. This is why SMS is the last channel tried, not the first.
9. Delivery records: 200,000,000 times 200 bytes is 40 GB a day, and 30 days is 1.2 TB.

## API and data model
```
POST /v1/notifications   { user_id, template: "order_shipped", data: {...},
                           priority: "high|normal|low", idempotency_key: "order-881:shipped" }
                         -> 202 Accepted { id }
GET  /v1/notifications/{id}   -> per-channel delivery states
POST /provider-callbacks/{provider}   (delivery receipts and bounces, which report an invalid address or a full mailbox)
```

Tables: `notifications (id, user_id, template, priority, idempotency_key UNIQUE, expires_at)`, `deliveries (notification_id, channel, provider, state, attempts, provider_msg_id, UNIQUE (notification_id, channel))`, `preferences (user_id, channel, enabled, quiet_start, quiet_end, timezone)`, `devices (user_id, device_token, platform)` and `outbox`. A device token is the address a push provider gives an app install. A unique constraint is a database rule that rejects a second row with the same value, so a duplicate insert fails. These constraints do the deduplication, as in [delivery guarantees](/sd/docs/async/delivery-guarantees). A delivery moves through the states QUEUED, SENDING, SENT, then DELIVERED or FAILED when the provider's receipt arrives.

## High level design
1. A caller posts a request. In one transaction we insert the `notifications` row (a repeated idempotency key hits the unique constraint and returns the first result) and an outbox row, using the [outbox pattern](/sd/docs/async/delivery-guarantees).
2. A relay (a small process that reads new outbox rows and publishes them to the queue) publishes outbox rows to a planner queue.
3. The planner, a service that decides what to send to this user and when, loads preferences, drops disabled channels, renders the template in the user's language, and either enqueues the message or schedules it for the end of quiet hours. Most notifications go out on one channel, the first the user allows in the order push, email, SMS, and a high-priority message that is not acknowledged falls back to the next. A security alert may use several channels at once. Each channel send is one row in `deliveries`.
4. Each channel has a [priority queue](/sd/docs/cloud-messaging/priority-and-ordering) with high, normal and low lanes. Channel workers [compete for messages](/sd/docs/cloud-messaging/competing-consumers), check the per-user limit, and call the provider with a timeout.
5. Provider receipts arrive on the callback endpoint and move the delivery state.

```mermaid One request becomes one delivery per channel, taken from priority lanes and sent through a provider with a fallback
flowchart TD
  API[Notification API] --> DB[(Notifications and outbox)]
  DB --> PL[Planner]
  PL -->|preferences and quiet hours| Q[Channel priority queues]
  Q --> W[Channel workers]
  W --> P1[Provider A]
  W -.->|if A is failing| P2[Provider B]
  P1 --> CB[Provider callbacks]
  CB --> DB
  class P2 warn
```

## Preferences, quiet hours and templates
Check preferences before anything is queued, so a disabled channel costs nothing. Quiet hours are evaluated in the user's time zone, so store the zone, not an offset (offsets change with daylight saving). Security and OTP messages ignore quiet hours. Templates live in a store keyed by name, channel and language, so a service sends `order_shipped` plus data and never builds message text. A missing language falls back to a default.

## Retry, dedupe and failover
Provider errors fall into two kinds. Transient ones (a timeout, a 5xx, which is a server error on their side, or a 429 from the provider) are retried. Permanent ones (an invalid device token, an unsubscribed address) are not: mark the device token dead and stop. Retries use [exponential backoff with jitter](/sd/docs/reliability/timeouts-and-retries): wait a random time between 0 and the smaller of a cap and base times 2 to the power of the attempt. We assume base 1 second, cap 60 seconds and 5 attempts: base 1 second doubling gives waits up to about 1, 2, 4, 8 and 16 seconds, so the 60-second cap does not bind here. AWS describes why the random part matters: without it, every failed client retries at the same moment. A message past its `expires_at` is dropped, since a code that arrives after it expired is noise.

The same message can reach a worker twice (a lost ack, a redelivery). The worker claims it with a conditional update, a write that only applies if the row is still in the expected state: `UPDATE deliveries SET state='SENDING' WHERE id=:id AND state='QUEUED'`. If it changes 0 rows, another worker has the message, so this one drops it. One gap remains: the worker calls the provider, then crashes before writing SENT. The retry sends again. If the provider accepts our delivery id as its own idempotency key, pass it. If not, accept a rare duplicate rather than a lost message.

Failover applies to SMS and email, where several vendors exist. Push to an iPhone goes through Apple Push Notification service (APNs) and to Android through Firebase Cloud Messaging (FCM), so there is no second provider for the same device. A [circuit breaker](/sd/docs/reliability/circuit-breakers) per provider opens when most calls fail, and new messages go to provider B. Failover has a cost: if A timed out after actually sending, B sends a second SMS.

Per-user limits stop a bug or a campaign from flooding one person: for example at most 3 marketing messages a day and 10 messages of any kind an hour. The counters are the same token bucket as in [rate limiting](/sd/docs/reliability/rate-limiting). A separate outbound limit per provider honours their cap.

## A worked example: a login code during a campaign
Assume a 10 million user push campaign starts at 12:00:00 in the low lane. Push capacity is 40 workers times 500 a second, which is 20,000 a second. At full speed the campaign takes 10,000,000 divided by 20,000, which is 500 seconds.

1. At 12:01:00, 60 seconds in, 1,200,000 messages have gone (60 times 20,000). 8,800,000 remain.
2. A user asks for a login code. It enters the high lane.
3. With one plain queue the code waits behind 8,800,000 messages: 8,800,000 divided by 20,000 is 440 seconds, over 7 minutes.
4. With lanes, the next free worker takes the high message first. The wait is about one send time, assumed at 200 ms.

Strict high-first can starve the low lane when high traffic is steady, so reserve some capacity for it.

Quiet hours example: a normal-priority "order shipped" event arrives at 17:00 UTC for a user in UTC+5:30. Local time is 22:30, inside quiet hours that end at 07:00. The planner schedules it for 07:00 local, which is 01:30 UTC the next day, a wait of 8 hours 30 minutes. An OTP at the same moment goes out at once.

## What goes wrong: a provider degrades and duplicates appear
Symptoms: SMS latency climbs from under 2 seconds to 30 seconds, the retry count rises, and users report getting the same code twice. Confirm by grouping deliveries by `notification_id` and `channel` and counting attempts above 1, then comparing the provider's own send log with our SENT rows. The cause is usually the timeout gap: the provider sent the message but its reply was slow, so we retried or failed over. The fixes: set the timeout above the provider's real p99, pass our delivery id as their idempotency key where supported, open the circuit breaker only after a sustained failure rate, and for an OTP try the next channel only after the first channel fails, not all of them at once.

## Scaling the design
Partition queues by channel and priority, then scale each worker pool alone: push needs 40, SMS needs few but is capped by the vendor. Shard `deliveries` by `user_id` so a user's history sits together. A large campaign should not enter as 10 million API calls. Accept one campaign request and let the planner expand it in batches, which keeps the API fast and lets the planner pace the expansion.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| Call the provider inline from the caller | Simple | No retry, no dedupe, caller blocks on a slow provider | A prototype |
| One queue for everything | Easy to run | A campaign delays a login code | Single priority |
| Lanes per channel (chosen) | Isolation and priority | More queues to run | Mixed urgency |
| Exactly-once with a distributed transaction | No duplicates in theory | A provider cannot join the transaction | Not available here |

At-least-once with deduplication is the realistic target, because an external provider cannot take part in our transaction.

## Follow-up questions
1. What changes at 10 times the volume? The queues and workers scale out, but the provider caps do not. I would add more vendor accounts, spread SMS across vendors, and keep low-priority sends behind high ones. Cost grows with SMS, so I would push users toward push and email.
2. The database holding the outbox is down. What happens? Callers get an error and retry with the same idempotency key, so nothing is sent twice. Messages already in the queues keep flowing. When the database returns, the relay resumes from the oldest unpublished outbox row.
3. A user says they never got an email. How do you find out? Look up the delivery row by notification id. If the state is SENT, check the provider's receipt or bounce record. If there is no row, the planner dropped it, and the preferences or quiet-hour rule explains why.
4. How do you cut cost? Send the cheapest channel the user allows first and fall back to SMS only for high-priority messages that were not delivered or not acknowledged. Drop a message once it expires. Group low-priority messages into one digest.
5. Marketing wants to ignore quiet hours for one sale. Quiet hours are a user's choice, so the answer is no for marketing. I would let them change the send time, and keep the OTP and security exception for messages the user asked for.

```card Notification System
Requirements | Send push, SMS and email from templates through providers, respecting preferences and quiet hours, with no duplicates and a delivery status for each message.
Scale | About 200 million notifications a day, 2,315 a second on average and 23,100 at peak, with 10 million message campaigns.
Key decision | One priority queue per channel, a unique key per notification and channel for dedupe, and backoff plus a second provider for failures.
Main risk | A provider that sends but answers slowly causes retries and failover that deliver a message twice.
```

## Common mistake
Sending inline from the calling service. The first slow provider call then slows the caller, a retry loop duplicates messages, and a campaign has no way to wait behind an OTP.

```resources
docs | Idempotent requests | https://stripe.com/docs/api/idempotent_requests | Stripe | How an idempotency key lets a client retry safely, and how the server compares the repeated parameters.
article | Timeouts, retries, and backoff with jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | Amazon Builders' Library | Why retries need backoff and a random delay, and what happens without them.
docs | RFC 6585, section 4: 429 Too Many Requests | https://datatracker.ietf.org/doc/html/rfc6585 | IETF | The status providers use to say we sent too fast, with the Retry-After header.
docs | Sending notification requests to APNs | https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns | Apple | Push to iPhones goes through Apple's service, so there is one provider per platform.
docs | Firebase Cloud Messaging | https://firebase.google.com/docs/cloud-messaging | Google | The push service for Android and other platforms.
```

```quiz
A login code and a 10 million message campaign share one queue. What goes wrong? | The code waits behind the campaign for minutes ; The whole campaign is rejected outright by the SMS provider ; The same code is sent twice to the user by mistake | 0 | One plain queue serves messages in arrival order, so urgent work waits behind bulk work. Separate lanes fix it.
A worker calls an SMS provider, which times out, and the retry reaches the user too. Which design reduces this duplicate? | Retry with a longer exponential backoff ; Pass our delivery id as the provider's idempotency key ; Wait for the provider's receipt before every retry | 1 | The timeout hides whether the send happened. An idempotency key lets the provider recognise the repeat and skip it.
A user in UTC+5:30 has quiet hours from 22:00 to 07:00. A normal message is ready at 17:00 UTC. When does it go out? | At 17:00 UTC, because the user is awake ; At 07:00 UTC the next day ; At 01:30 UTC the next day | 2 | 17:00 UTC is 22:30 local, inside quiet hours. 07:00 local is 01:30 UTC.
```

```story
A shop's flash sale sends 8 million push messages at noon. At 12:02 a customer taps "Forgot password" and waits for a code that sits behind 6 million sale messages in the same queue. She gives up and leaves. The team splits the queue into high, normal and low lanes, and at the next sale her code arrives in under two seconds.
```

```interview
How do you stop a notification going out twice | I give every request an idempotency key with a unique constraint, so a repeat returns the first result. Each channel delivery has its own row, unique on notification and channel, and a worker claims it with a conditional update from QUEUED to SENDING. A redelivered message finds the row already claimed and is dropped. A crash between the provider call and the SENT write can still repeat a send, so I pass our delivery id to the provider when it supports it.
Why use separate priority lanes instead of one queue | A campaign of millions would delay a login code that must arrive in seconds. With lanes, a free worker always takes the high lane first, so an OTP waits about one send instead of minutes. The cost is more queues to run. I also watch that bulk work in the low lane still makes progress.
Users report the same SMS twice during a provider slowdown. What do you check | I group delivery rows by notification and channel and count attempts above one. Then I compare the provider's send log with our SENT rows to see whether they sent before we timed out. If so, my timeout is too short or failover fired too early. I raise the timeout above their real p99, pass our delivery id as their idempotency key, and open the breaker only after a sustained failure rate.
```

# search-autocomplete | Design Search Autocomplete | 3 | 15
Search autocomplete shows the most likely completions of the text a user has typed so far, within a few tens of milliseconds. The design is a precomputed lookup: the expensive work (ranking queries) happens offline, so each request reads one ready-made list.

## Use cases and constraints
In scope: as the user types, return the top 10 suggestions for the prefix, ranked by how often people search for them, and reflect a sudden trend within minutes. Out of scope for the first version: spelling correction, personalisation, and suggestions in many languages at once.

Constraints: the answer must arrive well under 100 ms including the network, since typing feels broken beyond that. Suggestions must never include offensive or dangerous terms. Slightly stale rankings are fine.

## Estimates
All numbers are assumptions.

1. Users: 20 million a day, 4 searches each, so 80 million searches a day.
2. Without care: 12 keystrokes per search means 960 million requests a day, or 960,000,000 divided by 86,400, about 11,100 a second.
3. With a client wait (debounce, covered below) of about 5 requests per search: 400,000,000 a day, about 4,630 a second.
4. Peak at 3 times average: about 13,900 a second.
5. If a CDN answers 60% of those, the origin sees 40%: 13,889 times 0.4, about 5,600 a second.
6. Logs: 80,000,000 searches at 100 bytes is 8 GB a day.
7. Index: assume 20 million stored prefixes, each with 10 suggestions at 30 bytes, so 300 bytes. 20,000,000 times 300 is about 6 GB plus the keys.

The index fits in one machine's memory. We shard it for traffic and for availability, not for size.

## API and data model
```
GET /v1/suggest?q=net&limit=10
-> { "prefix": "net", "suggestions": [ { "text": "netflix", "score": 9400 }, ... ] }
```

One call, no other endpoints. Offline, a table `query_counts (query, day, count)` is built from the search logs. The serving index maps a prefix to its list of top suggestions.

## High level design
Two paths. The serving path is a read: client, CDN, suggest service, prefix index. The build path is offline: search logs go to a counting job, which produces a new index snapshot that is checked and loaded into the servers.

```mermaid The read path is one lookup, the build path ranks queries offline and swaps in a checked snapshot
flowchart LR
  C[Client with debounce] --> CDN[CDN]
  CDN --> S[Suggest service]
  S --> IDX[(Prefix index)]
  S --> TR[(Trending overlay)]
  LOG[Search logs] --> JOB[Batch counting job]
  LOG --> STR[Stream counter]
  JOB --> CHK[Validate snapshot]
  CHK --> IDX
  STR --> TR
```

## The prefix index
Three ways to answer "which queries start with this prefix, best first".

A trie (a prefix tree, one node per character) finds a prefix by walking one node per typed character. Storing the top 10 at every node makes the answer immediate. It shares storage between prefixes, but each node stores links (pointers) to its children, which costs more memory per entry than flat data.

A map from prefix to its top-k list (the 10 best) needs one hash lookup and is trivial to ship as a file. It stores every prefix separately, which is fine at 6 GB.

A sorted list of queries searched by binary search (repeatedly halving the range, like finding a word in a dictionary) finds the range for a prefix quickly, but ranking the whole range at request time is slow for short prefixes, since "a" matches millions of queries. So we precompute.

We choose the map. It is immutable (never changed after it is built), so readers never wait on a writer and need no locks. A new index is built on the side, and the service switches to it by changing one reference in a single step.

## Ranking and the update pipeline
Each night a batch job counts queries over the last 7 days and writes the top 10 for each stored prefix. Rare queries are dropped, which keeps the index small (the 20 million prefixes assume this). Every few minutes a stream counter counts queries in the last 10 minutes and publishes a small overlay of rising terms.

At request time the service merges both lists. Our rule: a term's score is the larger of its 7-day hourly rate and its last-10-minute rate scaled to an hour. Taking the larger value lets a breaking term jump up and lets it fall off about ten minutes after the burst ends, since the window is 10 minutes.

Filtering offensive terms happens twice. The build job drops blocklisted terms. The service also checks every suggestion against a small live blocklist, so a newly found bad term disappears in minutes without waiting for a rebuild. Google publishes the kinds of predictions it removes (dangerous, hateful and explicit content, among others), a useful checklist for what to block.

## Caching and the client
A suggestion for "net" is the same for everyone, so it is cacheable. The response carries `Cache-Control: public, max-age=300`, and the CDN serves repeats. The client helps too. Debounce means waiting until the user pauses for about 150 ms (assumed) before sending, so typing "netflix" quickly sends one request, not seven. The client also keeps answers by prefix in memory, so backspacing costs nothing, and cancels a request that a newer keystroke makes obsolete. Prefixes of one or two characters are few (26 letters plus 10 digits is 36 for one character, about 1,300 for two), so they can be cached for hours or shipped inside the app.

## Sharding by prefix
All suggestions for a prefix live on one shard, so a request touches one machine. Both a hash and a range do that, since a request looks up one exact prefix. We choose ranges. As a user types n, ne, net, each keystroke is a different prefix. With a hash those requests scatter across shards. With ranges they usually hit the same shard, so one warm cache serves the whole typing session. The cost is a routing table (a list such as "a to c on shard 1") that hash sharding would not need. Characters are not evenly used, so "th" gets far more traffic than "zq". Choose range boundaries from the logs so each shard gets about the same traffic, and keep a small routing table that clients or the service consult. A shard has replicas, and the routing table moves a range if it grows hot.

## A worked example: a breaking term
For the prefix "wor", the nightly job has 7-day counts. We convert to an hourly rate by dividing by 168 hours.

1. world cup: 67,200 divided by 168 is 400 an hour.
2. word: 55,440 divided by 168 is 330 an hour.
3. work: 48,720 divided by 168 is 290 an hour.
4. At 20:00 a final is on. The stream counter sees 1,200 searches for "world cup final" in 10 minutes, so its rate is 1,200 times 6, which is 7,200 an hour.
5. The merge takes the larger value for each term. "world cup final" scores 7,200 and goes first, ahead of "world cup" at 400.
6. About ten minutes after the match ends, the 10-minute count falls to nearly zero, and the term drops back to its batch score.

The next nightly job includes the term in its 7-day count, but its effect is spread over 168 hours, so the batch score stays modest.

## What goes wrong: a bad snapshot is loaded
The nightly job fails partway. It writes a file with 10% of the usual prefixes, and the servers load it. Symptoms: the share of requests returning no suggestions jumps from about 1% to 40%, and the CDN caches those empty answers for 5 minutes. Confirm by comparing the new snapshot's prefix count with the last one and checking the empty-response rate by build version. Fix: roll back to the previous snapshot. Prevent it by validating before the swap: the prefix count must be within 10% of the old one, a set of known prefixes must return results, and servers keep the old snapshot until the check passes. Also do not cache empty responses at the CDN for long.

## Scaling the design
At 10 times the traffic, the CDN and replicas absorb it, since the data is read-only and small. The index grows with the number of distinct prefixes, not users. A new language needs its own index and its own blocklist, built the same way. Personalisation, the usual follow-up, adds a second source: the user's recent searches, kept on the device or in a profile store, placed ahead of the global list. The shared global list remains cacheable, and only the merge happens per user.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| Trie with top-k at each node | Shares prefixes, immediate answer | Pointer-heavy, harder to ship and swap | Memory is tight |
| Prefix map of top-k lists (chosen) | One lookup, a file to ship, atomic swap | Stores every prefix | Index fits in memory |
| Query the database with `LIKE 'net%'` (starts with net) | No new system | Slow at volume, ranks at request time | A small site |
| Search engine completion suggester | Built in | Ranking and trending are yours to bolt on, more to run | You already run the engine |

Elasticsearch, a popular search engine, documents a completion suggester built for search-as-you-type, which is a reasonable start for a small system.

## Follow-up questions
1. What changes at 10 times the traffic? The CDN hit rate matters most. I would raise the cache time for short prefixes, add replicas of the index, and keep the data read-only so replicas need no coordination.
2. A shard dies. What do users see? The routing table sends its range to a replica. If none answers within the time budget, the client shows no suggestions, and search itself still works. Autocomplete is an aid, so failing quietly is correct.
3. A new offensive term starts trending. How fast is it gone? The live blocklist is checked on every response, so a few minutes after someone adds it. Only the nightly rebuild takes it out of the stored lists for good.
4. How do you keep cost down? Debounce cuts requests by more than half in our estimate. The CDN answers most of the rest, and the batch job runs once a day.
5. Can someone game the suggestions? Yes, a term typed by a handful of users can be gamed. Require a minimum number of distinct users before a term can appear, so one script cannot promote a phrase.

```card Search Autocomplete
Requirements | Return the top 10 completions of a typed prefix in well under 100 ms, rank by popularity, show trends within minutes and never show blocked terms.
Scale | About 4,630 requests a second on average and 13,900 at peak, with a 6 GB prefix index and 8 GB of logs a day.
Key decision | Precompute the top 10 for each prefix offline, serve it from a memory map sharded by prefix range, and overlay a small trending list.
Main risk | A broken snapshot goes live and empties the suggestions for everyone, so builds are validated before the swap.
```

## Common mistake
Computing the ranking at request time with a database query on every keystroke. It works with ten test queries and collapses at thousands of requests a second.

```resources
article | Trie | https://en.wikipedia.org/wiki/Trie | Wikipedia | Definition of the prefix tree and how lookup walks one node per character.
docs | Search suggesters, completion suggester | https://www.elastic.co/guide/en/elasticsearch/reference/current/search-suggesters.html | Elastic | A built-in search-as-you-type feature, useful as a baseline.
docs | Autocomplete policies | https://support.google.com/websearch/answer/7368877 | Google | The categories of predictions a large search engine removes, a checklist for a blocklist.
docs | Cache-Control | https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control | MDN | The max-age and public directives that let a CDN cache a suggestion response.
```

```quiz
Why precompute the top 10 for each prefix instead of ranking on request? | Ranking all matches is slow for short prefixes ; A CDN cannot cache a ranked list ; A trie cannot hold more than a few million entries | 0 | A short prefix such as "a" matches millions of queries, so ranking them on every keystroke cannot meet a 100 ms budget.
A client types "netflix" in one quick burst. With a 150 ms debounce, how many requests does it send? | One request per letter typed ; None until the user presses Enter ; About one, after the pause | 2 | Debounce waits until typing pauses, then sends one request for the current text.
A term has a 7-day rate of 400 an hour and 1,200 searches in the last 10 minutes. What is its recent rate per hour? | 1,200 times 6, which is 7,200 ; 1,200 divided by 6, which is 200 ; 1,200 times 60, which is 72,000 | 0 | There are six 10-minute periods in an hour, so multiply by 6.
```

```story
At 9 pm a celebrity announces a surprise album. Searches for the name jump from a trickle to hundreds a minute, but the suggestion list is built each night, so people typing the name see last week's terms. The team adds a stream counter that publishes a trending overlay every few minutes, and the next announcement shows up in suggestions within ten minutes.
```

```interview
Why store the top suggestions for each prefix instead of searching live | A short prefix like "a" matches millions of queries, so ranking them at request time would blow a 100 ms budget. I rank offline and store the top 10 for each prefix, so a request is one lookup in memory. The cost is some staleness, which I cover with a small trending overlay. The index is only about 6 GB in my estimate, so it fits in memory.
How do you shard the index and why not by hash | I shard by prefix range so every suggestion for a prefix is on one machine and a request touches one shard. A hash would also hit one shard, since a request is one exact prefix, but it scatters the prefixes typed one after another; a range keeps consecutive keystrokes on one shard, at the cost of a routing table. The other cost is uneven traffic, since "th" is far busier than "zq", so I choose the range boundaries from the logs and keep a routing table I can change.
After a nightly build, many users get no suggestions. What do you do | I check the empty-response rate by build version and compare the new snapshot's prefix count with the old one. If the new file is much smaller, I roll back to the previous snapshot and clear the empty answers cached at the CDN. Then I add a validation step so a snapshot is only swapped in when its size and a set of known prefixes look right.
```

# rate-limiter-design | Design a Distributed Rate Limiter | 3 | 15
A distributed rate limiter decides, for every request at many servers, whether a client has used its allowance. The algorithms are in the [rate limiting](/sd/docs/reliability/rate-limiting) lesson. This lesson designs the service around them: where it runs, where counts live, and what happens when Redis, a clock or a region misbehaves.

## Use cases and constraints
In scope: limit requests per key (an API key, a user id or an IP address for anonymous traffic) across a fleet of gateway servers, with different limits per plan and per endpoint, rule changes without a deploy, and clear rejections. Out of scope: bot detection and DDoS defence, which need other tools.

Constraints: the check must add little latency (a few milliseconds at most), limits must hold across all servers, and the limiter must not become the outage. A small overshoot is acceptable. A wrong rejection of a paying customer is not.

## Estimates
All numbers are assumptions.

1. Traffic: 50,000 requests a second across 10 gateway nodes, 5,000 per node.
2. Each request makes one limiter check, so 50,000 limiter calls a second.
3. Active keys: 5 million. State per key is two fields (tokens, timestamp) at an assumed 100 bytes with overhead: 5,000,000 times 100 is 500 MB.
4. Redis capacity: assume one primary handles 100,000 script calls a second. 50,000 divided by 100,000 is half a primary at peak. We run 2 primaries for headroom and failure isolation, with a replica each.
5. Latency: a call inside one data center is about 1 ms (assumed). The timeout is 5 ms.

State is small. The scarce resource is Redis round trips, not memory.

## API and data model
The limiter is a function the gateway calls: `check(key, rule) -> { allowed, remaining, retry_after_seconds }`. A rule is data: `{ id, key_template: "plan:{plan}:user:{user_id}", capacity: 100, refill_per_sec: 50 }`. Rules are stored in a database, read by each gateway node into memory and refreshed on a timer (every 30 seconds, assumed) or by a push. See [external configuration](/sd/docs/cloud-architecture/config-and-consolidation) for this pattern. Counter state lives only in Redis under one key per client and rule.

## High level design
```mermaid Each gateway node asks Redis for one atomic check and answers 429 when the bucket is empty
flowchart TD
  C[Client] --> G[Gateway node]
  G --> RC[Local rule cache]
  G -->|one script call| R[(Redis token buckets)]
  R --> G
  G -->|allowed| B[Backend service]
  G -->|empty bucket| X[429 and Retry-After]
  RS[(Rules store)] -.->|refresh| RC
  class X bad
```

Where the check runs:

| Placement | Strength | Weakness |
| --- | --- | --- |
| Gateway | One place, rejects before backend work | Only sees edge traffic, a hop for every request |
| Sidecar next to each service | Limits service-to-service calls too | More processes to run and update |
| Library in each service | No extra hop | Every language and version must stay consistent |

We choose the gateway for client traffic, as in [gateways](/sd/docs/scaling/reverse-proxies-and-gateways). A sidecar suits internal limits ([sidecar and ambassador](/sd/docs/cloud-architecture/sidecar-and-ambassador)).

Algorithms in one line each (details in the concept lesson):

| Algorithm | State per key | Bursts | Pick it when |
| --- | --- | --- | --- |
| Fixed window counter | One integer | Allows 2 times the limit at a boundary | Coarse protection is enough |
| Sliding window counter | Two integers | Smoothed, approximate | You want smooth limits cheaply |
| Token bucket | Tokens plus a timestamp | Allows a set burst | APIs where short bursts are normal |

A fixed window counts requests in each clock minute and resets at :00. A client can send the full limit at 12:00:59 and again at 12:01:00, which is twice the limit in two seconds. A sliding window weighs the previous minute's count by how much of it still overlaps the last 60 seconds, which removes that jump.

We choose the token bucket. It allows bursts and stores only two values.

## Counters in Redis
Do not read, compute and write from the gateway: two nodes will read the same tokens and both allow. Redis's own docs show the simple version: INCR adds 1 to a counter, EXPIRE makes the counter delete itself after some seconds, and MULTI/EXEC runs both commands as one unit. The docs note that doing INCR and EXPIRE as separate calls can leak the key until the same client returns, if the client dies between them. For a token bucket, we need to read, refill and write as one step, so use a Lua script. Redis guarantees a script's atomic execution: while it runs, other activity waits.

```lua
-- KEYS[1] bucket key; ARGV[1] capacity, ARGV[2] refill per second, ARGV[3] cost
local t = redis.call('TIME')
local now = t[1] * 1000 + math.floor(t[2] / 1000)  -- milliseconds, from Redis
local s = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local cap, rate, cost = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local tokens = tonumber(s[1]) or cap
local ts = tonumber(s[2]) or now
tokens = math.min(cap, tokens + math.max(0, now - ts) * rate / 1000)
local allowed = tokens >= cost
if allowed then tokens = tokens - cost end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000))
local retry = 0
if not allowed then retry = math.ceil((cost - tokens) / rate) end
return { allowed and 1 or 0, math.floor(tokens), retry }
```

Points about it. A missing key means a full bucket, so the key can expire once the bucket would have refilled, which is cap divided by rate seconds. The gateway sends the script with EVALSHA (run a script Redis already stored, by its hash) and re-sends the full script if Redis replies that it does not know it, which happens after a restart or failover. Reading the clock with TIME inside the script gives every gateway the same clock (current Redis versions allow it; check yours). Use one key per call, so the script also works if Redis is split across several servers (Redis Cluster).

## Clock skew
If each gateway node used its own clock to refill, two nodes 300 ms apart would disagree on how many tokens exist, and a fixed window would start at different instants. Taking the time from Redis TIME inside the script gives all nodes one clock. The refill uses `max(0, now - ts)` so a clock that steps backwards never removes tokens.

## Failure mode: fail open or fail closed
If Redis is down or slow, the gateway has two choices.

Fail open means allow the request. The system stays up, and limits are off for a while. Fail closed means reject. Limits hold, and a Redis fault becomes a full outage. For a general API, fail open is usually right, as the [rate limiting](/sd/docs/reliability/rate-limiting) lesson explains. For endpoints where abuse costs money or harm (SMS sending, password attempts), fail closed.

A middle path: when Redis times out, each node enforces a local in-memory limit of `limit divided by nodes`. With a limit of 100 a second per key and 10 nodes, each node allows 10 a second. This is safe if traffic spreads evenly, and rough if not. Either way, set a 5 ms timeout and count every fallback so you can see it.

## Multi-region
A region is a data center area, and calls between regions are slow (assume 80 ms).

| Design | Overshoot | Cost |
| --- | --- | --- |
| One global Redis | None | 80 ms added to far regions, one region's outage affects all |
| Local limit per region (a share of the global limit) | None, total can never exceed the sum | A client concentrated in one region is limited early |
| Local counters, synced every second | Up to (regions minus 1) times the limit per sync interval | Sync traffic, more complexity |

For the third row, with 3 regions and a limit of 100 a second, each region could admit up to 100 before hearing from the others: 3 times 100 is 300, which is 200 over the limit. We choose local limits with quotas (for example 50, 30 and 20 by traffic share) and rebalance them from usage every minute. A client's total can never go above 100.

## Hot keys
One huge customer or one attacker can send 20,000 requests a second under one key. All of those hit one Redis key on one primary, and no number of shards helps. The fix is a lease: a gateway node asks Redis for a batch of 100 tokens and spends them locally. 20,000 requests a second at 100 tokens a lease is 200 Redis calls a second, down from 20,000. The cost is that unspent tokens sit on a node, so size the lease as a small fraction of the limit and shrink it as the bucket nears empty. Block clearly abusive keys at the edge before they reach Redis.

## Response headers
A rejected request gets status 429 Too Many Requests. RFC 6585 says the response should explain the condition and may include a Retry-After header. Retry-After carries a whole number of seconds or a date. Our script returns the wait in seconds, rounded up. Many APIs also send a remaining-count header on every response so clients can slow down before hitting the limit. These names are convention rather than part of RFC 6585, so document yours.

## A worked example: a burst on one key
Rule: capacity 10, refill 5 tokens a second. Key `user:7` has no state, so it is treated as full.

1. At t = 0, 12 requests arrive. The first 10 each take one token and pass. The bucket is at 0.
2. The 11th and 12th are rejected. The wait for one token is 1 divided by 5, which is 0.2 seconds, rounded up to `Retry-After: 1`.
3. At t = 1 s the script adds 1,000 ms times 5 divided by 1,000, which is 5 tokens. 5 more requests pass.
4. After 2 quiet seconds the bucket would hold 10 tokens again (the cap). That is also how long the key lives (10 divided by 5 is 2 seconds), after which Redis drops it.

## What goes wrong: Redis slows down
A latency spike on one primary raises every limiter call from 1 ms to 200 ms. Each gateway thread waits, the connection pool fills, and the whole API times out even though the backend is healthy. Symptoms: API latency tracks the limiter call latency, and the 429 rate is flat. Confirm by comparing gateway latency with Redis command latency. Fixes: the 5 ms timeout and a fail-open or local fallback, a circuit breaker around the limiter ([circuit breakers](/sd/docs/reliability/circuit-breakers)), and an alert on the fallback count. A rule written too low causes the opposite problem, a spike in 429s to paying customers, so roll rules out in a log-only mode first (count what would be rejected but allow everything, then switch on rejecting).

## Scaling the design
Each check touches one key, so counters spread by key hash across Redis primaries, and gateway nodes hold no shared state. The follow-up questions below cover ten times the load.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| In-memory limit on each node | No extra hop, fast | Total limit is the limit times nodes | Coarse protection |
| INCR plus EXPIRE counter | Simplest Redis use | Fixed window edge doubling | Loose limits |
| Lua token bucket (chosen) | Atomic, burst control, one clock | Script to maintain, hot keys | Per-client API limits |
| Sticky routing so one node sees each client | Local counting | Uneven load, a node loss resets counts | Few big clients |

## Follow-up questions
1. What if traffic grows 10 times? Add Redis primaries, since keys spread by hash. Hot keys move to leases so one key does not decide the load. Gateway nodes scale out freely.
2. A Redis primary fails over. What happens to counts? The replica takes over, and replication is asynchronous, so the last moments of counts may be missing, which means a short window of extra allowance. That is acceptable for a limiter. The gateways reload the script on the first unknown-script reply.
3. How do you change a limit for one customer right now? Update the rule in the rules store. Each node picks it up within the refresh interval. A push for urgent cases shortens that further.
4. How do you cut cost? Leases cut Redis calls most for heavy keys. Skip the check for internal traffic. Keep key state small and let it expire.
5. A customer says they were limited unfairly. How do you check? Log each rejection with key, rule and bucket state. Compare their request rate with the rule's refill and capacity. A client sending steady traffic just above the refill rate will be limited by design.

```card Distributed Rate Limiter
Requirements | Limit requests per client across many gateway nodes with rules per plan, answer 429 with Retry-After, and never take the API down.
Scale | 50,000 checks a second over 5 million keys, about 500 MB of state and 2 Redis primaries.
Key decision | A token bucket in one Redis Lua script per check, with time taken from Redis, and fail open with a local fallback limit.
Main risk | A slow Redis stalls every request, and one hot key overloads a single primary.
```

## Common mistake
Reading the counter, deciding in the gateway and writing it back. Two nodes read the same value and both allow, so the real rate is higher than the limit, and it gets worse as nodes are added.

```resources
docs | INCR, pattern: rate limiter | https://redis.io/docs/latest/commands/incr/ | Redis | Shows the INCR and EXPIRE limiter, and the race when they are separate calls.
docs | Redis Lua scripting | https://redis.io/docs/latest/develop/programmability/eval-intro/ | Redis | States that a script runs atomically, that keys must be passed in, and that scripts may need reloading.
docs | RFC 6585, section 4: 429 Too Many Requests | https://datatracker.ietf.org/doc/html/rfc6585 | IETF | Defines the status code and the optional Retry-After header.
docs | Retry-After | https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After | MDN | The two forms of the header: seconds or a date.
article | Scaling your API with rate limiters | https://stripe.com/blog/rate-limiters | Stripe | A production token bucket on Redis, with advice to fail open and add a kill switch.
```

```quiz
Why does the limiter use one Lua script instead of GET then SET from the gateway? | Lua is simply faster than any single Redis command call ; The script reads and writes as one atomic step ; A script keeps counters for all keys in one place | 1 | Two nodes using GET then SET can both read the last token and both allow. A script runs without other commands in between.
Rule: capacity 10, refill 5 a second. The bucket is empty. What Retry-After does the script return for one token? | 1 second, as 0.2 rounds up ; 0 seconds, as one token is nearly ready ; 5 seconds, as the refill rate is 5 | 0 | One token takes 1 divided by 5, which is 0.2 seconds, and the header is a whole number of seconds, rounded up.
Three regions each admit up to 100 a second before syncing, with a global limit of 100. What is the worst overshoot? | 100 over the limit ; 200 over the limit ; 300 over the limit | 1 | 3 times 100 is 300 requests admitted, which is 200 more than the limit.
```

```story
A partner's integration has a retry bug and sends 20,000 requests a second under one API key. The limiter's Redis primary pegs its CPU on that single key, and its latency climbs for every other customer. The team has the gateway lease 100 tokens at a time for that key, and Redis sees 200 calls a second instead of 20,000.
```

```interview
Why a Lua script for the counter | A token bucket needs read, refill and write as one step. If gateway nodes do those separately, two nodes read the same last token and both allow. Redis runs a script atomically, so the check and the update cannot interleave. I take the time from Redis inside the script, so every node uses one clock and I avoid clock skew.
Fail open or fail closed when Redis is down | For a general API I fail open, with a short timeout and a local per-node limit of the global limit divided by the node count, because a limiter fault should not become an outage. For endpoints where abuse costs money, such as sending SMS or password attempts, I fail closed. Either way I count every fallback and alert on it.
One key makes up most of the traffic and Redis is overloaded. What do you do | I confirm one key dominates by looking at calls per key. All its checks hit one key on one primary, so more shards do not help. I let each gateway node lease a batch of tokens, say 100, and spend them locally, so 20,000 requests a second becomes about 200 Redis calls a second. I keep the lease small against the limit, and block clearly abusive keys at the edge.
```

# payment-system | Design a Payment System | 3 | 15
A payment system moves money once, and only once, even though networks drop messages and payment providers answer slowly or not at all. The design rests on four ideas: an idempotency key on every request, an explicit state machine per payment, a double-entry ledger, and a reconciliation job that checks your records against the provider's.

## Use cases and constraints
In scope: a customer pays a merchant by card, the system records the result, the merchant can refund, and finance can trust the books. We call an external payment service provider (PSP, a company such as Stripe that talks to the card networks for you). Out of scope: fraud scoring, payouts to bank accounts and currency conversion.

The hard constraints are correctness ones. Never charge twice. Never lose a payment that the PSP accepted. Never store card numbers. Latency matters less than in other designs: a payment that takes 3 seconds is fine, one that is wrong is not.

## Estimates
All numbers are assumptions.

1. Volume: 10,000,000 payments a day.
2. Average rate: 10,000,000 divided by 86,400 seconds is about 116 payments a second, call it 120.
3. Peak at 10 times average: 1,200 payments a second.
4. Ledger rows: 4 per payment (PSP receivable, merchant payable, fee, tax), so 10,000,000 times 4 is 40,000,000 rows a day.
5. Ledger storage at 100 bytes a row: 40,000,000 times 100 is 4,000,000,000 bytes, which is 4 GB a day, and 4 GB times 365 is 1,460 GB, about 1.5 TB a year.
6. Webhooks: 3 events per payment gives 30,000,000 a day, about 347 a second (30,000,000 divided by 86,400).
7. Idempotency records kept for 24 hours at 500 bytes: 10,000,000 times 500 is 5 GB.

This is a small data problem. A single relational database with a replica handles 1,200 writes a second. The effort goes into correctness, not scale.

## API and data model
```
POST /v1/payments    Idempotency-Key: <client uuid>
                     { merchant_id, amount_minor: 10000, currency: "USD", payment_token }
GET  /v1/payments/{id}
POST /v1/payments/{id}/refunds   Idempotency-Key: <client uuid>
```

Amounts are integers in the smallest unit (cents), never floats. `payment_token` comes from the PSP's code running in the customer's browser or app, so card numbers never touch our servers.

Tables: `payments (id, merchant_id, amount_minor, currency, state, psp_ref)`, `idempotency_keys (key UNIQUE, request_hash, response)`, `ledger_entries (id, payment_id, account, amount_minor)` and `outbox (id, payload, sent)`. In the ledger, `amount_minor` is signed: a debit is positive, a credit is negative, and the entries of one payment add up to 0.

## High level design
1. The client sends the request with an idempotency key.
2. In one transaction the service inserts the idempotency row and a `payments` row in state CREATED. A duplicate key fails the unique constraint.
3. The service calls the PSP with a timeout, passing our payment id as the PSP's own idempotency key.
4. The result (or a webhook later) moves the payment state, and a ledger write plus an outbox row commit in one transaction.
5. A relay (a small process that reads new outbox rows and publishes them) sends them to a queue for the order service and notifications.

```mermaid The request is recorded before the PSP is called, and the ledger and outbox commit together
flowchart TD
  C[Client] --> API[Payment API]
  API --> DB[(Payments and keys)]
  API -->|timeout 10s| PSP[PSP]
  PSP -.->|webhook| WH[Webhook handler]
  WH --> Q[Event queue]
  Q --> L[Ledger writer]
  L --> LDB[(Ledger and outbox)]
  LDB --> R[Outbox relay]
  R --> N[Order service]
  S[Settlement file] --> RC[Reconciliation job]
  LDB --> RC
```

## Idempotency keys
The client generates a unique key per payment attempt and resends the same key on every retry. Stripe's API documents the same idea: an `Idempotency-Key` header on POST requests, a key of up to 255 characters, and for API v1 the first result (including a 500 error) is saved and returned for retries, with keys prunable after 24 hours. Stripe compares the parameters and errors if a reused key carries different ones.

The IETF httpapi working group's draft defines the header and suggests status codes: 400 for a missing key, 422 for a key reused with a different payload and 409 when the first request is still in flight. It is still a draft, so treat the codes as guidance. See [delivery guarantees](/sd/docs/async/delivery-guarantees) for why a retry must be safe.

The unique constraint on the key is the lock. Two simultaneous requests with one key race to insert, and the loser reads the winner's row.

## The payment state machine
```mermaid Only forward moves are legal, and UNKNOWN is a real state that is resolved later
stateDiagram-v2
  [*] --> Created
  Created --> Pending: PSP called
  Pending --> Succeeded: PSP confirms
  Pending --> Failed: PSP declines
  Pending --> Unknown: timeout
  Unknown --> Succeeded: webhook or status check
  Unknown --> Failed: webhook or status check
  Succeeded --> Refunded: refunds add up to the full amount
```
A partial refund leaves the payment Succeeded and adds a refund record with its own ledger entries.
Each transition is an `UPDATE ... WHERE state = the expected prior state`, so a late duplicate event cannot move a payment backwards. The move from Unknown to Succeeded or Failed starts from Unknown. Stripe's PaymentIntent lifecycle has a comparable shape (requires_payment_method, processing, succeeded, canceled).

## The unknown outcome
The PSP call times out after 10 seconds. Did the card get charged? You cannot tell. Marking the payment failed is the dangerous guess, because the customer may be charged and then pay again.

1. Set the state to Unknown and tell the client "processing".
2. Retry the PSP call with the same PSP idempotency key. If the PSP saw the first call it returns that result.
3. Or wait for the webhook, or poll the PSP's status endpoint.
4. Resolve to Succeeded or Failed, then write the ledger.

Webhooks are at-least-once and unordered. Stripe documents retries for up to three days with exponential backoff, no ordering guarantee and duplicate deliveries, and says to track event ids, verify the signature and return 2xx quickly before heavy work. So the handler verifies, stores the event id (unique), enqueues and answers 200.

## The double-entry ledger
In double-entry bookkeeping every money movement is written as equal debits and credits across accounts, so the signed entries sum to zero. Rows are never updated. A refund adds new entries.

## Never store card numbers
The customer's browser sends the card straight to the PSP, which returns a token. Our servers only see the token, so most of the card-data rules (PCI DSS) shrink. Stripe's security guide says handling raw card numbers can mean meeting more than 300 controls, and lets you store the card type, last four digits and expiry. Keep the token, last four and expiry, nothing else.

## A worked example
Customer pays 100.00 USD. Assume the PSP fee is 3.00 and 1.00 of the price is tax. Amounts in cents. The PSP now owes us the full 100.00 (a debit). We owe 96.00 to the merchant, keep 3.00 as fee income and owe 1.00 tax (three credits).

1. Debit `psp_receivable` +10,000.
2. Credit `merchant_payable` -9,600.
3. Credit `fee_revenue` -300.
4. Credit `tax_payable` -100.
5. Check: 10,000 minus 9,600 minus 300 minus 100 is 0.

That is four rows for this payment, as in the estimate. The PSP call times out at step 3 of the flow above. State Unknown, no ledger rows yet. Two seconds later the webhook arrives with `succeeded`. The handler moves Unknown to Succeeded and writes the four rows in the same transaction as the outbox row. The client, retrying with the same key, gets the current state of that payment back: processing while the state is Unknown, Succeeded once the PSP result is known. The card is charged once.

## What goes wrong: the payment the PSP has and we do not
Symptom: a customer complains of a charge and the merchant shows no order. Cause: the PSP charged, our timeout fired, and the code marked the payment Failed, then the webhook was dropped. Confirm with the reconciliation job. It compares our payments against the PSP's daily settlement file (the PSP's own list of what it charged and settled). On a test day with 1,000,000 payments, assume the file has 1,000,002 lines against 1,000,000 succeeded payments on our side. Two PSP lines have no matching succeeded payment, and a query on `psp_ref` finds both marked Failed. Fix: move them to Succeeded with ledger entries, or refund them, and alert. Prevention: never mark Failed on a timeout.

## Scaling the design
Partition payments by merchant id when one database is not enough ([sharding](/sd/docs/data/sharding)); the idempotency key and ledger rows for a payment live on the same shard so the transaction stays local. Put retries behind [timeouts and backoff](/sd/docs/reliability/timeouts-and-retries). For payments spanning several services (hold stock, charge, ship), use a [saga](/sd/docs/cloud-messaging/compensating-transactions) with a refund as the compensation.

## Alternatives considered
| Option | Strength | Weakness |
| --- | --- | --- |
| Idempotency key plus state machine (chosen) | Safe retries, clear audit trail | Needs a reconciliation job |
| Distributed transaction across us and PSP | Looks atomic | The PSP cannot join one |
| Mutable balance column per account | Simple | No history, hard to audit |
| Mark failed on timeout | Simple client | Charges customers twice |

## Follow-up questions
What if traffic grows 10 times? 12,000 payments a second still partitions by merchant, and the PSP, not the database, becomes the limit, so add rate limiting and a queue in front of it.

What if the database fails after the PSP charged? The PSP call used our payment id as its key, so after failover the retry returns the same result, and reconciliation catches anything missed.

How do you keep consistency across services? Use the outbox so a state change and its event commit together, and make every consumer idempotent.

How do you control cost? PSP fees dominate, so batch settlement checks and avoid duplicate status polling with a backoff.

What if a merchant wants partial refunds? Each refund is its own payment-like record with its own key and ledger entries, and the sum of refunds must not exceed the original amount.

```card Payment System
Requirements | Charge a card once through a PSP, record it, refund it, never store card numbers and keep books that balance.
Scale | Assumed 10 million payments a day, about 1,200 a second at peak and 1.5 TB of ledger rows a year.
Key decision | An idempotency key and a state machine with an Unknown state, with ledger and outbox written in one transaction.
Main risk | A PSP timeout is read as a failure, so a charged customer pays again or the books miss a payment.
```

## Common mistake
Treating a PSP timeout as a failed payment. The outcome is unknown until the PSP or the settlement file says otherwise.

```resources
docs | Idempotent requests | https://docs.stripe.com/api/idempotent_requests | Stripe | Header, key length, saved results and pruning for a real payments API.
docs | The Idempotency-Key HTTP Header Field | https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ | IETF HTTPAPI working group | Internet-Draft with suggested 400, 409 and 422 behaviours.
docs | Receive Stripe events in your webhook endpoint | https://docs.stripe.com/webhooks | Stripe | Retries, ordering, duplicates and signature checks.
docs | How Payment Intents work | https://docs.stripe.com/payments/paymentintents/lifecycle | Stripe | A real payment state lifecycle.
docs | Integration security guide | https://docs.stripe.com/security/guide | Stripe | Why tokenising reduces card-data scope and what is safe to store.
article | Double-entry bookkeeping | https://en.wikipedia.org/wiki/Double-entry_bookkeeping | Wikipedia | The accounting rule behind the ledger.
```

```quiz
A PSP call times out after 10 seconds. What should the payment state become? | Failed, so the customer can try again at once ; Unknown, until a retry or webhook says more ; Pending, with a second charge sent to be sure | 1 | The timeout says nothing about whether the card was charged. Failed risks a double charge, and a second charge risks one too.
A ledger entry for 100.00 debits one account. What must the same transaction do? | Credit accounts for a total of 100.00 ; Update a balance column on the debited account ; Delete the oldest entry to keep the table small | 0 | Debits and credits must sum to zero, and rows are never edited or removed.
Two requests with the same idempotency key arrive at the same instant. What decides the winner? | The request with the larger payload ; The first insert into a unique-keyed table ; The one with the earlier timestamp in its idempotency key | 1 | The unique constraint lets only one insert succeed, and the loser reads the winner's saved row.
```

```story
A customer taps Pay on a train with weak signal. The request reaches the server, the PSP charges the card, but the response never gets back. The app retries with the same idempotency key, and the server returns the saved result instead of calling the PSP again. The customer is charged once, and the next morning the settlement file matches the ledger line for line.
```

```interview
Why does a payment system need idempotency keys? | The network can lose a request or its response, so clients retry. Without a key, a retry could charge the card twice. The client sends the same key on every retry, the server stores it under a unique constraint, and a repeat returns the current state of that payment: processing while the outcome is Unknown, Succeeded once the PSP result is known.
Why is Unknown a separate payment state instead of Failed? | A timeout does not tell me whether the PSP charged the card. If I mark it Failed, the customer may pay again and be charged twice. So I keep it Unknown, retry the PSP call with the same key or wait for the webhook, and only then settle on Succeeded or Failed.
Support says a customer was charged but has no order. How do you find out why? | I compare our payments with the PSP's settlement file in the reconciliation job. A line in the file with no succeeded payment on our side means we lost the result, often through a timeout marked as failed plus a dropped webhook. I look up the psp_ref, move it to Succeeded with ledger entries or refund it, and then fix the code that marks Failed on a timeout.
```

# ticket-booking | Design Ticket Booking Without Double Sales | 3 | 15
Ticket booking has one rule: a seat is sold to at most one buyer. The design makes the database enforce that rule, holds a seat for a short time while the buyer pays, and keeps the on-sale spike away from the database with a waiting room.

## Use cases and constraints
In scope: browse an event's seat map, hold seats, pay, receive the ticket, and release seats that are not paid for. Out of scope: resale, dynamic pricing and seat recommendation.

Constraints: no seat is ever sold twice, a held seat is unavailable to others until the hold ends, and the site survives hundreds of thousands of buyers arriving at the same second.

## Estimates
All numbers are assumptions.

1. Event: 50,000 seats, average order 2 seats, so 25,000 orders sell it out (50,000 divided by 2).
2. Arrivals: 500,000 people open the page in the first minute, about 8,300 a second (500,000 divided by 60).
3. Seat map reads: each person loads the map 3 times, 1,500,000 reads in a minute, 25,000 a second (1,500,000 divided by 60).
4. Shopper cap: 10,000 people active at once, an average session of 5 minutes, so each minute 10,000 divided by 5, which is 2,000, finish and make room. The waiting room admits 2,000 a minute (Little's law again).
5. Sell-out at best: 25,000 orders divided by 2,000 a minute is 12.5 minutes. Most of the 500,000 will not get seats.
6. Hold TTL: 10 minutes, which is longer than the 5-minute session. Worst case holds: 2,000 shoppers a minute times 10 minutes of hold TTL times 2 seats is 40,000 seats, still under the 50,000 total.

## API and data model
```
GET  /events/{id}/seats
POST /events/{id}/holds      { seat_ids: [...] }              -> hold_id, expires_at
POST /holds/{id}/confirm     Idempotency-Key: <uuid> { payment_token }
```

```
seats (event_id, seat_id, status, held_by, hold_expires_at, version,
       PRIMARY KEY (event_id, seat_id))
orders (id, event_id, seat_id, buyer_id, UNIQUE (event_id, seat_id))
```
Status is AVAILABLE, HELD or SOLD. The unique constraint on `orders (event_id, seat_id)` is the last line of defence: even a bug in the code cannot insert two orders for one seat.

## High level design
1. The user enters the virtual waiting room (a queue page that admits users to the shop at a fixed rate).
2. An admitted user gets a signed token and sees the seat map, served from a cache that is a few seconds stale.
3. Choosing seats calls the hold endpoint, which runs a conditional update, a write that only applies if the seat is still in the state the buyer saw (shown below).
4. Payment starts. On success the confirm endpoint turns HELD into SOLD and inserts the order in one transaction.
5. A sweeper (a background job that runs every minute and sets expired holds back to AVAILABLE) or the next buyer's update treats expired holds as available.

```mermaid The waiting room limits arrivals, and only the hold and confirm steps write to the seat table
flowchart TD
  U[500k visitors] --> WR[Waiting room]
  WR -->|2000 a minute| SH[Shop servers]
  SH --> CM[Seat map cache]
  SH --> HD[Hold endpoint]
  HD --> DB[(Seats and orders)]
  SH --> PY[Payment service]
  PY --> CF[Confirm endpoint]
  CF --> DB
  SW[Hold sweeper] --> DB
```

## Three ways to stop a double sale
Optimistic locking uses a version column. Read the seat and its version, then update only if the version is unchanged. Zero rows changed means someone else won, so tell the buyer.

A row lock uses `SELECT ... FOR UPDATE`: the second transaction waits until the first commits, then reads the new status. PostgreSQL's locking docs describe the row-level lock modes. It is safe, but under a spike many requests queue on hot rows.

A unique constraint on the sale: insert the order, and the second insert fails. It needs no read first, and it is the final guard for sold seats. Holds still need an update because a hold is temporary.

The hold itself is one conditional statement. The buyer's version comes from the seat map it read, so the hold needs no extra read:

```
UPDATE seats SET status='HELD', held_by=:me,
  hold_expires_at = now() + interval '10 minutes', version = version + 1
WHERE event_id=:e AND seat_id=:s AND version=:v
  AND (status='AVAILABLE' OR (status='HELD' AND hold_expires_at < now()))
```
To hold two seats, run one such statement per seat in a single transaction. If any statement changes 0 rows, roll the transaction back, so the buyer gets both seats or none, and tell them which seat was taken.

`now()` is the database's clock, so app servers with skewed clocks cannot disagree about expiry (see [clocks and ordering](/sd/docs/distributed/clocks-and-ordering)).

## The double-booking race, step by step
Buyers A and B both click seat 12A at the same moment.

```mermaid Both read AVAILABLE, but only one conditional update changes a row
sequenceDiagram
  participant A as Buyer A
  participant B as Buyer B
  participant DB as Database
  A->>DB: read 12A
  DB-->>A: AVAILABLE version 3
  B->>DB: read 12A
  DB-->>B: AVAILABLE version 3
  A->>DB: update where version is 3
  DB-->>A: 1 row changed
  B->>DB: update where version is 3
  DB-->>B: 0 rows changed
  Note over B: tell B the seat is taken
```

1. Both read AVAILABLE, version 3.
2. A's update matches version 3, so it sets HELD and version 4. One row changed.
3. B's update looks for version 3 and finds 4. Zero rows changed.
4. B is told "seat just taken" and shown the map again.

Without the check, step 3 would also succeed, and both buyers would believe they hold 12A. See [transactions and isolation](/sd/docs/data/transactions-and-isolation) for why read then write is unsafe at read committed, the usual default isolation level, where each statement sees the latest committed data.

## The on-sale spike
The database sees only admitted users: 2,000 a minute is about 33 new shoppers a second (2,000 divided by 60), not 8,300 a second. The waiting room itself is cheap: a static page, a queue position in a fast store, and a token. Add [rate limiting](/sd/docs/reliability/rate-limiting) per user and per IP on the hold endpoint so a script cannot grab seats faster than a person. Serve the seat map from cache and let a few seconds of staleness pass; the conditional update is the truth.

## Payment timeouts and idempotent confirm
If payment is not finished in 10 minutes, the hold lapses. Confirm must work with that:

1. Confirm runs `UPDATE seats SET status='SOLD' WHERE event_id=:e AND seat_id IN (...) AND held_by=:me AND status='HELD'`, and inserts the order rows in the same transaction.
2. If the hold expired but nobody else took the seat, the row is still HELD by this buyer, so the sale goes through.
3. If another buyer took it, zero rows change, and the payment is refunded.
4. The request carries an idempotency key stored with the order, so a retry after a timeout returns the same order instead of charging twice. See [delivery guarantees](/sd/docs/async/delivery-guarantees).

## A worked example
Seat 12A, buyer A, 10-minute TTL, clock 20:00:00.

1. 20:00:00 A holds 12A. Expiry 20:10:00.
2. 20:04:00 A pays. Payment takes 8 minutes because the bank is slow.
3. 20:10:00 the hold lapses. The sweeper has not run.
4. 20:10:30 B's hold statement sees HELD with an expired time, takes it, expiry 20:20:30.
5. 20:12:00 A's payment succeeds. Confirm finds `held_by` is B. Zero rows change. A is refunded.

Policy choice: if B had not come, A's confirm at 20:12:00 would have succeeded. A shorter TTL frees seats faster but refunds more buyers.

## What goes wrong: phantom sold-out
Symptom: the event shows sold out, but the box office has seats back after the show opens. Cause: payments failed or were abandoned and no job released the holds, or the sweeper died, so HELD rows stayed. Confirm with a query: count rows where status is HELD and `hold_expires_at` is in the past. Fix: make expiry part of the availability check (as the hold statement does), so reads treat expired holds as free, and alert if the sweeper's last run is old.

## Scaling the design
Partition by event, since events do not share seats ([sharding](/sd/docs/data/sharding)). A hot event lives on one shard; the waiting room keeps it to about 33 writes a second there. Cache the seat map per event and refresh it every few seconds.

## Alternatives considered
| Option | Strength | Weakness |
| --- | --- | --- |
| Conditional update with version (chosen) | Holds the row lock only for one short statement, simple retry | Losers must retry or pick again |
| SELECT FOR UPDATE | Clear and safe | Waiters pile up on hot rows |
| Unique constraint only | Cannot be bypassed | Needs a separate hold mechanism |
| Redis key per seat with expiry | Fast holds | A second store must agree with the database |

Redis `SET key value NX PX 600000` creates a key only if absent and expires it, which gives holds a native TTL. The database still needs to hold the sale itself.

## Follow-up questions
What if 10 times more users arrive? Add waiting-room capacity. Only the waiting page is static and cached at the edge; the queue position is state in a fast store. Keep the admission rate the same, so the database load does not change.

What if the database fails mid-sale? Holds and orders are in one database with a replica, so failover keeps committed rows. A hold lost in the last moments of replication lag reappears as available and is resolved by the same conditional update.

What about consistency? The seat table is the single source of truth. The cached map may be stale, and the update decides.

How do you stop bots? Rate limit by user and IP, require a signed waiting-room token and cap seats per order.

What if the event adds general admission with no seat numbers? Replace the seat row with a counter per ticket type and update it with `WHERE remaining >= :n`.

```card Ticket Booking
Requirements | Browse seats, hold them for 10 minutes, pay, get tickets, and never sell a seat twice.
Scale | Assumed 50,000 seats, 500,000 visitors in one minute and 2,000 admissions a minute after the waiting room.
Key decision | One conditional update per hold, a unique constraint on sold seats and a waiting room in front.
Main risk | Expired holds that are never released make the event look sold out while seats are free.
```

## Common mistake
Reading the seat's status and then writing in a separate step with no version check or lock. Two buyers both pass the read.

```resources
docs | Explicit locking, row-level locks | https://www.postgresql.org/docs/current/explicit-locking.html | PostgreSQL | What FOR UPDATE does and how row locks conflict.
docs | Redis SET command | https://redis.io/docs/latest/commands/set/ | Redis | The NX and PX options used for a hold with a native expiry.
```

```quiz
Two buyers read seat 12A as AVAILABLE at version 3. Buyer A's update is applied first. What does Buyer B's update, which checks version 3, do? | Overwrites A's hold with B's name ; Waits until A pays, then succeeds ; Changes zero rows and so fails | 2 | A set the version to 4, so the version 3 check matches nothing and B learns the seat is gone.
The waiting room admits 2,000 users a minute. About how many hold requests a second reach the database? | About 33 a second from admitted users ; About 8,300 a second of all visitors ; About 25,000 a second of seat map reads | 0 | 2,000 divided by 60 is about 33. The queue absorbs the rest.
A buyer's payment finishes after the hold expired, and nobody else has the seat. What should confirm do? | Always refund, since the hold was lost ; Sell the seat, as it is still held by them ; Extend the hold by 10 minutes and ask the buyer to pay again | 1 | The update matches held_by and HELD, so it succeeds. Only a seat taken by another buyer forces a refund.
```

```story
At 10:00 a stadium tour goes on sale. Half a million fans arrive, and the waiting room lets in two thousand a minute. Two friends click the same seat in the same instant. One gets a ten-minute countdown, the other sees "seat just taken" and picks again. The database never sees more than a few dozen writes a second, and no seat is sold twice.
```

```interview
How do you stop two buyers booking the same seat? | The seat update is a single conditional statement, so the database decides the winner. Both buyers may read AVAILABLE, but only one update matches the version or status, and the other changes zero rows. As a last guard, the orders table has a unique constraint on event and seat, so a second sale cannot be inserted even through a bug.
Why use a conditional update instead of SELECT FOR UPDATE? | A row lock makes the second request wait, and on a hot event many requests queue on the same rows. The conditional update holds the row lock only for one short statement, so a concurrent request waits briefly, re-checks the condition and then learns it lost. The trade-off is that losers must retry or choose again.
The event shows sold out, but seats are free at the box office. What happened? | Probably holds that were never released, because payments failed or the sweeper stopped. I would count rows that are HELD with an expiry in the past. The fix is to treat an expired hold as available inside the hold statement, and to alert when the sweeper has not run recently.
```

# key-value-store-and-ids | Design a Key-Value Store and a Unique ID Generator | 3 | 15
A key-value store maps a key to a value and spreads the data over many machines so it stays available when some fail. This lesson follows the design in Amazon's Dynamo paper: a consistent hashing ring, replicas chosen by quorum, vector clocks for conflicts and background repair. The second part covers how a system makes unique ids without a central bottleneck.

## Use cases and constraints
In scope: `put(key, value)` and `get(key)` on values up to about 1 KB (the paper says Dynamo objects are usually under 1 MB), always accepting writes, and adding or removing nodes without downtime. Out of scope: range queries, transactions across keys and secondary indexes.

The goal is availability and latency over strict consistency. Dynamo's paper describes an "always writeable" store with a 300 ms target for 99.9% of requests for its services. That means conflicts can occur, and the design says how to resolve them.

## Estimates
All numbers are assumptions.

1. Keys: 1,000,000,000 at 1 KB each is 1 TB of raw data.
2. Replication N = 3 means every key is stored on 3 nodes: 3 TB stored.
3. Traffic: 200,000 requests a second at peak. Each touches 3 replicas, so 600,000 replica operations a second.
4. A node handles 10,000 operations a second, so 600,000 divided by 10,000 is 60 nodes.
5. Storage per node: 3 TB divided by 60 is 50 GB.
6. Adding the 61st node moves about 1/61 of the data: 3,000 GB divided by 61 is about 49 GB.

Throughput, not disk, sets the node count.

## API and data model
```
put(key, value, context) -> ok
get(key) -> [ (value, context), ... ]
```
`context` carries the version (a vector clock). A get can return several values when writes conflicted, and the client merges them and writes back with the context.

## High level design
Keys are hashed onto a ring (see [consistent hashing](/sd/docs/data/consistent-hashing)). Each physical node owns many virtual nodes, say 100 each, so 60 nodes give 6,000 ring positions. A key's replicas are the next N distinct physical nodes clockwise from its position. That list is the preference list.

Any node can be the coordinator for a request. It sends the operation to the N replicas and answers when R (for a read) or W (for a write) of them have replied. The quorum section below sets R and W.

```mermaid A key is stored on the next three distinct nodes clockwise from its hash
flowchart TD
  K[hash of key] --> A[Node A first]
  A --> B[Node B second]
  B --> C[Node C third]
  C --> D[Node D not a replica]
  D --> E[Node E not a replica]
  E --> A
```

## Quorums, sloppy quorums and hinted handoff
With N replicas, R reads and W writes, with a strict quorum (always the same N nodes), R plus W greater than N means every read set overlaps the latest write set. Dynamo's common setting is (3, 2, 2): 2 plus 2 is 4, which is more than 3. Lower values favour latency, because an operation waits only for the slowest of R or W replicas. R=1 and W=1 gives 2, which is not more than 3, so reads can be stale.

A strict quorum fails when replicas are down. Dynamo uses a sloppy quorum: operations go to the first N healthy nodes on the list. If A is down, its replica goes to D with a hint naming A. When A returns, D hands the data back (hinted handoff) and deletes its copy. While stand-ins hold writes, the overlap guarantee above does not hold, so a read can miss the newest version until handoff finishes.

## Conflicts: vector clocks or last write wins
A vector clock is a list of (node, counter) pairs. A node that coordinates a write adds 1 to its own counter. Clock X includes clock Y if each counter in X is at least the matching counter in Y (a missing counter counts as 0). If X includes Y, X is a newer version and replaces Y (Y is its ancestor). If neither includes the other, the writes were concurrent and the store keeps both as siblings, two versions of one key that the client must merge.

Two clients write the same key through different coordinators during a partition.

1. Version v1 is `[A:1]`.
2. Client X writes through A, giving `[A:2]`.
3. Client Y writes through B from v1, giving `[A:1, B:1]`.
4. `[A:2]` has A at 2 but no B, and `[A:1, B:1]` has B at 1 but A only at 1, so neither includes the other. The writes are concurrent, and a read returns both as siblings.
5. The client merges them (a shopping cart takes the union) and writes back with both contexts.

Last write wins (LWW) keeps only the newer timestamp, which is simple but silently drops a write and trusts clocks that can skew ([clocks and ordering](/sd/docs/distributed/clocks-and-ordering)). The paper truncates a vector clock once it passes a threshold (its example is 10 pairs) by dropping the oldest pair. See [consistency models](/sd/docs/distributed/consistency-models).

## Repair: read repair, Merkle trees and gossip
Read repair: if a read finds a replica with an older version, the coordinator writes the newer one to it. Anti-entropy runs in the background for keys nobody reads. Each node keeps a Merkle tree (a tree of hashes, where each parent hashes its children) per key range and compares roots with a replica. Equal roots mean no work. Different roots mean it descends into the children until it reaches the differing keys. For a range of 1,048,576 keys (2 to the 20th leaves), finding one stale key takes about 20 comparisons, not a million, since each step halves the range.

Membership uses gossip: each node contacts a random peer every second and they exchange what they know. In the usual model a change reaches all 60 nodes in a few rounds: about log2 of 60 (a little under 6) plus some extra.

## A worked example
Write "cart:9" with (3, 2, 2). Preference list A, B, C.

1. Coordinator sends the write to A, B and C. A and B acknowledge. W=2 is met, so the client gets ok. C was slow and has not applied it.
2. A read goes to A, B and C. B and C reply first. B has v2, C has v1.
3. R=2 is met. The coordinator returns v2, since v1 is an ancestor of v2.
4. It sends v2 to C (read repair). All three now agree.

If A had been down at step 1, the write goes to B, C and a stand-in D carrying a hint for A.

## What goes wrong: a hot key and a slow replica
Symptom: p99 latency rises for one key range while others are fine. Cause: one popular key sits on three nodes that also carry other busy ranges, or one node has a slow disk and every operation waits for it. Confirm with per-key request counts and per-node latency. Fix: cache hot keys in front, add nodes so virtual nodes spread ranges, and replace the slow node. A coordinator that waits for only R or W replies hides one slow replica.

## Scaling the design
Add nodes in steps. The new node takes virtual nodes from many neighbours, so the load is shared and each donor loses a small slice. Raise N across data centres for durability ([replication](/sd/docs/data/replication)). Keep value sizes small, and store large blobs in an object store with the key pointing to them.

## Alternatives considered
| Option | Strength | Weakness |
| --- | --- | --- |
| Dynamo-style leaderless (chosen) | Always writable, no failover wait | Conflicts to resolve |
| Single leader per shard with consensus | Strong consistency, no siblings | Unavailable during leader election ([consensus](/sd/docs/distributed/consensus)) |
| Hash mod N sharding | Trivial | Nearly all keys move on resize |
| LWW instead of vector clocks | No siblings | Loses concurrent writes |

## Part 2: a unique ID generator
The need: ids for rows, orders and messages that are unique across many machines without asking one server every time. A bit is one binary digit. A 64-bit id fits in one 8-byte integer, a 128-bit id needs 16 bytes. A UUID (universally unique identifier) is a 128-bit id made without any coordination.

| Method | Size | Sorted by time | Weakness |
| --- | --- | --- | --- |
| UUID v4 | 128 bits, 122 random | No | Random ids land at random places in the database index, so inserts are slower |
| Auto-increment | 64 bits | Yes | One database is a bottleneck and a single point of failure |
| Ranges or ticket server | 64 bits | Roughly | A central server hands each app server a block of ids to use up, so a crash wastes the rest of its block |
| Snowflake style | 64 bits | Roughly | Needs machine ids and a sane clock |
| UUID v7 | 128 bits | Yes | Larger than 64 bits |

Twitter's Snowflake README describes the layout: 41 bits of milliseconds since a custom epoch (a start date you choose, rather than 1970), 10 bits of machine id and 12 bits of sequence (a counter per millisecond). Those three fields use 63 bits, which is why the README says the id stays under 64 bits.

1. 2 to the 41st milliseconds is about 2.2 trillion, which is about 69.7 years.
2. 2 to the 10th is 1,024 machines.
3. 2 to the 12th is 4,096 ids per machine per millisecond, about 4.1 million a second.

If the clock moves backwards, a naive generator repeats ids. The README says Snowflake refuses to generate ids until the clock passes the last timestamp it used. Also keep the machine id unique (from a coordination service or config) and run NTP so it does not step the clock back.

RFC 9562 (May 2024, obsoleting RFC 4122) defines UUID v7: 48 bits of Unix milliseconds, 4 version bits, 12 random, 2 variant bits and 62 random, which is 128 in total. It sorts by time with no machine ids, at the cost of 16 bytes.

```card Key-Value Store
Requirements | Put and get by key, always accept writes, survive node loss and add nodes without downtime.
Scale | Assumed 1 billion keys of 1 KB, 3 replicas, 200,000 requests a second and about 60 nodes.
Key decision | A consistent hashing ring with virtual nodes, (3, 2, 2) sloppy quorums and vector clocks with repair in the background.
Main risk | Concurrent writes create conflicts that clients must merge, and last write wins would lose data silently.
```

## Common mistake
Picking replica counts without checking that reads and writes must overlap, then expecting a read to see the latest write. Pick the three numbers together.

```resources
paper | Dynamo: Amazon's Highly Available Key-value Store | https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf | DeCandia et al. | Source for the ring, (3,2,2), sloppy quorum, vector clocks, Merkle trees and gossip.
repo | Snowflake (2010 README) | https://github.com/twitter-archive/snowflake/tree/snowflake-2010 | Twitter | The 41, 10 and 12 bit layout and the clock-backwards rule.
docs | RFC 9562: Universally Unique IDentifiers | https://www.rfc-editor.org/rfc/rfc9562 | IETF | The UUID v7 layout and the rule that it replaces RFC 4122.
```

```quiz
With N=3 and a strict quorum, which setting guarantees every read overlaps the latest write? | R=1 and W=1, the fastest choice ; R=2 and W=2, since the sum exceeds 3 ; R=1 and W=2, since writes are rarer | 1 | R plus W must be greater than N. 2 plus 2 is 4. 1 plus 2 is 3, which is not enough.
Two clients write one key through different nodes during a partition, with clocks [A:2] and [A:1, B:1]. What does the store do? | Keeps both as siblings for the client to merge ; Keeps the one written most recently by wall clock ; Rejects the second write with an error code | 0 | Neither clock includes the other, so the writes are concurrent and both are kept.
A Snowflake style generator sees its clock move back 5 ms. What should it do? | Reuse the old sequence numbers to continue ; Wait until the clock passes its last timestamp ; Reset the sequence to zero and carry on | 1 | The README says it refuses to issue ids until the time is later than the last one, which avoids repeats.
```

```story
A shopping site loses a network link between two data centres for ten minutes. A customer adds a book through one side and a pen through the other. Both writes are accepted, and when the link returns the store hands both versions to the cart service. It merges them into a cart with the book and the pen, and no write is lost.
```

```interview
How does a Dynamo-style store keep working when a node is down? | It uses a sloppy quorum, so writes go to the first N healthy nodes on the key's preference list. If a replica's home node is down, a stand-in node holds the data with a hint. When the home node returns, the stand-in hands the data back and deletes its copy.
Why choose vector clocks over last write wins? | Last write wins keeps only the newest timestamp, so a concurrent write is silently dropped and clock skew can pick the wrong one. Vector clocks show when two writes did not know about each other, so the store keeps both and the client merges them. The cost is extra metadata and merge code in the client.
One key range is slow while others are fine. How do you find the cause? | I would check per-key request counts and per-node latency. A hot key on three busy nodes, or one node with a slow disk, can both cause it. I would cache the hot key, add nodes so virtual nodes spread the range, and replace the slow node.
```

# llm-rag-system | Design a RAG Question-Answering System | 3 | 15
A RAG system (retrieval-augmented generation) answers questions from a company's own documents by finding relevant passages (chunks, a few hundred tokens each, embedded and searched on their own) and handing them to a language model. This lesson covers the system around the model: the ingestion pipeline, the query path, capacity, cost and failure handling. How retrieval itself works is taught in the AI track: [Retrieval-augmented generation](/ai/docs/rag-foundations/rag).

## Use cases and constraints
In scope: a multi-tenant assistant inside a business product. Users ask questions in chat and get a streamed answer with citations. Answers may use only documents that user is allowed to read. Edited documents must be searchable within 5 minutes (an assumed target). Out of scope: agents that take actions, and training models.

Non-functional: first words in under 2 seconds at p95 (the time 95 percent of requests beat), no cross-tenant leaks, and a useful degraded mode when the model provider is down.

## Estimates
Every number is an assumption. Input tokens are the prompt you send and output tokens the reply, and the model charges them differently. The $3 per million input and $15 per million output prices come from the [cost and latency](/ai/docs/production/cost-and-latency) lesson; assume $0.10 per million embedding tokens.

1. Traffic: 40,000 daily users times 5 questions is 200,000 questions a day.
2. Average rate: 200,000 divided by 86,400 seconds is 2.3 a second. Peak at 5 times average is 11.6, call it 12 a second.
3. Open streams: an answer of 400 tokens at 50 tokens a second lasts 8 seconds. By Little's law (arrivals times duration), 12 times 8 is 96 streams open at peak.
4. Corpus: 500 tenants, 10,000 documents each, is 5,000,000 documents. At 10 chunks each that is 50,000,000 chunks. At 300 tokens each that is 15,000,000,000 tokens.
5. First embedding run: 15,000 million tokens times $0.10 per million is $1,500.
6. Vectors at 1,024 numbers, 4 bytes each: 4,096 bytes. Times 50,000,000 is 204.8 GB.
7. Index links add about 50 percent (assumed for a graph index, which stores links between nearby vectors to make search fast): 204.8 times 1.5 is 307.2 GB. int8 stores each number in 1 byte instead of 4, so 204.8 divided by 4 is 51.2 GB, times 1.5 for links is 76.8 GB. This 4 times saving is this lesson's assumption, not taken from the AI lesson. See [vector databases](/ai/docs/rag-search/vector-databases) for quantising.
8. Nodes with 64 GB of RAM, 75 percent usable for the index (48 GB): 307.2 divided by 48 is 6.4, so 7 shards at float32. 76.8 divided by 48 is 1.6, so 2 shards at int8. Add one replica of each.
9. Chunk text and metadata at 1.4 KB each: 70 GB, kept on disk, not in RAM.
10. Edits: 2 percent of documents a day is 100,000 documents. Comparing content hashes means about 3 chunks re-embed per edit: 300,000 chunks a day, or 3.5 a second. At 300 tokens that is 90 million tokens, $9 a day.
11. Answer cost: 4,000 input tokens times $3 per million is $0.012. 400 output tokens times $15 per million is $0.006. Total $0.018 per question.
12. Daily: 200,000 times $0.018 is $3,600, so $108,000 a month. A small model rewriting the question adds 200,000 times $0.0001, about $20 a day.

The model call is almost all of the bill.

## API and data model
```
POST /v1/chat      { conversation_id, message }   -> SSE stream: sources, token..., done
POST /v1/feedback  { answer_id, rating, comment }
GET  /v1/documents/{id}/status                    -> indexed_version, indexed_at
```
Streaming uses [server-sent events](/sd/docs/foundations/client-server-http) so tokens reach the browser as they are produced. The `sources` event goes first, so citations render before the first word.

Tables: `documents(id, tenant_id, version, content_hash, acl_groups, source_uri)`, `chunks(id = doc_id:position, doc_id, tenant_id, acl_groups, text, content_hash, embedding_model, doc_version, embedding)` and `answers(id, tenant_id, user_id, chunk_ids, model, tokens, latency_ms)`. Chunks store group ids, not user ids. A user's groups are looked up on each request and cached for 60 seconds, so removing someone from a group takes effect within about a minute with no re-indexing. For an instant cutoff on sensitive groups, skip the cache and pay one extra lookup per request.

## High level design
Two paths share the vector store and nothing else. The ingestion path is asynchronous and tolerates delay. The query path is synchronous and has a latency budget.

```mermaid Ingestion is a chain of queues and only changed chunks reach the paid embedding call
flowchart TD
  S[Source change event] --> Q1[Ingest queue]
  Q1 --> P[Parse worker]
  P --> OS[(Raw files and text)]
  P --> CH[Chunk and hash]
  CH --> D{Hash changed}
  D -->|No| K[Skip]
  D -->|Yes| Q2[Embed queue]
  Q2 --> EM[Embed workers]
  EM --> UP[Upsert chunks]
  UP --> VS[(Vector store)]
  UP --> CI[Invalidate answer cache]
  P -->|fails| DL[Dead letter queue]
  class DL bad
  class D focus
```

```mermaid The tenant and group filter travel inside the search, and sources reach the user before the first token
sequenceDiagram
  participant U as User
  participant A as Chat API
  participant S as Search service
  participant M as Model provider
  U->>A: Question and session
  Note over A: Resolve tenant and groups
  A->>S: Rewrite, embed, hybrid search with filter
  S-->>A: Reranked chunks
  A-->>U: Sources event
  A->>M: Prompt with chunks
  M-->>A: Token stream
  A-->>U: Tokens and citations
```

## Ingestion in depth
A change event (webhook or nightly sweep) lands in a queue, so a burst of edits waits instead of overloading the parser. Delivery is at least once, so every step must be safe to run twice (see [delivery guarantees](/sd/docs/async/delivery-guarantees)). The chunk id is the document id plus position, and the upsert (write a row, replacing any row with the same id) replaces by id. Each chunk also has a content hash, and chunks are compared by hash, not by position. A chunk whose hash already exists in that document keeps its stored vector and only gets its new position, so it skips the embedding call. Without this, inserting a paragraph near the top would shift every later chunk and re-embed them all. After upserting, the job deletes chunk ids missing from the new version, then bumps the document's `indexed_version`. Details: [parsing](/ai/docs/rag-ingestion/document-parsing), [chunking](/ai/docs/rag-ingestion/chunking) and [freshness](/ai/docs/rag-ingestion/rag-freshness-and-reindexing).

A file that cannot be parsed goes to a dead letter queue after a few attempts, with an alert, so one bad PDF never blocks the line. Every chunk carries `embedding_model`. Changing the model means a second index built beside the first, checked against the golden set (a fixed list of test questions, each with the chunk that should answer it), then switched by alias (a movable name such as `chunks-current` that points at one index, so switching is one change). A new tenant with 100,000 documents is 1,000,000 chunks. At an assumed 200 chunks a second that is 5,000 seconds, 83 minutes.

## Query path in depth
1. Resolve tenant and groups from the session. Never read them from the question or the model.
2. Rewrite follow-ups into standalone questions with a small model. Skip when the question is already standalone ([query rewriting](/ai/docs/rag-search/query-rewriting)).
3. Embed the question, then run vector and keyword search in parallel, filtered by `tenant_id` and `acl_groups` inside the search ([hybrid search](/ai/docs/rag-search/semantic-and-hybrid-search), [metadata filters](/ai/docs/rag-search/metadata-filtering)).
4. Rerank 50 candidates down to 8 ([reranking](/ai/docs/rag-search/reranking)).
5. Build the prompt: rules, 8 chunks, short history, question.
6. Send the sources event, stream the model's tokens through, and log chunk ids with the answer.

Filtering after retrieval can leave nothing, because the top 10 may all be forbidden. Filtering after generation is too late, because the model already read the text.

## Latency budget
Target: first token at p95 in 2,000 ms. All stage times are assumptions.

| Stage | Budget (ms) |
| --- | --- |
| Auth and group lookup (groups cached for 60 seconds) | 15 |
| Rewrite with a small model | 300 |
| Embed the question | 50 |
| Vector and keyword search in parallel (the slower one) | 80 |
| Rerank 50 candidates | 200 |
| Build the prompt | 10 |
| Model time to first token | 900 |
| Total | 1,555 |

Sum check: 15 plus 300 is 315, plus 50 is 365, plus 80 is 445, plus 200 is 645, plus 10 is 655, plus 900 is 1,555. That leaves 445 ms for network and queueing. The remaining 8 seconds is streaming, which the user reads as it arrives.

## A worked example
Priya (tenant 17, group `hr`) asks about parental leave for contractors. The search filter is `tenant_id = 17 AND acl_groups overlaps [hr]`, so a chunk labelled `[managers]` is invisible to her. 50 candidates come back and 8 survive reranking, 2,400 tokens in all. With rules (500) and history plus question (1,100) the prompt is 4,000 tokens, costing $0.018. Sources arrive at about 650 ms and the first token near 1,555 ms.

## What goes wrong
Failure: a customer imports a large archive. Ingest and embed queues are shared, so 1,000,000 chunks sit ahead of everyone's edits. Symptom: support tickets saying "the answer is old", with the oldest message in the embed queue at 80 minutes against a 5-minute target. Confirm by plotting oldest-message age per tenant. Fix: one queue (or one weighted share) per tenant, a cap on concurrent embeds per tenant, and bulk imports at lower priority ([priority queues](/sd/docs/cloud-messaging/priority-and-ordering), [competing consumers](/sd/docs/cloud-messaging/competing-consumers)). Alert on queue age, not queue length.

Other failures, each with a planned response:
- Reranker down: use the order from the search itself, where the keyword and vector rankings are merged (fused). Quality drops, answers continue.
- Vector node down: a replica serves, and a [circuit breaker](/sd/docs/reliability/circuit-breakers) stops calls to the failed node.
- Poisoned document (a file with hidden instructions meant to hijack the model): scan at ingestion, mark retrieved text as quoted data in the prompt, give the model no tools, allow only your own domains in answers ([prompt injection](/ai/docs/rag-advanced/rag-prompt-injection)).
- Model provider outage: a breaker opens and requests move to a second provider. If that fails too, the user gets the ranked sources with a notice, since search works without the model.

## Evals and the feedback loop
Run the golden set on every change to chunking, the embedding model, the reranker or the prompt, and block a change that lowers recall at 5 (the share of questions whose right chunk is in the top 5 results). That gate is this lesson's own rule, built on the recall at k measured in [evaluating RAG](/ai/docs/rag-quality/rag-evaluation). Online, record thumbs, "no answer" rate and citation clicks next to chunk ids. Read 50 thumbs-down answers a week and turn failures into golden questions. Debug with the [runbook](/ai/docs/rag-quality/rag-debugging-runbook).

## Multi-tenancy
Start with one shared index and a tenant filter, plus [row-level security](/ai/docs/rag-search/multi-tenant-rag) (a database feature that hides rows unless a policy allows the user to see them) if the store is Postgres. Move a very large or regulated tenant to its own shard. Cache keys include the tenant, and per-tenant limits stop one tenant using the shared model quota. A CI test asks as tenant A for a phrase that exists only in tenant B and expects zero chunks. Deleting a tenant means chunks, cached answers, traces and logs ([privacy](/ai/docs/rag-advanced/pii-and-privacy-in-rag)).

## Scaling the design
Search scales by [sharding](/sd/docs/data/sharding) per tenant, adding replicas and quantising vectors. Model cost scales linearly with questions, so spend effort there: a [semantic cache](/ai/docs/rag-advanced/semantic-caching) per tenant (an assumed 20 percent hit rate gives 0.8 times $3,600, $2,880 a day, $86,400 a month) and [routing easy questions to a small model](/ai/docs/rag-advanced/request-routing-and-cascades).

## Alternatives considered
| Choice | For | Against |
| --- | --- | --- |
| Postgres with pgvector | One database to run, row-level security | Memory pressure past tens of millions of vectors |
| Dedicated vector database | Built for sharding and filters | Another system to operate and back up |
| Shared index with filter (chosen) | Cheapest, one pipeline | A missing filter leaks, so test it |
| Whole corpus in the prompt | No pipeline | Does not fit any context window (the most text a model reads in one call): 10,000 docs times 3,000 tokens is 30 million tokens; no per-user filter |

## Follow-up questions
1. What changes at 10 times the corpus? 500,000,000 chunks needs about 10 times the shards, or int8 plus more nodes. Shard by tenant so a query touches one shard, and re-measure recall after quantising.
2. The model provider is down for an hour. What do users see? The breaker opens and the fallback provider takes traffic. If both fail, users see ranked sources and a notice. Ingestion is unaffected.
3. A user is removed from a group. When does it apply? Within about a minute, when the cached group list expires, because groups are resolved per request and chunks hold group ids.
4. Cut the bill by a third. The model call is about $3,630 a day, almost all of it generation. Add a per-tenant semantic cache, route easy questions to a small model, and shorten the prompt. Measure quality on the golden set after each.
5. A tenant needs its data kept in one region. Run a separate stamp (index, queues, workers) there and route the tenant to it ([deployment stamps](/sd/docs/cloud-architecture/stamps-and-geodes)). The model call must use a regional endpoint too.

```card RAG Question Answering
Requirements | Streamed answers with citations from a tenant's own documents, per-user access, edits searchable in 5 minutes, graceful failure when the model is down.
Scale | About 12 questions a second at peak, 50 million chunks (307 GB at float32, 77 GB at int8), $0.018 and 1.6 seconds to first token per question.
Key decision | Two separate paths: queued, hash-based ingestion, and a query path that filters by tenant and group inside the search.
Main risk | A shared embed queue lets one big import make every tenant's index stale, and any filter bug leaks documents across users.
```

## Common mistake
Checking access after retrieval or after generation. The filter belongs inside the search, built from the session, and a test must prove it.

```resources
docs | Messages streaming | https://docs.anthropic.com/en/api/messages-streaming | Anthropic | Streams a model reply as server-sent events and reports cumulative token counts in message_delta.
docs | Prompt caching | https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching | Anthropic | Lowers the cost of a repeated prompt prefix such as the rules block.
repo | pgvector | https://github.com/pgvector/pgvector | pgvector | Vector search inside Postgres, the single-database option in the alternatives table.
docs | Row security policies | https://www.postgresql.org/docs/current/ddl-rowsecurity.html | PostgreSQL | The second lock behind the tenant filter.
article | Introducing Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Anthropic | A measured way to improve retrieval at ingestion time.
article | OWASP Top 10 for LLM applications | https://genai.owasp.org/llm-top-10/ | OWASP | Names prompt injection and data leakage as risks to design for.
```

```quiz
A user is removed from a group at 10:00. Chunks store group ids, and groups are looked up per request with a 60-second cache. When does the change apply? | After the next nightly re-index of every chunk ; Within about a minute, with no re-indexing ; After the document owner next edits the file | 1 | Group membership is resolved on each request and cached briefly, and chunks only hold group ids, so nothing needs re-embedding.
Peak load is 12 questions a second and each stream lasts 8 seconds. About how many streams are open at once? | About 96 streams open at the same time ; About 12 streams open at the same time ; About 1.5 streams open at the same time | 0 | Open streams equal arrival rate times duration: 12 times 8 is 96.
The model provider fails for ten minutes. What is the best experience for users? | Serve the last cached answer to a similar question ; An error message from the breaker with no content ; Ranked sources, or a second provider's answer | 2 | Search does not need the answer model, so the system can still show sources, and a second provider can take over.
```

```story
A customer imports a 100,000-document archive on a Monday morning. The embed queue is shared, so 1,000,000 chunks line up ahead of everyone else's edits. By noon, support hears that the assistant still quotes last week's price list. The on-call engineer sees the oldest queued message is 80 minutes old, and gives each tenant its own queue with a cap on concurrent embeds.
```

```interview
Walk me through the two paths of a RAG system. | The ingestion path is asynchronous. A change event goes into a queue, a worker parses and chunks the file, hashes each chunk, and only changed chunks go to the embedding call and then an upsert by chunk id. The query path is synchronous. It resolves the tenant and groups, rewrites the question, runs hybrid search with a filter inside the search, reranks to 8 chunks, builds the prompt and streams the answer with sources first. The two share only the vector store.
Why store group ids on chunks and not user ids? | With group ids, a membership change takes effect within about a minute, because I look up their groups on each request behind a short cache. No chunk needs re-embedding or even rewriting. With user ids, every membership change would mean updating many chunks, and the index would lag behind the permissions. The cost is one cached group lookup per request, about 15 ms in my budget.
Users say answers are out of date. What do you check? | I check the oldest message age in the embed queue per tenant, because the target is 5 minutes. If one tenant imported a large archive, a shared queue would put a million chunks ahead of everyone's edits, and in my estimate that reaches 80 minutes. I would confirm with each document's indexed_at against its source edit time. The fix is a queue or weighted share per tenant, a cap on concurrent embeds and lower priority for bulk imports.
```

# llm-gateway | Design an LLM Gateway with a Semantic Cache | 3 | 15
An LLM gateway is one service that every team's application calls instead of calling model providers directly. It owns keys, budgets, rate limits, routing between providers, caching, logging and cost accounting. This lesson designs it for an internal platform. For what a semantic cache is and how to pick its threshold, see [Semantic caching](/ai/docs/rag-advanced/semantic-caching) in the AI track.

## Use cases and constraints
In scope: 30 internal teams call chat completion APIs through the gateway. Each team gets a virtual key (a gateway-issued key with its own models, budget and limits, so real provider keys never leave the gateway). The gateway must add little latency, keep streams streaming, survive a provider outage, never serve one team's cached answer to another, and show each team what it spent. Out of scope: training and prompt authoring.

## Estimates
All numbers are assumptions.

1. Traffic: 2,000,000 requests a day. Average: 2,000,000 divided by 86,400 is 23.1 a second. Peak at 5 times average: 115.7, call it 116 a second.
2. Tokens: 2,000 input and 400 output per request. A day is 4,000,000,000 input and 800,000,000 output tokens.
3. Cost at $3 and $15 per million: input 4,000 million times $3 is $12,000. Output 800 million times $15 is $12,000. Total $24,000 a day, which is $0.012 a request (2,000 times 3 divided by a million is $0.006, plus 400 times 15 divided by a million is $0.006).
4. Open streams: a 400-token answer at about 35 tokens a second lasts about 12 seconds. 116 times 12 is 1,392 streams at peak.
5. Nodes: assume 500 streams per gateway node (they mostly wait). 1,392 divided by 500 is 2.8, so 3 nodes. Run 6, two in each of 3 zones, so losing a zone still leaves 4 nodes, more than 3.
6. State operations: about 4 Redis operations per request. 116 times 4 is 464 a second, light for one Redis primary with a replica.
7. Cache: assume 7 percent exact hits (140,000 requests) and 8 percent semantic hits (160,000), 15 percent together. 300,000 times $0.012 is $3,600 a day saved. Embedding about 100 tokens of the last message for 800,000 eligible requests is 80 million tokens, $8 a day at $0.10 per million. Net saving is about $3,590 a day.

## API and data model
The gateway copies the chat endpoint shape clients already use, so adoption is a base-URL change.

```
POST /v1/chat/completions   Authorization: Bearer <virtual key>
                            { model: "chat-large", messages, stream, max_tokens, temperature }
Response headers: x-request-id, x-cache: hit|miss, x-served-by: <provider/model>
```

`temperature` sets how random replies are (0 gives nearly the same reply to the same input), and `max_tokens` caps the length of the reply. `model` is an alias (a stable name such as `chat-large`). Config maps it to an ordered list of providers. Tables: `teams(id, monthly_budget_usd, tokens_per_minute_limit)`, `keys(hash, team_id, allowed_aliases)`, `aliases(name, routes[])`, `prices(model, input_per_m, output_per_m, version)` and `usage(request_id, team_id, provider, model, input_tokens, output_tokens, cached_tokens, cost_usd, cache, status, latency_ms)`. Nodes are stateless. Counters live in Redis, the cache index in a vector store partitioned by team, and config in a relational database.

## High level design
```mermaid A request passes auth, limits and cache before any provider call, and usage is written off the request path
flowchart TD
  C[Client app] --> G[Gateway node]
  G --> A[Auth and virtual key]
  A --> L[Rate limit and budget]
  L --> EC{Exact cache}
  EC -->|hit| R[Return cached reply]
  EC -->|miss| SC{Semantic cache}
  SC -->|hit| R
  SC -->|miss| RT[Router]
  RT --> BA[Breaker A]
  RT --> BB[Breaker B]
  BA --> PA[Provider A]
  BB --> PB[Provider B]
  G -.-> UQ[Usage queue]
  UQ --> UD[(Usage store)]
  class R good
  class EC focus
```

## Rate limits by tokens
A request limit treats a 50-token ping and a 100,000-token document the same. Anthropic's limits are in requests, input tokens and output tokens per minute, and a 429 usually carries a `retry-after` header when one is exceeded. The gateway applies the same idea per team as a token bucket (see [rate limiting](/sd/docs/reliability/rate-limiting)).

The output length is unknown at the start, so the gateway reserves first and settles after (replaces the reserve with the real usage). Reserve input tokens plus `max_tokens`, and refund the difference when the real usage arrives. That reservation is the gateway's own rule, not how the provider counts: Anthropic counts output tokens as they are generated, and `max_tokens` does not enter its output limit. Cached input tokens are not counted against Anthropic's input limit either, so a gateway that limits on raw input is stricter than the provider. Assume a team limit of 200,000 tokens a minute and a request with 2,000 input tokens and `max_tokens` of 1,000.

1. Reserve 2,000 plus 1,000, which is 3,000.
2. The reply uses 400 output tokens, so the real cost is 2,400.
3. Refund 3,000 minus 2,400, which is 600.

At the reserved size the team fits 200,000 divided by 3,000, about 66 requests a minute. At the real size it is 200,000 divided by 2,400, about 83. A careless `max_tokens` of 4,000 reserves 6,000 and cuts the burst to 33, so teams should set realistic values. Over the limit, return 429 with `retry-after` so clients back off ([timeouts and retries](/sd/docs/reliability/timeouts-and-retries)).

Budgets work at settlement. A $5,000 monthly budget is $166.67 a day, which at $0.012 a request is 13,889 requests. Alert at 80 percent and block at 100 percent. The overshoot is bounded by what is in flight.

## The cache
Two layers, cheapest first.

Exact cache: the key hashes team, model alias, normalised messages, sampling parameters and prompt version. It costs about 2 ms and has no wrong hits, but helps only when requests repeat exactly, so it applies to temperature 0 requests, where the same input gives the same reply, or to teams that opt in.

Semantic cache: for eligible requests, embed the last user message and search earlier ones. Each match has a similarity score (how close the two embeddings are, from 0 to 1). The search filters on team, alias, a hash of the system prompt and tool list, and the index version, so a hit is inside the same context. A hit needs a score above the threshold and replays the stored answer as a stream. A miss stores the new pair after the answer completes.

The threshold decides the wrong-hit risk, because similarity measures topic, not intent. Find the highest score among look-alike requests that need different answers, and set the threshold above it. Then measure. Assume 40 percent of requests are eligible (800,000), 20 percent of those hit (160,000, or 8 percent of all), and a wrong-hit rate of 0.5 percent. That is 800 wrong answers a day, so the semantic layer is opt-in per team, and a weekly sample of 50 hits is reviewed by hand ([choosing the threshold](/ai/docs/rag-advanced/semantic-caching)).

Isolation: never search across teams and filter afterwards, because the closest match (the nearest neighbour) is already chosen and may belong to another team. Partition the index by team. Never cache requests with user-specific data, tool calls or live facts, and give every entry a time to live (assume 24 hours; see [invalidation](/sd/docs/caching/cache-invalidation)).

## Routing, retries and breakers
An alias lists routes in order: provider A first, provider B second (a model of similar capability). A [circuit breaker](/sd/docs/reliability/circuit-breakers) per provider and model tracks results. Assume it opens when more than half of the last 20 calls in 30 seconds fail with a timeout, 5xx or 429, stays open 30 seconds, then lets one probe through.

Timeouts: a time-to-first-token limit of 10 seconds (assumed) and a total limit of 120 seconds. The first limit catches slow providers, which are more dangerous than failing ones.

Retries: on a failure before any token is sent, try the next route once, with jitter, honouring `retry-after`. After the first token reaches the client the gateway cannot switch, since the client holds half an answer. It ends the stream with an error event. Fallback needs a normalised request format, because providers differ in message and tool-call formats. Open source gateways such as LiteLLM offer the same features (virtual keys, budgets, cooldowns, fallbacks), which helps when judging build against buy.

## Streaming and logging
Forward each event as it arrives, and turn off response buffering (a proxy holding output until it has a full chunk) at every hop, or users see nothing until the end. Read token usage from the provider's final events (Anthropic reports cumulative counts in `message_delta`). If the client disconnects, close the upstream request so generation stops.

Usage events go to a queue after settlement and are written idempotently by request id ([delivery guarantees](/sd/docs/async/delivery-guarantees)), so a retry never double-counts spend. Prompt and reply bodies are off by default. A team can opt in, and emails, card numbers and keys are redacted before storage in a separate store with short retention (assume 14 days) ([privacy](/ai/docs/rag-advanced/pii-and-privacy-in-rag)).

## A worked example
Team Search sends 2,000 input tokens, `max_tokens` 1,000, temperature 0. Auth takes 2 ms, the budget check 1 ms, the rate limiter 2 ms (reserves 3,000 tokens), the exact cache 2 ms (miss), the embedding 20 ms, the vector lookup 8 ms (similarity 0.88 against a threshold of 0.90, a miss) and routing 1 ms. Sum: 2 plus 1 is 3, plus 2 is 5, plus 2 is 7, plus 20 is 27, plus 8 is 35, plus 1 is 36 ms before the provider call. A hit would have ended at 35 ms, replacing about 12 seconds of generation and $0.012. The request goes to provider A, 400 tokens return, 600 are refunded, a usage event is queued and the entry is cached.

## What goes wrong
Failure: provider A does not fail but slows, with 40 seconds to first token. The gateway holds each stream open. By Little's law, 116 arrivals a second times 40 seconds is 4,640 open streams, against 3,000 slots across 6 nodes. Slots run out and teams that use only provider B start failing too. Symptoms: open connections at the limit, rising p99 for every alias, no errors from provider A. Confirm with open streams broken down by provider. Fix: count time-to-first-token timeouts as failures in the breaker, so it opens and traffic moves to B. Cap each provider at a share of the slots (a [bulkhead](/sd/docs/cloud-architecture/bulkhead-throttling-health)), say 60 percent, so one slow provider cannot take all of them. With a 10-second limit, no request waits longer than 10 seconds for a first token, so at most 116 times 10, 1,160, are waiting. Those 1,160 plus the 1,392 streams already generating at normal load is about 2,550, still under the 3,000 slots.

## Scaling the design
Nodes are stateless, so 10 times the load is 60 nodes. Shard Redis counters by team, and keep a conservative in-memory limit on each node as a fallback if Redis is down. Give cache entries a TTL and a cap per team. Use connection draining (the load balancer stops sending new requests to a node but lets open streams finish) so deploys do not cut streams.

## Alternatives considered
| Option | For | Against |
| --- | --- | --- |
| Client library in every service | No extra hop | 30 copies of limits and keys, no shared cache |
| Central gateway (chosen) | One place for keys, budgets, cache and logs | A shared dependency that must be highly available |
| Hosted or open source gateway | Features on day one | Less control, still needs operating |
| Exact cache only | No wrong hits | Misses rephrased questions |
| Semantic cache, opt-in | Extra hits, lower cost | Wrong hits, so teams must accept the risk |

## Follow-up questions
1. What changes at 10 times the traffic? Add stateless nodes, shard counters by team, and expect provider quotas to become the limit. Ask for higher quotas and add a second provider route.
2. Redis goes down. What happens? Nodes use the conservative local limit, and budgets catch up from the usage store afterwards. A short window of over-spend is the cost of staying up.
3. Is the budget exact? No. Reservations settle after the reply, so the overshoot is bounded by what is in flight.
4. How do you halve the bill? Raise cache hits, route easy requests to a small model ([routing](/ai/docs/rag-advanced/request-routing-and-cascades)), cut `max_tokens` and use provider prompt caching, which reuses a repeated prompt prefix at a lower price. Measure quality after each.
5. A team's key leaks. Revoke it at the gateway, since teams never hold provider keys. Per-key limits and a spend-spike alert cap the damage until then.

```card LLM Gateway
Requirements | One endpoint for 30 teams with virtual keys, token-based limits and budgets, provider fallback, streaming, caching, redacted logs and cost reports.
Scale | About 116 requests a second at peak, 1,400 open streams, $24,000 a day in model spend, 15 percent of it cacheable.
Key decision | Reserve tokens before the call and settle after, with an exact cache first and an opt-in semantic cache partitioned by team.
Main risk | A slow provider fills every stream slot and takes down teams that never used it, and wrong semantic hits quietly serve bad answers.
```

## Common mistake
Rate limiting by request count. One request can be 50 tokens or 100,000, so the limit must count tokens.

```resources
docs | Rate limits | https://docs.anthropic.com/en/api/rate-limits | Anthropic | Limits in requests, input tokens and output tokens per minute, and 429 with retry-after.
docs | Messages streaming | https://docs.anthropic.com/en/api/messages-streaming | Anthropic | Server-sent events, with cumulative token counts in message_delta.
docs | LiteLLM proxy | https://docs.litellm.ai/docs/simple_proxy | LiteLLM | An open source gateway with virtual keys, budgets, rate limits and spend tracking.
docs | LiteLLM routing | https://docs.litellm.ai/docs/routing | LiteLLM | Cooldowns, fallbacks and retries across providers.
article | CircuitBreaker | https://martinfowler.com/bliki/CircuitBreaker.html | Martin Fowler | The closed, open and half-open breaker states used per provider.
docs | Server-sent events | https://html.spec.whatwg.org/multipage/server-sent-events.html | WHATWG | The streaming format the gateway passes through.
```

```quiz
A team has a 200,000 token a minute limit. A request has 2,000 input tokens and max_tokens of 1,000, and the reply uses 400. How many tokens are refunded after settling? | 2,400 tokens return to the team's bucket ; 1,000 tokens return to the team's bucket ; 600 tokens return to the team's bucket | 2 | Reserved 3,000, real use 2,400, so 600 are refunded.
Why must a semantic cache be partitioned by team inside the search rather than filtered after it? | Filtering later would be slower on a large index ; The nearest match could belong to another team already ; Teams would need separate embedding models to compare | 1 | If the nearest neighbour comes from another team, filtering afterwards either leaks it or returns nothing useful. Partition or filter inside the search.
A provider answers correctly but takes 40 seconds to first token. What protects the other teams? | A first-token timeout that opens the breaker, and a slot cap per provider ; Retry every slow request on the same provider and keep the 120 second deadline ; Cache the slow provider's replies for 24 hours so fewer calls reach it | 0 | Slow calls hold streams open, so a timeout and a bulkhead stop one provider from using every slot.
```

```story
A provider has a bad afternoon. It does not return errors. Replies just take 40 seconds to start. Every gateway node fills with waiting streams, and teams that only use the second provider begin to time out as well. The on-call engineer sees open connections pinned at the limit and no errors anywhere. The fix is a 10-second first-token timeout that counts as a failure, so the breaker opens and traffic moves over.
```

```interview
Why limit by tokens and not requests, and how do you handle unknown output length? | A request limit treats a 50-token ping and a 100,000-token document the same, while providers limit by tokens too. Output length is unknown at the start, so I reserve input tokens plus max_tokens and refund the difference once real usage arrives. With a reserve of 3,000 and real use of 2,400, 600 tokens go back to the bucket. I tell teams to set realistic max_tokens, because a careless 4,000 cuts their burst capacity in half.
What is the risk of a semantic cache and how do you control it? | The risk is a wrong hit, because similarity measures topic and not intent. I build a labelled set from real traffic, find the highest score among look-alikes that need different answers, and set the threshold above it. In the lesson's numbers 0.5 percent wrong hits on 160,000 hits is 800 wrong answers a day, so the layer is opt-in per team and I review a weekly sample of 50 hits. The index is partitioned by team so one team never gets another's answer.
Teams on provider B start failing, but provider A is the one that is slow. What do you check? | I would look at open streams by provider, because a slow provider holds streams and uses the node slots. At 116 requests a second and 40 seconds to first token, that is 4,640 open streams against 3,000 slots, so everyone starves with no errors showing. The fix is to count first-token timeouts as breaker failures and cap each provider at a share of slots, about 60 percent. With a 10-second limit at most 1,160 requests wait at once.
```
