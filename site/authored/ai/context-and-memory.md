# context-engineering | Context engineering | 2 | 15
Most agent failures come from what is in the context, not from how the instructions are worded. Context engineering is choosing that content on purpose.

## What it is
Context is everything the model sees on a call. Six kinds cover most of it: instructions (role, goals, boundaries), knowledge (retrieved documents, schemas), memory (what happened this session, and what persists across sessions), examples (few-shot demonstrations), tools (their names, descriptions and results), and guardrails (rules and format constraints, ideally also enforced outside the model).

```mermaid Six kinds of content are combined into the one context the model reads on each call.
flowchart LR
  I[Instructions] --> C[Context for this call]
  K[Knowledge] --> C
  Me[Memory] --> C
  Ex[Examples] --> C
  T[Tools] --> C
  G[Guardrails] --> C
  C --> M[Model]
  class C focus
```

## The working rules
Treat the window as a budget. Load only what the next step needs. Prefer a short pointer the agent can follow, such as a file path, over pasting the content. Trim old tool output. Trimming has a price: if you edit text that is already in the context, the cached prefix after that point no longer matches and must be recomputed. So trim in batches (for example when you compact), not a little on every step, and keep everything before the edit unchanged. When a long task fills the window, compact it into a summary or restart with a clean context and a written handoff. Order matters: stable instructions first, so cached prefixes stay reusable.

## Try it
List what your agent sees on its tenth step. Mark each item as needed, maybe, or noise. Remove the noise and compare results.

## A worked example: the six kinds
Customer support agent. Instructions: tone, limits. Knowledge: the refund policy retrieved for this question. Memory: the customer said earlier they bought the red model. Examples: two model replies to similar tickets. Tools: look up order, issue refund up to $10. Guardrails: a line saying never reveal other customers' data, plus code that only lets the lookup tool return the current customer's orders. The line asks the model to behave. The code makes it. The question is not "how do I word the instructions", it is "what does this agent need on its desk right now?"

## How the model uses the window
The model keeps no memory between calls. Each step, the whole context is sent again, and the model reads all of it. An agent's memory is only what you choose to resend. Invented numbers: the first step has 2,000 tokens, and each step adds 1,500 tokens of tool output. Step 10 holds 2,000 + 9 × 1,500 = 15,500 tokens. Over 10 steps the model reads 87,500 tokens in total, because each step re-reads everything before it.

```mermaid The context grows by 1,500 tokens a step, while the total the model has read grows much faster (invented numbers from this example)
xychart-beta
  x-axis "step" [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  y-axis "tokens" 0 --> 90000
  line "context at this step" [2000, 3500, 5000, 6500, 8000, 9500, 11000, 12500, 14000, 15500]
  line "total read so far" [2000, 5500, 10500, 17000, 25000, 34500, 45500, 58000, 72000, 87500]
```

```mermaid Each step resends the whole context, so every tool result stays in it and makes the next call bigger.
sequenceDiagram
  participant A as Agent app
  participant M as Model
  participant T as Tool
  A->>M: Whole context, step 1
  M-->>A: Ask to use a tool
  A->>T: Run the tool
  T-->>A: Result
  Note over A,M: The result is added to the context
  A->>M: Whole context, now bigger
```

## A second example: a coding agent
An agent fixing one bug does not need the whole repository. Instructions: the repo's rules file. Knowledge: only the failing file. Memory: the output of the last test run, not all earlier runs. Tools: read a file, edit a file, run the tests. Compare this with the support agent above. The same six kinds apply, but the content is picked for the task. A one-off question to a chat assistant needs none of this. A good single prompt is enough.

The table sets the two agents side by side on four of the six kinds.

| Kind | Support agent | Coding agent |
|---|---|---|
| Instructions | Tone and limits | The repo's rules file |
| Knowledge | The refund policy for this question | Only the failing file |
| Memory | The customer bought the red model | Output of the last test run only |
| Tools | Look up an order, refund up to $10 | Read a file, edit a file, run the tests |

## What goes wrong
The symptom is an agent that ignores a rule you gave early, repeats a step, or picks the wrong tool. The most useful check is to print the exact context at the failing step and read it as the model would. Often the needed item is missing, or it is buried under pages of old output. Fix what you find there before changing the wording of any instruction.

