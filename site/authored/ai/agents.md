# what-is-an-agent | Workflows vs agents | 1 | 12
Pick the least autonomy that solves the problem. Agents are for tasks whose steps you cannot write down in advance.

## What it is
A workflow runs a fixed path in your code and calls the model at set points, such as classify, then draft, then check. An agent lets the model decide which step comes next. The first is predictable, cheap and easy to test. The second handles open-ended work and costs more in tokens, latency and debugging.

```mermaid A workflow follows a path your code fixed, while an agent loops and lets the model choose each next step
flowchart TD
  subgraph W[Workflow, code picks the step]
    W1[Classify] --> W2[Draft] --> W3[Check]
  end
  subgraph G[Agent, model picks the step]
    A1{Model decides} -->|Tool call| A2[Tool]
    A2 --> A1
    A1 -->|Done| A3[Final answer]
  end
  class A1 focus
```

## How to choose
Can you list the steps ahead of time? Use a workflow. Does the task branch in ways you cannot predict, like fixing an unknown bug in a codebase? Use an agent, and give it a way to check its work. Start with a single model call with good context. Add retrieval, then tools, then a loop, only when the simpler form falls short on your evals.

## A worked example: choosing
Task: tag each incoming support email as billing, bug or other. Steps are fixed: one model call per email. Use a workflow. Task: investigate why a customer's invoice is wrong. The steps depend on what is found. Use an agent with tools for invoices and account history, with limits and a person to approve changes.

## What the extra autonomy costs
Take the email tagger and give it an agent loop. Invented numbers for illustration. The email is 500 tokens. Each tool result adds 300 tokens, and every call resends everything so far.

The workflow makes one call and sends 500 tokens. The agent makes four calls and sends 500, 800, 1,100 and 1,400 tokens, which is 3,800 in total. That is 7.6 times the input for a task that needed one call.

The table counts the input tokens each call sends. The agent resends the growing history every time, so its total is 7.6 times the workflow's. Many providers charge less for the repeated start of a prompt, so the bill can grow more slowly than the token count. The time to read all of it still grows.

| Setup | Call | Tokens sent | Running total |
|---|---|---|---|
| Workflow | 1 | 500 | 500 |
| Agent | 1 | 500 | 500 |
| Agent | 2 | 800 | 1,300 |
| Agent | 3 | 1,100 | 2,400 |
| Agent | 4 | 1,400 | 3,800 |

Cost is only part of it. The agent might also take a different route on each run, so the same email can get two different tags.

## What goes wrong: an agent where a workflow would do
The symptom is a system that works in the demo and disagrees with itself in testing. Run the same 20 emails twice and count how many get a different tag. A fixed workflow, with randomness turned down where the model allows it, should disagree far less. If the agent disagrees often, the freedom it has is not buying anything.

## A middle path: one loop inside a workflow
You do not have to pick one side. Keep the fixed steps in code and allow a loop in only the step that needs it. For the invoice question, fetching the invoice and the account can be two fixed calls. Only the step "work out why the totals differ" needs a loop. The loop then has a small job, a short step limit and a narrow set of tools, so it is cheap to test and hard to derail.

```mermaid Only the middle step of the invoice question gets a loop, and the rest stays fixed code
flowchart TD
  F1[Fetch the invoice] --> F2[Fetch the account]
  F2 --> L[Loop: work out why totals differ]
  L --> L2[Short step limit, narrow tools]
  L2 --> A[Answer]
  class L focus
```

## Common mistake
Reaching for a loop before checking whether one well-written call passes your test set. If you cannot say what a person would check in the agent's output, you do not yet know if the agent is better.

```resources
article | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | Anthropic | The reference for workflow versus agent and when to use each.
article | A practical guide to building agents | https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf | OpenAI | Use-case selection and orchestration patterns.
course | AI Agents for Beginners | https://github.com/microsoft/ai-agents-for-beginners | Microsoft | Eighteen short lessons to get started building AI agents.
```

```quiz
You can list the three steps of a task in advance. What fits best? | A fixed three-step workflow ; One autonomous agent with tools ; A loop where the model picks each next step | 0 | Known steps mean a workflow is simpler, cheaper and easier to test.
What should you do before adding an agent loop? | Add more tools to the call to cover gaps ; Check whether one good call is enough ; Pick a framework before testing anything | 1 | Each added layer costs tokens and debuggability, so add one only when your tests show a need.
Task: find out why a customer's invoice total changed. You cannot say in advance which records you will need. What fits? | A workflow that always fetches the same three records ; One long prompt with every record pasted in ; A model loop that picks the next record to open, with a step limit | 2 | Unpredictable steps are where an agent earns its extra cost, and the step limit keeps it bounded.
```

```interview
What is the difference between a workflow and an agent, and why does it matter? | A workflow runs a fixed path in my code and calls the model at set points, such as classify, then draft, then check. An agent lets the model decide which step comes next. The difference matters because a workflow is predictable, cheap and easy to test, while an agent handles open-ended work and costs more in tokens, latency and debugging. I start with a single model call with good context and add a loop only when my evals show a need.
A fixed workflow or an agent loop, how do you choose? | I ask whether I can list the steps ahead of time. Tagging support emails is fixed, so the workflow makes one call and sends 500 tokens. Give it an agent loop and it makes four calls, and each tool result adds 300 tokens, so they send 500, 800, 1,100 and 1,400 tokens, which is 3,800 in total, or 7.6 times the input for a task that needed one call. For an invoice that is wrong, where the steps depend on what I find, I use an agent, and I usually keep a loop only inside the one step that needs it.
The same email gets two different tags on two runs. What do you check? | I treat that as the sign I reached for an agent where a workflow would do. I run the same 20 emails twice and count how many come back with a different tag, turning randomness down where the model allows it. A fixed workflow should disagree far less. If the agent disagrees often, the freedom it has is not buying anything.
```

```story
You want to know the cheapest flight to Lisbon next month. A fixed workflow can search one website and show the result: three steps you wrote. An agent can decide to check three sites, notice that weekday flights are cheaper, look at nearby airports and come back with options. The workflow follows your plan. The agent makes its own.
```

# agent-use-cases | Where agents work today | 1 | 12
Agents are strongest where steps vary, results can be checked and mistakes are cheap to undo.

## Working well
Coding: reading a repository, editing files and running tests gives a built-in checker. Research: gathering and cross-checking sources, where every claim can be traced to a page you can open. Open-ended analysis with no source to check against is a poor fit (see below). Customer support: answering from a knowledge base and taking bounded actions like a refund within limits. Data work: writing and running queries, then charting results. Operations: triaging alerts and drafting runbook steps for a person to approve.

## Working poorly
Open-ended goals with no way to tell if the result is right. Long chains where each step is unreliable. Irreversible actions with no human check. Tasks a fixed script could do reliably and cheaply.

## A checklist before building
Can success be tested automatically? What is the worst thing a wrong action can do? Can it be undone? How many steps will it take, and what is the per-step failure rate? What does one run cost? If you cannot answer, start with a workflow and a human in the loop, then loosen it as evals show the agent is reliable.

