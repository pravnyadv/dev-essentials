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

Twitter built Snowflake while moving from MySQL to Cassandra, which has no sequential id generator, so machines mint ids without coordinating with each other. The ids still had to sort roughly by time, since its APIs look things up "since this id".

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
docs | Snowflake README, 2010 tag | https://raw.githubusercontent.com/twitter-archive/snowflake/snowflake-2010/README.mkd | Twitter | Gives the reasons behind the id layout: no sequential ids in Cassandra, no coordination between machines, and roughly time ordered ids.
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

# proximity-service | Design a Proximity Service | 3 | 15
A proximity service answers "what is near this point": the cafes within 1 km, the ten closest drivers. The geometry is in [geospatial indexes](/sd/docs/data/geospatial-indexes). This lesson designs the service around it: two write paths with very different rates, an index choice, and the hot cells a dense city centre creates.

## Use cases and constraints
In scope: the 20 nearest places inside a radius, filtered by category, with an edit to a place visible within a minute. A second use case shares the read path: a rider app that shows nearby drivers.

Out of scope: road distance (we measure straight-line distance), delivery zones and personalised ranking.

Constraints:
1. Server time p99 under 100 ms. Map tiles are served separately.
2. No place inside the radius may be missing from the candidate set. A missing result is worse than a slow one.
3. A business edit appears within a minute, a driver position is never more than 10 seconds old, and a driver who stops reporting disappears within a minute.

## Estimates
All numbers are assumptions, recomputed here.

1. Places: 200 million worldwide at 200 bytes each. 200,000,000 times 200 is 40,000,000,000 bytes, so 40 GB.
2. Searches: 100 million a day. 100,000,000 divided by 86,400 is about 1,157 a second, and at 3 times average about 3,500 a second at peak.
3. Each search reads 15 cells, the count derived below. 1,157 times 15 is about 17,400 cell reads a second, and 52,500 at peak.
4. Place edits: assume 5 percent of places are edited each month. That is 10,000,000 edits in 2,592,000 seconds, about 3.9 a second.
5. Drivers: 500,000 online, each sending a position every 4 seconds. 500,000 divided by 4 is 125,000 writes a second. That is 125,000 divided by 3.9, about 32,000 times the place edit rate.
6. Driver state: one 100 byte record each, so 500,000 times 100 is 50 MB in memory.

Place data is 40 GB and changes at a trickle. Driver positions change 32,000 times faster and are worthless 30 seconds after they arrive, so the two cannot share one store design.

## API and data model
```
GET /v1/nearby?lat=48.8584&lon=2.2945&radius_m=1000&category=cafe&limit=20
-> { "results": [ { "id": "p_88213", "name": "Cafe Miro", "lat": 48.8581, "lon": 2.2938, "distance_m": 61 } ] }
```

Two internal endpoints: `PUT /v1/places/{id}` for a business edit, and `POST /v1/driver-locations` for a batch of driver positions.

A place row holds the id, name, category, point, opening hours, `updated_at` and `cell`, the geohash prefix at the query length, written by the place service, never by hand. A driver record holds the id, point, `cell` and `updated_at`, and expires after 60 seconds.

## High level design
The read path joins a slow store and a fast one. The two write paths never touch each other.

```mermaid Places change at a trickle and drivers change by the second, so one read path joins a slow store and a fast one
flowchart LR
  M[Map client] --> A[Proximity API]
  A --> CC[(Cell cache)]
  CC --> P[(Place store)]
  A --> D[(Driver store)]
  B[Business edit] --> SP[Place service]
  SP --> P
  G[Driver app] --> IN[Location ingest]
  IN --> D
  class D good
  class CC focus
```

Read: the API turns the point into a cell, reads that cell's cached cover list (the cell and its neighbours), fetches the rows those lists lack, filters by true distance and category, then sorts and returns 20.

Place write: the place service writes the row and its cell, then deletes that cell's cached list.

Driver write: the ingest service writes the position to the in-memory store with a fresh expiry. Nothing reaches the place database.

## Choosing the index
Three options, all built on the cells in [geospatial indexes](/sd/docs/data/geospatial-indexes).

A geohash column in the place database. A geohash is a string, so an ordinary [index](/sd/docs/data/indexes) answers "all places in this cell" with a range scan, and a query reads 15 such ranges. A write is one row update.

An in-memory quadtree per city, rebuilt nightly. It has the fastest query, since the tree sits in memory and its cells adapt to density. But it is a snapshot: an edit waits for the next rebuild, and memory is yours to pay for.

S2 or H3 cells, computed in the service. Both name cells on a sphere at many resolutions. Google's S2 library models positions on a sphere rather than a flat map, and the project says this removes the seams of a flat projection and makes large distributed spatial indexes easy to build. H3 uses hexagons, so neighbours share an edge. Both cost more code than a string column.

We choose the geohash column: 40 GB fits a handful of shards, an edit is one row, and cell caching matches the quadtree's speed. S2 earns its place near the poles and at several zoom levels at once.

## Radius search: cells, then distance
Cell length comes from arithmetic. At length 6 a cell is 1.2 km wide and 0.6 km tall. Take 3 columns (3.6 km wide) and 5 rows (3.0 km tall): any point in the middle cell is at least 1.2 km from the left, right, top and bottom edges of the cover, so a 1 km circle fits. Three rows would leave only 0.6 km. That is 15 cells, and the rule per axis is 2 times (radius divided by cell side, rounded up), plus one.

Those lists give candidates, not answers. Each candidate gets the true distance (the Haversine formula, the great-circle distance on a sphere) and a category filter. Then the list is sorted and cut to 20.

When results are thin, widen once: below 5 places and a radius under 5 km, double the radius and rebuild the cover. A suburb may hold 3 places in the first cover and 30 in the second. Stop at 5 km.

The cover of a cell is fixed, so it caches whole: one key per length 6 cell, radius and category. A query is then one cache read, not 15.

## Hot cells and sharding
Shard by cell prefix. All places in a cell live on one [shard](/sd/docs/data/sharding), so a query reads a contiguous range from each shard holding one of its 15 cells. Sharding by place id would even the load, but every radius query would then ask every shard, and that fan-out grows with the fleet.

Traffic follows the map. A stadium cell can take a hundred times the requests of the median cell. Three fixes, cheapest first: cache the assembled list, so most requests never reach a shard; split a hot cell into its smaller child cells, so each list is shorter; replicate hot read-only lists to every cache node, which is cheap at 3.9 place edits a second.

## Moving points
Drivers send a position every 4 seconds. In the place database that is 125,000 row updates a second, each overwritten before most readers see it, on a store designed for 3.9 a second.

Instead:
1. Each position is one record in an in-memory store, keyed by driver, with a 60 second expiry. Redis EXPIRE does exactly that.
2. Ingest batches 100 positions per request, which is 1,250 requests a second.
3. A driver who closes the app leaves no stale pin, because the record expires.

The interval bounds accuracy: 50 km/h is 50,000 metres in 3,600 seconds, about 14 metres a second, so 4 seconds is about 56 metres, noise next to a 2 km rider radius.

The expiry also caps memory at 500,000 records, and an update renews it.

## A worked example: three cell lengths for one search
A dense district with 100 places per km² and a 1 km radius. The true answer is the circle area, 3.14 times 1 squared, about 314 places, and every candidate is inspected by the distance filter.

| Length | Cell | Cover | Area | Candidates |
| --- | --- | --- | --- | --- |
| 5 | 4.9 km square | 3 by 3, 9 cells | 9 times 24.0 is 216 km² | 21,600 |
| 6 | 1.2 by 0.6 km | 3 by 5, 15 cells | 15 times 0.72 is 10.8 km² | 1,080 |
| 7 | 153 m square | 15 by 15, 225 cells | 225 times 0.0234 is 5.27 km² | 527 |

Length 7 keeps 527 candidates against 314 results, so almost none are wasted. It also fires 225 lookups per query: at 3,500 searches a second, 3,500 times 225 is 787,500 a second, against 52,500 for length 6 (3,500 times 15). The 735,000 extra reads buy a filter that drops 553 more candidates, which is a bad trade, so we take length 6.