## Common mistake
Pasting the whole file, the whole chat history or every tool result "in case it helps". A sign you did it: the agent follows a stale test output from step 3 or ignores a rule you stated at the top. Print the context at the failing step and delete what the next step does not need.

```resources
article | Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Anthropic | Context as a finite resource, with compaction, notes and subagents.
article | Context engineering | https://simonwillison.net/2025/Jun/27/context-engineering/ | Simon Willison | Why the term replaced prompt engineering.
article | Context Engineering for AI Agents: Lessons from Building Manus | https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus | Manus | Production lessons on KV-cache, file-system memory and keeping errors in context.
article | How Long Contexts Fail | https://www.dbreunig.com/2025/06/22/how-contexts-fail-and-how-to-fix-them.html | Drew Breunig | Names the failure modes: poisoning, distraction, confusion, clash.
article | The New Software Lifecycle | https://addyosmani.com/blog/new-sdlc-vibe-coding/ | Addy Osmani | Osmani, co-author of a Google whitepaper, picks out its main ideas, including the six types of context and static versus dynamic context.
```

```quiz
An agent's tenth step carries a 40k-token tool result that no longer matters. Best move? | Keep it in case a later step needs it ; Summarize it or drop it, ideally when you compact ; Tell the model in the instructions to ignore it | 1 | Old tool output distracts the model and costs tokens, so trim it. Do it in a batch, because editing earlier text breaks the cached prefix after that point.
Why put stable instructions at the start of the prompt? | Models obey the first lines more strictly ; It lets the model skip them to save time ; A fixed prefix can be cached and reused | 2 | Providers cache matching prefixes, so a stable start is cheaper and faster.
Your agent re-sends its whole context on every step. Step 1 is 2,000 tokens and each step adds 1,500. About how many tokens does the model read in step 10? | About 15,500 tokens ; About 1,500 tokens ; About 87,500 tokens | 0 | Step 10 holds 2,000 + 9 x 1,500 = 15,500. The 87,500 figure is the total across all 10 steps, not one step.
```

```interview
What are the six kinds of content that make up an agent's context? | I count instructions, knowledge, memory, examples, tools and guardrails. Instructions cover role, goals and boundaries. Knowledge is retrieved documents and schemas, and memory is what happened this session plus what persists. Examples are few-shot demonstrations, tools are their names, descriptions and results, and guardrails are rules and format constraints that I also enforce outside the model. Keeping the six apart makes it easier to notice which one is missing on a bad step.
Should I trim old tool output a little on every step, or compact in one batch? | I compact in batches, not a little on every step. Trimming has a price: if I edit text that is already in the context, the cached prefix after that point no longer matches and has to be recomputed. Editing once at a compaction point keeps most of the prefix reusable. I also keep the stable instructions first, so the cached start stays the same.
My agent ignores a rule I gave it at the top. What do I check? | I would print the exact context at the failing step and read it as the model would. Often the needed item is missing, or it is buried under pages of old tool output. I fix what I find there before I change the wording of any instruction. A stale test output from an early step is a classic clue.
```

```story
A new employee on their first day is handed a pile of 400 documents and told "answer customer questions". Another is handed a one-page guide and a link to exactly the three documents that matter for today's question. The second will do better, though both are equally smart. Context engineering is preparing that second desk.
```

# context-failure-modes | How context fails | 2 | 12
The context is everything the model is reading right now: your prompt, the chat history and any tool results. Long contexts do not just fill up. They go wrong in specific, nameable ways. Several of these show up mostly in agents, programs that run a model in a loop with tools, which the next chapters cover.

## The failure modes
Poisoning: a wrong fact or hallucination enters the context and later steps treat it as true. Distraction: so much accumulated history that the model repeats past actions instead of reasoning anew. Confusion: irrelevant tools or documents make the model pick the wrong one. Clash: the context contains contradictory information, such as an old and a new version of a spec. Rot: accuracy drops as inputs get longer, even on simple tasks (the causes are not fully understood).