## A worked example: the checklist applied
Idea: "An agent that books meetings by email." Can success be tested automatically? Partly. Worst failure? Booking the wrong person, or sharing private info. Reversible? Mostly. Steps? 4 to 8. Per-step failure rate? Say 95 percent reliable per step, so 8 steps finish cleanly about 66 percent of the time (0.95 multiplied by itself 8 times). Cost? A few model calls per email, which is small, but a wrong invite is not. Verdict: a draft-and-confirm workflow first, with a person approving each invite, loosened later if the pass rate is high.

## Questions that save months
What does one run cost? What is the pass rate on twenty realistic cases? Who reviews the output? What is the rollback?

## Why coding works and market research does not
Picture a coding agent fixing a bug. It edits a function and runs the tests. Three tests fail. It reads the output, edits again, and one test fails. It edits once more and all pass. At every step something outside the model said whether it was right.

Now ask an agent to write a market analysis. No test exists. The agent stops when the text sounds finished, and that is a feeling, not a check. The agent is the same in both cases. What differs is whether the task has a verdict that does not come from the model.

## What goes wrong: a confident wrong finish
The symptom is a run that ends with "done" and a tidy report, where a figure in it does not exist in any source. Confirm it by taking ten finished runs and checking every claim against its source by hand. Count the runs with at least one unsupported claim. Do this before anyone trusts the agent, and again after every change to the prompt or model.

## How much to trust twenty runs
Suppose 17 of 20 test tasks pass. That is 85 percent, but with only twenty runs the true rate could plausibly sit anywhere from about 65 to 95 percent. A second batch might give 14 of 20. Treat a small test as a rough warning light, not a measurement. To tell two versions apart, you need many more runs or a very large gap between them.

## Common mistake
Starting with the most ambitious use case instead of the most checkable one.

## Why long chains fail
Suppose each step of an agent is 95 percent reliable. After 10 steps, the chance that every step is right is 0.95^10, which is 60 percent. After 30 steps it is 21 percent. This treats each step as an independent coin flip. Real agents can retry or catch a bad step, which is exactly why checks after each step help. That is why useful agents have short chains, checks after each step and a person at the risky points. It is also why a tool that lets the agent verify its own work, such as a test, is worth so much.

```mermaid The chance that every step is right falls fast as a chain gets longer, even at 95 percent per step
xychart-beta
  x-axis "steps in the chain" [1, 5, 10, 20, 30]
  y-axis "chance all steps are right, percent" 0 --> 100
  line "0.95 to the power of steps" [95, 77.4, 59.9, 35.8, 21.5]
```

## Hype to discount
"Autonomous employees", agent swarms for tasks a script could do, and demos that worked once. The real limits are reliability over many steps and cost, because every step re-reads the context. The agents that work today have a narrow scope, good tools and a way to check themselves.

## How to read an agent claim
Ask four questions. What are the steps? What checks the result? What does one run cost? What is the pass rate on twenty realistic tasks?

```resources
article | A practical guide to building agents | https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf | OpenAI | Use-case selection with examples.
article | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | Anthropic | Customer support and coding as the two clearest cases.
repo | AI Agents for Beginners | https://github.com/microsoft/ai-agents-for-beginners | Microsoft | Lessons with example use cases.
article | LLM Powered Autonomous Agents | https://lilianweng.github.io/posts/2023-06-23-agent/ | Lilian Weng | Planning, memory and tool use as the three components.
article | Agents | https://huyenchip.com/2025/01/07/agents.html | Chip Huyen | Tools, planning and failure modes, in depth.
```

```quiz
Which task suits an agent best today? | Drafting a quarterly strategy memo for the board ; Fixing a failing unit test in a repo ; Choosing which customers to refund with no spending limit | 1 | The test run is a check that does not come from the model. The memo has no such check and the refunds are hard to undo.
What should you do if you cannot define success for a task? | Start with a workflow and a reviewer ; Build a full agent now and see what happens ; Write a longer prompt describing success | 0 | Reliability has to be shown before autonomy is granted.
An agent is 95 percent reliable per step and a task needs 30 steps. About how often does it finish without error? | About 95 percent of the time ; About 50 percent of the time ; About 21 percent of the time | 2 | 0.95 multiplied by itself 30 times is about 0.21. Small error rates compound.
```

```interview
Why does a coding agent work today when a market research agent does not? | I would explain it this way: both use the same model, and what differs is whether the task has a verdict that does not come from the model. A coding agent edits a function and runs the tests, and the failing and passing tests tell it whether it was right, step after step. An agent writing a market analysis has no test, so it stops when the text sounds finished, and that is a feeling, not a check.
The work can be checked automatically but a wrong action is hard to undo. Agent or workflow? | I run the checklist before building: can success be tested, what is the worst a wrong action can do, can it be undone, how many steps, and what does one run cost. For booking meetings by email, 8 steps at 95 percent per step finish cleanly about 66 percent of the time, and a wrong invite is not a small cost. So I start with a draft-and-confirm workflow and a person approving each invite, then loosen it as evals show a high pass rate.
A finished run ends with "done" and a tidy report. What do you check? | I take ten finished runs and check every claim against its source by hand, then count the runs with at least one unsupported claim. A figure that appears in no source is the symptom I am looking for. I do this before anyone trusts the agent and again after every change to the prompt or model. I also remind people that 17 of 20 passes is a rough warning light, since the true rate could sit anywhere from about 65 to 95 percent.
```

```story
A software team gets a flaky test failure at night. An agent reads the logs, finds the test, checks recent commits, proposes a fix in a branch and posts a summary for review in the morning. A person approves in five minutes instead of investigating for an hour. Narrow job, clear check, reviewed output: that is where agents shine today.
```

# agent-loop | The agent loop | 2 | 15
A while loop with a model call inside. Understanding the loop is understanding agents.

## The steps
1. Send the model the goal, the history and the tool definitions.
2. Look at the reply. If it is a final answer, stop.
3. Otherwise it is a tool call: run it.
4. Append the call and its result to the history.
5. Go back to step 1 and send the longer history.

Around the loop, add limits: a maximum number of steps, a cost cap and a timeout. Also log every call, so you can see what the agent did, and give a person a way to interrupt.

```mermaid With tools you define, the model never runs the tool itself: your program sends each call on and returns the result
sequenceDiagram
  participant P as Your program
  participant M as Model
  participant T as Tool
  P->>M: Goal, history, tool definitions
  M-->>P: Tool call, get_order
  P->>T: Run get_order
  T-->>P: Result
  P->>M: Whole history plus result
  M-->>P: Final answer
  Note over P,M: Each turn resends the whole history
```

## What goes wrong
The model picks the wrong tool, repeats the same call, or loses the goal as the history grows. Unclear tool errors make the model retry the same call over and over. Context fills with old results. Fixes are in the harness: clear tool errors, a step limit, trimming or summarizing old output and checks the agent can run itself.

## Try it
Step through the loop in the demo. Watch the context grow with each tool call, and see where the loop stops.

## A trace of three turns
Goal: "What is the total for order 8123 including shipping?" Invented token counts. The goal plus the tool definitions take 450 tokens.