One cached list is 1,080 ids at 40 bytes, about 43 KB. At 1,157 searches a second and a 60 second cache, at most 69,420 lists are alive, about 3 GB.

## What goes wrong: a hot cell expires during an event
A concert ends and the cell over the stadium goes from 50 searches a second to 6,000. Its list expires every 60 seconds and takes about 50 ms to rebuild.

1. Every request in those 50 ms misses: 6,000 times 0.05 is 300.
2. Each miss reads 1,080 candidates and their rows from one shard: 300 times 1,080 is 324,000 rows.
3. That shard owns neighbouring cells too, so their p99 rises from 40 ms to seconds and users a kilometre away see a slow map.

Confirm it from cache misses and p99 per cell: the service average stays fine while one cell burns.

Fix it by coalescing misses, so 300 rebuilds become one and 324,000 rows drop to 1,080. Then lengthen the expiry for large cells and prewarm the cells around a known event.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| Geohash column plus cell cache (chosen) | One row write, ordinary index | 15 ranges per query, uneven cells | Data fits a few shards, edits are rare |
| Nightly in-memory quadtree | Fastest query, adaptive cells | Edits wait for a rebuild, memory per city | Reads dominate, a nightly window exists |
| S2 or H3 cells in the service | No seams, many resolutions | More code, another library | Worldwide, several zoom levels |
| A spatial database such as PostGIS | Correct geometry, zones | Heavy for point-in-radius at volume | Zones and road distance matter |

## Common mistake
Writing driver positions into the place database because it already has a location column. The write rate is 32,000 times the edit rate, every row is stale in seconds, and both the index and the cache get sized for the wrong workload. Keep moving points in a store that expires them.

```card Proximity Service
Requirements | Return the 20 nearest places inside a radius in under 100 ms, filtered by category, with place edits visible in a minute and driver positions seconds old.
Scale | About 3,500 searches a second at peak, 40 GB of places, and 125,000 driver position writes a second.
Key decision | Index places by geohash in the database, read 15 cells per search through a per-cell cache, and keep moving points in an in-memory store with a 60 second expiry.
Main risk | A hot cell's cache expires during an event and a stampede of misses overloads one shard.
```

```resources
docs | S2 Geometry | https://s2geometry.io/ | Google (S2 project) | The library's own description of modelling data on a sphere, covering regions with cells, and building distributed spatial indexes.
docs | Redis GEOSEARCH | https://redis.io/docs/latest/commands/geosearch/ | Redis | A radius search over a geo index, the query shape this design runs per cell.
docs | EXPIRE | https://redis.io/docs/latest/commands/expire/ | Redis | Sets the expiry of a key in seconds, which is how a driver position disappears.
docs | H3 documentation | https://h3geo.org/docs/ | Uber H3 | Describes H3 as a geospatial indexing system that partitions the world into hexagonal cells.
article | Haversine formula | https://en.wikipedia.org/wiki/Haversine_formula | Wikipedia | The great-circle distance on a sphere, used for the true distance filter.
article | Proximity Service | https://bytebytego.com/guides/proximity-service | ByteByteGo | A second worked walkthrough of this design on the same site.
```

```quiz
Which of the three paths decides how this service is stored and sharded? | Place edits, because 200 million rows must be kept current ; Driver updates, at 125,000 a second, far above the edit rate ; Searches, because each one reads 15 cell lists and filters them | 1 | Driver updates arrive about 32,000 times as often as place edits, so the moving points need their own store.
Why does a 1 km search use 5 rows of length 6 cells rather than 3? | Three rows cover 1.8 km, less than the 2 km circle ; The database requires an odd number of ranges in each query plan ; Five rows match the number of prefix characters stored | 0 | A length 6 cell is 0.6 km tall, so three rows can reach as little as 0.6 km from the point, short of the 1 km radius.
A stadium cell takes 6,000 searches a second and its cached list expires. What do you do first? | Shard places by place id so the load spreads over every shard ; Raise the radius so each answer covers more cells per request ; Coalesce the misses so one rebuild serves them all | 2 | Without coalescing, hundreds of misses rebuild the same list at once, and one shard takes the whole stampede.
```

```story
A food delivery app launches in a new city and the map search is quick until the first big match. For two minutes after the whistle, the cell over the stadium takes a hundred times its usual traffic, every cache entry for it expires together, and nearby users get spinning maps. The team adds request coalescing and a longer expiry for large cells, and the next match passes without a notice.
```

```interview
Why split places and drivers into two stores | The write rates differ by four orders of magnitude. A place is edited a few times a second across the world, while 500,000 drivers send a position every 4 seconds, which is 125,000 writes a second. Driver rows are also worthless 30 seconds later, so a durable store wastes work and keeps stale pins. I keep places in a database indexed by geohash and drivers in memory with a 60 second expiry.
How do you answer a radius search quickly | I pick a cell length so the cell is smaller than the radius, then read the cells that cover the circle, which is 15 cells for a 1 km radius at length 6. That gives candidates, and I filter them by the true distance and the category. The cover of a cell is fixed, so I cache the whole assembled list under the cell and radius, and a query is one cache read.
How would you shard this and what breaks | I shard by cell prefix, so all places in a cell sit on one shard and a query reads a contiguous range from each shard it touches. The cost is skew: a stadium cell can take a hundred times the median traffic. I handle that with a cell cache, splitting a hot parent into child cells, and replicating hot read-only lists, which is cheap because place edits are rare.
```

# video-upload-transcoding | Design Video Upload and Transcoding | 3 | 15
A video site takes a large file from a phone on a shaky network and turns it into many versions, so players stream at the quality their connection allows. This lesson designs the upload into object storage and the job graph that encodes and packages it. Delivery is in [CDNs and the Edge](/sd/docs/scaling/cdn-and-edge).

## Use cases and constraints
In scope: accept a source up to 5 GB, resume after a dropped connection, encode a ladder of five renditions (one version at a fixed size and bitrate) plus audio, publish an HLS (HTTP Live Streaming) manifest (a text file listing each version and its segments), and make thumbnails. Out of scope: live streaming, DRM, subtitles, recommendations.

Constraints: an upload can span hours and several networks, so no API server should hold the file. Encoding is slow and CPU-heavy, so it cannot run inside a request. No video may play before every piece it declares exists. Most uploads are watched by almost nobody.

## Estimates
All numbers are assumptions.

1. 20,000 videos a day at 10 minutes is 3,333 hours a day.
2. Source at 6 Mbps: one hour is 6,000,000 bits times 3,600 s divided by 8, about 2.7 GB. A 10 minute source is 450 MB; a day is 3,333 times 2.7 GB, about 9 TB.
3. Ladder: 5,000, 2,800, 1,400, 700 and 200 kbps, in the style of Apple's table. One hour at 5 Mbps is 5,000 times 3,600 divided by 8, about 2.25 GB. The ladder sums to 10,100 kbps, so 10,100 times 3,600 divided by 8 is 4.5 GB per hour, twice the top rendition.
4. Renditions daily: 3,333 times 4.5 GB, about 15 TB. With source, 24 TB a day, 8.8 PB a year.
5. Encoding: assume the ladder costs twice one 1080p encode and a worker runs at 4 times real time, so an hour of source is 2 divided by 4, or 0.5 machine-hours. Daily: 1,667 machine-hours, about 70 machines around the clock.
6. Playback: 5 million views at 4 minutes and 1,500 kbps. A view is 1,500 times 240 divided by 8, or 45 MB, so 225 TB a day: 225,000 GB divided by 86,400 s, 2.6 GB/s, 21 Gbps average and 63 Gbps at three times peak.

## Upload: chunks, sessions and a valet key
A phone cannot send 450 MB in one request, and an API server in the middle would carry every byte twice. So the client writes to object storage directly, with one short-lived pre-signed URL per part. That is the valet key idea in [security patterns](/sd/docs/cloud-architecture/security-patterns): a link that opens one object for a short time, while the API never holds bytes or credentials.