## What to do about each
Poisoning: validate facts before saving to memory and let the agent start fresh when a run goes wrong. Distraction: summarize or drop old turns. Confusion: expose only the tools needed for the step. Clash: keep one source of truth and remove stale versions. Rot: retrieve only what the step needs instead of pasting everything.

The table puts each failure next to its symptom and its fix.

| Failure | Symptom | Fix |
|---|---|---|
| Poisoning | A wrong fact is treated as true by later steps | Validate before saving to memory, start fresh after a bad run |
| Distraction | The model repeats past actions instead of reasoning anew | Summarize or drop old turns |
| Confusion | The wrong tool or document gets picked | Expose only the tools the step needs |
| Clash | Contradictory information, such as an old and a new spec | Keep one source of truth |
| Rot | Accuracy drops as inputs get longer | Retrieve only what the step needs |

## Measure it
Test with your real prompts at different lengths: add unrelated pages of text (about 5,000 tokens each) and watch the accuracy. If answers get worse as you add context, you have found the limit for that task. Research on long inputs (Lost in the Middle, linked below) found that models often use facts at the start and end better than facts in the middle, so put key instructions and key facts there, and check with your own prompts.

## A worked example: clash
Your context holds the old spec ("orders ship in 5 days") and a newer message ("orders now ship in 3 days"). The model sees both and sometimes uses the old one. Fix: remove the outdated item or write one clear sentence, "Ignore the earlier shipping time. Use 3 days."

## Telling the failures apart
Work through a short test to find which failure you have.
1. If the wrong fact appears in the output, search the context for where it first appeared. If it came from an earlier step, that is poisoning.
2. If the context holds two versions of the same thing, that is clash.
3. If neither, run the step again with a minimal, clean context. If it now succeeds, the cause is clutter: distraction, confusion or rot.
4. If it still fails with a clean context, the problem is the task or the model, not the context.
Clutter calls for trimming. Poisoning and clash call for removing the bad item. Diagnose before you trim anything.

```mermaid Look for a poisoned fact and a clash first, rerun with a clean context after, and each outcome has its own fix.
flowchart TD
  F[Failing step] --> W{Wrong fact from an earlier step?}
  W -->|Yes| Po[Poisoning]
  W -->|No| T{Two versions of the same thing?}
  T -->|Yes| Cs[Clash]
  T -->|No| R[Rerun with a clean context]
  R --> S{Now succeeds?}
  S -->|Yes| Cl[Clutter: distraction, confusion or rot]
  S -->|No| O[Problem is the task or the model]
  class Po bad
  class Cs bad
```

## A second example: confusion from too many tools
An agent has 40 tools. A user asks for last month's sales total, and the agent calls "get_customer" because its description mentions sales. Many descriptions overlap, so the model cannot tell them apart. The fix is to expose only the five tools the step needs and rewrite each description so it says clearly what it does and when not to use it. Symptom to watch for: the right tool exists, but the wrong one gets called.

## Trimming has a cost
Removing old turns can remove something that still matters. Suppose the user said early on, "never use PDFs". After trimming, the agent produces a PDF. The symptom is a broken earlier constraint. Keep standing rules in a separate stable block that is never trimmed (in a chat app, that is the system prompt), and trim only the history around it.

## Common mistake
Blaming the model for forgetting when the real problem is clutter in the window.

```resources
article | How Long Contexts Fail | https://www.dbreunig.com/2025/06/22/how-contexts-fail-and-how-to-fix-them.html | Drew Breunig | Names and explains poisoning, distraction, confusion and clash, with examples from Gemini playing Pokemon.
article | Context Rot | https://research.trychroma.com/context-rot | Chroma | Measures degradation as input length grows.
paper | Lost in the Middle | https://arxiv.org/abs/2307.03172 | Liu et al. | Models use information at the start and end better than the middle.
```

```quiz
An old and a new version of a spec are both in the context. Which failure is this? | Rot, from an overly long input ; Clash, from conflicting sources ; Poisoning, from one bad early note | 1 | Two versions of the same fact are in the window, so it is clash. Rot is about length, and poisoning needs a wrong fact, not two competing ones.
Where do models often use information best in a long prompt? | In the exact middle of it ; Spread evenly through all of it ; At the start and the end | 2 | Research found accuracy often dips for facts in the middle of a long context.
An agent's summary says the API key is invalid, though it never was. Every later step tries to fix the key. Which failure is this? | Poisoning ; Confusion ; Distraction | 0 | A wrong fact entered the context and later steps treated it as true. Confusion is a wrong tool or document, and distraction is repeating past actions.
```