Turn 1 sends 450 tokens. The model replies with a call to get_order (30 tokens). Your program runs it, and the tool result adds 100 tokens.

Turn 2 sends 450 + 30 + 100 = 580 tokens. The model calls get_shipping (30 tokens) and the result adds 120.

Turn 3 sends 580 + 30 + 120 = 730 tokens. The model writes the final answer and the loop stops.

The new information was about 280 tokens, but the loop sent 450 + 580 + 730 = 1,760. Each turn resends the whole history, so a long run costs far more than the sum of its parts.

## Example: the repeat spiral
The symptom is a log showing the same tool with the same arguments five times in a row, each returning the same result. The model does not see progress, because the result is the same each time, and tries again. Confirm it by logging every call and checking for identical pairs of tool name and arguments. A simple fix is for the harness to notice a repeat and either stop the run or return the message "You already tried this and got this result. Try something different."

This is what the repeat spiral looks like in a log. The log is invented, and the five identical lines are the sign.

```text
step 1  get_order {"id": "8123"}  returned: No order found
step 2  get_order {"id": "8123"}  returned: No order found
step 3  get_order {"id": "8123"}  returned: No order found
step 4  get_order {"id": "8123"}  returned: No order found
step 5  get_order {"id": "8123"}  returned: No order found
harness  Repeat detected: "You already tried this and got this result. Try something different."
```

## When the loop is the wrong tool
Read the logs of twenty runs. If every run makes the same three calls in the same order, the model is not deciding anything. Write those three calls as plain code and skip the loop. It will be faster, cheaper and easy to test.

## Where this connects
Agents need tests of their own, and the loop needs limits for cost and steps. See [Trajectory evals for agents](/ai/docs/evals/agent-evals) and [Human approval](/ai/docs/safety/human-in-the-loop).

## The code
The loop from the steps above, in Python with the Anthropic SDK. `tools` is the list of tool definitions and `run_tool` is your function that runs one. Tool results go back in a message with the role "user", with the `tool_result` blocks first and one for every `tool_use` block, even when the tool failed. A failed tool sets `is_error` to true, and the docs advise limiting retries because the model may call the tool again.

```python
import json
from anthropic import Anthropic

client = Anthropic()  # reads ANTHROPIC_API_KEY from the environment
MAX_STEPS, TOKEN_BUDGET = 10, 50_000

def run_agent(goal, tools, run_tool):
    messages = [{"role": "user", "content": goal}]
    spent, seen = 0, set()
    for _ in range(MAX_STEPS):
        reply = client.messages.create(model="claude-sonnet-5-5", max_tokens=1000, tools=tools, messages=messages)
        spent += reply.usage.input_tokens + reply.usage.output_tokens
        messages.append({"role": "assistant", "content": reply.content})
        if reply.stop_reason != "tool_use":  # end_turn, max_tokens, refusal...
            text = "".join(b.text for b in reply.content if b.type == "text")
            return text if reply.stop_reason == "end_turn" else f"Stopped: {reply.stop_reason}"
        if spent > TOKEN_BUDGET:
            return "Stopped: token budget used."
        results = []
        for block in reply.content:
            if block.type != "tool_use":
                continue
            key = (block.name, json.dumps(block.input, sort_keys=True))
            if key in seen:  # exact repeat: do not run it again
                out, is_error = "You already tried this. Try something different.", True
            else:
                seen.add(key)
                try:
                    out, is_error = str(run_tool(block.name, block.input)), False
                except Exception as e:
                    out, is_error = f"Error: {e}", True
            results.append({"type": "tool_result", "tool_use_id": block.id, "content": out, "is_error": is_error})
        messages.append({"role": "user", "content": results})
    return "Stopped: step limit reached."
```

## Stop conditions
The loop above has four ways out, and each is a different outcome you should log separately.

1. No tool call. The stop reason is `end_turn`, which the Claude docs define as the model completing its response naturally. This is the success path.
2. Step limit. Anthropic's "Building effective agents" notes that stopping conditions such as a maximum number of iterations are common, to keep control. Ten steps is an example, so choose from the longest healthy run in your logs.
3. Budget. Each response reports its input and output tokens, so the loop can add them up and stop at a cap. A step limit alone does not bound cost, because later steps are bigger than early ones.
4. Any other stop reason. `max_tokens` means the reply was cut off at your limit, and `refusal` means the model declined. Neither is an answer, so the loop returns a labelled stop instead of presenting partial text as final.

A cap that triggers should return something a caller can act on: the reason, the steps used and the last tool result, not a blank string.

## Common mistake
Capping steps but not tokens, and treating every non-tool reply as a finished answer. A run that hits `max_tokens` on step 3 then looks like a short, confident answer in your logs. Check the stop reason before you use the text, and assert in a test that each stop path returns its own label.

```resources
article | How to build an agent | https://ampcode.com/how-to-build-an-agent | Thorsten Ball | A complete agent in a few hundred lines. Read the code.
article | LLM Powered Autonomous Agents | https://lilianweng.github.io/posts/2023-06-23-agent/ | Lilian Weng | The planning, memory and tool components around the loop.
repo | smolagents | https://github.com/huggingface/smolagents | Hugging Face | A small library where the loop is easy to read.
course | Hugging Face Agents Course | https://huggingface.co/learn/agents-course | Hugging Face | Free course that builds agents step by step.
docs | Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | Anthropic | The tool_use and tool_result format, is_error and the retry warning.
```

```quiz
What ends an agent loop? | The model answers, or a limit stops it ; The harness stops it after the first tool result ; The model stops once it has used every tool once | 0 | The loop runs until the model answers or a step, cost or time limit stops it.
The agent calls the same failing tool again and again. What is the best fix? | Add more tools so it has more choices ; A clear error message plus a retry limit ; A longer system prompt with more warnings | 1 | The model needs to learn what went wrong, and the harness must cap retries.
A run takes 12 turns and each turn adds about 300 tokens to the history. Roughly how many tokens does the last turn send, ignoring the starting prompt? | About 300, only the newest turn ; About 12, one per turn taken ; About 3,300, all earlier turns resent | 2 | Each turn resends the whole history, so the last turn carries the 11 earlier turns, about 11 x 300 = 3,300.
```

```interview
What is the agent loop and what ends it? | It is a while loop with a model call inside. I send the goal, the history and the tool definitions, and if the reply is a tool call I run it, append the call and its result to the history, and send the longer history again. It ends when the model gives a final answer, or when a step limit, cost cap or timeout stops it. I log every call and give a person a way to interrupt.
When do you drop the loop and write plain code? | I read the logs of twenty runs. If every run makes the same three calls in the same order, the model is not deciding anything, so I write those three calls as plain code and skip the loop. It will be faster, cheaper and easy to test. I also watch the cost, because in one trace the new information was about 280 tokens while the loop sent 450, 580 and 730 tokens, 1,760 in total, since each turn resends the whole history.
The agent calls the same failing tool with the same arguments five times. What do you check? | I log every call and look for identical pairs of tool name and arguments, which is the repeat spiral. The model sees the same result each time, so it thinks it made no progress and tries again. Clear tool errors help, and the harness can notice the repeat and either stop the run or return "You already tried this and got this result. Try something different." I keep a step cap as the backstop.
```