1. The client asks the upload API to start. It creates `upload_session(id, video_id, storage_upload_id, parts_total, expires_at)` and calls create-multipart.
2. It returns one pre-signed URL per part. Parts are 8 MB here, since Amazon S3 takes 5 MiB to 5 GiB and at most 10,000 per upload.
3. The client sends four parts at a time and retries a failed part alone.
4. If the app dies, the client asks which part numbers storage has (its list-parts call) and sends the rest. Per-part retry is why the file is cut.
5. Finish calls complete-multipart, which joins the parts, sets the video to `uploaded` and publishes an event.

URLs are signed for the session, so nothing is stored. A cleaner stops sessions over a day old, since hidden parts are still billed.

## High level design
Two paths. Upload moves bytes from client to storage without an API server between. Build turns one source into a published ladder, as a graph of small jobs, since a whole-file job loses an hour on a crash and uses one machine. A queue coordinates it, one job row per unit.

```mermaid The upload goes straight to object storage, encoding fans out per segment, and the packager writes the manifest last
flowchart TD
  C[Client] -->|start, get URLs| A[Upload API]
  A -->|pre-signed part URLs| C
  C -->|parts| O[(Object storage)]
  O -->|upload finished| Q[Job queue]
  Q --> S[Splitter]
  S --> E1[Encode 1080p]
  S --> E2[Encode 720p]
  S --> E3[Encode 360p]
  E1 --> P[Packager]
  E2 --> P
  E3 --> P
  P --> M[(Playlists and segments)]
  M --> CDN[CDN]
  CDN --> V[Player]
```