```interview
What is context rot and why does a longer input make answers worse? | Rot means accuracy drops as inputs get longer, even on simple tasks. The model is reading more text, so the sentences it needs compete with everything around them, and facts in the middle are the easiest to miss. The cause is not fully understood, which is why I measure it on my own prompts rather than assume a number. Adding unrelated pages of text, about 5,000 tokens each, and watching accuracy is a simple way to find the limit for one task.
An old and a new version of a spec are both in the context. Do I delete the old item or add a line telling the model to ignore it? | Either can work, and I pick by how much I control the source. If the old item is safe to remove, I remove it, because one source of truth is the cleanest fix. If something else still depends on it, I write one clear sentence, such as "Ignore the earlier shipping time. Use 3 days." What I avoid is leaving both versions and hoping the model prefers the newer one.
The right tool exists but the agent keeps calling the wrong one. What do I check? | I would look at how many tools are exposed and how their descriptions read. In the lesson's example the agent has 40 tools, the request is last month's sales total, and it calls get_customer because that description mentions sales. Many descriptions overlap, so the model cannot tell them apart. I would expose only the five tools the step needs and rewrite each description to say plainly what it does and when not to use it.
```

```story
A coding agent misreads one error message in step 3 and writes a wrong note: "the database is down". For the next 40 steps it builds on that note and never questions it. This is context poisoning: one wrong item in the notes drags everything after it off course.
```

# compaction-and-isolation | Compaction, isolation and long context | 2 | 12
When a task outgrows the window you have three tools: shrink what is there, split the work across contexts, or use a bigger window carefully.

## Compaction
Summarize the older part of the conversation into a short note and continue from there. Keep decisions, open questions, file paths and failures. Drop raw tool output. In its fullest form this is a reset: you start a fresh context that holds only the written note, a handoff. That clears out accumulated clutter and confusion, but anything left out of the note is gone, so write important facts to a file as well.

```mermaid Compaction swaps a long history for a short note, and the next context starts from that note alone.
flowchart TD
  L[Long conversation] --> N[Short note: goal, done, tried, next]
  N --> F[Note also saved to a file]
  N --> C[Fresh context starts with the note]
  class N focus
```

## Isolation
Give each subtask its own context. A subagent that reads fifty files returns a short summary of about ten lines, keeping the main context small. Sharing context across several agents is harder: pass explicit summaries and file references rather than full transcripts.

```mermaid The subagent reads many files in its own context and hands back only a short summary.
sequenceDiagram
  participant M as Main agent
  participant S as Subagent
  participant F as Files
  M->>S: Find every place the config is read
  S->>F: Read fifty files
  F-->>S: File contents
  S-->>M: Ten lines of file names
  Note over M,S: Only the summary enters the main context
```

## Long context
Windows of hundreds of thousands of tokens exist, but longer inputs cost more, slow responses and can degrade accuracy. Use them for tasks that truly need many documents at once. Prompt caching reuses the already-processed start of a prompt (the prefix), so a long input that repeats costs less. Retrieval is usually better than pasting everything.

The table compares the three tools.

| Tool | What it does | Main risk | Good fit |
|---|---|---|---|
| Compaction | Swaps the older conversation for a short note | Losing a detail you later need | One long task that keeps running |
| Isolation | Gives each subtask its own context | Two subagents making conflicting choices | Reading many files, then reporting briefly |
| Long context | Puts many documents in a big window | Higher cost, slower replies, lower accuracy | Finding contradictions between any two clauses |

## A worked example: a handoff note
After two hours the agent writes: "Goal: fix login bug. Done: found cause in auth.js line 42 (token expiry). Tried: extending expiry (broke tests). Next: add refresh logic. Files: auth.js, auth.test.js. Do not touch: billing." The next context starts with only this note. It is about 60 tokens instead of 80,000.

