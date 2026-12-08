# choosing-a-model | Choosing a model | 1 | 10
Pick by task, then confirm on your own examples. Leaderboards narrow the field, they do not decide it.

## What it is
Models differ on quality, speed, cost, context length, tool use, modality and where they can run. Vendors usually ship a family: a large model for hard reasoning and planning, a mid-size model for most work, and a small fast one for high-volume, simple steps. Open-weight models often give up some peak quality in exchange for control, privacy and lower cost at scale. How big that gap is on your task is something to test.

## Why it matters
Using the biggest model everywhere wastes money and time; the smallest everywhere fails on hard steps. A common pattern is to route by step: the large model plans and judges, the mid-size model does the work, the small model scans and classifies. You can only do that safely if you have a small set of real test cases to compare models on.

Public benchmarks shortlist. They are weak predictors of how a model does on your data. Some are contaminated (the test questions leaked into the model's training data, so it has seen the answers). Others are saturated (the top models all score near 100 percent, so the score no longer tells them apart). Build ten to fifty examples from your own task and compare.

## A worked example: a simple comparison
Take 50 real support emails with the correct category. Run model A (large), B (mid), C (small). Example results (invented for illustration): A 96 percent at $0.020 per email, B 94 percent at $0.004, C 88 percent at $0.0005. If a 2-point difference is not worth five times the price, pick B. For a medical triage tool, you might pick A. The decision is about your costs of being wrong.

The invented results, worked out per 50 emails. The model with the lowest cost per correct answer is C, but the quality bar comes first.

| Model | Correct of 50 | Cost per email | Cost for 50 emails | Cost per correct answer |
| --- | --- | --- | --- | --- |
| A (large) | 48 | $0.0200 | $1.00 | $0.0208 |
| B (mid) | 47 | $0.0040 | $0.20 | $0.0043 |
| C (small) | 44 | $0.0005 | $0.025 | $0.0006 |

Model B gives up 1 correct answer out of 50 compared with A and costs one fifth as much.

## Open or closed?
A closed model is used through the lab's API. An open-weight model can be downloaded and run by you, which helps with privacy and cost at scale. The [open-weight models lesson](/ai/docs/breakthroughs/open-models) covers the trade-offs, and the Model atlas lists both kinds.

## How a fair comparison runs
1. Write down the task and what a wrong answer costs you.
2. Collect at least 20 real inputs (50 is better) and the answer you want for each.
3. Run every candidate model on all of them with the same prompt.
4. Score each output as right or wrong, and note the cost and the wait for each call.
5. Pick the cheapest model that clears the quality bar you set in step 1.

On a RAG app, freeze retrieval too and score grounding, as [Comparing models on a RAG app](/ai/docs/rag-quality/comparing-models-on-rag) shows.

```mermaid A fair comparison: every model sees the same inputs, and the cheapest one that clears the bar wins
flowchart TD
  T[Task and cost of a wrong answer] --> I[20 real inputs with answers]
  I --> R[Run every model, same prompt]
  R --> S[Score right or wrong, note cost]
  S --> B{Clears the bar?}
  B -->|Yes| C[Candidate]
  B -->|No| X[Drop it]
  C --> P[Pick the cheapest candidate]
  class X bad
  class P good
```

Invented numbers for illustration: your bar is 90 percent, so at least 18 of 20. The small model gets 17 right (85 percent) and fails the bar. The mid-size model gets 19 (95 percent) and passes. You choose the mid-size model without ever looking at a leaderboard. With only 20 inputs, two answers is a small gap. If two models finish within a couple of answers of each other, add more inputs before you decide.

## A second example: the big model is the wrong pick
You must tag 10,000 product reviews as positive or negative every night. The task is easy, so a small model may score almost the same as a large one. At an invented $0.0005 per review, the small model costs 10,000 x 0.0005 = $5 a night. At an invented $0.02, the large one costs $200 a night. Unless your own test shows a quality gap, the extra $195 buys nothing.

## What goes wrong
A test set of 10 examples is too small, since one flipped answer moves a score by 10 points and rankings change from run to run. To check, run the same models twice; if the order changes, add more examples.

A test set of only clean, easy inputs makes every model look good, so it scores well in your test and fails in production. To confirm, score 20 fresh inputs from real use.

## Try it yourself
Write 10 questions from a subject you know well, with the correct answers beside them. Ask two different chat apps each one and mark them right or wrong. Expect both to get the easy ones right and to differ on the hardest two or three, the gap a larger test set would measure.

## Common mistake
Choosing by popularity or by one benchmark number. Always test on your own data.

```resources
tool | LMArena | https://lmarena.ai/ | LMArena | Human preference rankings from blind side-by-side votes.
tool | Artificial Analysis | https://artificialanalysis.ai/ | Artificial Analysis | Independent quality, price and speed comparisons across providers.
tool | SWE-bench | https://www.swebench.com/ | Princeton NLP | The standard benchmark for coding agents on real GitHub issues.
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | Why your own test cases beat any public leaderboard.
```

```quiz
What is the best way to choose between two models for your product? | Pick the top entry on a public leaderboard ; Run both on a set of your own examples ; Pick whichever one is cheaper per token | 1 | Leaderboards shortlist. Only your own examples show how each model behaves on your task.
Why route different steps to different model sizes? | Small models are worse than large ones on every step ; Splitting work cuts the tokens in every call ; Hard steps need power, easy steps need savings | 2 | Matching size to difficulty cuts cost and latency without losing quality where it matters.
Your bar is 90 percent. Over 20 test inputs, model B gets 17 right at $0.004 per email and model C gets 19 right at $0.020. Which do you pick? | C, because it clears the bar of 90 percent ; B, because it is the cheaper of the two ; Whichever scored higher on a public leaderboard | 0 | B scores 85 percent, below the bar, so its price does not matter yet. C scores 95 percent and is the cheapest model that clears it.
```

```interview
How do you choose a model for a task? | I start from the task and what a wrong answer costs me, then use public benchmarks only to shortlist. Some benchmarks are contaminated, because the test questions leaked into training, and others are saturated, because the top models all score near 100 percent. So I collect at least 20 real inputs, 50 is better, run every candidate on all of them with the same prompt and score each output. Then I pick the cheapest model that clears the quality bar I wrote down first.
A large model or a small one, how do you choose? | I route by step: the large model plans and judges, the mid-size model does the work, the small model scans and classifies. Using the biggest model everywhere wastes money and time, and using the smallest everywhere fails on hard steps. The invented review example makes the gap concrete: the small model at $0.0005 per review costs $5 for 10,000 reviews a night, while the large one at $0.02 costs $200. Unless my own test shows a real quality gap, the extra $195 buys nothing.
Your test shows model A ahead of model B by two answers, but the ranking flips when you rerun it. What do you check? | I check the size of the test set first, because a gap that small can be luck. On 10 examples one flipped answer moves a score by 10 points, so the order changes from run to run. I run the same models twice and compare the order, then add more examples until it holds. I also check that the inputs are not all clean and easy, because a test set of easy cases makes every model look good.
```

```story
A team picks the model at the top of a ranking site for a customer email classifier. It is slow, costs ten times more than needed, and scores no better than a small model on their emails. A one-hour test of three models on fifty real emails would have saved them months of bills.
```

# calling-a-model | Calling a model | 1 | 15
One HTTP call with a list of messages. Everything else in this path is built on it.

## What it is
You send a model name, a system prompt, and a list of user and assistant messages. You get back the next assistant message and a usage count of input and output tokens. The API is stateless: to continue a conversation you send the whole history again. Streaming returns tokens as they are produced so the interface feels fast.

## What to get right early
Put the API key in the environment, never in code. Set a max output length. Log the request, response and token counts from the first day, because you will need them to debug and to see cost. Handle rate limits (the provider refusing calls when you send too many too fast) and timeouts with retries and backoff. Pin the model version in config so an upgrade is a deliberate change you can test.

## Try it
Write a 20-line script that sends one message, prints the answer and prints the token usage. Then turn on streaming.

## A worked example: your first request, in words
You send: a model name, a system message ("You suggest gifts in two sentences") and a user message ("Gift for a hiker, under $50"). You get back: the reply text and a usage block, for example 38 input tokens and 52 output tokens. Suppose a model charges $3 per million input tokens and $15 per million output tokens (check your provider's price page, these change). That call cost about $0.0009. Print the usage every time. It teaches you what things cost and where the tokens go.

The usage block from the gift example, priced at $3 per million input tokens and $15 per million output tokens.

| Part | Tokens | Price per million | Cost |
| --- | --- | --- | --- |
| Input | 38 | $3 | $0.000114 |
| Output | 52 | $15 | $0.000780 |
| Total | 90 | | $0.000894 |

Output is 52 of the 90 tokens but about 87 percent of the cost, because each output token costs five times as much.

## Setting up safely
Create an API key in the provider's dashboard. Store it in an environment variable on your machine, never inside the code file. Add the file that holds it to .gitignore. If a key ever lands in a public repository, assume it is stolen and revoke it.

## How one request travels
1. Your code builds a JSON message (a plain-text format of labeled values) holding the model name, system prompt, messages and a length cap.
2. It sends that message over HTTPS (the encrypted version of the web protocol) with your key in a header.
3. The provider checks the key, counts the input tokens and queues your request on its hardware.
4. The model writes the answer one token at a time until it finishes or hits your cap.
5. You get back the text, a stop reason (the model finished, or your length cap cut it off) and the usage counts.

```mermaid One request goes from your code to the provider and the model, and the text, stop reason and usage come back
sequenceDiagram
  participant C as Your code
  participant P as Provider
  participant M as Model
  C->>P: JSON with model, system prompt, messages, cap
  Note over P: Checks the key, counts input tokens
  P->>M: Queued request
  M-->>P: Answer, one token at a time
  P-->>C: Text, stop reason, usage counts
```

## What goes wrong
The answer stops mid-sentence. Your length cap was too low. To confirm, read the stop reason in the response: it says the cap was reached.

You get a 401 error, the code for a rejected key. Often the environment variable is set in one terminal window and your script runs in another. Check whether the variable exists by printing only "set" or "missing", never the key itself.

The bill is higher than you expected. Look at the logged input tokens per call. A long system prompt or a growing history is usually the cause.

The same question gives slightly different answers on two runs. This is normal, because the model samples its words. It is not a bug.

## A second example: a call that should not exist
Your app must add up a customer's cart total. A model can do this, but it is slower, costs money and can make an arithmetic slip. Three lines of ordinary code give the exact answer every time. Use a model for fuzzy language work such as summarizing or classifying. Use plain code when the rule is exact.

## How to tell it is working
Send a very short prompt and check that the input token count is small. Then paste in a page of text and watch the count jump. Finally set the length cap to 5 and confirm the answer is cut off after a few words. If all three behave as described, you understand what you are paying for and what the cap does.

## Common mistakes
Putting the key in browser code. Forgetting a max output length. Not logging the request and the usage, which makes every later bug harder to find.

## The code
Here is the whole request in Python, using the Anthropic SDK. Install it with `pip install anthropic` and set `ANTHROPIC_API_KEY` in your environment first. Other providers have nearly identical SDKs, and TypeScript versions exist.

```python
from anthropic import Anthropic

client = Anthropic()  # reads ANTHROPIC_API_KEY from the environment

reply = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=300,  # cap the answer so one runaway reply cannot cost much
    system="You suggest gifts in two sentences.",
    messages=[{"role": "user", "content": "Gift for a hiker, under $50"}],
)

print(reply.content[0].text)
print("tokens in/out:", reply.usage.input_tokens, reply.usage.output_tokens)
```

Move the model name into a config value or constant, for example `MODEL = "claude-sonnet-5-5"`, so changing models is one edit you can test. Use a dated version name if the provider offers one, because a name that points at "latest" can change under you.

Run it, then change the system message and the question and watch how the answer and the token counts move.

```resources
docs | Claude API overview | https://docs.anthropic.com/en/api/overview | Anthropic | Messages API, authentication and SDKs.
repo | Claude Cookbooks | https://github.com/anthropics/claude-cookbooks | Anthropic | Runnable notebooks for common patterns.
repo | OpenAI Cookbook | https://github.com/openai/openai-cookbook | OpenAI | Examples and guides for the OpenAI API.
course | Generative AI for Beginners | https://github.com/microsoft/generative-ai-for-beginners | Microsoft | 21 lessons with code in Python and TypeScript.
```

```quiz
The API is stateless. How do you continue a conversation? | The server remembers the earlier turns itself ; Send the full message history on each call ; Reuse the request id from the previous call | 1 | Each call is independent, so your code owns the history.
A user says the bot got expensive overnight. Which log lets you find why? | Error messages only ; The server uptime ; Input and output token counts per call | 2 | Cost follows tokens, so you can only trace a bill you recorded per call.
Your script works, but the API key is in the source file you push to a public repo. What should you do? | Revoke it and use an environment variable ; Delete the key from the file and push a new commit ; Make the repository private | 0 | Assume a published key is stolen. The old commit still holds it and going private does not undo the exposure, so revoke it.
```

```interview
What happens in one API call to a model? | I send a model name, a system prompt and a list of user and assistant messages over HTTPS with my key in a header. The provider checks the key, counts the input tokens and queues the request, and the model writes the answer one token at a time until it finishes or hits my cap. I get back the text, a stop reason and the usage counts for input and output tokens. The API is stateless, so to continue a conversation I send the whole history again.
When do you call a model and when do you write plain code? | I use a model for fuzzy language work such as summarizing or classifying, and plain code when the rule is exact. Adding up a customer's cart total is three lines of ordinary code that give the exact answer every time, while a model is slower, costs money and can make an arithmetic slip. I compare costs too: in the gift example the call came to about $0.0009, with output at 52 of the 90 tokens but about 87 percent of the bill, because output tokens cost five times as much. Even a cheap call adds up at volume, so exact work stays in code.
The monthly bill is higher than you expected. What do you check? | I look at the logged input tokens per call, because a long system prompt or a growing history is usually the cause. My first request is the pattern: 38 input and 52 output tokens at $3 and $15 per million came to about $0.000894. I also check that a max output length is set, so one runaway reply cannot cost much. Then I keep logging the request, the response and the token counts, since that is the only way to trace a bill after the fact.
```

```story
A student builds a gift-idea website. The first version is twenty lines: take the visitor's text, send it to a model, show the reply. It works the same afternoon. Everything else in AI engineering, from agents to retrieval, is built by adding things around that one call.
```

# messages-and-roles | The messages array, roles and model versions | 1 | 12
A conversation is a list of messages, each with a role. The model has no memory of earlier calls, so the list is the memory.

## Roles
The system message sets standing instructions. User messages carry what the person asks. Assistant messages are the model's earlier replies. Tool results come back to the model too, which a later lesson covers. Each call sends the whole list, in order, and the model writes the next assistant message. To "remember" something, include it. To "forget", leave it out.

Providers differ in where the system message goes. Some take it as the first message in the list. Anthropic's API takes it as a separate `system` argument, as in the code below, and the list holds only user and assistant messages. Tool results are sent back inside a user message. The idea is the same either way: every call sends the standing instructions plus the whole conversation.

## Example
Call 1 sends [system: "You are a gift expert. Answer in two sentences.", user: "Gift for a hiker?"]. The reply is added as an assistant message. Call 2 sends all three messages plus the new user message "Under $50?". Without the earlier messages the model would not know what "under $50" refers to. The cost grows too: call 2 pays for call 1's tokens again, which is why long chats get expensive and why trimming and summarizing matter.

```mermaid The app, not the API, keeps the history, so call 2 carries everything from call 1 again
sequenceDiagram
  participant A as Your app
  participant M as Model API
  A->>M: Call 1: system, user "Gift for a hiker?"
  M-->>A: Assistant reply
  Note over A: Appends the reply to its list
  A->>M: Call 2: system, user, assistant, new user "Under $50?"
  M-->>A: Assistant reply
```

## Pin the model version
Older Claude models have a short alias such as "claude-sonnet-4-5" that moves to the newest dated snapshot ("claude-sonnet-4-5-20250929"). Newer models, such as "claude-sonnet-5-5", use one fixed ID with no date, and Anthropic does not change that model under the same ID. Either way, put the full model ID in config for production, run your eval set before switching to a new ID, and keep a fallback. A new version can be better overall and still break your prompt.

## Token costs and the window
Count tokens before sending: input plus the maximum output must fit in the context window. Set a max output length so one runaway answer cannot cost a lot.

## A worked example: why the bill grows
Say the first question is 100 tokens, every later question is 50 and every reply is 100. Turn 1 sends 100 tokens. Turn 2 sends the first question and its reply (200) plus the new question (50): 250. Turn 3 sends those 250, plus the second reply (100) and the new question (50): 400. By turn 10 a single call sends about 1,450 tokens, of which 1,400 are old history. The cost of a conversation grows faster than its length. Trim old turns or summarize them.

```mermaid Input tokens sent on each turn, using the invented sizes above: every turn adds 150 tokens of history, so ten turns send 7,750 tokens in total
xychart-beta
  x-axis "turn" [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  y-axis "input tokens in the call" 0 --> 1500
  bar [100, 250, 400, 550, 700, 850, 1000, 1150, 1300, 1450]
```

## Where to put what
System message: rules that never change. User messages: this turn's request. Assistant messages: what the model said before. Do not paste secrets into any of them if you would not want them in logs.

## How the model sees the list
Behind the API, your list is turned into one long piece of text, with markers showing who said each part. The model predicts what comes next after the final marker. There is no hidden memory slot. The exact markers differ by provider.

Roles are labels the model was trained to respect, not locks. A user message can still try to talk the model out of its system message. Never rely on a system prompt alone to protect a secret or enforce a rule.

## A second example: forgetting on purpose
A user pastes a password into turn 2 by mistake. If your code drops that message from the list, later calls no longer carry it. Be clear about the limit: the provider and your own logs may still hold the copy from call 2. Removing a message from history stops future use, not past exposure.

## Trade-offs when the list gets long
Dropping the oldest turns is cheap, but the model loses facts from the start, such as the user's budget. Summarizing old turns keeps the gist but costs an extra model call and can drop details. A common middle path keeps the system message, a short summary and the last few turns.

## What goes wrong
The model forgets something you told it. Either your code trimmed it or rebuilt the list from scratch. Print the list just before each call and look for the missing line.

Two users see each other's context. The example above keeps history in one global list. A web server handling many visitors must keep one list per session. To confirm, print the length of the list for two different users.

## How to tell it is working
Tell the model your name in turn 1. In turn 2 ask "What is my name?" with the full list: it answers. Send the same question alone: it cannot. That difference is the whole mechanism.

## Common mistake
Pointing production at a moving alias, such as a short name that resolves to whatever the newest snapshot is. A silent upgrade can change behavior. Use the full pinned model ID, and change it on purpose after your evals pass.

## The code
To keep a conversation going, keep a list and append to it after every turn.

```python
history = []

def ask(text):
    history.append({"role": "user", "content": text})
    reply = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=300,
        system="You suggest gifts in two sentences.",
        messages=history,  # the whole conversation, every time
    )
    answer = reply.content[0].text
    history.append({"role": "assistant", "content": answer})
    return answer

print(ask("Gift for a hiker, under $50"))
print(ask("What about under $20?"))  # works only because history was sent again
```

```resources
docs | Messages API | https://docs.anthropic.com/en/api/messages | Anthropic | The message format, roles and parameters.
docs | Model versions | https://docs.anthropic.com/en/docs/about-claude/models | Anthropic | Aliases versus dated snapshots and deprecations.
article | Tokenizer playground | https://tiktokenizer.vercel.app/ | Vercel | An OpenAI tokenizer, useful to see how text splits into tokens. Claude's counts differ, so use the provider's token-counting call for real budgets.
course | Prompt Engineering Interactive Tutorial | https://github.com/anthropics/prompt-eng-interactive-tutorial | Anthropic | Chapter 1 (basic prompt structure) and chapter 3 (assigning a role to the model) are hands-on. "Role" there means a persona, not a message role. The tutorial uses an older model.
```

```quiz
How does a model remember what was said earlier? | The API stores the whole chat on its servers ; You resend the earlier messages each time ; The model keeps its own notes between calls | 1 | The API is stateless, so your code resends the history.
Your support bot passes its test set today. Next month the provider ships a new model ID. What should you do? | Switch the config to the new ID at once, newer is better ; Wait until the old ID is removed, then switch to the new one ; Run your eval set on the new ID first, and switch only if it passes | 2 | A new version can be better overall and still break your prompt, so test before you move.
A chat grows to 10 turns and each call is getting slower and costlier. What is the sensible fix? | Trim or summarize the oldest turns ; Switch to a much larger and smarter model ; Lower the temperature setting to zero | 0 | Every call pays for the whole history, so shorten it.
```

```interview
How does a model remember what was said earlier in a chat? | It does not, because each call is a blank slate, so my app is the memory. The list has a role on each message: a system message for standing instructions, user messages for what the person asks, and assistant messages for the model's earlier replies. Every call sends the whole list in order and the model writes the next assistant message. To make it remember something I include it, and to make it forget I leave it out.
When a chat gets long, do you drop the oldest turns or summarize them? | I would start by saying dropping is cheap, but the model loses facts from the start, such as the user's budget. Summarizing keeps the gist but costs an extra model call and can drop details. A common middle path keeps the system message, a short summary and the last few turns. The bill is what forces the choice: by turn 10 a single call sends about 1,450 tokens, of which 1,400 are old history.
The model forgets something you told it in turn 1. What do you check? | I print the list of messages just before the call and look for the missing line, because either my code trimmed it or rebuilt the list from scratch. If the history sits in one global list, I also check that two users are not sharing it, since each session needs its own. Then I keep the turn, or replace the early turns with a short summary. I never rely on the model remembering, because there is no hidden memory slot behind the API.
```

```story
You tell a friend your plan for a trip, then a day later ask "what about the second city?". They remember. A model does not. Each call is a blank slate, so the app must resend the whole conversation every time. That is why chat apps feel like they remember: they quietly attach the history.
```

# api-features | API features: streaming, limits and batches | 1 | 12
Beyond a plain call, provider APIs offer a few features that change cost, speed and reliability.

## Streaming
The server sends tokens as they are generated, so the user sees the answer start in a fraction of a second instead of waiting for the whole thing. It is built on server-sent events (SSE), a plain HTTP connection the server keeps open and writes small named events to. If the model is calling a tool, the tool's arguments also arrive in pieces, so wait for the closing event before you run the tool. Errors can also arrive as an event in the middle of the stream, so check for them.

## How streaming works
The server keeps the connection open and sends small events as tokens are produced. Your code reads each event and appends its text to the screen. Usage counts arrive in the stream's closing events. Some providers need an option switched on to send them.

```mermaid Streaming keeps one connection open: many small events carry text, and the closing events carry usage
sequenceDiagram
  participant C as Your code
  participant S as Server
  C->>S: Request with streaming on
  loop Until the answer ends
    S-->>C: Small event with a piece of text
    Note over C: Appends it to the screen
  end
  S-->>C: Closing events with usage counts
```

Two times matter. Time to first token is the wait before anything appears. Total time is how long the whole answer takes. Streaming improves the first and leaves the second unchanged.

## Streaming gotchas
Text arrives in small pieces, so append, do not replace. The connection can drop halfway: keep what you have and offer a retry. Let the user press Stop.

## Limits
Each model has a maximum context size and a maximum output size. Counting tokens before a call lets you catch a prompt that is too long before the API rejects it. A rate limit caps how many requests and tokens you can send per minute: handle them with retries, exponential backoff and queues. Set timeouts, since a long generation can run for minutes.

## Batch and caching
Batch APIs run many non-urgent requests at a discount, with results returned within hours. Prompt caching charges less for an unchanged prefix. Use both for bulk work such as classifying a large dataset.

## Two API styles
Chat-style APIs take a list of messages and return the next message. Newer response-style APIs add built-in tools, state kept on the server and richer output items. Many providers and routers, such as OpenRouter, expose an OpenAI-compatible endpoint so the same client code can call many models by changing the base URL and model name. OpenAI's older Assistants API, which kept conversation threads on the server, was shut down on August 26, 2026, and the Responses API replaces it for new integrations (OpenAI migration guide, read December 2026).

## A worked example: handling limits
Your app sends 300 requests a minute and the provider allows 200. The extra 100 get a 429 error. A good client queues them and retries after 1, 2, then 4 seconds with a little random jitter, so a hundred clients do not retry in lockstep. After three failed retries, stop and show the user a short message such as "Busy, please try again in a minute", instead of retrying forever. For a non-urgent job, such as labeling 100,000 reviews overnight, use a batch API: results arrive within hours at a lower price.

```mermaid A rate-limited request waits and tries again with growing delays, up to a fixed number of tries
flowchart TD
  S[Send request] --> L{Rate limit hit?}
  L -->|No| A[Answer]
  L -->|Yes, 429| W[Wait 1, 2, then 4 seconds plus jitter]
  W --> N{Tries left?}
  N -->|Yes| S
  N -->|No| G[Plain message to the user]
  class W warn
  class A good
```

## Trade-offs and when not to stream
Each feature trades something for a gain, and each has a case where it does not help.

| Feature | What it changes | Best for | Does not help when |
| --- | --- | --- | --- |
| Streaming | The wait before the first words | A person reading the answer as it arrives | Code parses the answer, or you must check all of it first |
| Batch API | The price, lower, with results in hours | Bulk work nobody is waiting on, such as labeling 100,000 reviews | A person is waiting |
| Prompt caching | The price of an unchanged prompt start | Many calls that share the same opening text | Something changes early, such as a timestamp at the top |

Skip streaming when code, not a person, consumes the answer. A normal JSON parser cannot read a reply until it is complete, so code that parses the answer usually waits for the end. Skip it when you must check the full answer before anyone sees it, such as a safety filter.

Batch jobs give a discount but you wait, so they suit work nobody is waiting on. Prompt caching only helps when the start of the prompt is identical between calls. Anything that changes early, such as a timestamp at the top of the system prompt, breaks the match.

## What goes wrong
Errors arrive in waves. Many clients hit the limit together and retry at the same moment. Add random jitter, then log retry times to see the waves spread out.

A worker freezes. No timeout (a maximum wait you set) was configured. Look for requests that have been open for minutes.

Costs do not drop after you enable caching. Check the usage fields your provider returns for cached tokens, and look at what changes at the top of your prompt.

An answer ends halfway. The connection dropped. Keep the partial text and offer a retry button.

## Try it yourself
Stream a request that asks for a long answer. Print the time when the first piece arrives and the time when the stream ends. Typically the first comes within a second or two and the second several seconds later. Then run it without streaming and confirm the total time is about the same.

## Common mistake
Setting no timeout. A stuck request that never returns can freeze a worker forever.

## The code
Streaming prints words as they arrive instead of waiting for the full answer.

```python
with client.messages.stream(
    model="claude-sonnet-5-5",
    max_tokens=300,
    messages=[{"role": "user", "content": "Explain tokens in two sentences."}],
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
```

```resources
docs | Streaming messages | https://docs.anthropic.com/en/docs/build-with-claude/streaming | Anthropic | Event types and handling.
docs | Message Batches | https://docs.anthropic.com/en/docs/build-with-claude/batch-processing | Anthropic | Lower-cost asynchronous processing.
tool | OpenRouter | https://openrouter.ai/ | OpenRouter | One API for many models, OpenAI-compatible.
docs | OpenAI API reference | https://platform.openai.com/docs/api-reference | OpenAI | Chat and responses endpoints.
docs | Using the Messages API | https://platform.claude.com/docs/en/build-with-claude/working-with-messages | Anthropic | Multi-turn conversations and system prompts. Prefill is only for older models.
docs | OpenAI Responses API | https://developers.openai.com/api/reference/resources/responses | OpenAI | The newer response-style API with built-in tools.
docs | Assistants API migration guide | https://developers.openai.com/api/docs/assistants/migration | OpenAI | The shutdown date and the move to the Responses API.
article | Why we built the Responses API | https://developers.openai.com/blog/responses-api | OpenAI | The reasoning behind server-side state and typed output items.
```

```quiz
Why stream tokens to the user? | The full answer costs noticeably less ; They start seeing output right away ; The answer comes out more accurate | 1 | Total time stays the same, but the first words show up in a fraction of a second, so the wait feels shorter.
Your app gets a 429 error once a minute at peak, when many clients hit it together. What do you add? | A retry after a fixed 1 second for every client ; A larger max_tokens value on every request ; Retries with growing delays and random jitter | 2 | Growing delays give the limit time to reset, and jitter stops all clients retrying at the same moment.
You must label 100,000 reviews overnight, and speed does not matter. What fits best? | A discounted batch job run overnight ; Streaming each request as it arrives ; A larger model with a longer prompt | 0 | Batch processing trades speed for a discount on non-urgent bulk work.
Costs did not drop after you turned on prompt caching. What do you check first? | Whether the model name changed between calls ; Whether something near the top of the prompt, such as a timestamp, changes on every call ; Whether the stream was switched on for the request | 1 | Caching only matches an identical start of the prompt, so a changing line near the top breaks it every time.
```

```interview
How does streaming work and what does it actually change? | The server keeps one HTTP connection open and writes small named events as the model produces tokens, and my code appends each piece to the screen. Two times matter: time to first token is the wait before anything appears, and total time is how long the whole answer takes. Streaming improves the first and leaves the second unchanged. That is why an eight second reply feels different when the first words show up in half a second.
When do you stream and when do you skip it? | I stream when a person is reading the answer as it arrives, because they see progress instead of a blank screen. I skip it when code parses the answer, since a parser cannot read a reply until it is complete, or when I must check the whole answer before anyone sees it, such as a safety filter. For bulk work nobody is waiting on, such as labeling 100,000 reviews overnight, a batch job is the better trade because it is cheaper and the results arrive within hours. I pick by who is waiting and what happens to the output.
You turn on prompt caching and the bill does not drop. What do you check? | I check what changes near the top of the prompt, because caching only matches an unchanged prefix. A timestamp at the top of the system prompt breaks the match on every call. Then I look at the usage fields my provider returns for cached tokens, to see whether anything was cached at all. Caching only pays off when many calls share the same opening text.
```

```story
A chat reply takes eight seconds to finish. Without streaming, the user stares at a blank screen for eight seconds. With streaming, the first words appear in half a second and the user reads while the rest arrives. Same total time, completely different feeling.
```

# errors-and-safe-rendering | Errors, retries and safe rendering | 1 | 12
Real calls fail and real output is untrusted. Handle both before you ship.

## Errors
Read the status code. 400: your request is malformed or too long for the model, so retrying will not help (a very large body can also come back as 413, same rule). 401 or 403: the key is wrong or lacks access. 429: rate limit, so wait and retry with exponential backoff (1 second, 2, 4, with some random jitter). If the response has a retry-after header, wait at least that long. A 429 that keeps coming back can mean you hit a spend cap, which waiting will not fix. 500 or 529: the provider is overloaded, so retry a few times and then show a clear message. Set timeouts. Log the request id from the response headers, which providers ask for in support tickets. Show users a plain message, never the raw error.

## Keys stay on the server
An API key in browser code is a key anyone can copy. Call the provider from your backend, keep the key in an environment variable and rate-limit per user. Never commit keys to git.

## Rendering model output safely
Models often reply in markdown. If you convert it to HTML and insert it into the page, a prompt-injected or odd answer can contain a script tag or a link that runs code. Sanitize the HTML with a library, or render markdown with a safe renderer that does not allow raw HTML. Treat the output like user input, because it can be shaped by user input. Do not build a database query or a shell command by pasting model text into it. Pass the text as a separate value (a parameterized query) so it is treated as data.

## How retry with backoff works
1. Send the request. It fails with a retryable error such as 429 (rate limited) or an overloaded or 5xx server error.
2. Wait about 1 second plus a small random amount, then try again.
3. If it fails again, wait about 2 seconds, then about 4.
4. Stop after a fixed number of tries and show the user a plain message.

```mermaid Each status code leads to a different action, and only errors that can pass on their own are retried
flowchart LR
  C[API call] --> S{Status code?}
  S -->|400| F1[Fix the request, no retry]
  S -->|401 or 403| F2[Fix the key or access, no retry]
  S -->|429| R1[Retry with backoff]
  S -->|500 or 529| R2[Retry a few times]
  R2 --> M[Then show a plain message]
  class F1 bad
  class F2 bad
  class R1 good
  class R2 good
```

Without jitter, the waits total 1 + 2 + 4 = 7 seconds across the three retries. Jitter adds a random fraction so many clients do not retry together. Always cap the number of attempts and the longest wait.

```mermaid Total seconds spent waiting after each retry, without jitter: the waits double, so five retries cost 31 seconds in all
xychart-beta
  x-axis "retry number" [1, 2, 3, 4, 5]
  y-axis "total seconds waited" 0 --> 32
  bar [1, 3, 7, 15, 31]
```

## A second example: retrying makes it worse
A request fails with 400 because the prompt is too long. Retrying five times sends the same oversized prompt five times and fails five times. The fix is to shorten the prompt. A 401 behaves the same way: the key is wrong, and repeating the call changes nothing. Retry only errors that can pass on their own: rate limits, overload and timeouts.

## What goes wrong when you render output
Markdown converted to HTML with raw HTML allowed can carry a script tag. Symptom: odd pop-ups or a changed page layout after one particular answer. To confirm, test your renderer with this harmless string: `<img src=x onerror=alert(1)>`. The broken image source makes the browser run the onerror code. If an alert box appears, the renderer is unsafe.

Links can use a "javascript:" address that runs code when clicked. A safe renderer blocks that address type.

Model text placed into a database query can change the query. Pass values separately from the query text (a parameterized query) so the database treats them as data.

```mermaid Model output is untrusted, so it passes through a sanitizer before it reaches the page
flowchart TD
  M[Model reply, untrusted] --> S[Sanitizer or safe markdown renderer]
  S --> P[Page]
  M -.->|Never| H[Raw HTML insert]
  class H bad
  class S good
```

## Try it yourself
Write a function that returns the wait before each of 5 retries (the first try has no wait). Without jitter it should return 1, 2, 4, 8, 16 seconds. Add jitter and run it three times to see the lists differ. Then feed your page the harmless test string above and check that nothing runs.

## Common mistake
Showing raw error text to users. It can reveal internal details and it is unhelpful.

```resources
docs | API errors | https://platform.claude.com/docs/en/api/errors | Anthropic | Status codes and what each means.
docs | Cross-site scripting | https://owasp.org/www-community/attacks/xss/ | OWASP | Why unsanitized output is dangerous.
repo | DOMPurify | https://github.com/cure53/DOMPurify | cure53 | The standard HTML sanitizer for the browser.
article | Timeouts, retries, and backoff with jitter | https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter | Marc Brooker, AWS | How to retry without making an outage worse.
```

```quiz
Your app got a 400 on a long prompt and a 429 on a busy minute. Which one do you retry? | Both, with growing delays ; Only the 429, with growing delays ; Only the 400, with growing delays | 1 | A 400 means the request itself is bad, so the same call fails again. A 429 can pass once the limit resets.
Where should an API key live? | In the front-end code sent to browsers ; In a config file committed to the repo ; In a server-side environment variable | 2 | Anything shipped to a browser can be copied by anyone.
A model's reply contains an HTML script tag and your page inserts it as HTML. What is the risk? | It could run code in visitors' browsers ; The reply may be cut off before the end ; The model will forget the earlier context | 0 | Treat model output as untrusted. Sanitize it or render markdown safely.
```

```interview
Which API errors do you retry and why? | I read the status code first, because only errors that can pass on their own are worth retrying. A 400 means my request is malformed or too long, and a 401 or 403 means the key is wrong, so the same call fails again. A 429 means a rate limit, so I wait and retry with exponential backoff, 1 second, then 2, then 4, with random jitter, and I honour a retry-after header. A 500 or 529 means the provider is overloaded, so I retry a few times and then show a plain message.
Retry a few more times, or fail fast and tell the user? | I cap the attempts and the longest wait, then show a plain message instead of retrying forever. Without jitter the waits total 1 + 2 + 4 = 7 seconds across three retries, and jitter adds a random fraction so many clients do not retry together. Retrying a 400 five times sends the same oversized prompt five times and fails five times, so the cap saves the user's time. A retry only earns its place on rate limits, overload and timeouts.
Odd pop-ups appear after one particular answer. What do you check? | I test the renderer with the harmless string `<img src=x onerror=alert(1)>` and see whether an alert box appears. If it does, the renderer allows raw HTML, so a prompt-injected answer can run code in visitors' browsers. I look for a script tag in that answer, and I also check for a "javascript:" link address, which a safe renderer blocks. The fix is a sanitizer library or a safe markdown renderer that does not allow raw HTML.
```

```story
A chatbot answers with a friendly message that contains a hidden script tag, planted earlier by a user's clever prompt. The page inserts the reply as HTML, and the script runs in other visitors' browsers. It is a classic web attack, delivered by an AI. The fix is old and simple: never trust text, even when a model wrote it.
```

# multimodal-apis | Images, audio and video APIs | 2 | 15
Models can read images, transcribe speech and generate pictures and voices. Each has its own API shape and cost.

## Understanding images and video
Send an image as part of a message, as a URL or encoded data, along with a question. Models can describe a photo, read a chart, extract text from a screenshot or compare two designs. Many APIs take video as a set of frames you sample yourself (for example one per second), often with the audio transcribed to text. Some providers accept a video file directly. Check the docs: an animated GIF may be read as one frame only. Image tokens are priced by size, so downscale large images when you can. Ask for structured output when you need data.

## Generating images
Image APIs take a text prompt and return an image. Diffusion models are controlled with the prompt, size, seed and sometimes a reference image for edits. The seed is a number that fixes the random starting noise, so the same prompt and seed give the same image. Describe subject, style, composition and lighting. Always check licenses and provenance rules (who made the image and what you may do with it) for what you publish.

## Audio
Speech-to-text turns audio into text, with timestamps and speaker labels in some models. Whisper is a popular open-source speech-to-text model from OpenAI that you can run yourself. It gives timestamps but does not label speakers; some other services do. Text-to-speech turns text into natural voice. Realtime voice APIs combine both with low latency for conversation. Audio is often sent in chunks, so plan for streaming.

## Cost and quality
Test with your own images and recordings. Check accuracy on small text, noisy audio and accents, which are the usual weak points.

## A worked example: three requests
Describe: send a product photo and ask for a one-sentence alt text (a short description for people who cannot see the image). Extract: send a receipt and ask for total, date and vendor as JSON. Compare: send two screenshots and ask what changed. Each is one request with an image plus an instruction. Ask for structured output when the result feeds code.

## How an image becomes tokens
The provider cuts the image into patches and turns each patch into vectors that the model reads like tokens. A larger image means more patches and a higher bill. The exact rule differs by provider.

Invented rule for illustration: one token per 1,000 pixels. A 1000 by 1000 image is 1,000,000 pixels, so 1,000 tokens. Halve each side to 500 by 500 and you get 250,000 pixels, so 250 tokens. Halving each side cuts the cost to a quarter.

Real providers also set a maximum size. An image bigger than that is shrunk before it is counted, so a 4K photo and a full HD photo can cost the same. Downscaling still helps when your image is under the limit, and it speeds up the upload.

```mermaid An image is cut into patches that the model reads like tokens, so a bigger image costs more
flowchart TD
  I[Image] --> P[Cut into patches]
  P --> V[Each patch becomes vectors]
  V --> M[Model reads them like tokens]
  M --> B[More patches, higher bill]
  class B warn
```

```mermaid Tokens for a square image under the invented rule of one token per 1,000 pixels: doubling the side from 500 to 1000 quadruples the cost
xychart-beta
  x-axis "side of the image in pixels" [500, 1000, 1500, 2000]
  y-axis "image tokens" 0 --> 4000
  bar [250, 1000, 2250, 4000]
```

## A second example: where vision fails
Counting many small objects, reading tiny or blurry text, handwriting and judging exact positions are common weak spots. Take a receipt photographed at an angle in dim light. The model may return a total that looks right but is wrong. For printed text at scale, a dedicated OCR tool can be more reliable and cheaper. Use a vision model when you also need understanding, such as what the receipt is for.

## What goes wrong
Plausible but wrong numbers. Symptom: totals that look fine and are off by a digit. To confirm, check 20 samples by hand. In code, test that the line items add up to the total.

Audio with noise, overlapping speakers or strong accents produces mistakes and sometimes invented words. Test with recordings like the real ones, not clean demos.

Private data leaves your control. Photos can include faces, addresses or documents in the background. Check where the provider stores them.

Some image models still misspell text inside the picture. Check any text in the output, and add it yourself afterward if it matters.

## Try it yourself
Photograph one printed paragraph three times: sharp, from far away, and slightly blurred. Send each to a vision model and ask it to copy the text. Compare the results. Expect it to read the sharp one well and to start making errors as the quality drops. Note the point where it breaks.

## Common mistake
Sending private photos or documents to a provider you have not vetted.

```resources
docs | Vision with Claude | https://platform.claude.com/docs/en/build-with-claude/vision | Anthropic | Sending images and what works well.
repo | Whisper | https://github.com/openai/whisper | OpenAI | Open speech recognition you can run yourself.
article | The Illustrated Stable Diffusion | https://jalammar.github.io/illustrated-stable-diffusion/ | Jay Alammar | How text becomes an image.
docs | OpenAI images and vision | https://developers.openai.com/api/docs/guides/images-vision | OpenAI | Sending images to a model, generating images, and the token cost rules.
course | Multimodal models | https://huggingface.co/learn/computer-vision-course/en/unit4/multimodal-models/a_multimodal_world | Hugging Face | How vision-language models are built.
```

```quiz
How is video often given to a model? | As one huge image file in a single call ; As sampled frames, usually with a transcript ; Only the audio track can be given to a model | 1 | Frames are sampled at intervals and sent with the transcript, though some providers accept video files directly.
Why downscale large images before sending? | Models reject any image over one megapixel ; Smaller images are always sharper to read ; Up to the provider's size limit, bigger images cost more tokens | 2 | Cost follows image size until the provider's cap. Smaller images cost less and are often enough for the task.
You must extract a total, date and vendor from a receipt photo. What should you ask for? | JSON output with exactly those fields ; A free-text paragraph about the receipt ; A short poem summing up the receipt | 0 | Structured output makes the data easy to check and use in code.
```

```interview
How does an image become tokens and why does that matter? | I would start with the provider cutting the image into patches and turning each patch into vectors that the model reads like tokens, so a larger image means more patches and a higher bill. Under the lesson's invented rule of one token per 1,000 pixels, a 1000 by 1000 image is 1,000,000 pixels and 1,000 tokens, while 500 by 500 is 250,000 pixels and 250 tokens. Halving each side cuts the cost to a quarter. Real providers also cap the size, and an image over the cap is shrunk before it is counted.
A vision model or a dedicated OCR tool, how do you choose? | I use a vision model when I also need understanding, such as what a receipt is for, and a dedicated OCR tool for printed text at scale, where it can be more reliable and cheaper. The weak spots are small text, blurry photos, handwriting and exact positions, so I test on my own images rather than a clean demo. A receipt shot at an angle in dim light can return a total that looks right and is wrong. When the result feeds code, I ask for structured output.
Receipt totals from your pipeline look fine but are off by a digit. What do you check? | I check 20 samples by hand, because a plausible number is the usual failure and it raises no error. In code I test that the line items add up to the total, which catches the slip without reading every image. Then I look at the inputs, since dim light, an angle and tiny text are the common weak spots. If the work is printed text at scale, I compare a dedicated OCR tool on the same samples.
```

```story
A small online shop owner photographs a handwritten price list and sends it to a vision model with the question "turn this into a table". Thirty seconds later the table is in a spreadsheet. A few years ago that took an afternoon of typing.
```