```story
A new employee is told "find out why the checkout page is slow". They look at one thing, then decide what to look at next based on what they found, repeating until they have the answer. An agent loop is exactly that: look, decide, act, look at the result, decide again.
```

# workflow-patterns | Workflow patterns | 2 | 15
Anthropic's guide describes five patterns that most workflow-style systems are built from.

## The patterns
Prompt chaining: break a task into steps where each output feeds the next, with checks between. Routing: classify the input and send it to a specialized prompt or model. Parallelization: run independent subtasks at once, or run the same task several times and vote. Orchestrator-workers: a lead model splits an unpredictable task and delegates pieces to workers. Evaluator-optimizer: one model drafts, another critiques, and the loop repeats until the criteria are met.

## Choosing
Chain when the task splits cleanly. Route when inputs differ in kind. Parallelize for speed or confidence. Use orchestrator-workers when subtasks are not known beforehand. Use evaluator-optimizer when you have clear criteria and revision helps. Each pattern adds calls, so add one only when it improves a measured result.

The table puts the five patterns side by side.

| Pattern | Use it when | Calls it adds |
|---|---|---|
| Prompt chaining | The task splits cleanly into steps | One per step |
| Routing | Inputs differ in kind | A classifier call, then one handler |
| Parallelization | You want speed or confidence | One per subtask or vote |
| Orchestrator-workers | Subtasks are not known beforehand | A lead call to split, one per worker, and a lead call to combine |
| Evaluator-optimizer | You have clear criteria and revision helps | A draft, then a check and a revision per round |

## A worked example: prompt chaining
Task: write a product page. Step 1: extract key facts from the spec as bullets. Step 2: draft copy from the bullets. Step 3: check the copy against the bullets and list any claim not supported. Step 4: fix those. Each step is small and checkable, so errors are caught early.

```mermaid Prompt chaining feeds each small checked step into the next
flowchart TD
  S[Spec] --> F[Extract key facts]
  F --> D[Draft copy from facts]
  D --> C[Check claims against facts]
  C --> X[Fix unsupported claims]
```

## A worked example: routing
An incoming message is classified as billing, technical or sales. Each category goes to a prompt (or model) tuned for it. A cheap model does the classification, a stronger one handles the technical cases.

```mermaid Routing sends each message to the prompt or model tuned for its kind
flowchart TD
  M[Incoming message] --> C[Cheap model classifies]
  C -->|Billing| B[Billing prompt]
  C -->|Technical| T[Stronger model]
  C -->|Sales| S[Sales prompt]
```

## Parallelization with a vote
Ask the model three times to label a message. The labels come back bug, bug, billing. The three answers can differ because the model picks its words with some randomness (sampling), so the temperature must be above 0. At temperature 0 you would mostly get the same label three times. The majority is bug. That costs three calls instead of one.

Invented math: if one call is right 80 percent of the time and the three runs make independent mistakes, the majority is right when at least two are right. That is 3 × 0.8 × 0.8 × 0.2 + 0.8³ = 0.384 + 0.512 = 0.896, about 90 percent. The catch is the word independent. If the model misreads a kind of message the same way every time, three votes give the same wrong answer.

The table repeats that math for more votes, with the same 80 percent per call and independent mistakes. Each extra pair of votes buys less than the one before.

| Calls voting | Majority is right |
|---|---|
| 1 | 80.0 percent |
| 3 | 89.6 percent |
| 5 | 94.2 percent |
| 7 | 96.7 percent |

## How evaluator-optimizer stops
The loop needs an exit. A common version is: draft, then a critic checks the draft against written criteria, then the writer revises. It stops when every criterion passes or after three rounds, whichever comes first.

Two failures to watch for. A critic with vague criteria always finds something to improve, so the loop runs to the cap. Or the revisions flip back and forth between two versions. Confirm which one you have by saving every round. If the critic raises a new complaint each round and the draft keeps changing, your criteria are too vague. If round 3 looks almost the same as round 1, the revisions are flipping back and forth. Either way, cut the loop and rewrite the criteria so each one can be answered pass or fail.

```mermaid The evaluator-optimizer loop has an exit, either every criterion passes or three rounds are used up
flowchart TD
  D[Writer drafts] --> C[Critic checks criteria]
  C --> Q{Pass or round 3?}
  Q -->|No| R[Writer revises]
  R --> C
  Q -->|Yes| O[Stop]
  class Q focus
```

## When one prompt beats all of them
Before adding a pattern, run the single plain call on your test set. If it gets 90 of 100 right, the four-step chain above has to beat 90 to justify four times the calls. Often the better fix is a clearer prompt, not more structure.

## Common mistake
Adding patterns without measuring. Each extra call adds cost, time and failure points.

```resources
article | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | Anthropic | Defines and illustrates all five patterns.
repo | Claude Cookbooks: agent patterns | https://github.com/anthropics/claude-cookbooks/tree/main/patterns/agents | Anthropic | Runnable notebooks for each pattern.
course | Agentic AI | https://www.deeplearning.ai/courses/agentic-ai/ | Andrew Ng, DeepLearning.AI | Reflection, tool use, planning and multi-agent, with evals.
```

```quiz
Which pattern fits "different inputs need different handling"? | Routing to specialized handlers ; Prompt chaining in a fixed order ; Evaluator-optimizer feedback loops | 0 | Routing classifies the input and sends it to a specialized handler.
You vote over 5 calls, but the model misreads one kind of message the same way every time. What happens on that kind? | The majority fixes the mistake ; The majority is wrong too, as mistakes repeat ; Extra calls teach the model to improve | 1 | Voting only cancels out mistakes that differ between calls. A mistake the model repeats gets repeated in the majority.
A product page needs facts extracted, copy drafted, then checked against the facts. Which pattern is this? | A router between handlers ; An orchestrator and workers ; A prompt chain of steps | 2 | A fixed sequence where each step feeds the next is a chain.
```

```interview
What are the five workflow patterns? | Prompt chaining, where each step feeds the next with checks between. Routing, which classifies the input and sends it to a specialized prompt or model. Parallelization, which runs independent subtasks at once or votes on the same task. Orchestrator-workers, where a lead splits an unpredictable task, and evaluator-optimizer, where a critic checks a draft until the criteria pass. Each one adds calls, so I add a pattern only when it improves a measured result.
Voting over several calls or one plain call, how do you choose? | Voting only pays when mistakes differ between calls. At 80 percent per call, three independent votes put the majority right about 90 percent of the time, and five votes reach 94.2 percent, so each extra pair buys less. The temperature has to be above 0, otherwise I mostly get the same label three times. If the model misreads one kind of message the same way every time, the vote gives the same wrong answer.
The evaluator-optimizer loop reaches its three-round cap every time. What do you check? | I save every round and compare them. If the critic raises a new complaint each round and the draft keeps changing, my criteria are too vague. If round 3 looks almost the same as round 1, the revisions are flipping back and forth. Either way I cut the loop and rewrite each criterion so it can be answered pass or fail.
```