## Isolation in practice
Ask a subagent to "find every place the config is read and report file names". It reads fifty files and returns ten lines. Your main context stays tidy. For work that depends on shared decisions, isolation is harder, so keep tasks that must agree in one context.

## Writing a good compaction, step by step
Compaction works best as a routine, not an emergency.

```mermaid Compaction is a routine with a check at the end: if the new context disagrees with your plan, the note is missing something.
flowchart TD
  A[Stop at a clean point] --> B[Write the note]
  B --> C[Save it to a file]
  C --> D[Start a new context with only the note]
  D --> E[Ask what it will do next]
  E --> F{Matches your plan?}
  F -->|Yes| G[Carry on]
  F -->|No| B
  class G good
  class F warn
```
1. Stop at a clean point, such as after a test run, not in the middle of an edit.
2. Write down the goal, what is done, what was tried and failed, what is next, and the key files.
3. Save the note to a file as well as the context.
4. Start the new context with only that note.
5. Ask the new context what it will do next and compare it with your plan. If they differ, the note is missing something.

## A second example: contract question, paste or retrieve
You need an answer from a very long contract. Pasting it all costs more, slows the reply and can hurt accuracy. Retrieving the three relevant sections is cheaper and usually better. But if the task is to find contradictions between any two clauses, you cannot know in advance which parts matter. Here a long context is the right tool, and prompt caching helps if you ask many questions about the same text.

## What goes wrong
After a poor compaction, an agent redoes finished work because the note lacked a "done" list, or retries an approach that already failed because the note lacked a "tried" list. To confirm, ask the fresh context what has been decided and compare it with your log. With isolation, the failure is conflicting choices: two subagents invent different names for the same function, and the merge breaks. Keep one context in charge of shared decisions.

## Common mistake
Compacting in the middle of an edit. The note says "fixing auth.js" but not which lines are half changed, so the new context re-reads and overwrites the work. Compact at a clean point, after a test run.

```resources
article | Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Anthropic | Compaction, note-taking and subagents.
docs | Prompt caching | https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching | Anthropic | Reusing a long unchanged prefix cheaply.
article | Context Engineering for AI Agents: Lessons from Building Manus | https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus | Manus | File-system memory and cache-friendly prompts.
```

```quiz
What should a compaction note keep? | The full conversation so far, shortened by deleting every second message ; Decisions, open questions, file paths and failed attempts ; Only the first message and the last reply | 1 | Keep what the next step needs and drop the bulk.
Two subagents each build half of a feature and the merge breaks because they named the same function differently. What went wrong? | The main context grew too large for the model to follow ; Their summaries were too short to carry the details across ; They each had their own context and nobody held the shared decisions | 2 | Isolation keeps contexts small but cannot make separate contexts agree, so shared decisions need one owner.
An agent runs for two hours and starts repeating itself. What helps most? | Start a fresh context with a short written handoff note ; Raising the temperature to break the loop ; Pasting the whole transcript back in again | 0 | A fresh context with a good summary clears accumulated clutter.
```

```interview
What is compaction and what does the note have to keep? | Compaction replaces the older part of the conversation with a short note and the work continues from there. The note keeps decisions, open questions, file paths and failures, and drops raw tool output. In its fullest form it becomes a reset: a fresh context holding only the note, which clears accumulated clutter. Anything left out of the note is gone, so I also write important facts to a file. In the lesson's handoff, a note of about 60 tokens stands in for 80,000.
One task keeps running for hours, and another is to read fifty files and report. Do I compact, isolate, or use a long window? | I would compact the long running task, because compaction fits one job that keeps going. For reading fifty files and reporting briefly I would isolate: a subagent reads in its own context and returns about ten lines, so my main context stays small. For finding contradictions between any two clauses of a contract I would use the long window, since I cannot know in advance which parts matter. In every case I ask whether I could retrieve instead, because retrieval is usually cheaper.
After a compaction the agent redoes work it already finished. What do I check? | I would check the note first, because a missing done list is the usual cause. If it lacked a tried list, the agent may also retry an approach that already failed. To confirm, I ask the fresh context what has been decided and compare it with my own log. Then I compact at a clean point, such as after a test run, and save the note to a file as well as the context.
```