1. The splitter reads the container index (the file's table of frames) and cuts at keyframes, full frames a decoder can start from, grouping about 30 seconds per job.
2. Each encode job writes 6 second segments for one rendition. Apple's spec asks for 6 second target durations and keyframes about every 2 seconds, and segments align across renditions, which is what allows a mid-stream switch.
3. Audio is encoded once per bitrate, in its own jobs.
4. The packager writes a media playlist per rendition, listing segment addresses and durations, and a multivariant playlist listing every rendition and its `BANDWIDTH`.
5. Thumbnails and a preview come from the same decode pass.

Messages carry a source key, never the file, the claim check in [claim check and asynchronous request-reply](/sd/docs/cloud-messaging/claim-check-and-async-reply). Retries and workers are in [background jobs](/sd/docs/async/background-jobs) and [message queues](/sd/docs/async/message-queues).

## Playback and adaptive bitrate
The player downloads the multivariant playlist, sees each entry's resolution and `BANDWIDTH` (peak bits per second), fetches one media playlist and starts.

Every 6 second boundary is then a decision: it measures recent download speed and buffered video, and picks the highest rendition that fits with margin. On a 5 Mbps link with 70% usable, about 3.5 Mbps, 2,800 fits and 5,000 does not. A thin buffer steps down one level, not to the smallest, so one slow segment does not collapse quality. Without this choice, a phone in a lift stalls instead of dropping to 234p.

## Storage and cost: encode now or later
One hour of renditions: 1080p 2.25 GB, 720p 1.26, 540p 0.63, 360p 0.32, 234p 0.09, audio 0.17, about 4.7 GB.

Lazy encoding keeps only the top rendition at upload, then encodes the rest when a video crosses a view threshold. If 80% of hours never reach it, that skips 80% of the 7.5 TB of lower renditions, 6 TB a day. The costs: the first viewer waits or watches at source size, each later encode re-reads the source, and the manifest changes after publication, so cached copies go stale.

Eager pays 0.5 machine-hours per hour plus 4.7 GB of storage a month. Most sites choose eager plus tiering: after 30 days, move unwatched renditions to cold storage at a fraction of the price. The four lower renditions are 2.3 GB of 4.7, so tiering 80% of hours saves about 0.8 times 2.3 times 0.9, 1.7 GB per hour (assuming cold storage costs a tenth of hot), and the manifest stays fixed.

## A worked example: a 10 minute upload
1. 600 s at 6 Mbps is 6,000,000 times 600 divided by 8, 450 MB.
2. At 8 MB per part, 450 divided by 8 is 56.25, so 57 parts.
3. Top rendition: 5,000 times 600 divided by 8 is 375 MB.
4. Ladder: 10,100 times 600 divided by 8 is 758 MB, 1.7 times the input.
5. Encode: 600 divided by 3,600 times 0.5 is 0.083 machine-hours, 300 machine-seconds.
6. 100 segments of 6 s times 5 renditions is 500 encodes, or 100 jobs of 30 s. At 3 machine-seconds each and 20 workers, 5 rounds, about 15 seconds plus startup.
7. On a 4 Mbps uplink, 450 MB is 3,600 Mbit, so 900 s, 15 minutes, 1.5 times the video.

## What goes wrong: the manifest names a missing segment
One 720p encode job fails on a damaged region and exhausts its retries. The packager still writes five renditions and marks the video published, because completion was tracked by jobs finishing, not by checking outputs. Players on mid-speed links pick 720p and stall at one timestamp. Confirm by comparing each media playlist with the objects in storage.

Fix: republish without that rendition, so the ladder has four. Prevent it by writing the manifest last, after checking every declared segment exists, and by making publish idempotent on a version so a retry replaces the manifest.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| One job for the whole file | Simplest to run | A crash loses all work, one machine does it | Clips under 5 minutes |
| Segment jobs with a manifest (chosen) | Retry per segment, parallel | Many jobs, alignment rules, a packager | Long or popular video |
| Upload through the API server | No storage permission for clients | Server carries gigabytes, times out, double cost | Tiny clips, internal tools |
| Lazy transcode on first view | No cost for unwatched video | First viewer waits, manifest changes later | A huge cold tail |
| Single progressive MP4 | One file, easy to cache | No adaptive switching, seek needs the file | Downloads, not streaming |

## Common mistake
Transcoding inside the request that finishes the upload. The request times out at 30 seconds, the client retries, two encodes run at once, and the API fleet turns into an encoder with no queue to smooth peaks.

```card Video Upload and Transcoding
Requirements | Take multi-gigabyte uploads over unreliable networks, resume without resending, encode a ladder, and publish a manifest only when every declared piece exists.
Scale | About 3,333 hours uploaded a day, 15 TB of renditions a day, and 225 TB of egress a day at 63 Gbps peak.
Key decision | Write parts straight to object storage with pre-signed URLs, fan out segment encodes as separate jobs, and write the manifest last.
Main risk | A published manifest names a missing segment, so players stall at one timestamp; publishing is gated on a full output check.
```

```resources
docs | HLS authoring specification for Apple devices | https://developer.apple.com/documentation/http-live-streaming/hls-authoring-specification-for-apple-devices | Apple | An example bit rate table (our ladder is a rounded version of it, an assumption), 6 second target durations and the keyframe rule.
docs | RFC 8216: HTTP Live Streaming | https://www.rfc-editor.org/rfc/rfc8216.txt | R. Pantos and W. May, IETF | The format itself: media playlists, master (now called multivariant) playlists and the BANDWIDTH attribute.
docs | Multipart upload overview | https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html | Amazon Web Services | How parts, part numbers and complete-multipart work, the basis of the resumable upload.
docs | Amazon S3 multipart upload limits | https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html | Amazon Web Services | The limits quoted in the upload section: 5 MiB to 5 GiB per part, 10,000 parts per upload.
article | How does YouTube handle massive video content upload | https://bytebytego.com/guides/how-does-youtube-handle-massive-video-content-upload | ByteByteGo | A guide on the upload path of a large video site, useful as a cross-check.
```

```quiz
Why does the client send parts straight to object storage instead of through the API? | The API cannot accept files over 1 MB ; The API never holds bytes or doubles the transfer ; Object storage compresses video better | 1 | Pre-signed URLs let the client write to the store, so the API keeps no bytes and pays no transfer twice.
A player measures 3.5 Mbps usable. Which rendition fits from a ladder of 5,000, 2,800, 1,400 and 700 kbps? | 5,000 kbps, the best quality available ; 700 kbps, the safest choice ; 2,800 kbps, the highest that fits | 2 | Adaptive playback picks the highest bandwidth under the measured rate, with a margin for variation.
One encode job fails for good. What should publish do? | Write the manifest without that rendition ; Publish and re-encode later with the same manifest ; Fail the upload and ask the creator to resend | 0 | A manifest must never declare a segment that is absent, so the rendition is dropped from the ladder.
```

```story
A creator uploads a 40 minute travel film from a train, and the connection drops at 70%. She reopens the app on hotel wifi and the upload picks up at part 140 instead of zero. Ten minutes later the film is live at five qualities, and a viewer on the train's slow network watches it at 360p without a stall.
```

```interview
Why not let the upload API receive the file and forward it to storage | The API would carry every byte twice, in and out, and a 450 MB upload would hit request timeouts. Instead the API creates an upload session and returns one pre-signed URL per part, so the client writes straight to object storage. The storage service checks each link, which limits the client to one object for a short time, the valet key idea. The API records part progress from storage, which is also what makes resume work.
How does the job graph stay reliable with hundreds of small encode jobs | Each segment and rendition pair is a row with a state, so a worker claims one with a conditional update and a retry repeats only that unit. Jobs are grouped into about 30 second chunks so startup is spread and a lost worker costs little. Publishing is a separate step that checks every declared output exists before it writes the manifest. That check is what stops a half-encoded video from going live.
A viewer reports a stall at the same timestamp on every visit. What do you check first | I would compare the rendition's media playlist with the objects in storage, because a missing segment looks exactly like this. If a segment is absent I republish without that rendition and purge the manifest, then re-encode the segment from the source. Then I would add the output check to publishing, since the stall means the check was missing.
```

# search-service | Design a Search Service | 3 | 15
A search service answers a phrase with the documents that match it best, best first. A site search for "refund policy" should return the three help pages about refunds, not 40,000 pages that mention one once. The hard parts are the index, keeping it close to the source, and fanning a query to many machines without letting the slowest set the time.

## Use cases and constraints
In scope: a phrase in, the top 10 documents in about 200 ms, an index over title, body and tags, a change findable within seconds, and a rebuild with search up. Out of scope: suggestions while typing (see [search autocomplete](/sd/docs/more-designs/search-autocomplete)) and searching images or PDFs.

Constraints: relevance is ranking, not lookup. An edit or delete must leave the results. The index is a derived copy, so it can always be rebuilt from the source.

## Estimates
All numbers are assumptions.

1. Corpus: 50 million documents at 2 KB of text each is 50,000,000 times 2,000 bytes, which is 100 GB.
2. Index size: an inverted index plus stored fields is about 1.5 times the text, so 150 GB; one replica doubles the disk to 300 GB.
3. Queries: 30 million searches a day is 30,000,000 divided by 86,400, about 347 a second on average.
4. Peak at 5 times average: about 1,736 a second.
5. Fan-out: with 6 primary shards, each query becomes 6 shard queries, so peak is 1,736 times 6, about 10,416 a second.
6. Search CPU: at an assumed 5 ms of one core per shard query, peak is 10,416 times 0.005, about 52 cores; average is 347 times 6 times 0.005, about 10.
7. Writes: 5% of the corpus changes a day, 2,500,000 documents, which is 2,500,000 divided by 86,400, about 29 a second.
8. Full reindex: at 8,000 documents a second, 50,000,000 divided by 8,000 is 6,250 seconds, about 1 hour 45 minutes.

Search is CPU-bound at peak; six shards at 25 GB each fit the 10 to 50 GB guidance.

## API and data model
```
GET /v1/search?q=refund+policy&limit=10
-> { "total": 42, "hits": [ { "id": "doc_8812", "title": "...", "score": 4.20 } ] }
PUT  /v1/documents/{id}   { title, body, tags }   -> 202 Accepted
DELETE /v1/documents/{id}
```

The source of truth is a `documents` table; the cluster holds one JSON document per row, with the analyzed fields.

## High level design
Two paths meet at the index. A change is published as an event, the indexer analyzes it, and the document lands on the shard chosen by the hash of its id. A query goes from the coordinator to every shard, and each returns its top 10 for the merge.

```mermaid Every query is copied to all shards, and the coordinator merges their top results
flowchart TD
  DB[(Documents database)] --> CDC[Change feed]
  CDC --> Q[Index queue]
  Q --> IX[Indexer and analyzers]
  IX --> S1[(Shard 1)]
  IX --> S2[(Shard 2)]
  IX --> S3[(Shard 3)]
  C[Client] --> CO[Coordinator]
  CO --> S1
  CO --> S2
  CO --> S3
  S1 -.->|top 10| CO
  class CO focus
```

Each shard has a replica, left out of the picture, which serves reads and takes over if the primary dies.

## The indexing pipeline
The change feed is [change data capture](/sd/docs/async/change-data-capture): we read the write log the database already keeps, so a change is not lost by an application that crashes after its write, and a delete arrives as an event.

An analyzer turns text into terms: split on spaces and punctuation, lowercase, fold accents, then optionally stem ("refunds" to "refund") and drop stop words. The same analyzer runs at index and query time, or the terms never meet.

The indexer analyzes each document and writes it to `hash(id) % 6`. That fixed home makes update and delete possible: otherwise a delete visits every shard. The inverted index is explained in [storage engines](/sd/docs/data/storage-engines).

## Near-real-time search and durability
Searchable and durable are different promises. A segment is an immutable mini index: written once, never edited. A refresh writes the buffer to a new segment and opens it, so its documents can be searched. A commit (Elasticsearch calls it a flush) fsyncs the segments and starts a new translog, the write-ahead log.

Elasticsearch refreshes about once a second, only on indexes searched in the last 30 seconds, so a change appears within a second, not the instant it is acknowledged.

Durability comes from the translog. By default every index request is fsynced to it before the acknowledgement, on the primary and each replica, so a crash replays it. With async, the sync runs every 5 seconds and a crash can lose those seconds. A bulk load wants a 30-second refresh, since each refresh adds a segment.

## Shards, replicas and scatter-gather
A write goes to one shard, but a query cannot know which shard holds a match, so it goes to all: scatter-gather. The coordinator copies the query to one copy of each shard, and each returns its top 10 by score. The coordinator merges the 6 lists and returns the best 10.

The merge is exact for the top 10, since a global winner is in its shard's top 10; ask for 50 when a filter runs after the merge.

The query finishes when the slowest of the 6 answers, so fan-out sets latency. Tail latency amplifies: if each shard has a 1% chance of a slow response, at least one of 6 is slow with probability 1 minus 0.99 to the power 6, about 5.9%. A 1% shard problem is a 6% query problem. GitHub built its own engine and still sends every query to every shard; it reports about 100 ms p99 per shard, one core per query, and about 640 queries a second per 64-core host.

Replicas spread reads (any in-sync copy, chosen by adaptive replica selection) and survive a node loss. Writes are primary-backup: the primary validates and copies to replicas before acknowledging. A failed read is retried elsewhere.

## Relevance
The default scorer is BM25, which keeps two ideas from TF-IDF: a rare term says more about a document than a common one, and a repeated term matters more, with diminishing returns.

Lucene's formula (since Lucene 8 it leaves out the constant factor k1 + 1 of the textbook version, which scales every score alike and never changes the order) is:
$$ \text{idf} = \ln\left(1 + \frac{N - df + 0.5}{df + 0.5}\right) $$
$$ \text{score} = \text{idf} \times \frac{tf}{tf + k_1 \times (1 - b + b \times \frac{dl}{avgdl})} $$

N is the document count, df the number holding the term, tf its count here, dl this document's length, avgdl the average, and k1 (1.2) and b (0.75) are Lucene's defaults. Ranking also adds field weight, recency, clicks and business boosts.

## A worked example: BM25 ranks a short document above a long one
Assume 1,000,000 documents and the query word "vector", which appears in 10,000 of them. The average document is 500 words.

1. idf: (1,000,000 - 10,000 + 0.5) / (10,000 + 0.5) is 990,000.5 / 10,000.5, about 98.995. Add 1 and take the natural log: ln(99.995) is about 4.61.
2. Document A holds "vector" 5 times and is 100 words long. Length factor: 1 - 0.75 + 0.75 times (100 / 500) is 0.25 + 0.15, so 0.40. Denominator: 5 + 1.2 times 0.40 is 5.48. Score: 4.61 times (5 / 5.48), and 5 / 5.48 is about 0.912, so about 4.20.
3. Document B holds it 10 times and is 2,000 words long. Length factor: 0.25 + 0.75 times 4 is 3.25. Denominator: 10 + 3.9 is 13.9. Score: 4.61 times (10 / 13.9), and 10 / 13.9 is about 0.719, so about 3.31.
4. A wins with half the occurrences, because B is four times the average length.
5. Double A's count to 10 and the denominator is 10.48 and the score becomes 4.61 times (10 / 10.48), about 4.39. Twice the term frequency adds about 5%: that is saturation.
6. A term found in 100 documents instead of 10,000 gets an idf of about 9.21, twice as much.

## What goes wrong: one slow shard
Symptoms: search p99 climbs from 40 ms to 300 ms while the median stays flat. Timing each shard shows five at about 8 ms and one at 250 ms: a query cannot beat its slowest shard.

Causes: a hot shard, a merge or refresh storm after a bulk load, or a node short of disk that is swapping. Fixes: add a replica, move the hot shard, cache repeated queries, and rebuild if the routing is skewed. Hashing is even only on average: a document that gets 20% of queries makes its shard do 20% of the fan-out.

## Reindexing without downtime
A new mapping or analyzer cannot be applied to existing segments in place, and neither can a new shard count. Build a new index and point an alias at it: a name pointing at one or more indexes, so clients query `documents`, never a versioned name.

1. Create `documents_v2` with the new settings.
2. Backfill from the source table in id order, in batches the cluster can absorb.
3. Dual write to both indexes, or replay the change feed from the backfill start.
4. Compare counts and sample queries across both indexes.
5. Swap the alias in one atomic `_aliases` request, so no query sees half old and half new.
6. Keep `v1` read-only for a day, then delete it; swap back if needed.

## Shard count planning
The primary count is fixed at creation, stored as `index.number_of_shards`; routing divides by it, so a change would move documents. Replicas can be added any time; a split raises the count but builds a second index underneath.

1. Target 10 to 50 GB per shard: 150 GB gives 3 to 15; 6 at 25 GB is comfortable.
2. At 4 times the data, 600 GB at 25 GB per shard is 24, so starting at 6 means a split later. Starting at 12 (12.5 GB each) avoids it but doubles fan-out, about 104 cores at peak instead of 52.
3. Over-sharding costs memory and file handles per shard, one request per shard per query, and an index is capped at 1,024. The general trade-offs are in [sharding](/sd/docs/data/sharding).

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| `LIKE '%refund%'` in SQL | No new system | Full scan per query, no ranking | A few thousand rows |
| Postgres full-text index | Lives with the data | Weaker ranking control, one database | Under about 10 GB |
| One index, no shards | Simplest to run | Cannot spread CPU, no failover unit | A small corpus |
| Sharded index with replicas (chosen) | Spreads reads, survives a node loss | More moving parts, fan-out tail | Millions of documents |

## Follow-up questions
1. At 10 times the volume, index and CPU grow with documents and queries, not users. I would add shards and replicas and cache repeated queries.
2. If a node dies, queries move to its replica in a second or two, and search stays up with one fewer copy.

```card Search Service
Requirements | Answer a phrase with the 10 best documents in about 200 ms, make a change findable within seconds, and rebuild the index without downtime.
Scale | 50 million documents, about 347 queries a second and 1,736 at peak, a 150 GB index with a replica, and 6 primary shards.
Key decision | Route each document by hash of its id, send every query to all shards and merge their top 10, and swap a new index in through an alias.
Main risk | The slowest of the 6 shards sets every query's latency, so one hot or sick shard lifts the p99 for everyone.
```
## Common mistake
Treating the search index as the source of truth. Then a reindex has nothing to rebuild from, a lost write cannot be replayed, and the mapping is frozen. It is a derived copy; every field is reproducible from the table.

```resources
docs | Near real-time search | https://www.elastic.co/guide/en/elasticsearch/reference/current/near-real-time.html | Elastic | How a refresh opens a new segment and makes documents searchable within about a second.
docs | Translog settings | https://www.elastic.co/guide/en/elasticsearch/reference/current/index-modules-translog.html | Elastic | Why an acknowledged write survives a crash before a commit, and the per-request fsync default.
docs | Reading and writing documents | https://www.elastic.co/guide/en/elasticsearch/reference/current/docs-replication.html | Elastic | The primary-backup model and how a read chooses a shard copy.
docs | Update aliases | https://www.elastic.co/guide/en/elasticsearch/reference/current/indices-aliases.html | Elastic | The single request that swaps an alias to a new index, the basis of a reindex with no downtime.
docs | BM25Similarity | https://lucene.apache.org/core/9_0_0/core/org/apache/lucene/search/similarities/BM25Similarity.html | Apache Lucene | The idf formula and the default k1 and b values that Elasticsearch uses.
docs | Size your shards | https://www.elastic.co/guide/en/elasticsearch/reference/current/size-your-shards.html | Elastic | The 10 GB to 50 GB shard target, and why too many shards slow search.
article | The technology behind GitHub's new code search | https://github.blog/2023-02-06-the-technology-behind-githubs-new-code-search/ | GitHub | Why GitHub built its own engine, and its numbers for fan-out, per-shard latency and queries per host.
article | How Do Search Engines Work? | https://bytebytego.com/guides/how-do-search-engines-work | ByteByteGo | Their overview of the crawl, index and query stages, for a second view.
```

```quiz
A document is acknowledged, then the node crashes before the next Lucene commit. Why is it not lost? | The write went to the translog before the ack ; A refresh had already flushed the segment ; A replica rebuilt the shard from the queue | 0 | The translog is fsynced before the acknowledgement and is replayed on recovery. A refresh only makes a segment searchable.
Six shards answer a query in 5, 8, 12, 9, 40 and 7 ms. What is the query latency before the merge? | About 5 ms, the fastest shard ; About 40 ms, the slowest shard ; About 81 ms, the sum of all six | 1 | The coordinator waits for every shard, so the slowest one sets the time.
You need 12 primary shards instead of 6 on a live index. Which path works? | Change index.number_of_shards and reindex in place ; Add six replicas and promote them to primaries ; Build a new 12-shard index and swap the alias | 2 | The shard count is fixed at creation because routing divides by it. Replicas are copies, not new partitions.
```

```story
A support team edits a help page that says refunds take 5 days, and changes it to 3 days. For the rest of the day search still returns the old text, because the index is rebuilt once a night, and customers quote the old page in tickets. The team moves indexing onto the database's change feed with a one-second refresh, and the next edit is findable before the agent closes the tab.
```

```interview
How does a query find every matching document when documents are spread over six shards | Each document is routed by the hash of its id to one shard, and that shard keeps a complete inverted index for its own documents. A query cannot know which shard holds a match, so the coordinator copies it to one copy of every shard. Each shard scores its local matches and returns its top 10. The coordinator merges those six lists and returns the global top 10.
What is the difference between a refresh and a commit | A refresh writes the in-memory buffer to a new segment and opens it, so the documents become searchable, and it runs about once a second. A commit, which Elasticsearch calls a flush, fsyncs the segments to disk and starts a new translog. A document can be searchable long before it is committed. Durability comes from the translog, which is synced before the write is acknowledged, so a crash replays it.
Walk me through reindexing with a new analyzer and no downtime | I create a second index with the new settings and backfill it from the source table in batches while the old index serves traffic. I keep it current by dual writing or by replaying the change feed from the backfill start point. Then I compare counts and sample query results, and swap the alias in one atomic request. The old index stays read-only for a day, so rolling back is one more swap.
```

# experiment-platform | Design an Experiment Platform | 3 | 15
An experiment platform decides which version of a feature each user sees and measures the result. It serves feature flags, which switch behaviour on and off, and A/B tests, which compare a change with the current version. The design rests on three things: assignment computed on the spot, a ruleset cached in every client, and exposure logged only when a user really sees the variant.

## Use cases and constraints
In scope: assign each user to a variant of an experiment or flag, raise traffic from 1 percent to 50 percent without a deploy, evaluate a flag in a client in well under a millisecond, and report a conversion rate per variant with an interval. Out of scope: recommendation and sequential test methods.

Constraints: the render path must never wait on the network, so every flag check is local. Assignment must stay stable for the life of a test, since a user who flips between variants ruins the experience and the measurement. A ruleset change should reach clients in seconds. [Online evals](/ai/docs/evals/online-evals-and-red-teaming) covers model changes; this lesson designs the platform around them.

## Estimates
All numbers are assumptions.

1. Users: 2,000,000 daily, 20 checks each, so 40,000,000 checks a day.
2. Rate: 40,000,000 divided by 86,400 is 463 a second, about 1,400 at 3 times peak. Each check is one hash, so the CPU cost is trivial.
3. Exposures: assume 10 percent of checks are a first look at a variant, so 4,000,000 a day. At 200 bytes, 800 MB a day.
4. Metric events: 40,000,000 at 200 bytes is 8 GB a day.
5. Checkout: 200,000 users a day, so a 50 percent ramp puts 50,000 a day in each arm.
6. Ruleset: 200 live experiments and flags at 1.5 KB each is 300 KB, cached by every SDK.
7. Aggregates: 200 experiments times 2 arms times 20 metrics times 24 hours is 192,000 rows a day, about 19 MB at 100 bytes.

Event volume, not assignment, is scarce.

## Assignment by hashing
Hash the user id and a key for the experiment (a fixed string such as `checkout_v2`) into 10,000 buckets: `bucket = hash(user_id + ":" + experiment_key) % 10000`. The same inputs give the same bucket everywhere, so no user to variant table is needed and nothing is written on the read path.

Hash first, then take the remainder. Sequential ids such as 1001 and 1002 have patterns in their last digits, so `id % 10000` alone can pile users into a few buckets. Never change the hash function or the key mid-test, because that reshuffles everyone. Store the function version with the experiment.

A ramp of p percent admits buckets below p times 100: 1 percent is 0 to 99, 50 percent is 0 to 4,999. The arm comes from the lowest bit, even for control and odd for treatment. Growing the ramp adds buckets and leaves earlier users where they were, so a user in bucket 412 is out at 1 percent, and in control at 5 percent and at 50 percent.

## Layers
Two experiments that change the same button cannot share a user, or neither result can be attributed. A layer is a group of mutually exclusive experiments: a user joins at most one. Compute a separate bucket per layer with `hash(user_id + ":" + layer_id)`, so membership in one layer says nothing about another. Experiments in different layers overlap freely, since they touch different parts of the product.

Google's overlapping design puts each parameter in one layer and lets a request join at most one experiment per layer, with the layer id mixed into the hash. Its launch layers roll a launched feature out to all traffic without disturbing the running experiments.

## Feature flags and the ruleset
A flag is a rule plus a set of variants. The ruleset lists every flag and experiment with its ramp, its conditions (country, plan, app version) and its variant values. The config service streams the ruleset to SDKs over a long-lived connection, and each client caches the last copy in memory and on disk. If the stream drops, checks keep working from that copy, and the code has a hard-coded default for a cold start. See [external configuration](/sd/docs/cloud-architecture/config-and-consolidation).

Evaluation is local: `getFlag("checkout_v2", user)` hashes, compares the bucket with the ramp, checks conditions and returns the variant. No network call sits on the render path.

## Exposure logging and the metric pipeline
An exposure is a record that a user saw a variant. Log it where the code renders the variant, not at assignment, because users who never reach the page cannot convert, and counting them dilutes the lift in both arms. The control group logs exposure too, at the same place.

Deduplicate on the platform. Keep one exposure per user and experiment for the test's life in the SDK, and check `user + experiment + day` again in the stream job, so a retried batch cannot count twice.

Events go to an event stream partitioned by user. A stream job joins each exposure with the metric events that follow it (a purchase within 7 days, say), counts exposed users and converters per arm, and writes aggregates. Aggregates are counts and sums, never an average of averages. A stats service turns two counts into a rate, a difference and an interval. Guardrail metrics such as latency and error rate are computed the same way. [Batch and stream processing](/sd/docs/async/batch-and-stream) covers windows and late events.

## High level design
The SDK does the read path alone. Everything after an event is asynchronous.

```mermaid The SDK hashes in memory and logs exposure on render; the pipeline turns events into per-variant aggregates
flowchart LR
  C[Config service] -.->|stream ruleset| S[SDK cache in app]
  U[User] --> A[App or server]
  S --> A
  A -->|exposure and metric events| K[(Event stream)]
  K --> J[Stream job]
  J --> G[(Per variant aggregates)]
  G --> T[Stats and dashboard]
```

## A worked example: from a hash to a lift
Invented numbers.

1. User 9032 is hashed with `checkout_v2` and lands in bucket 412.
2. At 5 percent, buckets 0 to 499 are in. 412 is in and even, so the user joins the control group.
3. User 2210 lands in bucket 4,987, out at 5 percent. At 50 percent she enters the treatment group, while user 9032 stays in control.
4. Baseline conversion is 10 percent and we want to detect 1 point, to 0.11. The rule of thumb for 80 percent power at 5 percent significance is n = 16 x p(1-p) / delta squared per arm. Here 16 x 0.10 x 0.90 = 1.44, and 0.01 squared is 0.0001, so 1.44 / 0.0001 = 14,400 per arm.
5. At 200,000 checkout users a day, a 1 percent ramp holds 1,000 per arm, so the test needs 14.4 days. A 5 percent ramp gives 5,000 per arm, or 2.88 days. At 50 percent, 0.288 day, under 7 hours; we still run a week to cover the weekly cycle.
6. At 50,000 per arm, control converts 5,000 (10 percent) and treatment 5,500 (11 percent). The standard error is the square root of 0.10 x 0.90 / 50,000 plus 0.11 x 0.89 / 50,000, which is 0.00194, about 0.19 points. The 1 point gap is 0.01 / 0.00194 = 5.2 standard errors. At 14,400 per arm the same gap would be about 2.8 standard errors.

## What goes wrong: sample ratio mismatch
A test configured 50/50 reaches 100,000 exposures: 52,000 control, 48,000 treatment. The chi-square statistic is (2,000 squared / 50,000) x 2 = 160, and values above about 3.8 happen by chance under 5 percent of the time. A split this far off is a sample ratio mismatch, usually a bug, not luck.

Typical causes: the variant throws before it logs, one platform loses events, a bot with no user id falls in one bucket, or a mid-test ramp change moved a group. Split the counts by day, platform and app version to find it. Fix the cause, discard or restart the affected window, and stop publishing results while the split is off.

## Peeking and the novelty effect
A test watched daily and stopped at the first significant result is not a 5 percent test. Evan Miller's example: checking after every observation (up to 150, at a 50 percent conversion rate) finds a false winner 26.1 percent of the time, and ten peeks make a reported 1 percent result really 5 percent. Fix the sample size in advance, or use a method built for repeated looks, and keep the dashboard blind until then.

Novelty is an early change caused by the change itself. Users click the new button because it is new, and the lift fades over the following weeks. Plot the effect by week and compare new users with returning ones. If only returning users show the gain, suspect novelty.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| Stored assignment table | Exact, auditable, one user can be forced | A write and a lookup per user, and anonymous users break it | A small, signed-in population |
| Random choice per request | No state at all | The same user flips between variants | Never for a visible change |
| Hash into buckets (chosen) | No storage, stable, fast, works offline | Cannot target one user, needs a stable hash | Any web or app test |
| Third-party service | Fast to start, built-in stats | Data leaves your systems, cost per event | A small team without a data platform |


```card Experiment Platform
Requirements | Assign users to variants without storage, ramp a change from 1 percent to 50 percent without moving earlier users, evaluate flags locally, and measure a 1 point lift in conversion.
Scale | 2 million daily users, 40 million flag checks and 8 GB of metric events a day, with a 300 KB ruleset cached in each SDK.
Key decision | Hash the user id and experiment key into 10,000 buckets, pick the arm locally in the SDK, and log exposure only when the variant renders.
Main risk | A broken assignment or logging path skews the split, and sample ratio mismatch makes every metric from the test untrustworthy.
```

## Common mistake
Logging exposure at assignment. Assigned users who never see the page sit in the denominator, so both arms look worse and any real difference is diluted. Log at render, on the same line for control and treatment.

```resources
paper | Overlapping Experiment Infrastructure: More, Better, Faster Experimentation | https://research.google.com/pubs/archive/36500.pdf | Tang, Agarwal, O'Brien and Meyer, Google | Describes Google's layers, at most one experiment per layer per request, with the layer id mixed into the hash, and launch layers for ramping.
docs | OpenFeature | https://openfeature.dev/docs/reference/intro | OpenFeature | A vendor-agnostic API for feature flagging, with SDKs for many languages.
article | How Not To Run an A/B Test | https://www.evanmiller.org/how-not-to-run-an-ab-test.html | Evan Miller | Shows how stopping at the first significant result inflates false positives, with the 26 percent example.
article | Sample Size Calculator | https://www.evanmiller.org/ab-testing/sample-size.html | Evan Miller | A calculator to check the rule-of-thumb figure in the worked example; expect a similar, not identical, number.
article | Experiment Platform Architecture | https://bytebytego.com/guides/possible-experiment-platform-architecture | ByteByteGo | A guide to the architecture of an experiment platform.
```

```quiz
A test ramps from 1 percent to 5 percent. Which users does the change add? | Users in buckets 100 to 499, while earlier users keep their arm ; All users are reassigned, so the whole split starts over from scratch ; The first 1 percent leaves and a new 5 percent is chosen | 0 | A ramp admits a wider range of buckets. Existing buckets keep the same arm, so earlier users stay in.
When should an exposure event be written? | At assignment, before the code path even has a chance to run ; When the variant actually renders for the user ; Once a day for every assigned user | 1 | Assignment includes users who never reach the code, which dilutes the rate. Exposure marks a user who really saw the variant.
A 50/50 test shows 52,000 and 48,000 exposures out of 100,000. What do you do first? | Publish the result, since the difference is large ; Wait a day, the split will even out ; Look for an assignment or logging bug | 2 | A gap this size is a sample ratio mismatch. It usually means a bug, so no metric from the test can be trusted yet.
```

```story
A team ships a new checkout button behind a flag and ramps it to 1 percent. The dashboard shows a 2 point lift on day one, so the product manager wants to ship it. The analyst checks the split: treatment lost a third of its exposure events after a crash on one phone model. They fix the crash, restart the test at 5 percent, and the lift settles at half a point.
```

```interview
How do you assign users to variants without storing anything | I hash the user id with a fixed key for the experiment and take the remainder modulo 10,000, which gives a bucket from 0 to 9,999. The arm comes from the lowest bit, and the ramp is a threshold on the bucket, so 1 percent is buckets 0 to 99 and 50 percent is 0 to 4,999. Because the hash is deterministic, every server and SDK agrees, and growing the ramp only adds users. I add the layer id to the hash so experiments in different layers stay independent.
How do you know the test has enough traffic for a 1 point lift | I set the sample size before the test, from the rule of thumb n = 16 p(1-p) / delta squared per arm. With a 10 percent baseline and a 1 point rise that is 16 x 0.10 x 0.90 / 0.0001, which is 14,400 per arm. At 200,000 checkout users a day, 1 percent gives 1,000 per arm and would take 14.4 days, while 50 percent gives 50,000 per arm and takes under 7 hours. I still run a week to cover the weekly cycle.
The split comes out 52,000 to 48,000. What now | I treat it as a sample ratio mismatch, because chance would rarely produce a chi-square of 160. I look for a variant that crashes before logging exposure, a platform losing events, a bot with no user id, or a mid-test ramp change, and I split the counts by day and platform to find it. I fix the cause, discard or restart the affected window, and stop publishing metrics until the split is back to the configured share.
```

# collaborative-editing | Design Collaborative Editing | 3 | 15

A collaborative editor lets several people type into one document at once, see each other's changes within a moment, and keep working offline. The hard part is deciding what the text means when two edits arrive together, and storing enough history to restore any past version.

## Use cases and constraints

In scope: text documents with 2 to 50 editors, changes visible within about 200 ms, live cursors, offline editing and version history. Out of scope: comments, permissions, attachments and search.

Constraints: editors who have seen the same operations must hold the same text, and no edit may vanish. Local typing never waits for the network. A laptop can work offline for hours and merge on return. Any past version can be viewed and restored. Cursors never enter history, and stored metadata must not grow forever.

## Estimates

All numbers are assumptions.

1. 1,000,000 daily editors, 20 minutes each: 20,000,000 editor-minutes a day.
2. 10 operations an active minute, keystrokes batched: 200,000,000 operations a day, or 200,000,000 divided by 86,400, about 2,315 a second.
3. Peak at 3 times average: 6,945 a second.
4. One operation holds an id, author, base version, position and payload, about 100 bytes. 200,000,000 times 100 is 20 GB a day, and 20 times 365 is about 7.3 TB a year.
5. A snapshot every 1,000 operations: 200,000,000 divided by 1,000 is 200,000 snapshots. At 50 KB each, for a 50,000 character document, that is 10 GB a day, and a snapshot costs the space of 500 operations.
6. At peak 100,000 editors have a document open, and 30% move a cursor 5 times a second. That is 100,000 times 0.3 times 5, so 150,000 messages a second at 40 bytes, about 6 MB a second, none of it stored.

## API and data model

Editors hold one WebSocket, a persistent two way connection, because either side can send at any time. A client joins with the document id and its last version; the owner replies with the operations after it, or a snapshot when the gap is large.

```
client to owner:  { doc: "d-42", base: 917, op: { id: "c7-31", kind: "insert", pos: 12, text: "Hel" } }
owner to clients: { doc: "d-42", version: 918, op: { id: "c7-31", kind: "insert", pos: 12, text: "Hel" } }
```

The broadcast position can differ from the one sent, because the owner transforms first.

Storage is an append only `operations` table keyed by `(doc, version)` and unique on `(doc, client, client_seq)`, plus a `documents` row holding the owner and latest version.

## High level design

One owner server writes each open document. Editors connect to it, and it orders, transforms and broadcasts operations before appending them to the log. A directory maps a document id to its owner through a short lease.

```mermaid One owner server takes every edit for a document; presence fans out through pub sub and never reaches the log
flowchart TD
  A[Editor A] --> S[Owner server for one document]
  B[Editor B] --> S
  S --> L[(Operation log)]
  S --> K[(Snapshot store)]
  S --> P[Presence pub sub]
  P --> A
  P --> B
  class S focus
  class P good
```

## Two ways to merge: OT and CRDT

Operational transformation (OT) describes an edit as an operation: insert text at a position, or delete a range. A position is a gap between characters, counted from the version the operation was built on. One server orders operations, numbers them, and transforms each incoming operation against those it has not seen, so the edit lands where the author meant after earlier edits moved the text. Clients apply their own edits at once.

A conflict free replicated data type (CRDT) takes the other route. In a sequence CRDT each character has a unique id, such as a client id and a counter, and an insert names the character it follows (its position identifier) instead of counting gaps. Replicas merge in any order. A delete leaves a tombstone, an invisible slot that keeps the id so a later insert can still anchor to it.

The price is size. At 8 bytes per id, a 50,000 character document carries 400,000 bytes of ids around 50,000 bytes of text, eight times the text. Tombstones add more, and are collected once every replica has seen the delete, which is what the Yjs setting `doc.gc` controls.

## A worked example: two concurrent edits

OT does arithmetic on small documents. Positions are gaps, and both editors start from the same version.

1. The text is AC at version 7: 0 is before A, 1 is between A and C, 2 is after C.
2. Alice inserts B at position 1. Bob inserts D at position 1 at the same moment.
3. The server takes Alice first, version 8, and holds ABC. Bob built on version 7, and Alice's insert is one character at his position, so the server shifts him right: 1 plus 1 is 2. D at position 2 in ABC gives ABDC.
4. Bob's screen held ADC. Alice's insert arrives at position 1 and needs no shift, because the server ordered hers first, so ADC becomes ABDC. Both agree.
5. Now a delete against an insert. Both hold ABCD at version 20. Alice deletes B at position 1, the range 1 to 2. Bob inserts X at position 3, between C and D.
6. The server takes the delete first, version 21, and holds ACD. The deleted range ended before 3, so it subtracts its length: 3 minus 1 is 2, and position 2 in ACD gives ACXD. Bob's screen held ABCXD, and Alice's delete at 1 is still before his X, so it removes B and gives ACXD.
7. When both delete, the second is trimmed. Alice deletes B at position 1 and Bob deletes BC at position 1. After Alice, the server holds ACD, so Bob's delete drops from length 2 to 1 at the same position, deletes C and leaves AD. On Bob's replica, Alice's delete hits a character already gone, so its length drops to 0.

The tie in step 3 must be broken the same way everywhere, so the rule uses the server's order, never local time.

## Presence

A cursor is a position plus a user, and a selection is two positions. Both go stale in seconds, so they never enter the document. The owner broadcasts them over the same socket and through a pub/sub channel for viewers on other servers, and writes nothing to the log. Clients send at most 5 updates a second and interpolate between them. Presence expires after 30 seconds without an update, so a closed tab needs no cleanup.

## Version history and compaction

The log is the history: the text at a version is the snapshot before it plus the operations after it. Retention can be tiered: every operation for 30 days, a snapshot a day for a year, one final snapshot for older documents.

Compaction trades space for restore time. A snapshot is 50 KB and an operation is 100 bytes, so a snapshot costs as much as 500 operations. Every 1,000 operations adds 50%, and every 100 would add five times the log. A restore reads 1,000 operations and a snapshot, 150 KB.

## Sharding and connections

Documents are the unit of sharding, never characters. One document has one owner at a time, so two servers never order its operations. The directory maps a document id to a shard, and a lease picks the process inside it, as with [sharding a database](/sd/docs/data/sharding).

The sockets follow [the chat system](/sd/docs/case-studies/chat-system): persistent connections and a table from user to connection server. A chat message can reach any server holding the recipient; an edit must reach the document's owner.

When the owner dies its lease expires, 10 seconds say, and a new owner loads the latest snapshot and the operations after it. Clients reconnect with their last version and unacknowledged operations. The unique key on `(doc, client, client_seq)` rejects a resend already stored, as in [delivery guarantees](/sd/docs/async/delivery-guarantees).

## What goes wrong: an operation is applied twice

A client loses its connection for 30 seconds during a deploy and resends 40 unacknowledged operations, one of which was already stored. The new owner has no memory of that session, so it appends the operation a second time. Every replica converges on the wrong text: an H inserted at position 0 turns Hello into HHello.

The document agrees with itself but not with its log. Recomputing the text from the log and comparing a hash catches it, as does a duplicate `client_seq` for one client. The fix is the unique key: the second append fails, the owner returns the existing version, and the client clears its buffer. A crashed client forgets what it sent, so the server cannot trust it to avoid the resend.

## Alternatives considered

| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| Upload the whole document per save | One code path | Each save overwrites others | One editor at a time |
| Last writer wins per property, server order | Small messages, no transform rules | One of two edits survives | Many separate properties |
| OT with a central order (chosen) | Small operations, exact text merge | Hard rules, server needed | Shared text, editors online |
| Sequence CRDT | Merges in any order, offline first | Ids and tombstones grow state | Peer to peer, long offline |

We choose OT for text: editors are almost always online, the log is 20 GB a day, and a CRDT state is eight times the visible text. Figma, a design tool, chose differently for its objects: the server orders changes, and a conflict on one property keeps the last value sent, so two people editing the same text value keep one, never a mix. The company says that is fine because Figma is not a text editor.

## Common mistake

Treating a position as an index into the current text. A position only means something against the version the operation was built on. Apply index 3 to text that has since gained two characters and the edit lands in a different place on each replica. Transform against every operation after the client's base version before storing anything.

```card Collaborative Editing
Requirements | Several editors change one text document at once, see each other's edits within about 200 ms, work offline, and restore any past version, with no lost edits.
Scale | About 2,315 operations a second on average and 6,945 at peak, 20 GB of log and 10 GB of snapshots a day, and 150,000 presence messages a second.
Key decision | One owner server per document orders operations with OT and appends them to a log; presence goes through pub/sub, and a snapshot every 1,000 operations bounds each replay.
Main risk | A duplicated or misordered operation makes every replica agree on the wrong text, so the log key and the transform rules must both be exact.
```

```resources
article | How Figma's multiplayer technology works | https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ | Figma (Evan Wallace) | Figma's own account of skipping OT and true CRDTs, with one server process per document, WebSocket sync and last writer wins per property.
paper | Google Wave Operational Transformation | https://svn.apache.org/repos/asf/incubator/wave/whitepapers/operational-transform/operational-transform.html | Google (Wang, Mah, Lassen) | How Wave's server keeps one ordered history, transforms each incoming operation against it and broadcasts the result.
paper | A comprehensive study of Convergent and Commutative Replicated Data Types | https://inria.hal.science/inria-00555588/document | Shapiro, Preguiça, Baquero, Zawirski | The CRDT reference report, covering sets, graphs and sequences.
docs | Y.Doc | https://docs.yjs.dev/api/y.doc | Yjs | The API of a widely used sequence CRDT library: client ids, update messages every replica can apply, and a garbage collection switch for deleted content.
docs | RFC 6455, The WebSocket Protocol | https://www.rfc-editor.org/rfc/rfc6455 | IETF | The standard for the persistent two way connection that carries edits and presence.
article | Operational transformation | https://en.wikipedia.org/wiki/Operational_transformation | Wikipedia | An overview of the transform function and the convergence properties the rules have to satisfy.
```

```quiz
Why does the server transform a stale operation instead of rejecting it? | To keep the edit at a new position ; To shrink the stored operation log ; To give each character a permanent id | 0 | Rejecting the edit loses work, so OT recomputes the position so the edit lands where the author meant.
A client inserts at position 3, and the server has already deleted one character at position 1. Where does the insert go? | Position 3, no change ; Position 2, shifted left ; Position 4, shifted right | 1 | The deleted character sat before the insert, so the text moved left by one and the position follows it.
What does a sequence CRDT keep that OT does not? | A single server that orders operations ; A snapshot after every single edit ; An id per character and tombstones | 2 | Unique ids let replicas merge without an order, and a delete leaves a tombstone so later inserts can still anchor to it.
```

```story
Two people edit the same paragraph. One deletes a sentence while the other types a new one inside it. Without a merge rule the new sentence disappears on one screen and survives on the other, and both users keep typing into different documents. The transform rule recomputes the typed sentence's position after the delete, so both screens end with the same paragraph.
```

```interview
How would you keep two editors from overwriting each other? | I would send each edit as an operation with the version it was built on, and let one owner server order the operations. The owner transforms an incoming operation against the ones it has not seen, so positions are recomputed before the edit is applied and stored. Clients apply their own edits at once for speed, then replace them with the server's version. That keeps the text converged without locks and without a round trip before each keystroke.
When would you pick a CRDT instead of OT? | I would pick a sequence CRDT when editors are often offline or when there is no server to order operations, since replicas merge in any order. The price is an id per character and a tombstone per delete, so state grows well beyond the visible text. In my estimate the log for OT is 20 GB a day, while a CRDT state is about eight times the text. For online text editing with a server, OT's smaller state and exact positions win.
An operation is applied twice after a failover. How do you find and fix it? | I recompute the text from the log and compare its hash with the stored document, and I look for a duplicate or a gap in the client sequence numbers. The fix is a log key unique on the document, client and sequence number, so the second append fails and the owner returns the version already stored. The client then clears that operation from its buffer. The client cannot be trusted to avoid the resend, because a crashed client forgets what it sent.
```