```story
A newsroom has an assembly line: a reporter drafts, an editor checks facts, a copy editor polishes. Nobody decides the order each time. That newsroom is one of the five patterns, a chain. The others change the shape: a desk that sends each story to the right editor, three reporters checking the same fact, or an editor who hands out pieces as the story grows.
```

# multi-agent | Multi-agent systems | 3 | 15
Several agents help when work is parallel and independent. They hurt when work is tightly coupled.

## When it helps
Research across many sources, audits of many files and independent verification all split cleanly. Each subagent gets its own context window, so the lead agent's context stays small. In Anthropic's multi-agent research system, a lead agent plans and spawns subagents that search in parallel, and the setup (a Claude Opus 4 lead with Claude Sonnet 4 subagents) beat single-agent Claude Opus 4 by 90.2% on Anthropic's own research test, but used about 15 times the tokens of a normal chat (a single agent used about 4 times).

## When it hurts
Coding tasks where pieces depend on each other, because agents make conflicting assumptions. Anything where coordination cost exceeds the work. Remember that token use multiplies with each agent. Rules of thumb: give each subagent a clear objective, output format and boundaries, scale the number of agents to the difficulty, and have the lead synthesize rather than relay.

## A worked example: when it pays off
Question: "Compare five competitors' pricing." Five subagents each research one competitor and return a short structured summary. The lead agent merges them into a table. Time drops from one long run to five short ones in parallel. Token use goes up because each agent reads its own sources.

```mermaid The lead agent sends one slice to each subagent and merges five short summaries into a table
flowchart TD
  Q[Compare five competitors] --> L[Lead agent plans]
  L --> A1[Subagent 1] & A2[Subagent 2] & A3[Subagent 3] & A4[Subagent 4] & A5[Subagent 5]
  A1 & A2 & A3 & A4 & A5 -->|Short summaries| M[Lead merges]
  M --> T[Pricing table]
  class L focus
```

## A case where it hurts
Two agents editing different parts of the same program must agree on the interface between them. If they decide separately, the pieces do not fit. Keep tightly coupled work in one context.

## Coordination patterns
There are three common ways to connect agents.

Orchestrator-worker is the one in the diagram. A lead agent plans, hands each subagent a slice and merges what comes back. Anthropic's research system uses it, and its lead runs the subagents synchronously, which keeps coordination simple but means the lead cannot steer a subagent mid-run and can stall on one slow one.

Handoff passes control instead of splitting work. A triage agent decides who should take over, and the receiving agent continues the conversation. In the OpenAI Agents SDK, a handoff is exposed to the model as a tool, and the default name is `transfer_to_<agent_name>`, so a handoff to "Refund agent" is the tool `transfer_to_refund_agent`. By default the receiving agent sees the whole earlier conversation. An `input_filter` can change what it sees, and the docs say the optional nested-history summary does not redact sensitive data. Only one agent is working at a time, so a handoff buys specialization, not speed.

Shared state means agents do not talk to each other but read and write one store, such as a file area or a database. In Anthropic's system, subagents can write outputs to external storage and pass the lead a lightweight reference instead of the full text. That avoids copying long results through the lead's context. It also needs rules about who may write what, or two agents overwrite each other.

## Failure modes
Each one has a symptom you can find in the traces.

- Repeated work. Anthropic reports vague instructions led subagents to run the exact same searches as one another. Symptom: overlapping queries across subagent traces.
- Lost context. Anthropic notes context past 200,000 tokens gets truncated, so its lead saves the plan to memory first. Symptom: the lead's later steps ignore its own plan.
- Runaway spawning. Early versions spawned 50 subagents for simple queries. Symptom: subagent count that does not track question difficulty. Put a cap on subagents in code, and tell the lead how many each difficulty level deserves.
- Cost multiplication. Each subagent has its own context, so the total is the sum of all of them, as the next section shows.

## One agent plus tools is often enough
Anthropic's agents guide recommends finding the simplest solution possible and adding complexity only when needed. Its multi-agent research post adds that domains where all agents need the same context, or that have many dependencies between agents, are a poor fit. Before you add a second agent, try one agent with better tools or a better prompt. If the subtasks need each other's intermediate results, they belong in one context.

## The token arithmetic
Invented example numbers, recomputed here. One agent researches five competitors alone and uses 100,000 tokens in one long run.

With five subagents, each reads about 60,000 tokens of its own sources, so 300,000 in total. That is more than the 20,000 a lone agent spends per competitor because each subagent starts with no memory of the others, so it repeats setup, searches more widely and reads pages the lone agent would have skipped. The lead adds 20,000 for planning and merging, which makes 320,000. That is 3.2 times the tokens. In return the five readings happen at once, so waiting time drops to roughly one subagent's run.

The table sets the two setups side by side, using the same invented numbers.

| Setup | Total tokens | Waiting time | What the lead reads |
|---|---|---|---|
| One agent, five competitors in turn | 100,000 | One long run | Everything, 100,000 |
| Lead plus five subagents | 320,000 (5 x 60,000 plus 20,000) | About one subagent's run | Five summaries, 1,500 |

The lead does not see the 300,000. It sees five summaries of about 300 tokens each, 1,500 tokens in total.

## What goes wrong: summaries lose detail
The lead can only use what a subagent chose to report. If the lead later needs a number that the subagent read but left out, it is gone. A second symptom is vague task wording. If you tell two subagents "research pricing", both may cover the same competitor while a third is skipped. Confirm it by reading the task text each subagent received, then checking the merged table for duplicates and gaps. Give each one a distinct slice, a fixed output format, and a list of the fields you need.

## Common mistake
Choosing multi-agent because it looks impressive. Use it when the work splits cleanly.

```resources
article | How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | Anthropic | Architecture, prompt lessons, evaluation and token cost.
article | Don't build multi-agents | https://cognition.ai/blog/dont-build-multi-agents | Cognition | The counterargument: shared context and conflicting decisions.
docs | Handoffs | https://openai.github.io/openai-agents-python/handoffs/ | OpenAI | How an SDK exposes a handoff to the model as a tool, and the input filter.
course | AI Agents in LangGraph | https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph/ | DeepLearning.AI and LangChain | Builds one agent in LangGraph with persistence and human review, the base you need before wiring several agents together.
```

```quiz
Which task suits several agents best? | Searching twenty independent sources ; Editing one function in a single file ; A tightly coupled multi-module refactor | 0 | Independent subtasks parallelize with little conflict.
What is a main cost of multi-agent systems? | Each agent needs its own copy of the model weights ; Token use that grows with every agent added ; Subagents cannot use any tools at all | 1 | Each agent carries its own context, so total tokens rise quickly.
Two agents edit different parts of a program that must agree on an interface. What goes wrong? | They always agree because they share one prompt ; The lead agent silently overwrites one of the results ; They assume different things and the pieces clash | 2 | Tightly coupled work belongs in one context.
```