```story
A detective on a long case keeps a short notebook: suspects, evidence found, dead ends. They do not re-read every interview transcript each morning. Compaction is the AI version: summarize what has happened into a short note, drop the transcripts, and continue.
```

# agent-memory | Memory and state | 2 | 12
The model remembers nothing between calls. Memory is whatever your system stores and puts back in the window.

## Kinds of memory
Working memory is the current context window, the one place the model can actually see. The other kinds are stored outside it and only matter once they are put back in. Session memory is a log or summary of what happened so far. Long-term memory is facts and preferences stored outside the window, usually as files, a database or a vector index, and retrieved when relevant. Procedural memory is instructions and skills that tell the agent how to do things.

## Practical design
Start with plain files: a progress notes file, a decisions log and a project file of standing instructions that is loaded at the start of every session (for example CLAUDE.md or AGENTS.md). They are plain text, so you can read them, edit them and compare versions in git. Add retrieval only when the notes outgrow the window. The hard problems are choosing what to write down, avoiding stale or wrong facts, and forgetting on purpose. Anything the agent writes to memory can be wrong, so treat it as a hypothesis to verify.

## A worked example: a notes file
After each session the agent appends to notes.md: "3 May: User prefers metric units. 3 May: Project uses PostgreSQL 15. 3 May: Decision, use a queue for emails." At the next session it reads the file first. Plain text, readable by you, editable by you. Later, if the file grows, add search over it.

## How a note gets back into the window
The model does not read your notes file by itself. At the start of each session your harness reads the file and pastes it into the prompt, so the text is in the window again.

That has a price. Invented numbers: the file is 2,000 tokens and grows by 200 tokens a session. Every call carries it. After 40 sessions it is 10,000 tokens on every call, even when most lines are irrelevant. That is the point where search over the notes starts to pay for itself.

```mermaid A notes file that grows by 200 tokens a session adds 10,000 tokens to every call after 40 sessions, with invented numbers
xychart-beta
  x-axis "sessions so far" [0, 10, 20, 30, 40]
  y-axis "notes tokens on every call" 0 --> 10000
  bar [2000, 4000, 6000, 8000, 10000]
```

```mermaid Memory is just a file the harness pastes back into the prompt at the start of each session
flowchart TD
  S1[Session ends] -->|Agent appends| N[(notes.md)]
  N -->|Harness reads at start| H[Harness]
  H -->|Pasted into prompt| W[Context window]
  W --> M[Model call]
  class N focus
```

## What goes wrong: stale memory
A note says "The project uses PostgreSQL 15." The team has since moved to 16. The agent reads the note, trusts it, and writes code for the old version. The symptom is an agent acting confidently on a fact that was once true. Confirm it by looking at what the harness actually put in the prompt for that call, and find the line that holds the old fact. Check the date on that note. Fix it by dating every entry and having the agent check anything it can look up, such as a version, before acting on it.

## When memory is the wrong tool
Do not copy into notes what the agent can read from the source. A list of files in the repo goes out of date on the next commit, while the repo itself is the current source of truth for what exists. Use memory for what cannot be recovered: what the user prefers, which approach was chosen and why, and which attempts already failed.

## Common mistake
Setting up a vector database and an extraction pipeline on day one, then finding the agent only needed a 30-line notes file.

```resources
repo | mem0 | https://github.com/mem0ai/mem0 | Mem0 | A memory layer for agents with extraction and retrieval.
repo | Letta | https://github.com/letta-ai/letta | Letta | Stateful agents with self-managed memory, from the MemGPT line of work.
article | Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Anthropic | Structured note-taking and just-in-time retrieval.
```

```quiz
Where should an agent's notes start out? | In plain files it can read and you edit ; In a vector database the agent maintains ; In the model's weights through fine-tuning | 0 | Files are simple and inspectable. Add retrieval only when you need it.
Why treat remembered facts as hypotheses? | They always cost too much to store ; They can be wrong or out of date ; Models tend to ignore saved notes | 1 | Memory written by a model can contain errors or go out of date, so check what you can look up.
An agent's notes say the API limit is 100 requests a minute, but the provider changed it last week. What should the agent do before relying on the note? | Trust it, since it was saved on purpose ; Check the provider's current docs, since the limit can be looked up ; Delete the whole notes file and start over | 1 | A fact that can be looked up should be checked, because saved notes go out of date.
```

