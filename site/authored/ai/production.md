# cost-and-latency | Cost, latency and caching | 2 | 12
Token cost and wait time are product features. A few levers cut both by a large factor.

## The math
Cost per call is input tokens times the input price plus output tokens times the output price, and output tokens usually cost several times more than input. Example: input costs $3 per million tokens and output $15 per million. A call with 20,000 input tokens costs 20,000 × 3 / 1,000,000 = $0.06. Its 1,000 output tokens cost 1,000 × 15 / 1,000,000 = $0.015. The total is $0.075. An agent making 30 such calls costs about $2.25 per task. Context re-sent each step is the main cost.

$$\text{cost} = \frac{n_{\text{in}} \, p_{\text{in}} + n_{\text{out}} \, p_{\text{out}}}{10^6}$$

## Levers
Prompt caching: providers reuse the computed state of an unchanged prompt prefix, charging much less for cached input and responding faster. Keep stable content first. Model routing: use a small model for easy steps. Shorter context: trim tool results. Batch APIs: lower prices for non-urgent work. Streaming: improves perceived speed. Output limits: cap length.

## A worked example: where the money goes
A support agent averages 6 model calls per ticket. Each call sends about 8,000 tokens in and 300 out. At $3 and $15 per million: input 6 × 8,000 = 48,000 tokens = $0.144; output 6 × 300 = 1,800 tokens = $0.027. About $0.17 per ticket, and 84 percent of it is input. Caching shrinks that biggest part. Suppose 6,000 of the 8,000 input tokens in each call are the same unchanged prefix, and cached reads cost a tenth of the normal input price. A cached token costs $0.30 per million (a tenth of $3), so each call costs 6,000 × 0.30 / 1,000,000 + 2,000 × 3 / 1,000,000 = $0.0018 + $0.006 = $0.0078 for input. The first call must write the prefix into the cache, and a write costs a bit more than normal input (25 percent more on Anthropic's 5-minute cache): 6,000 × 3.75 / 1,000,000 + $0.006 = $0.0285. The other 5 calls cost $0.0078 each, so input is $0.0285 + 5 × $0.0078 = $0.0675 and the ticket costs about $0.0675 + $0.027 = $0.0945, roughly 45 percent less. The cache also expires after a few minutes without use, so the saving needs the calls to follow each other closely.

```mermaid Caching the 6,000 unchanged input tokens cuts the cost of one ticket from about 17 cents to about 9 cents
xychart-beta
  x-axis "setup" ["No caching", "With caching"]
  y-axis "cents per ticket" 0 --> 20
  bar [17.1, 9.5]
```

```mermaid Caching only reuses an identical prompt start, so stable content goes first and changing content last
flowchart TD
  P[Prompt] --> S[Stable content first]
  P --> V[Changing content last]
  S --> C{Same start as last call?}
  C -->|Yes| H[Cached read, cheaper and faster]
  C -->|No| F[Full price, nothing reused]
  class H good
  class F bad
```

## Latency is not cost
Latency and cost depend on different parts of the call. Cost is dominated by input tokens in this example. Waiting is dominated by output, because the model writes one token at a time.

The table splits one call into its input and output halves, using the lesson's prices and the invented timings below. Input is the bigger part of the bill, while output is the bigger part of the wait.

| Part of the call | Tokens | Cost | Time |
|---|---|---|---|
| Input | 20,000 | $0.06 | About 2 seconds |
| Output | 1,000 | $0.015 | About 25 seconds |

Invented numbers: reading 20,000 input tokens takes about 2 seconds before the first word appears. Writing 1,000 output tokens at 40 tokens per second takes 25 seconds. So a long answer is slow even though input was the bigger bill. To cut waiting, shorten the answer, stream it so words appear early, or use a smaller model.

## A latency budget for a RAG request

These stage times are illustrative, not a benchmark.

| Stage | Typical time |
|---|---|
| Rewrite the question | 250 ms |
| Embed it | 40 ms |
| Vector search | 20 ms |
| Rerank 50 candidates | 180 ms |
| Build the prompt | 5 ms |
| Time to first token | 600 ms |
| 400 output tokens at 80 per second | 5,000 ms |

Vector search and keyword search run in parallel, and a clear question can skip the rewrite. The model call cannot start until every earlier stage has finished, so retrieval adds directly to the wait before the first word.

Streaming changes what that wait feels like. Without it the user waits about 6,100 ms for a finished answer. With it the first words arrive near 1,100 ms and the rest stream in. Time to first token is the number people feel.

Stream citations too. Send source ids with the first chunk, taken from the chunks your code passed, or send the list after the text. Never let the model type ids from memory, since it can invent one that does not exist.

Measure p50 and p95 across real requests, not the average. A p95 of several seconds hides inside a mean of one.

## What goes wrong: a cache that never hits
Caching works only if the start of the prompt is identical from call to call. Someone puts the current time or the user's name on the first line. Now the prefix differs on every call and nothing is reused. The symptom is that the bill does not move after you switch caching on. Confirm it by reading the usage numbers in the API response, which most providers report as cached tokens. If they stay at zero, move everything that changes to the end of the prompt.

## When caching or routing is the wrong tool
A one-off call with a unique 500-token prompt has nothing to reuse, and providers often require a minimum prefix length before caching applies at all. Routing has its own condition. It saves money only if you can tell when the small model failed, for example with a format check or a test. If failures are invisible, bad answers pass through quietly.

## Common mistake
Optimizing output length when the cost is mostly input.

```resources
docs | Prompt caching | https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching | Anthropic | How to structure prompts for cache hits.
article | Context Engineering for AI Agents: Lessons from Building Manus | https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus | Manus | KV-cache hit rate as a key metric for agents.
tool | Artificial Analysis | https://artificialanalysis.ai/ | Artificial Analysis | Compare price and speed across providers.
```

```quiz
A call has 50,000 input tokens at $3 per million and 2,000 output tokens at $15 per million. What is the total cost? | $0.15 ; $0.18 ; $1.80 | 1 | Input is 50,000 × 3 / 1,000,000 = $0.15, output is 2,000 × 15 / 1,000,000 = $0.03, total $0.18.
Where should stable instructions go to benefit from caching? | Anywhere, because caching ignores prompt order ; At the end, after the user's message ; At the start, before changing content | 2 | Caches match on the unchanged prefix.
Your agent costs $0.17 per ticket and 84 percent is input. Which change cuts the most? | Cache the prefix and trim old tool output ; Switch to a lower temperature for every call ; Shorten the final answer the agent returns | 0 | The biggest cost is input, so reduce or cache the input.
```

```interview
Where does the money actually go in an agent, and why does output cost more? | Output tokens usually cost several times more than input per token, at the example prices of $3 and $15 per million. But in an agent the bill is dominated by input, because the context is re-sent on every step. In the support example, 84 percent of the 17 cents per ticket is input, so caching that prefix is where the saving is.
When is prompt caching the wrong tool? | A one-off call with a unique 500-token prompt has nothing to reuse, and providers often require a minimum prefix length before caching applies at all. Caching also needs an identical prompt start, so if the first line holds the time or the user's name, nothing is reused. I would check the cached token numbers in the API response before assuming caching is working.
Your bill did not drop after you turned on caching. What do you check first? | I would read the usage numbers in the API response, which most providers report as cached tokens. If they stay at zero, something before the stable content changes on every call, so I would move everything that changes to the end of the prompt. In the worked example, caching 6,000 of the 8,000 input tokens took a ticket from about 17 cents to about 9 cents.
```

```story
A startup's agent works well, then a customer uploads a huge file and the agent loops on it. By morning the bill is $900. A per-user token cap and a daily spend alert, both ten lines of code, would have stopped it at $20. Cost control is a feature you build before you need it.
```

# inference-latency-and-gateways | Latency, rate limits and gateways | 3 | 18
An LLM call has three timings: time to first token, token speed and total time. Input length drives the first, output length drives the last. Rate limits, retries, fallbacks and a gateway decide whether the call finishes at all.

## What it is
Time to first token (TTFT) is how long the user waits before anything appears, counted from when the prompt was sent. Anthropic's latency guide defines it that way and says it matters most with streaming, where the server sends tokens as they are produced instead of one finished reply. Tokens per second is the speed after that. Total time is TTFT plus output tokens divided by tokens per second.

The model reads the whole prompt before it writes the first token, so a long prompt raises TTFT. After that it writes one token at a time, so a long answer raises total time. [Quantization and serving](/ai/docs/model-internals/quantization-serving) explains why: prefill reads the prompt in parallel, and decode writes one token at a time. Cost has its own lesson: [Cost, latency and caching](/ai/docs/production/cost-and-latency) covers the money side and a RAG stage table. This lesson covers what happens between your code and the provider.

```mermaid A gateway sits between your code and the providers: it holds keys and budgets, logs every call, and moves traffic on failure
flowchart TD
  A[Your app] --> G[Gateway]
  G -->|virtual key, budget check, log| P1[Provider A]
  G -.->|fallback after bounded retries| P2[Provider B]
  class G focus
  class P2 warn
```

## A worked example: one latency budget
All numbers are invented for illustration. The target is a full answer in 8,000 ms. Gateway and retrieval take 150 ms and reranking takes 100 ms. The model needs 700 ms to read 6,000 input tokens. The first token appears at 150 + 100 + 700 = 950 ms. The answer is 300 tokens at 60 tokens per second, which is 300 / 60 = 5 seconds. Total: 950 + 5,000 = 5,950 ms. With streaming the user sees text at 950 ms. Without it they wait 5,950 ms.

Now vary one input. Double the prompt to 12,000 tokens and suppose TTFT rises to 1,400 ms: total 6,650 ms, +700 ms. Double the answer to 600 tokens instead: output takes 10 seconds, total 10,950 ms, over budget by 2,950 ms. Output length is the bigger lever here, which is why Anthropic's guide lists asking for shorter answers and setting `max_tokens` as latency tools.

The budget also decides the retry policy. Headroom is 8,000 - 5,950 = 2,050 ms. Say a rejected call returns in 100 ms and you wait a random time up to 0.5 s, then up to 1 s. Worst case for two retries: 5,950 + 1,500 + 200 = 7,650 ms, inside the budget. A third retry with a wait up to 2 s adds 2,100 ms and reaches 9,750 ms, so after two retries the call should go to a fallback instead.

## Rate limits and retries
Providers limit requests per minute and tokens per minute, and they count tokens differently (all as of December 2026). Anthropic measures requests, input tokens and output tokens per minute, and its cached reads do not count toward the input limit. Check each provider's page for whether cached tokens count toward a rate limit. OpenAI estimates a request's use as the larger of `max_tokens` and an estimate from the request size, so set `max_tokens` near the real answer size. Anthropic says `max_tokens` does not enter its output limit. Amazon Bedrock's `bedrock-mantle` endpoint adds `max_tokens` to the input check, then refunds the unused part. Do not carry one provider's accounting to another.

On a 429 (too many requests) response, all three docs say to wait at least the `Retry-After` time when the header is present. OpenAI and Bedrock add the rest: back off exponentially, meaning the wait grows after each failure, and add jitter, a random extra delay so that many clients do not retry at the same moment. Cap attempts and total retry time. OpenAI adds that if you manage retries yourself you should disable the SDK's retries or count them, or one failure multiplies into several requests. Bedrock's guide shows a six-attempt budget: the first call and five retries.

Do not retry every error. OpenAI says not to retry quota or billing errors. Anthropic's monthly spend cap also returns 429, with no `retry-after` header, and retries fail until the month resets. Read `error.details.error_code` (`enforced_spend_limit_reached`) to tell it from a rate limit.

## Caching, as the providers document it
Both providers cache a repeated prompt prefix, so only the new part is processed again. Anthropic matches an identical prefix up to a `cache_control` breakpoint, with a 5-minute lifetime that refreshes on each use, or 1 hour on request. Minimum sizes depend on the model, from 512 to 4,096 tokens, and a shorter prompt is processed without caching and without an error. OpenAI caches by default. For GPT-5.6 and later the minimum is 1,024 tokens and the default lifetime is 30 minutes (or 12 hours on the Responses API). Both report cached tokens in the response usage. Neither changes how output is generated. For the semantic version, which matches by meaning and not by prefix, see [Semantic caching](/ai/docs/rag-advanced/semantic-caching).

## Fallbacks and gateways
A fallback sends the request to another model or provider when the first one keeps failing. Bedrock's scaling guide says to stop ramping traffic when 503 or 529 errors persist, because retries alone can amplify load, and to consider another Region or cross-Region inference. Test the fallback model on your eval set first, since the same prompt behaves differently ([Model providers and API styles](/ai/docs/tooling/provider-landscape)).

An LLM gateway is a service all calls pass through. LiteLLM's documentation describes one: a single OpenAI-compatible endpoint, virtual keys per user, team or project that each carry their models, budgets and rate limits, spend tracking per key, team, user and tag, load balancing, fallbacks and retries, and logs sent to tools such as Langfuse. The provider keys stay on the gateway and callers never see them.

## What goes wrong
Retry storms. A provider is slow, every worker retries at the same moment, and the load grows. The symptom is a rising count of 429 or 503 responses while traffic stays flat. Confirm by plotting attempts per original request. Fix with jitter, a retry cap and a circuit break to the fallback.

A fallback that was never tested. It fires during an outage and returns malformed JSON. Run the eval set on it before you need it.

## Common mistake
Setting a long timeout and a high retry count, then calling it reliability. Three slow retries burn the latency budget and the user leaves before the fallback runs.

```resources
docs | Rate limits | https://platform.claude.com/docs/en/api/rate-limits | Anthropic | Request and token limits, 429 handling, retry-after, cache-aware input limits.
docs | Rate limits | https://developers.openai.com/api/docs/guides/rate-limits | OpenAI | Backoff with jitter, Retry-After, and how max_tokens enters the limit.
docs | Scaling and throughput best practices | https://docs.aws.amazon.com/bedrock/latest/userguide/scaling-throughput-best-practices.html | AWS | Retry budgets, 429, 503 and 529 handling, ramp-up and fallbacks.
docs | LiteLLM AI Gateway | https://docs.litellm.ai/docs/simple_proxy | BerriAI | What a gateway does: virtual keys, budgets, spend tracking, fallbacks.
```

```quiz
A call has a TTFT of 800 ms and writes 400 tokens at 50 tokens per second. What is the total time? | 8.8 seconds ; 0.8 seconds ; 80.8 seconds | 0 | Output takes 400 / 50 = 8 seconds, and TTFT adds 0.8 seconds.
A 429 response carries a Retry-After of 20 seconds. What should the client do? | Retry now, because limits reset per request ; Wait at least 20 seconds, then add a small random delay ; Retry every 100 ms until it succeeds | 1 | Retry-After is a minimum wait, and jitter keeps clients from retrying together.
Cached tokens stay at zero in the usage fields. Which cause is most likely? | The stable instructions are at the start ; The max_tokens value is set too high ; The current time is on the first line | 2 | A changing first line makes the prefix differ on every call, so nothing matches.
```

```interview
What is time to first token, and what drives it compared with total time? | Time to first token is how long the user waits before the first token appears, counted from when the prompt was sent. It grows with input length, because the model reads the whole prompt first. Total time is TTFT plus output tokens divided by tokens per second, so it grows with answer length. In the lesson's example, doubling the answer from 300 to 600 tokens added 5 seconds, while doubling the prompt added about 700 ms.
Why cap retries instead of retrying until the call succeeds? | Every retry spends latency budget and adds load on a provider that is already struggling. The provider docs say to honor Retry-After, back off with jitter and bound both attempts and total retry time. In my example the budget allowed two retries at a worst case of 7,650 ms against 8,000 ms, and a third would reach 9,750 ms. After the cap I would go to a fallback.
Your provider returns 429 for a whole day. How do you tell a rate limit from a spend cap? | I would read the error body and not rely on the status code alone. Anthropic's monthly spend cap also returns 429, without a retry-after header, and the error code is enforced_spend_limit_reached. A rate limit is a different error code and can carry a retry-after header. Retrying a spend cap fails until the month resets, so I would alert and route to a fallback.
```

```story
At 9 a.m. a provider slows down. Every worker in a support bot retries three times at once, and the retries add load on top of the slowdown. Errors climb for twenty minutes. The team adds jitter, caps retries at two and sends the rest to a second provider through the gateway. The same slowdown the next week passes with a small bump in the dashboard.
```

# deploying-ai-apps | Deploying an AI app | 2 | 15
An AI feature is still a web service. Most outages come from ordinary things, plus a few AI-specific ones.

## Basics
Keep secrets in environment variables set on the host, not in the repo. Build in a clean environment with a pinned Node or Python version. Push to GitHub and let the host build from it. After each deploy run a smoke test: one real request through the whole path, including a model call. Use a staging environment with its own keys and spend cap, and deploy to production only what passed staging.

## Health and signals
Add a health endpoint that returns 200 when the app itself is running and can reach its database. Platforms use it to restart unhealthy instances. Do not make it call the model provider: if the provider has an outage, you want users to see a useful error, not every instance restarted. Check the provider key in the smoke test after each deploy instead. Handle SIGTERM: stop accepting new requests, finish in-flight ones including streaming responses, close connections and then exit. The host gives you a short grace period (often about 30 seconds) and then kills the process, so keep it in mind when answers can run long. Without this, deploys cut users off mid-answer.

## AI-specific
Set per-user and global rate limits and a daily spend cap, since a loop or an abuser can turn into a large bill. Alert on error rate, latency, token usage and cost. Keep a fallback model. Store prompts in version control and tag each deploy with the prompt and model versions. Expect provider outages and show a useful message.

## Domains and data
Point a custom domain with DNS and HTTPS. Back up the database and test the restore. Run database migrations (scripted changes to the database's tables and columns) before the new code needs them.

## A worked example: a safe release
1. Merge to main; the host builds.
2. Deploy to staging with its own keys and a low spend cap.
3. Smoke test: ask one real question.
4. Run the eval set (the fixed list of test questions with expected answers, from the evals chapter) against staging.
5. Promote to production.
6. Smoke test production: ask one real question with the production key. Staging used different keys, so only this step proves the production key works.
7. Watch error rate, latency and cost for fifteen minutes.
8. If anything looks wrong, roll back to the previous version. Each step is boring and each has saved someone.

```mermaid A safe release passes staging, the smoke test and the eval set before production, and can roll back
flowchart TD
  M[Merge to main, host builds] --> S[Deploy to staging]
  S --> T[Smoke test, one real question]
  T --> E[Run the eval set]
  E --> P[Promote to production]
  P --> PT[Smoke test production]
  PT --> W[Watch errors, latency, cost]
  W --> R{Anything wrong?}
  R -->|Yes| B[Roll back]
  R -->|No| D[Release stands]
  class B warn
```

## Long answers and time limits
A model answer can take 20 seconds or more. Hosts and proxies often cut requests that run longer than their time limit. The symptom is a feature that works on your laptop and, in production, long answers fail with a gateway timeout or stop mid-sentence. Confirm it by asking for a deliberately long answer on the deployed app, timing it, and reading the host's logs. Fixes are to stream the answer, raise the limit, or move the job to the background and notify the user.

## What goes wrong: a spend cap that does not cap
Say each user gets a 5 dollar daily limit, counted in memory inside the app. You run 3 copies of the app, and each keeps its own count. A user can spend up to 3 × 5 = 15 dollars. Restarting a copy resets its count to zero as well, so the real limit is higher still. The symptom is a bill that is higher than the cap implies. Keep the counter in a shared database, or set a hard limit on the provider's side as well.

```mermaid A cap counted separately in each copy of the app lets one user spend the limit once per copy
xychart-beta
  x-axis "copies of the app running" [1, 2, 3]
  y-axis "most one user can spend without restarts, dollars" 0 --> 16
  bar [5, 10, 15]
```

## Rollback and the database
You deploy new code that needs a new column, and the migration drops an old one. The release goes wrong and you roll back the code. The old code expects the dropped column and crashes. To keep rollback safe, change the database in two releases. First add the new column and keep the old one. Remove the old one only after the new code has been stable for a while.

The table compares the one-release change with the two-release change. Only the second survives a rollback.

| Plan | Release | Database change | If you roll the code back |
|---|---|---|---|
| One release | 1 | Add the new column and drop the old one | Old code needs the dropped column and crashes |
| Two releases | 1 | Add the new column, keep the old one | Old code still works |
| Two releases | 2, after a stable period | Drop the old column | Nothing depends on the old column any more |

## Common mistake
No cap on spending. A bug can turn a quiet day into an expensive one.

```resources
docs | The Twelve-Factor App | https://12factor.net/ | Heroku | Config, logs, processes and disposability for deployable apps.
docs | Render: deploy a web service | https://render.com/docs/web-services | Render | A typical build, deploy and health check flow.
docs | Node.js process signal events | https://nodejs.org/api/process.html#signal-events | Node.js | Handling SIGTERM and exiting cleanly.
repo | LiteLLM | https://github.com/BerriAI/litellm | BerriAI | A proxy with budgets, rate limits and model fallbacks.
```

```quiz
What should a deploy do on SIGTERM? | Keep accepting new requests until it is killed ; Refuse new requests, finish current ones, exit ; Finish current requests but keep taking new ones too | 1 | Otherwise users get cut off mid-response.
You run 3 copies of your app, each counting a user's spend in memory against a 5 dollar daily cap. What is the real cap? | 5 dollars, since every copy enforces it ; 0 dollars, because the copies block each other ; Up to 15 dollars, and more after restarts | 2 | Each copy keeps its own count, so the limits add up and a restart resets a count. Use a shared counter or a provider-side limit.
Your first real user hits an error right after deploy. What step would have caught it? | A smoke test through the whole path ; A bigger staging server for the same code ; A longer system prompt with more rules | 0 | One real request through the whole path catches key and permission mistakes in seconds.
```

```interview
What should a deploy do when it receives SIGTERM? | It should stop accepting new requests, finish the ones in flight including streaming responses, close connections and exit. The host gives a short grace period, often about 30 seconds, and then kills the process, so long answers need to fit or move to the background. Without this, deploys cut users off mid-answer.
Should the health endpoint call the model provider? | No, it should return 200 when the app is running and can reach its database, because platforms use it to restart unhealthy instances. If the provider has an outage, I want users to see a useful error, not every instance restarted. Instead I check the provider key in the smoke test after each deploy.
A per-user 5 dollar daily cap is counted in memory and the bill exceeds it. What happened? | You are running 3 copies of the app, so each keeps its own count and a user can spend up to 15 dollars, and a restart resets a copy's count to zero. The fix is to keep the counter in a shared database, or set a hard limit on the provider's side as well. The symptom is just a bill that is higher than the cap implies.
```

```story
On launch day the team deploys on Friday afternoon, and the first real user triggers an error nobody saw in testing: the production key had no access to the model they used. A smoke test right after deploy, one real request through the whole path, would have shown it in thirty seconds.
```

# mlops-for-ai | MLOps and LLMOps basics | 3 | 15
Getting a model or an AI feature into production and keeping it healthy is its own set of skills. It is mostly standard DevOps plus tracking things that change.

## What is different about AI
Three things change: code, data and the model or prompt. Any of them can break behavior. So you version data and prompts as well as code, track experiments, and test with evals as well as unit tests. CI (continuous integration) runs tests on every change, and CD (continuous delivery) deploys the changes that pass. If you call a hosted model you rarely need DVC or experiment trackers: Git covers prompts and eval sets, and the release practice below covers the model.

## A minimal setup
Pin model versions. Keep prompts in files under version control. Run the eval set in CI and block merges that regress. Log every call with tracing. Add alerts on error rate, latency and cost. Keep a rollback path for prompt and model changes.

## A worked example: tracing a regression
Pass rate fell from 92 to 84 on 14 March. The log shows: prompt v18 deployed 12 March, model upgraded 13 March, new documents indexed 14 March. Rerun the eval set with each change reverted in turn. Reverting the model alone restores 92. You now know what to fix.

The table shows the bisect. Each suspect change is reverted alone and the eval set is rerun. Reverting the prompt or the new documents leaves the pass rate at 84, so they are not the cause. Reverting the model restores 92.

| Change reverted | Deployed | Pass rate after reverting |
|---|---|---|
| Prompt v18 | 12 March | 84 |
| Model upgrade | 13 March | 92 |
| New documents indexed | 14 March | 84 |

If no single revert restores the score, two changes are interacting. Revert them in pairs, and next time release them one at a time.

## How an eval gate works
1. A change opens a pull request.
2. CI runs the 100-case eval set against the changed prompt or model.
3. It compares the pass rate with the stored result for the main branch.
4. If the pass rate drops by more than a set amount, the merge is blocked.

```mermaid The eval gate compares a change with the main branch and blocks the merge when the pass rate drops too far
flowchart TD
  PR[Pull request] --> CI[CI runs the eval set]
  CI --> CMP[Compare with main's pass rate]
  CMP --> D{Drop too big?}
  D -->|Yes| BL[Merge blocked]
  D -->|No| OK[Merge allowed]
  class BL bad
  class OK good
```

Model output varies, so choose the amount with care. Run the unchanged main branch twice. If you get 91 and 93, a drop of two points is noise. A gate set at one point would block good changes at random. Set it above the natural wobble, such as 4 or 5 points, and look at a bigger eval set if you need to catch smaller drops.

## What to pin
A release of an LLM feature is a bundle of five things: code, prompt text, model identifier, retrieval index or data snapshot, and settings such as the output length limit. Record all five as one version id and log it on every call. Then any trace maps to the exact bundle that produced it, and a rollback restores the whole bundle.

## Rolling out a change
Passing the eval gate says the change is no worse on your test set. Production traffic differs from the test set, so roll out in stages.

1. Shadow. Send each real request to the old and new versions, return the old answer and only log the new one. Compare outputs with your graders. Users see no change, and you pay for both calls.
2. Canary. Serve the new version to a small share of traffic, for example 5%, keyed by user or session so one person does not flip between versions. Watch error rate, cost per request, latency and your online quality checks against the old version.
3. Ramp up or roll back. Increase the share in steps, and decide the rollback trigger before you start (for example, online pass rate more than your noise margin below the old version).

Rollback must be a config change that takes effect without a build, because a prompt or model id kept in code costs a deploy at the worst moment. Keep the previous version live until the new one has run a full cycle of your traffic, such as a week that includes a weekend.

## Handling model deprecation
Providers retire models, so a pinned model is a deadline. Anthropic's page, as of December 2026, defines four states: active, legacy, deprecated (still working, with a recommended replacement and a retirement date) and retired (requests fail). For publicly released models it gives at least 60 days' notice, and a retired model on the Claude API returns a 404 `not_found_error`. Dates on that page apply to Anthropic-operated platforms. Amazon Bedrock and Google-managed Claude set their own schedules, so check the platform you actually call.

An example from that page: on 30 September 2026 Anthropic announced the retirement of `claude-sonnet-4-5-20250929` for 30 November 2026, with `claude-sonnet-5-5` as the recommended replacement. That is 61 days. The announcement also covered the undated ID `claude-sonnet-4-5`, so an undated alias gives no extra time.

A practical routine: export your usage by model (the Console usage export lists it by API key and model), find every feature still on a deprecated model, run your eval set and a shadow run on the replacement, and ship it through the canary steps above, well before the retirement date.

## What goes wrong: the model changed and you did not
Your code names a model by an alias that the provider moves to a newer version. The pass rate falls with no commit in the history to explain it. Confirm it by logging the exact model identifier on each call and checking whether it changed on the date the pass rate dropped. Pin the dated version, and move to a new one as a change you test.

## When this is too much
A solo project with one prompt and one model does not need DVC or an experiment tracker. Git for the prompt files and a script that runs 30 test cases is enough. Add tools when you feel a specific pain, such as two people overwriting each other's data files.

## Common mistake
Changing several things between releases, so you cannot tell which caused a change.

```resources
docs | Model deprecations | https://platform.claude.com/docs/en/about-claude/model-deprecations | Anthropic | Lifecycle states, notice period, and the retirement history with replacements.
course | Made With ML | https://madewithml.com/ | Goku Mohandas | Free, practical MLOps course with code.
repo | MLOps Zoomcamp | https://github.com/DataTalksClub/mlops-zoomcamp | DataTalks.Club | Free course covering the full production flow.
```

```quiz
A teammate says nothing in the code changed, so the app cannot have changed. What is wrong with that? | Nothing, behavior only changes when the code changes ; The data, prompt or model can change behavior with no code change ; Only the data can change behavior without a code change | 1 | Code, data, and the model or prompt can each change behavior, so all need versioning and tests.
What should CI run for an LLM feature? | Only a lint check on the prompt file ; Unit tests only, since evals are too slow ; Unit tests and the quality eval set | 2 | Unit tests check that code runs. They still pass when a new model answers worse, so only the eval set shows a drop in quality.
Accuracy falls after a week with a new prompt, a model update and new documents. How do you find the cause? | Undo one change at a time and rerun evals ; Blame the model update and switch providers ; Add more documents and see if it improves | 0 | Versioned changes let you isolate the cause.
Two runs of unchanged main score 91 and 93. A change scores 90. Should a gate set at 1 point block it? | No, the score wobbles by about 2 on its own, so a 1 point gate blocks good changes at random ; Yes, the score dropped and any drop means the change is bad ; Yes, because the change scored lower than both main runs | 0 | A gate set inside the natural wobble blocks good changes at random.
```

```interview
Why do evals belong in CI for an LLM feature? | Unit tests check that code runs, but they still pass when a new model answers worse, so only the eval set shows a drop in quality. Code, data and the model or prompt can each change behaviour with no code change, so I version all three and run the eval set on every change. The gate compares the pass rate with main and blocks the merge when the drop is too big.
How large should the eval gate's allowed drop be? | It should sit above the natural wobble of the score, because model output varies. If two runs of unchanged main give 91 and 93, a drop of two points is noise and a one-point gate would block good changes at random. I would set it at 4 or 5 points, and look at a bigger eval set if I need to catch smaller drops.
Pass rate fell from 92 to 84 with no code commit to explain it. What do you do? | I would check the dates against the changes: in the example prompt v18 deployed on 12 March, the model upgraded on 13 March and new documents were indexed on 14 March. Then I would rerun the eval set with each change reverted alone, where reverting the model restored 92 and the others stayed at 84. The other confirmation is logging the exact model identifier on each call, because an alias the provider moves is a change with no commit.
```

```story
Six months after launch, accuracy drops and nobody knows why. The data changed, a prompt was edited, and a model version updated, all on different days with no record. Teams with versioned data, versioned prompts and a tracked experiment log can usually check each change in turn and find the cause quickly. Others end up guessing.
```