```interview
When do several agents help and when do they hurt? | I would say they help when the work splits into independent pieces, such as research across many sources or an audit of many files, because each subagent gets its own context window and the lead's context stays small. They hurt when pieces depend on each other, because the agents make conflicting assumptions. Two agents editing different parts of one program can decide the interface differently and the pieces do not fit.
One agent or a lead plus five subagents, how do you choose? | I weigh the token cost against the waiting time. In an invented example, one agent researching five competitors uses 100,000 tokens in one long run, while five subagents at 60,000 each plus 20,000 for the lead comes to 320,000, about 3.2 times more, but the five readings happen at once. Anthropic's research system beat a single agent by 90.2 percent on its own test and used about 15 times the tokens of a normal chat, against about 4 times for a single agent. I would pay that only when the split and the time saved are worth it.
The merged table has duplicates and one competitor missing. What do you check? | I read the task text each subagent received. Vague wording like "research pricing" makes two subagents cover the same competitor while a third is skipped. I give each one a distinct slice, a fixed output format and a list of the fields I need. I also remember that the lead only sees what a subagent chose to report, so a number left out is gone.
```

```story
A newspaper researching a big story splits it: one reporter checks the financials, one interviews former employees, one reads court filings. They work at once and an editor combines the findings. Multiple agents help in the same situation: independent pieces of research done in parallel. They do not help when the pieces depend on one another.
```

# long-running-agents | Long-running agents | 3 | 15
Work that outlasts one context window needs structure: a plan, a progress file and clean handoffs.

## The problem
Over hours, context fills, coherence drops and agents may wrap up early. Some models show context anxiety: as the window fills they start wrapping up, even though work remains. Compaction summarizes in place. A reset clears the window and starts a fresh agent with a written handoff. Resets give a clean slate at the cost of writing a good handoff.

## A workable design
An initializer agent expands the spec into a feature list and a setup script. A worker agent takes one feature at a time, commits and updates a progress file. An evaluator agent runs the app and the tests and reports failures with evidence. Tests and the git log are the shared state. Each agent starts by reading the progress file and the latest commits.

This is a blend of two Anthropic write-ups (linked below). The first has the initializer and a coding agent, which is our worker. The second adds the evaluator and uses a planner in place of our initializer.

```mermaid Three agents share the progress file, the git log and the tests, so each one can start cold
flowchart TD
  I[Initializer agent] -->|Expands the spec| F[Feature list and setup script]
  F --> W[Worker agent, one feature]
  W -->|Commit and update| P[(Progress file and git log)]
  P --> E[Evaluator agent]
  E -->|Runs app and tests| R[Failures with evidence]
  R --> W
  class E focus
```

## A worked example: a progress file
progress.md: "Goal: build the invoicing app. Features done: login, customer list. In progress: invoice PDF export. Next: email sending. Tests: 24 passing, 2 failing (export). Notes: use the existing PDF library." A new agent session reads this file and the latest commit messages and can pick up where the last one stopped.

The same progress file as a feature list. Only a passing test moves a feature to done, so the agent's own opinion never counts as finished.

| Feature | Status | Test result |
|---|---|---|
| Login | Done | Passing |
| Customer list | Done | Passing |
| Invoice PDF export | In progress | 2 failing |
| Email sending | Next | Not written yet |

## Evaluator agents
A separate agent runs the app and tests it, then writes what it found. The worker agent fixes those issues. Splitting the roles helps, because a checker can be tuned to be skeptical far more easily than a worker can be made critical of itself. The checker is still a model and tends to be generous at first, so read its reports and tighten its prompt until it fails work you would fail.

## Compaction versus reset in numbers
Invented numbers. The window holds 100,000 tokens and after hours of work 90,000 are used.

Compaction replaces the history with a 5,000-token summary and the same agent carries on. It is quick, but each summary is made from the last one, so small errors and lost details can stack up.

A reset starts a new agent with a 1,000-token handoff plus the files it reads itself. It costs more effort to write the handoff, but the new agent sees the real files, not a retelling.

After compaction the agent starts at 5,000 of 100,000 tokens, so 95,000 are free. After a reset it starts at 1,000 plus whatever files it opens, say 20,000 more, so about 21,000 are used and 79,000 are free. The reset gives up some room to get a clean start from real files.

```mermaid Compaction keeps the same agent working from a summary, while a reset starts a fresh agent that reads the real files
flowchart TD
  subgraph C[Compaction]
    C1[90,000 tokens of history] --> C2[5,000 token summary]
    C2 --> C3[Same agent carries on]
  end
  subgraph R[Reset]
    R1[90,000 tokens of history] --> R2[1,000 token handoff]
    R2 --> R3[New agent reads the real files]
  end
```

## What goes wrong: declaring victory early
The symptom is an agent that announces "done" with five of twenty features working. The cause is that it judges completion by feel. Confirm it by comparing its claim with the feature list and the test results. The fix is to make the list the definition of done. Each feature has a status, and only a passing test may change it to done. The run is finished when the list is complete, not when the agent says so (a budget or time limit can still stop it earlier).

## What a handoff must contain
The example progress file lists goals and state. Good handoffs also hold three more items:

1. The exact next step.
2. What was tried and failed, so the next agent does not repeat it.
3. How to run the tests.

Without the second item, a fresh agent can rebuild the same dead end.

## Common mistake
Letting one context run for hours with no plan and no progress file. Quality drops. Whether you fix it with compaction or a reset depends on the model: some start wrapping up early as the window fills, and for those a reset with a handoff works better. Newer models may cope with compaction alone, so test yours.

```resources
article | Effective harnesses for long-running agents | https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents | Anthropic | Initializer and coding agents with progress artifacts.
article | Harness design for long-running application development | https://www.anthropic.com/engineering/harness-design-long-running-apps | Anthropic | Planner, generator and evaluator over multi-hour runs.
```

```quiz
What is the difference between a reset and compaction? | A reset starts fresh, compaction trims in place ; Reset and compaction are two names for one thing ; Compaction deletes files from the project folder | 0 | A reset avoids lingering context anxiety but needs a good handoff.
What is the shared state between sessions of a long task? | The chat window that the user keeps open ; Files such as notes, tests and git history ; The model's own memory from earlier runs | 1 | Durable artifacts let a fresh agent pick up the work.
An agent marks its own work as done, but half the feature is missing. What helps? | A separate evaluator that tests the app ; A longer prompt that says to be thorough ; A larger context window for the same agent | 0 | A separate checker can be tuned to be skeptical and gives the worker concrete failures to fix. The same agent, a longer prompt or more context does not change who is grading.
```

```interview
How do you keep a long agent run coherent past one context window? | I give it structure: a plan, a progress file and clean handoffs. An initializer expands the spec into a feature list, a worker takes one feature at a time and commits, and an evaluator runs the app and the tests. The shared state is the progress file, the git log and the tests, so each session can start cold. A good handoff also says the exact next step, what was tried and failed, and how to run the tests.
Compaction or a reset, how do you choose? | Compaction replaces the history with a summary and keeps the same agent, which is quick but small errors can stack up. A reset starts a fresh agent from a handoff plus the real files. In an invented example with a 100,000 token window and 90,000 used, compaction leaves 95,000 free, while a reset starts at about 21,000 used and 79,000 free. I would test my model first, because one that shows context anxiety and wraps up early does better with a reset.
An agent announces done with five of twenty features working. What do you check? | I compare its claim with the feature list and the test results. The cause is that it judged completion by feel. The fix is to make the list the definition of done, where only a passing test changes a feature to done and the run ends when the list is complete, not when the agent says so. I also check the handoff, because without what was tried and failed a fresh agent rebuilds the same dead end.
```