```interview
What kinds of memory does an agent have? | I would start with working memory: it is the context window, the one place the model can actually see. The rest is stored outside it: session memory is a log or summary of what happened so far, and long-term memory is facts and preferences kept in files, a database or a vector index. Procedural memory is the instructions and skills that tell the agent how to do things. The model keeps nothing between calls, so memory only counts once the harness puts it back in the window.
Should a fact go into a notes file, or should the agent look it up? | I put it in notes only if it cannot be recovered from the source. What the user prefers, which approach was chosen and why, and which attempts already failed are worth saving. A list of files in the repo goes out of date on the next commit, while the repo itself stays current. On day one I use a 30-line notes file, not a vector database and an extraction pipeline.
My agent writes code for PostgreSQL 15 after the team moved to 16. What do I check? | I would look at what the harness actually put in the prompt for that call and find the line holding the old version. Then I check the date on that note, because the note was once true. The fix is to date every entry and have the agent check anything it can look up, such as a version, before acting on it. I also treat anything the agent wrote to memory as a hypothesis to verify.
```

```story
Picture a barista with no memory at all, who keeps a card per regular behind the counter. When you walk in, they pull your card and read "flat white, oat milk". Agent memory is the same two steps: decide what is worth writing on the card, and pull the card back when you arrive.
```

# persisting-conversations | Saving and resuming agent conversations | 2 | 10
An agent's state is its message list. Save it and you can resume, audit and re-read exactly what happened.

## What to store
The full ordered list of messages, including tool calls and tool results, plus metadata: user id, model and prompt version, timestamps and token counts. Store one row per message or one document per conversation. Include a version of your message format so old conversations still load after you change it.

## Practical rules
Keep each conversation private to its owner. Redact secrets and personal data you do not need. Add a retention limit. Be able to delete one user's conversations on request, which is why every record carries a user id. Copies such as backups and summaries may hold the same data. Treat stored history as untrusted: it may contain injected text from earlier tool results.

## A worked example: what a saved record looks like
conversation_id, user_id, created_at, model "sonnet-5-5", prompt_version "v14", messages: [ {role: user, text: ...}, {role: assistant, tool_call: search(...)}, {role: tool, result: ...}, ... ]. When the user returns, load the list, add the new message and send. If it is too long, summarize the oldest part and keep the last few turns.

Here is the same record laid out as JSON, with invented values. Each tool call and its result share an id, which is what lets a trim or a crash check keep them paired.

```json
{
  "conversation_id": "c_1042",
  "user_id": "u_77",
  "created_at": "2026-03-02T09:14:00Z",
  "model": "sonnet-5-5",
  "prompt_version": "v14",
  "format_version": 2,
  "messages": [
    {"role": "user", "text": "Where is my last order?"},
    {"role": "assistant", "tool_call": {"id": "t1", "name": "search_orders", "args": {"customer_email": "ana@example.com"}}},
    {"role": "tool", "tool_call_id": "t1", "result": "Order 8123, shipped Tuesday, $42"},
    {"role": "assistant", "text": "Order 8123 shipped on Tuesday."}
  ]
}
```

## Resuming, step by step
1. Load the saved messages by conversation id.
2. Check the owner is the current user.
3. Check the format version and convert old records if needed.
4. Append the new user message and save it right away.
5. Count tokens. If over budget, trim or summarize.
6. Send, then save each reply and tool result as it arrives, not once at the end.

Saving as you go matters. If the process dies midway, you lose one step, not the whole conversation.

## What goes wrong: a crash between call and result
The assistant's tool call was saved, then the server crashed before the tool result was written. On resume, the history has a call with no result. Anthropic's and OpenAI's APIs both reject a tool call that has no matching result, and a result that points at a call that is not in the history, so the symptom is an error that only affects conversations that were interrupted. Confirm it by scanning saved conversations for tool calls without a matching result. The tool may have run even though its result was lost. For a harmless read, such as a search, retry or drop the call. For a tool that changes something, such as a refund or an email, add a result like "unknown: this call may or may not have completed, check before retrying", or give the call an idempotency key (a unique id the tool uses to ignore a repeat) so a retry is safe.