```story
Picture engineers working in shifts. Each new engineer arrives knowing nothing about the last shift. They read the handover notes, check the log and carry on. A long agent run works the same way: every new session starts cold, so progress has to live in a progress file, commits and tests.
```

# reliability-principles | 12-factor agents | 2 | 10
Reliable agent software looks like reliable software: you own the prompts, the context and the control flow.

## The ideas
The 12-factor agents guide takes its name from the 12-factor app, a well-known checklist for building web services that are easy to run and change. It argues that good production agents are mostly regular code with model calls at specific points. Here are the ideas this lesson covers, out of the guide's twelve. Own your control flow: your code decides what runs next, not the model. Own your prompts instead of hiding them in a framework. Own your context window and decide what enters it. Treat tool calls as structured output your code executes. Keep state in your own store and make the agent resumable. Make it easy to pause for human approval. Make errors visible in context so the model can recover. Prefer small, focused agents.

## Why it matters
Frameworks accelerate prototypes but can hide the prompt and the loop, which is where the bugs live. The guide's author reports that many of the production teams he talked to ended up writing the core loop themselves once it needed to be reliable. That is one builder's observation, not a survey. Whether you use a framework or not, you should be able to print exactly what the model saw on any call.

## A worked example: owning the context
Before each model call, your code assembles the messages: system prompt, retrieved documents, recent history. You can print them. If a customer reports a strange answer you reproduce the exact input and see why. This visibility is more valuable than any framework convenience.

```mermaid Your own code assembles every model call's input, so you can print exactly what the model saw
flowchart TD
  S[System prompt] --> B[Your code builds the messages]
  D[Retrieved documents] --> B
  H[Recent history] --> B
  R[Trimmed tool results] --> B
  B --> L[Print or log the messages]
  B --> M[Model call]
  class B focus
```

## Small agents
An agent that does one thing with three tools is easier to test, cheaper and more reliable than one that does everything. Chain small agents with plain code between them.

## Assembling the context
Your code builds each call's messages. Invented budget for an 8,000 token window:

1. System prompt: 500 tokens.
2. Retrieved documents: up to 3,000 tokens.
3. Tool results: up to 1,500 tokens, trimmed to the part the model needs.
4. Room for the model's answer: 1,000 tokens.
5. Recent history: whatever remains, 2,000 tokens, newest first.

When history does not fit, your code drops the oldest turns on purpose. A framework might cut something else silently. If you decide it, you can print it.

## Show errors, then cap retries
A tool fails with "file report.txt not found". Put that message in the context and the model can retry with the right name. If your code swallows it and returns "something went wrong", the model guesses.

Also cap retries, say at three, then stop and ask a person. Without a cap, a model can repeat the same failing call until the budget is gone.

The table shows the same crash at step 6 of 9 with and without saved state. Step 4 sends an email, which is invented here to show the double send.

| Steps | First run | Restart with saved state | Restart without saved state |
|---|---|---|---|
| 1 to 3 | Done | Skipped | Run again |
| 4, sends an email | Done | Skipped | Run again, email sent twice |
| 5 | Done | Skipped | Run again |
| 6 | Crash | Run | Run |
| 7 to 9 | Not reached | Run | Run |

```mermaid A failed tool call puts its error in the context, and a retry cap stops the loop and hands over to a person
flowchart TD
  C[Tool call] --> F{Failed?}
  F -->|No| S[Save state]
  F -->|Yes| E[Put the error in context]
  E --> Q{Cap reached?}
  Q -->|No| C
  Q -->|Yes| P[Stop and ask a person]
  class P warn
```

## Resumable state
An agent crashes at step 6 of 9. If you saved its state after each step, restart at step 6, the one that did not finish. If not, it reruns steps 1 to 6, and a step that sent an email sends it twice. Save progress after every step, and make steps that change the world safe to repeat.

## When this is overkill
A single model call with no loop and no tools needs none of this. Print the prompt and move on.

## Common mistake
Not being able to answer "what exactly did the model see?"

```resources
repo | 12-Factor Agents | https://github.com/humanlayer/12-factor-agents | HumanLayer | The twelve principles with examples.
article | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | Anthropic | Recommends starting with direct API use before frameworks.
```

```quiz
An agent crashes at step 6 of 9, and step 4 sent an email. It saved state after every step. What happens on restart? | It reruns steps 1 to 6 and sends the email twice ; It restarts at step 6 and does not resend the email ; It restarts at step 7 and skips the crashed step | 1 | Saved state records that steps 1 to 5 finished, so only step 6 runs. Without saved state, the email would go twice.
A tool returns "file report.txt not found" and the model keeps calling it with the same name. What stops the loop? | Cap retries at a few, then ask a person ; Hide the error so the model stops worrying ; Let it continue until the budget is gone | 0 | A cap ends the loop and hands over to a person. Showing the error helps the model fix the name, but only the cap bounds the retries.
When is a framework risky? | When it happens to be open source ; When it hides the prompt and loop ; When it supports many different models | 1 | Hidden prompts and control flow make failures harder to diagnose.
A bug appears and the framework builds the prompt internally. What is the first step? | Rewrite the app in another framework ; Add more examples to the prompt ; Print the messages sent on that call | 2 | You need to see what the model saw before you can reason about the bug.
```

```interview
What does owning your control flow mean in practice | My code decides what runs next, not the model, so the agent is mostly regular code with model calls at specific points. The payoff is visibility: before each call my code assembles the system prompt, the retrieved documents and the recent history, and I can print exactly what the model saw. When a framework hides the prompt and the loop, that is where the bugs get hard to find.
When is the 12-factor approach overkill | A single model call with no loop and no tools needs none of it, so I print the prompt and move on. The principles pay off when there is a loop, tools, retries or side effects to manage. Frameworks speed up a prototype, so I reach for the discipline when the thing has to be reliable, not before.
Your agent crashes at step 6 of 9 and step 4 sent an email. What happens on restart | If I saved state after each step, it restarts at step 6, the one that did not finish, and the email is not resent. Without saved state it reruns steps 1 to 6 and the email goes twice. That is why I save progress after every step and make steps that change the world safe to repeat.
```

```story
A developer builds a prototype with a heavy framework. It works until a bug appears and they cannot find what prompt the framework actually sent. They rewrite the core loop by hand in 80 lines and the bug is obvious in ten minutes. The guide's author argues reliable agent software is mostly plain code with a few model calls where you can see everything.
```

# frameworks | Agent frameworks: do you need one? | 2 | 12
A framework packages the agent loop, tool plumbing and state. The agent loop is the cycle of calling the model, running any tool it asks for, adding the result and repeating until it gives a final answer. A framework helps with speed and costs you visibility.