```mermaid A crash between saving the call and saving the result leaves a call with no result
sequenceDiagram
  participant S as Server
  participant H as Saved history
  participant T as Tool
  S->>H: Save the assistant tool call
  S->>T: Run the tool
  Note over S,T: Server crashes here
  Note over H: Call is saved, result is not
  S->>H: Later, resume and load history
  Note over S,H: Provider rejects a call with no result
```

## Trimming without losing the goal
Suppose a conversation has 40 messages and is too long. Keep the first message, since it holds the original goal. Replace messages 2 to 33 with one summary message. Keep the last 7 messages as they are (count messages, not exchanges). That is 1 + 1 + 7 = 9 messages instead of 40. Check that a tool call and its result are kept or dropped together, never split. If message 34 is a tool result whose call is message 33, move the cut back one so both are kept, giving 1 + 1 + 8 = 10 messages.

Do the trimming on a copy. Send the 9-message version to the model, but keep all 40 messages in storage and store the summary as an extra record. Then you can still audit what happened, and you can re-summarize differently later.

```mermaid Trimming keeps the first message, one summary and the last messages, which is 9 messages instead of 40
flowchart TD
  A[40 messages] --> B[Message 1, the goal]
  A --> C[Messages 2 to 33, one summary]
  A --> D[Last 7 messages, unchanged]
  B & C & D --> E[9 messages sent]
  class E good
```

## Common mistake
Trimming messages by cutting in the middle of a tool call, leaving a result with no matching call.

```resources
article | Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Anthropic | Trimming and summarizing long histories.
docs | LangGraph persistence | https://docs.langchain.com/oss/python/langgraph/persistence | LangChain | Checkpointing agent state as a built-in feature.
repo | 12-Factor Agents | https://github.com/humanlayer/12-factor-agents | HumanLayer | Own your state and make agents resumable.
```

```quiz
What is the state of a simple agent? | Its list of messages so far ; Its model weights, saved to disk ; Its API key and account login | 0 | The messages are the whole state, so storing them is enough to resume.
After a crash you load a history whose last message is a tool call with no result. What do you do before sending? | Send it as it is, since the model will notice ; Drop the call or add a result saying it did not finish ; Delete the whole conversation and start over | 1 | The API rejects a call without a result, so repair it first. Dropping it or adding a placeholder keeps the rest of the history.
A user asks you to delete their data. What does this imply for saved conversations? | Nothing, because chats are anonymous once the model has read them ; Delete only the user's account row, since chats are separate ; Find their chats by user id and erase them | 2 | Stored history is personal data, so keep it private, deletable and short-lived.
```

```interview
What is an agent's state, and what do I store? | For a simple agent the state is its ordered list of messages, including tool calls and tool results. Storing that list is enough to resume, audit and re-read exactly what happened. Alongside it I store metadata: user id, model and prompt version, timestamps and token counts. I also include a version of my message format, so old conversations still load after I change it.
A conversation is over the token budget. Do I send it all, or summarize the oldest part? | I summarize the oldest part and keep the last few turns. In the lesson's example, 40 messages become 9: the first message, which holds the goal, one summary replacing messages 2 to 33, and the last 7 unchanged. I check that a tool call and its result stay together, and if the cut would split them I move it back one. I do this on a copy, keep all 40 in storage and store the summary as an extra record, so I can still audit the run.
After a crash the saved history ends with a tool call that has no result. What do I check? | I would not send it as it is, because both APIs reject a call with no matching result and a result with no matching call. I scan saved conversations for that pattern, since the error will only affect interrupted ones. For a harmless read such as a search, I retry or drop the call. For a tool that changes something, such as a refund or an email, I add a result saying the call may or may not have completed, or give it an idempotency key so a retry is safe.
```

```story
A user starts a research task on Monday, closes the tab, and returns Wednesday. If the app saved the conversation, the agent picks up from the saved messages, with older ones summarized if the history was long. If not, the user starts over. Saving the message list is the simplest way to give an agent continuity.
```