## The options
LangGraph models an agent as a graph of steps with persistent state. Pydantic AI builds typed agents around validated outputs. The OpenAI Agents SDK and Claude Agent SDK provide the loop, tools, handoffs and guardrails from each lab. smolagents from Hugging Face is a small library where agents write and run code. CrewAI and AutoGen focus on multiple cooperating agents. LlamaIndex and Haystack lean toward retrieval and document pipelines. Google's Agent Development Kit (ADK) is an open-source framework from Google. OpenAI also offers AgentKit, a visual builder, next to its Agents SDK.

## Do you need one?
You can write the core loop in under 100 lines. A framework is worth it when you need durable state, human approval steps, tracing or many integrations. It is a cost when it hides prompts or makes behavior hard to inspect. A sound path is to write the loop yourself once to learn it, then choose a framework with that understanding.

## A worked example: when a framework earns its place
You need an agent that can pause for human approval, survive a server restart and resume from the same step. Building that yourself is real work: you need storage, a way to skip steps that already ran, and a plan for tool calls that stopped halfway. A framework with checkpoints gives it to you. For a script that calls a model twice, a framework is more weight than help.

## How to evaluate one
Can you see the exact prompts it sends? Can you swap models? How does it handle errors and retries? Who maintains it and how often does it break? Try it on a small real task before committing.

## What a framework does for you
Every agent has the same loop: call the model, check for a tool call, run it, add the result and repeat until done. A framework wraps that loop and adds three things: saved state, retries and tracing.

```mermaid The framework wraps the agent loop and saves a checkpoint after each step
flowchart TD
  A[Call the model] --> B{Tool call?}
  B -->|yes| C[App runs the tool]
  C --> D[Add result to context]
  D --> A
  D -.-> K[(Checkpoint saved)]
  B -->|no| E[Final answer]
  class K focus
```

Saved state is the part beginners miss. Imagine a six-step task that pauses for approval at step 4. The framework writes a checkpoint after each step. If the server restarts, it resumes at step 4 instead of step 1. Doing this by hand means handling storage, repeated steps and half-finished tool calls. A step that was running when the server died is run again.

The six-step task from above, paused for approval at step 4 while the server restarts.

| Moment | With checkpoints | Loop with no saved state |
| --- | --- | --- |
| Steps 1 to 3 finish | A checkpoint is written after each | Results sit in memory |
| Step 4 waits for approval | State is saved at step 4 | Still in memory |
| The server restarts | Finished steps are kept | Memory is gone |
| Work resumes | Starts at step 4 | Starts at step 1 and repeats steps 1 to 3 |

## A second example: the framework gets in the way
You want to change one sentence of the system prompt. Some frameworks add their own instructions around yours and builds the final prompt several layers down. Your edit does nothing visible. To confirm, log the raw request sent to the provider, or use the framework's tracing, and read what the model actually received. If you cannot do either, treat that as a warning sign.

## Trade-offs
Benefits: less code for state, approvals and tracing, and a shared structure for a team. Costs: a new set of ideas to learn, upgrades that can break your code, and abstractions that leak when something goes wrong. Moving off a framework later is work, because its concepts spread through your code.

Real mechanism versus marketing: nothing in a framework makes the model smarter. It organizes the same API calls.

## Try it yourself
1. Write the loop yourself in about 30 lines, with one tool and a step cap.
2. Rebuild the same agent in a framework you are curious about.
3. Compare line counts.
4. Check whether you can print the exact prompt each version sends.
5. Break a tool on purpose and see which version gives the clearer error.

Expect the framework version to be shorter and the hand-written one to be easier to inspect.

## Common mistake
Choosing by stars or a tutorial and never checking what the framework sends. The first time you need to change a prompt or debug a failed tool call, you find you cannot see it. Run the questions in "How to evaluate one" on a small task before you commit.

```resources
repo | LangGraph | https://github.com/langchain-ai/langgraph | LangChain | Graph-based orchestration with state and human-in-the-loop.
repo | Pydantic AI | https://github.com/pydantic/pydantic-ai | Pydantic | Typed agent framework.
repo | OpenAI Agents SDK | https://github.com/openai/openai-agents-python | OpenAI | Lightweight agents, handoffs and guardrails.
repo | Claude Agent SDK for Python | https://github.com/anthropics/claude-agent-sdk-python | Anthropic | The agent loop behind Claude Code as a library.
repo | smolagents | https://github.com/huggingface/smolagents | Hugging Face | Minimal agent library.
docs | Claude Agent SDK overview | https://platform.claude.com/docs/en/agent-sdk/overview | Anthropic | The agent loop, tools and permissions as a library.
docs | Agent Development Kit | https://google.github.io/adk-docs | Google | Google's open-source framework for building and deploying agents.
docs | Haystack | https://docs.haystack.deepset.ai/docs/intro | deepset | Pipelines for retrieval and agent workflows.
docs | LlamaIndex | https://docs.llamaindex.ai/en/stable | LlamaIndex | Data connectors, indexes and agent workflows over your documents.
article | Introducing AgentKit | https://openai.com/index/introducing-agentkit | OpenAI | OpenAI's visual builder and agent platform.
```

```quiz
When is a framework most worth using? | For a quick script of about 20 lines ; When you need approvals and tracing ; When you want to avoid reading the docs | 1 | Those are costly to build and are what frameworks provide.
What is the main risk of a framework? | It makes the model give worse answers ; It cannot call tools you define yourself ; Hidden prompts make debugging harder | 2 | You must be able to see what the model saw.
A teammate says the prompt edit they made has no effect. What do you check first? | The raw request sent to the provider ; The model's temperature setting ; The number of tools registered | 0 | Frameworks can wrap your prompt in their own instructions, so read what the model actually received.
```

```interview
What does a framework actually do for you? | I would explain it as the same loop every agent has: call the model, check for a tool call, run it, add the result and repeat. A framework wraps that loop and adds saved state, retries and tracing. Nothing in it makes the model smarter, it organizes the same API calls. Saved state is the part beginners miss, because the framework writes a checkpoint after each step.
A framework or your own loop, how do you choose? | You can write the core loop in under 100 lines, so I do that once to learn it. A framework earns its place when I need durable state, human approval steps, tracing or many integrations. For a six-step task that pauses for approval at step 4, the framework resumes at step 4 after a restart, while my own loop with no saved state starts at step 1 and repeats steps 1 to 3. For a script that calls a model twice, it is more weight than help.
A teammate says their prompt edit has no effect. What do you check? | Some frameworks add their own instructions around mine and build the final prompt several layers down, so the edit does nothing visible. I log the raw request sent to the provider, or use the framework's tracing, and read what the model actually received. If I can do neither, I treat that as a warning sign. Before committing I also check whether I can see the exact prompts, swap models, and read how it handles errors and retries.
```

```story
A beginner follows a tutorial that uses a framework and builds a working agent in ten minutes. A month later they need to change one prompt and cannot find where it lives, buried in four layers of classes. A different beginner wrote the loop by hand first. They now choose a framework deliberately and know what it hides.
```
