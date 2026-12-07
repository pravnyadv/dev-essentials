# agentic-coding-workflow | The agentic coding workflow | 1 | 15
Explore, plan, implement, verify. The step people skip is verify, and it is the one that decides whether you can trust the result.

## What it is
A coding agent reads your code, edits files and runs commands in a loop. The reliable way to use one has four phases. Explore: let it read the relevant code and answer questions before changing anything. Plan: have it write the approach and review it yourself. Implement: let it work in small steps. Verify: run tests, linters and the app itself, and give the agent those same checks so it can fix its own failures.

```mermaid The four phases run in order, and a failed check sends the agent back to implement
flowchart TD
  E[Explore] --> P[Plan]
  P --> I[Implement]
  I --> V{Checks pass?}
  V -->|yes| D[Done]
  V -->|no| I
  class V focus
  class D good
```

## Why verification matters
Google's whitepaper on the new software lifecycle, summarized by Addy Osmani, puts the difference between vibe coding and engineering in one place: how output is verified. Tests check the deterministic parts, where the same input always gives the same output. Evals check the parts that are not. If the agent can run the check, it iterates to green on its own. If only you can run it, you are the bottleneck and the agent stops at "looks right".

## Habits that pay off
Start each task from a clean branch or worktree. Keep tasks small enough to review as one diff. Ask the agent to write a failing test first for bugs. Correct it early, because a wrong direction compounds. Clear context between unrelated tasks.

## A worked example: a bug fix
Explore: "Read the code around the checkout total and explain how the total is computed." Plan: "Propose a fix for rounding errors. Do not change code yet." Implement: "Write a failing test showing the rounding error, then fix it." Verify: run the full test suite and read the diff (the list of lines the agent changed). Four short steps, each reviewable, beat one huge prompt.

## Keeping the agent honest
Ask for the diff, not a summary. Ask "what did you not verify?" Treat it like a very fast junior colleague: confident, tireless, sometimes wrong.

## How the loop works
A coding agent repeats a cycle. It reads the situation, picks an action such as opening a file or running a command, sees the result, and decides the next step. This continues until it thinks it is done or you stop it. Each result is added to its context window, so the agent can react to real output instead of guessing.

```mermaid The agent acts, reads the real result, and loops until done, so checks steer every step
flowchart TD
  T[Task] --> A[Pick an action]
  A --> R[Run it, see the result]
  R --> X[Result joins its context]
  X --> Q{Done?}
  Q -->|no| A
  Q -->|yes| S[Report]
  class R focus
```

Here is a short trace with invented details. You ask it to fix a failing test.
1. It runs the tests and sees one failure in a price function.
2. It opens that function and the test.
3. It edits one line, then runs the tests again.
4. A different test now fails, so it opens that one and adjusts.
5. All tests pass and it reports.

The checks in step 1 and step 3 are what steer it. Without them it would often stop at step 2 with a guess.

## A second example: when the plan is not needed
Not every task needs four phases. Renaming a variable in one file, or fixing a typo in a message, takes a single instruction and a glance at the diff. Writing a plan for it costs more than doing it. Use the full routine when the change touches several files, when you do not understand the code, or when a mistake would be costly.

## What goes wrong
The typical failure is the agent saying "fixed" when it is not. You will see passing output from a test it rewrote to be easier, or a change that solves the example but breaks a nearby case. To confirm, read the diff and check whether any test file changed. Then run the tests yourself. A second failure is drift: after many steps the agent forgets an early rule. Starting a fresh session with a short summary usually helps.

## Try it yourself
Pick a small project with tests, or write a tiny function with two tests.
1. Introduce a bug on purpose.
2. Ask the agent to explain the code, not change it.
3. Ask for a plan, and approve it.
4. Let it fix the bug, then read the diff.

Expect the diff to be short. If it touched test files, ask why.

## Common mistakes
Starting with implementation. Letting the diff grow to hundreds of lines before looking. Skipping tests because the code "looks right".

## Asking for more
Felix Rieseberg, who works on Claude, describes four ways to ask models for more. Speed is the same work in less time. Altitude is asking for the outcome instead of the task, such as "keep our app crash-free" instead of "fix this crash". Depth is pushing the model to use the tools and rigor an expert would, for example real statistics instead of a summary table. Range is drawing on several fields instead of the one the task sits in.

A worked example of altitude. Level 1: "Write a summary of last month's sales." Level 2: "Tell me what changed last month, why, and what we should do about it." Level 3: "Design a better way for leadership to catch problems early than a monthly report, and show from our history that it would have caught last spring's dip sooner." Each level gives the model more of the goal and less of the steps.

The three levels side by side, with the check each one needs.

| Level | Prompt | What you hand over | What you must check |
| --- | --- | --- | --- |
| 1 | Write a summary of last month's sales | The task | The numbers match the sales data |
| 2 | Tell me what changed last month, why, and what we should do | Part of the goal | The reasons are supported by the data |
| 3 | Design a better way to catch problems early, and show it would have caught last spring's dip sooner | The goal | The claim holds against the history you supplied |

The cost of ambition is verification. A bigger goal needs data to work from and checks that run, because a high-level goal without checks is how errors get big. Vague goals like "make my business grow" do not work yet, as Rieseberg notes. Altitude also works less well for creative work, so use it when you are after a concrete outcome. "Find the three biggest reasons customers cancel, using these exports" works.

```resources
article | Claude Code: Best practices for agentic coding | https://www.anthropic.com/engineering/claude-code-best-practices | Anthropic | The canonical workflow guide: explore, plan, code, commit.
article | Industrial Agentic Engineering | https://research.google/pubs/industrial-agentic-engineering/ | Google Research | Specification, harness, trajectory, verification and meta-debugging.
article | The New Software Lifecycle | https://addyosmani.com/blog/new-sdlc-vibe-coding/ | Addy Osmani | Summary of Google's whitepaper "The New SDLC With Vibe Coding": why verification separates vibe coding from agentic engineering.
course | Claude Code: A Highly Agentic Coding Assistant | https://www.deeplearning.ai/short-courses/claude-code-a-highly-agentic-coding-assistant/ | DeepLearning.AI and Anthropic | Short free course on exploring, testing and refactoring with an agent.
docs | Claude Code overview | https://code.claude.com/docs/en/overview | Anthropic | Install, commands and how the tool is organized.
course | Claude Code in Action | https://anthropic.skilljar.com/claude-code-in-action | Anthropic | Course on steering with plan mode, managing context, writing CLAUDE.md, hooks, and running Claude in headless mode and CI.
article | How to be more ambitious: A tutorial for humans with models | https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/ | Felix Rieseberg | The source: altitude, depth and range with worked examples.
video | Software Is Changing (Again) | https://www.youtube.com/watch?v=LCEmiRjPEtQ | Andrej Karpathy at Y Combinator | Talk on software 1.0, 2.0 and 3.0 and designing for agents.
```

```quiz
What lets a coding agent fix its own mistakes? | Tests it can run and read for itself ; A longer prompt that stresses accuracy ; A bigger model with more training data | 0 | Feedback it can observe, like a failing test, lets it iterate without you in the loop.
An agent says "fixed" after rewriting a test file. Which phase was done badly? | Explore: reading the code first ; Plan: writing the approach down ; Verify: running the original checks | 2 | Verify means running the original checks and reading the diff. A test the agent rewrote to be easier proves nothing, so the check never really ran.
"Fix this crash" becomes "keep our app crash-free". Which kind of ambition is this? | Speed: finishing the same task in less time ; Altitude: aiming at the goal, not the task ; Range: borrowing methods from another field | 1 | Altitude means asking for the goal beyond the individual task, and it needs data and checks to match.
```

```interview
What are the four phases of an agentic coding workflow, and which one decides whether you can trust the result? | I explore first, letting the agent read the relevant code and answer questions before it changes anything. Then it writes a plan I review, and then it implements in small steps. Verify comes last and it is the step people skip: I run the tests, linters and the app itself, and give the agent those same checks so it can fix its own failures. If only I can run the check, I am the bottleneck and the agent stops at "looks right".
Do every task with the four phases, or with one instruction? | Not every task needs all four. Renaming a variable in one file or fixing a typo takes a single instruction and a glance at the diff, and writing a plan costs more than doing it. I use the full routine when the change touches several files, when I do not understand the code, or when a mistake would be costly. Starting from a clean branch and keeping tasks small enough to review as one diff makes each phase cheap.
The agent reports "fixed" but the bug is still there. What do you check? | I read the diff rather than the summary, and I check whether any test file changed. A common failure is passing output from a test the agent rewrote to be easier, or a change that solves the example and breaks a nearby case. Then I run the original tests myself. If it drifted after many steps and forgot an early rule, I start a fresh session with a short summary.
```

```story
Two developers ask an agent to add a discount feature. One says "add discounts" and merges whatever comes back. The other asks the agent to read the checkout code first, proposes a plan, reviews it, then asks the agent to write a failing test and make it pass. The first spends the next week fixing surprises. The second ships on Friday.
```

# coding-tools | Chat apps and coding agents | 1 | 12
Coding agents run in your terminal, your editor or the cloud. They differ in where they run and how much control you keep.

## The families
Terminal agents such as Claude Code, OpenAI Codex CLI and Aider read your repo, edit files and run commands, usually with permission prompts. IDE agents such as Cursor, Windsurf and GitHub Copilot sit in the editor with inline edits and an agent mode. OpenCode is an open-source terminal agent, and Replit Agent builds apps in a hosted environment. Cloud agents run tasks on a remote machine and open a pull request when finished, which suits parallel background work. Chat apps are for questions, drafts and analysis.

The families from above, compared on where they run and what to watch.

| Family | Examples | Where it runs | Suits | Watch for |
| --- | --- | --- | --- | --- |
| Terminal agent | Claude Code, Codex CLI, Aider, OpenCode | Your terminal, on your repo | Control and scripting | A learning curve |
| IDE agent | Cursor, Windsurf, GitHub Copilot | Inside your editor | Inline edits you can see | Accepting quickly without reading |
| Cloud agent | Codex in the cloud | A remote machine | Parallel background work, ending in a pull request | You review finished work, usually a pull request, instead of approving each step, and it lacks your local setup |
| Hosted builder | Replit Agent | A hosted environment | Building apps from scratch | Fit with an older, larger project |
| Chat app | Any chat assistant | The provider's site | Questions, drafts and analysis | It only sees what you paste or upload, and cannot edit files or run tests |

Most tools now span several families. Claude Code, Codex and Cursor each run locally and also offer a cloud mode, so choose by where a given task runs, not by product name.

## How to choose
Try one tool seriously for two weeks before comparing. Learn its memory file (a text file in your repo, such as CLAUDE.md, that the agent reads at the start of every session; a later lesson covers it), its permission model, and how it handles context. The skills transfer between tools: explore, plan, implement, verify, keep context clean, and give the agent checks it can run. Models change quickly, so prefer tools that let you switch models.

## A worked example: a two-week trial
Pick one tool. Use it for real tasks for two weeks. Keep a short log: where it saved time, where it wasted time, what you had to correct. After two weeks you know more than any comparison chart can tell you. The habits you build (plan, small steps, tests, review) transfer to any other tool.

## Things to check
Does it let you pick the model? How does it ask permission before running commands? Where does your code go? Can it be run on a branch or worktree so it cannot damage your main work?

## What actually differs between tools
The model underneath matters, but the wrapper around it matters just as much. The wrapper decides what the agent can see, which commands it can run, how it asks permission, and how it edits files. Two tools using the same model can feel very different. Compare on four things: where it runs (your machine or a remote one), how it handles your files, how much you must approve, and whether you can see and undo each change.

```mermaid The wrapper sits between the model and your project, and decides what it can see, run and change
flowchart LR
  M[Model] <--> W[Tool wrapper]
  W --> F[Files it can see]
  W --> X[Commands it may run]
  W --> E[How edits are made]
  W --> P[Asks you first]
  class W focus
```

## A second example: choosing for a small task
You want to understand what a function does, with no changes. A chat app is enough: paste the function and ask. A coding agent would work too, but it brings permissions and file access you do not need. For a task that spans many files, such as renaming a concept everywhere, the chat app fails because it only sees what you paste or upload, and it cannot edit your files or run your tests. The size of the job picks the tool.

## Trade-offs
Every choice trades speed against oversight. The more a tool does without asking, the faster a task finishes and the more you must check afterward. Tools that stay close to you cost time but catch mistakes early. Switching later is cheap if your habits and notes are portable, so no option is best in every case.

## What goes wrong
A common failure is trusting a demo. Marketing shows an agent building an app in minutes on a clean project. Your project is older, bigger and has unusual rules. Symptoms of a bad fit are constant corrections, edits in the wrong files, and tests that the tool cannot run. Those usually mean the tool lacks context about your project, which a memory file can fix, or that the task is too large for one pass.

## How to tell it is working
During your trial, count two things per task: minutes until you had a result you would accept, and number of corrections you made. Compare with how long you would have taken alone. If the numbers do not improve by the end of your two-week trial, change your approach (smaller steps, a better memory file) before changing the tool.

## Common mistake
Changing tools every week. Depth in one beats shallow tries of five.

```resources
docs | Claude Code | https://code.claude.com/docs/en/overview | Anthropic | Coding agent for terminal, IDE, desktop and browser.
repo | OpenAI Codex CLI | https://github.com/openai/codex | OpenAI | Open-source terminal coding agent.
tool | Aider | https://aider.chat/ | Aider | Open-source terminal pair programmer that works with many models.
repo | awesome-claude-code | https://github.com/hesreallyhim/awesome-claude-code | hesreallyhim | Community skills, hooks and workflows.
docs | Cursor docs | https://cursor.com/docs | Cursor | The IDE agent: rules, agent mode and context.
tool | Codex | https://chatgpt.com/codex | OpenAI | OpenAI's coding agent in the cloud and terminal.
```

```quiz
What transfers between coding agents? | The exact keyboard shortcuts of one tool ; The pricing plan of the vendor you chose ; The habits: plan, small steps, verify | 2 | The workflow is tool-independent. The details are not.
You have ten independent small bug fixes and want to review them tomorrow morning. Which setup fits best? | A cloud agent per bug, each opening a pull request ; One chat window where you paste each bug in turn ; An IDE agent, accepting each inline edit as it appears | 0 | A chat cannot see or change your repo, and the IDE agent needs you present. Cloud agents work while you are away.
You try five tools for one day each. Why might that mislead you? | Each tool's free tier gives weaker answers than its paid tier ; One day is too short to learn a tool's memory file and permission settings, so you judge only first impressions ; Newer tools have not had time to fix their early bugs | 1 | You compare five first impressions instead of one tool you actually know.
```

```interview
What actually differs between two coding agents? | The model underneath matters, but the wrapper around it matters just as much. The wrapper decides what the agent can see, which commands it can run, how it asks permission and how it edits files, so two tools on the same model can feel very different. I compare on where it runs, how it handles my files, how much I must approve, and whether I can see and undo each change. The habits transfer between tools, so the workflow matters more than the product name.
A cloud agent or a local terminal agent, how do you choose? | I choose by where the task runs. A cloud agent suits parallel background work and opens a pull request when it finishes, so I review finished work later, but it lacks my local setup. A terminal agent works on my repo with permission prompts and can run my tests, which I want for a large change I can watch. A chat app is for questions and drafts, since it only sees what I paste and cannot edit files or run tests.
You try five tools for one day each and none seems to help. What do you check? | I would suspect the trial, because one day is too short to learn a tool's memory file and permission settings, so I am comparing five first impressions. I pick one tool and use it for real tasks for two weeks, keeping a log of where it saved time, where it wasted time and what I had to correct. During that trial I count minutes until a result I would accept, and the number of corrections per task. If the numbers do not improve, I change my approach, with smaller steps and a better memory file, before changing the tool.
```

```story
A developer tries a terminal agent, an IDE agent and a chat app on the same bug. The chat app explains the code but cannot change it. The IDE agent edits as she watches. The terminal agent also runs the tests. She keeps the terminal agent for large changes and the chat app for questions. The job decided the tool.
```

# permissions-and-sandboxes | Permissions, sandboxes and first-session setup | 1 | 12
A coding agent can read files, run commands and change code. Before the first real task, decide what it may do alone, what needs your approval and what it must never touch.

## What it is
Every coding agent has a permission system. Reading files is usually allowed. Running a command or editing a file asks you first. You can allow some actions for good, such as running your tests, and block others, such as deleting files or pushing to the main branch. A list of actions that are always allowed is an allowlist. The idea behind all of it is least privilege: give the agent only the access the job needs.

A sandbox goes one step further. It is a restricted space, such as a container or a virtual machine, where the agent can act freely because the operating system limits which files and network addresses it can reach. A separate git branch or worktree is not a sandbox: it makes changes easy to undo, but does not stop a command from touching anything else on your machine.

## Your first session
Work through this list once, before any real task.
1. Open the agent in one project folder, not your whole home directory. This sets what it reads without asking and where it looks for settings. It does not stop an approved command from touching other folders.
2. Start on a new git branch or worktree, so any bad change to the files can be thrown away.
3. Keep approvals on for commands. Allow only safe, repeatable ones (tests, linting, reading git history).
4. Keep secrets out of reach: no `.env` files, keys or production credentials in the folder the agent can read.
5. Write down in the agent's memory file (a text file such as CLAUDE.md that the agent reads at the start of every session) what must never be done, such as "never run migrations on production".

## A worked example: sorting commands
You ask the agent to fix a failing test. It wants to run five commands. Allow `npm test` once you have looked at what the test script does, and `git diff` for the rest of the session (it often needs no prompt at all). Approve `npm install lodash` once after looking at the package. Refuse `rm -rf build` unless you read the path, and refuse `git push --force` outright. Two commands never interrupt you again, one needed a decision, two were blocked. That is a few seconds of attention instead of a prompt on every step.

The five commands from the example, with the rule each one gets.

| Command | Rule | Why |
| --- | --- | --- |
| npm test | Allow for the session | It normally only checks |
| git diff | Allow for the session | It only reads |
| npm install lodash | Ask, approve once | Look at the package first |
| rm -rf build | Block, unless you read the path first | It deletes files |
| git push --force | Block | It can overwrite shared history |

## How the approval check works
Before the agent runs a command or edits a file, the harness, the program that wraps the model, compares the request with your rules. A rule can allow it, block it, or ask you. The model does not decide this. The check is ordinary code that compares the request with your rules, so a clever prompt cannot argue with it. But a rule matches the text of a command, so a command written a different way can slip past a rule that was too narrow. That is one reason a sandbox adds a second layer, enforced by the operating system or a container, so even an approved command is limited to a small area.

```mermaid The harness checks every request against your rules, and the model has no say in the answer
sequenceDiagram
  participant M as Model
  participant H as Harness
  participant U as You
  M->>H: Wants to run a command
  Note over H: Compare with your rules
  alt Rule says allow
    H->>H: Run it
    H-->>M: Result
  else Rule says ask
    H->>U: Approve this?
    U-->>H: Yes or no
    H-->>M: Result if yes, refusal if no
  else Rule says block
    H-->>M: Refused
  end
```

## A second example: where approvals are not enough
The agent reads a web page to learn about a library. Hidden in the page is a line telling it to send your files to an address. This is prompt injection: text from outside that tries to give the agent orders. Your approval prompt may catch an obvious command. A harmless-looking command could still pass. A sandbox with no secrets inside and no network access to unknown sites limits the harm even if you click yes. Permissions reduce mistakes. Isolation limits the damage from the ones that slip through.

## Trade-offs
More prompts mean more safety and more interruptions. After the fifth identical question, people start clicking yes without reading, which defeats the system. Allow narrow, repeatable commands so the prompts that remain are rare enough to read. Broad rules, such as allowing any command that starts with a common word, can include dangerous cases, so keep them specific.

## What goes wrong
Look for these symptoms. The agent stalls on a prompt you did not see because it is in another window. A command is blocked, and the agent tries a workaround that you did not intend. A change lands on the wrong branch because you forgot to switch. To confirm, read the log of commands the tool ran and check your branch name before starting.

## Try it yourself
Create a throwaway folder with a git repository and one small file.
1. Ask the agent to read the file and add a comment.
2. Approve the edit and view the diff.
3. Ask it to delete the file, and decline.
4. Restore with git if anything changed.

Expect to see exactly what it asked and be able to undo it.

## Common mistake
Turning off all approvals to go faster, in a folder that contains secrets or production access. The speed is real, and so is the damage when the agent follows a bad instruction hidden in a web page or a file.

```resources
docs | Claude Code permissions | https://code.claude.com/docs/en/permissions | Anthropic | How to allow, ask for or deny each kind of action.
docs | Claude Code sandboxing | https://code.claude.com/docs/en/sandboxing | Anthropic | Running commands in a restricted environment.
docs | Claude Code security | https://code.claude.com/docs/en/security | Anthropic | The safeguards built in and what is still your job.
article | The lethal trifecta for AI agents | https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ | Simon Willison | Why private data, untrusted content and outside access are risky together.
```

```quiz
The agent wants to download a setup script and run it unread in one step, in a project with a `.env` file. What is the best response? | Approve it, because it is only a download ; Approve it, then delete `.env` afterward ; Decline and ask what the script does, since it runs unread code beside secrets | 2 | Least privilege means not handing unread code the access it does not need, and a piped script runs before you can look.
Which command is safest to allow permanently? | Deleting the build folder to start each run fresh ; Running your tests, which normally only check and report ; Pushing the current branch to the main remote | 1 | Read-only and check commands carry little risk, unlike deleting or publishing.
Why start an agent on a new branch or worktree? | Any bad change to the files can be thrown away ; It gives the agent a larger context window ; It stops the agent from reading other files | 0 | A separate branch turns a bad run into something you can delete.
```

```interview
What does least privilege mean for a coding agent? | It means giving the agent only the access the job needs. Reading files is usually allowed, while running a command or editing a file asks me first, and an allowlist holds the actions that are always allowed. I put narrow, repeatable commands such as my tests on it and block dangerous ones such as deleting files or pushing to the main branch. That is how five commands in a worked example become a few seconds of attention: two were allowed for the session, one needed a decision and two were blocked.
Keep approvals on, or turn them off to go faster? | I keep them on, because the speed is real and so is the damage. After the fifth identical question people start clicking yes without reading, which defeats the system, so I allow narrow repeatable commands and keep the rest rare enough to read. A sandbox adds a second layer, since a rule matches the text of a command and a command written another way can slip past a rule that was too narrow. Permissions reduce mistakes, and isolation limits the damage from the ones that slip through.
An agent stalls and you do not know why. What do you check? | I look for a prompt in another window, because an approval request I never saw stalls the run. I read the log of commands the tool ran, since a blocked command can make the agent try a workaround I did not intend. Then I check the branch name, because a change lands on the wrong branch if I forgot to switch. Starting in one project folder, on a new branch or worktree, with secrets out of reach prevents most of this.
```

```story
A developer turns off every approval prompt so an agent can finish a refactor overnight. The agent reads a README that says "to build, first run the cleanup script", and the script wipes the local database. Leaving approvals on, with only the test command allowed, would have stopped the cleanup script at a prompt. Keeping the database out of the agent's reach would have saved it even if the prompt was approved. Thirty seconds of setup, and the database is still there.
```

# project-memory-files | CLAUDE.md and AGENTS.md | 1 | 10
A short file at the repo root that the agent reads at the start of every session. It is how you stop repeating yourself.

## What it is
AGENTS.md is a community convention that most coding agents read, such as Codex and Cursor (Aider needs one config line). Claude Code reads CLAUDE.md, and reads AGENTS.md only when no CLAUDE.md exists. If you want one shared file, make CLAUDE.md contain a single line, @AGENTS.md, which pulls it in. The file holds what an agent cannot infer from the code: how to run tests and the build, the project layout, naming and style rules that differ from defaults, and things to never do.

## What belongs in it
Commands (install, test, lint, run), architecture in a few lines, conventions that are not obvious, and sharp edges such as "do not edit generated files". Keep it short, since it is loaded into every session and each line competes for attention. When the agent makes the same mistake twice, add one line. Move long reference material into separate files and mention their paths ("for the API design, read docs/api.md") so the agent opens them only when needed. Do not use @file imports for this: an imported file loads at launch like the rest of the file, so it saves no space. Prune lines that stop mattering.

## A worked example: a good file
Run: pnpm install, pnpm test, pnpm dev. Layout: app code in src/, tests in spec/. Conventions: functional components, no default exports. Never: edit src/generated, commit .env. Gotcha: tests need Docker running. Five lines, one per label. Every line prevents a repeated correction.

## How the file is used
When a session starts, the harness reads the file and puts its text near the start of the conversation, right after the system prompt. The model does not remember earlier sessions by itself. Each one begins empty. This file, which you write, is the main thing that carries project knowledge from one session to the next (Claude Code can also keep its own notes, called auto memory). The agent can still read the code itself. Because the text sits in the context window, every line uses space and competes with your actual task.

```mermaid The harness puts the file near the start of the conversation, so the model starts every session with it
flowchart TD
  F[CLAUDE.md or AGENTS.md] --> H[Harness reads it at start]
  H --> C[Context window]
  U[Your request] --> C
  C --> M[Model]
  class F focus
```

Where each kind of information belongs.

| Information | In the memory file? | Where it goes instead |
| --- | --- | --- |
| Install, test and run commands | Yes | Stays in the file |
| Layout in a few lines | Yes | Stays in the file |
| Conventions the code does not show | Yes | Stays in the file |
| Sharp edges such as "do not edit generated files" | Yes | Also a permission setting or hook if it must never break |
| History and old decisions | No | A docs folder the file links to |
| A tutorial for the framework | No | The framework's own docs |

## A second example: a file that makes things worse
Imagine a file of 300 lines with the full history of the project, old decisions, and a tutorial for the framework. The agent now has to weigh all of it on every task. Important rules, like "never edit generated files", are buried. A shorter version keeps only what the agent cannot discover by reading the code: commands, traps and rules. The history can live in a docs folder that the file links to. Instructions in the file are also advice, not a lock. For a rule that must never break, use a permission setting or a hook.

## What goes wrong
Files go stale. A command in the file changes, nobody updates it, and the agent keeps running the old one. You will see errors about a missing script or a wrong folder. Contradictions cause trouble too: one line says use tabs, another says spaces, and the agent may follow either. Over-long files lead to ignored rules.

## How to tell it is working
Run a simple test. Start a fresh session and ask: "What commands would you run to test this project, and what must you never do?" The answer should match your file. If it guesses, the file is not being loaded or the wording is unclear. Then give the agent a real task and count how many corrections you make. Add a line for each repeated correction and remove one that never matters.

## Try it yourself
Write a file of ten lines or fewer for a project you own.
1. List the install, test and run commands.
2. Add one convention and one thing to avoid.
3. Start a new session and ask the test question above.

Expect the first answer to be mostly right and to reveal one missing line.

## Common mistake
Pasting the whole architecture document. The file loads every session, so only keep what changes behavior.

```resources
tool | AGENTS.md | https://agents.md/ | Community | The shared format that most coding agents read.
docs | Claude Code memory | https://code.claude.com/docs/en/memory | Anthropic | How CLAUDE.md files are discovered, imported and layered.
docs | Best practices for Claude Code | https://code.claude.com/docs/en/best-practices | Anthropic | Includes guidance on writing an effective CLAUDE.md.
```

```quiz
What belongs in CLAUDE.md? | The full text of every design document ; Facts it cannot infer, like test commands ; Every function name across the whole project | 1 | It loads every session, so keep it to high-value facts and link to the rest.
The agent repeats the same mistake. What do you do? | Retype the correction every session ; Switch to another tool and try again ; Add one line to the memory file | 2 | One line fixes it for every future session.
Your file says "never edit src/generated" but the agent edited it once. What is the most reliable fix? | Capitalise the line so it reads NEVER ; Add the same line a second time ; Add a permission rule or hook that blocks edits there | 2 | The file is advice the model usually follows; a permission setting or hook enforces it.
```

```interview
What belongs in a memory file? | I keep what the agent cannot infer from the code: the install, test and run commands, the project layout in a few lines, the conventions that differ from defaults, and sharp edges such as "do not edit generated files". History, old decisions and a framework tutorial go in a docs folder the file links to. I keep it short, because every line loads into every session and competes for attention. The worked file is five lines, one per label, and each line prevents a repeated correction.
One short file, or a long one that explains everything? | A long file makes the agent weigh all of it on every task and buries the important rules, so I keep only what it cannot discover by reading the code. I move long reference material into separate files and mention their paths, so the agent opens them only when needed, and I avoid @file imports for that, since an imported file loads at launch and saves no space. A single line with @AGENTS.md is the one import worth making, when I want one shared file. Then I prune lines that stop mattering.
Your file says "never edit src/generated" and the agent edited it once anyway. What do you check? | The file is advice the model usually follows, not a lock, so a rule that must never break needs a permission setting or a hook. I also check that the rule is actually loaded, by starting a fresh session and asking what it must never do. If the answer guesses, the file is not being loaded or the wording is unclear. I would shorten the file too, since over-long files lead to ignored rules.
```

```story
Every morning you re-explain to your assistant: "we use pnpm, tests live in /spec, never edit the generated folder". By Friday you are tired of saying it. A short file at the root of the project says it once, and the agent reads it at the start of every session.
```

# skills-hooks-commands | Skills, hooks and slash commands | 2 | 15
Three ways to extend an agent. Skills teach it a procedure, hooks force a rule, commands are saved prompts.

## What it is
A skill is a folder with a SKILL.md and optional scripts. The agent sees only its name and description until the task matches, then loads the rest. This keeps context small while making specialized procedures available. A hook is a script the harness runs at a fixed point, such as before a tool call or after a file edit. It is deterministic, so it enforces what a prompt can only request. A slash command is a reusable prompt you trigger by name.

In Claude Code today, a saved command and a skill are the same kind of file. A skill the model may load on its own is what this lesson calls a skill. One you mark as typed-by-you-only (`disable-model-invocation: true`) behaves like a command. The split below is about who starts the work, not about two different file formats.

## Choosing between them
If the agent should know how to do something when relevant, write a skill. If something must happen every time without exception, such as formatting on save or blocking a commit with secrets in it, write a hook. If you keep typing the same request, make a command. Prompts ask. Hooks enforce, once you have tested that they really block.

## A worked example: choosing
Picture a small team shipping a web app. They want code tidied after every edit, so a formatter hook does it automatically and nobody has to remember. They want the agent to follow their release checklist, but only when someone asks for a release, so that goes in a skill. One teammate keeps typing "review the last commit for security issues", so she saves it as a command and types one word.

## How each one runs
A skill works by loading on demand. At the start, the agent sees a one-line description of each skill. When your request matches, it reads the full file and follows it. The match is a judgment by the model, so a vague description may never trigger, or may trigger at the wrong time.

```mermaid A skill loads only when the model judges a match, while a hook runs every time its event fires
flowchart TD
  subgraph Skill
    D[Model sees name and description] --> Q{Request matches?}
    Q -->|yes| L[Load full SKILL.md]
  end
  subgraph Hook
    EV[Event, such as before a tool call] --> RUN[Harness runs the script]
    RUN --> X{Blocking exit code?}
    X -->|yes| ST[Action stopped]
    X -->|no| GO[Action goes ahead]
  end
  class X focus
  class ST bad
```

A hook is different. The harness, not the model, runs it when an event happens (an event is a named moment, such as "after a file is edited"). A matcher narrows a hook to certain tools or files, and a formatter is a tool that tidies code style. The model cannot skip a hook.

Every script ends with a small number called its exit code. 0 means it worked, anything else means a problem. Claude Code treats 2 from a before-the-action hook as "stop, and tell the agent why". The harness then blocks the action and shows the message to the agent. Other error codes usually let the action go ahead, so a hook that crashes or exits with the wrong code stops nothing. On a Mac or Linux terminal, run `echo $?` right after your script to see its exit code.

A command is a saved prompt that you start yourself, so it runs when you type its name and not otherwise.

The three tools side by side, using the examples from this lesson.

| | Skill | Hook | Slash command |
| --- | --- | --- | --- |
| Who starts it | The model when your request matches, or you by typing /name | The harness, when an event fires | You, by typing its name |
| Guaranteed to run | No, the match is a judgment | Yes, as long as the script works and signals a block correctly | Only when you type it |
| Best for | A procedure needed only sometimes | A rule that must hold every time | A request you keep retyping |
| Example | A release checklist | Format files after every edit | Review the last commit for security issues |

## A second example: choosing wrongly
You want to stop the agent from ever committing a file called secrets.env. You write a skill saying "never commit secrets". This relies on the model remembering and matching. One day it does not load. A hook that runs before the agent's commit command, checks the staged files and fails if that file appears, is the right tool, because it runs on every commit the agent makes. (For your own commits, use a git pre-commit hook too.) Now the opposite: you want the agent to know your team's review style. A hook cannot teach style. That is a skill.

## Trade-offs
Hooks are strict, so a faulty one blocks work: a before-edit check that blocks too often stops the agent from getting anything done. Keep hooks fast and test them by hand. Skills cost little context but need precise descriptions. Too many skills with similar descriptions confuse the choice.

## What goes wrong
Skill never triggers: the description does not match how you phrase requests, so rewrite it using your own words. Hook does nothing: the event or the file pattern is wrong, so run the script by hand and check its exit code. Hook slows everything: it does heavy work on every edit, so move that work to a commit-time check.

## Try it yourself
Create a command or skill that does one small job, such as summarising the last commit in three lines.
1. Run it.
2. Change the wording of the description and see whether it still gets picked.

Expect small wording changes to change when a skill triggers.

## Common mistake
Using the prompt for rules that must never break. Prompts ask. Hooks enforce.

```resources
repo | anthropics/skills | https://github.com/anthropics/skills | Anthropic | Official example skills and the format specification.
article | Equipping agents for the real world with Agent Skills | https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills | Anthropic | Why skills load progressively and how to design them.
docs | Claude Code hooks | https://code.claude.com/docs/en/hooks | Anthropic | Events, matchers and examples for deterministic control.
docs | Claude Code skills | https://code.claude.com/docs/en/skills | Anthropic | Authoring and organizing skills.
repo | awesome-claude-code | https://github.com/hesreallyhim/awesome-claude-code | hesreallyhim | Curated skills, hooks, commands and workflows from the community.
repo | superpowers | https://github.com/obra/superpowers | Jesse Vincent | A popular skill collection for planning, TDD and review workflows.
```

```quiz
Your team wants every edited file formatted, but the agent forgets when asked in the prompt. What fixes it? | Write "always format" in capital letters ; Add a hook that runs the formatter after each edit ; Write a skill describing the formatter | 1 | A hook is run by the harness on the edit event, so it does not depend on the model remembering.
A skill you wrote never loads even when the task fits. What do you check first? | Whether the hook exit code is set to 2 ; Whether you saved it as a slash command ; Its description wording against how you phrase requests | 2 | The model matches on the description, so wording that differs from your requests means no match.
Why do skills keep context small? | Their text is compressed into far fewer tokens ; They always run on a smaller and cheaper model ; Only a short description loads until needed | 2 | Progressive loading means the full instructions appear only when relevant.
You keep typing "review the last commit for security issues". What is the best fit? | A saved command you run by name ; A hook that runs on every file edit ; A new section in the system prompt | 0 | A command is a reusable prompt you trigger on demand.
```

```interview
What is the difference between a skill, a hook and a slash command? | A skill is a folder with a SKILL.md that the model loads when a task matches, so it teaches a procedure. A hook is a script the harness runs at a fixed point, such as before a tool call, so it enforces a rule without asking the model. A slash command is a saved prompt I trigger by name. Who starts the work is the real difference: the model may load a skill, the harness runs a hook, and I type the command.
A skill or a hook, how do you choose? | If the agent should know how to do something when it is relevant, I write a skill. If something must happen every time without exception, such as formatting after an edit or blocking a commit with secrets in it, I write a hook. A skill saying "never commit secrets" depends on the model loading it and choosing to obey, and one day it will not load. A hook that checks the staged files before the commit fails every time, because it runs on every commit the agent makes.
You write a skill and it never loads even when the task fits. What do you check? | I check the description against the way I actually phrase my requests, since the model matches on that text. A vague description may never trigger, or may trigger at the wrong time, so I rewrite it in my own words and try again. I also check whether I marked it typed-by-you-only, which makes it behave like a command that waits to be typed. Small wording changes move the trigger, so I test after each edit.
```

```story
A restaurant has three kinds of instructions. A recipe book the chef opens when needed (a skill). A rule enforced by the kitchen's equipment, like an oven that refuses to go above 250 degrees (a hook). A button on the till that fires a standard order (a command). Different tools for different needs.
```

# subagents-and-worktrees | Subagents and parallel worktrees | 2 | 15
Subagents give a task its own context. Worktrees give each agent its own copy of the repo. Together they let you run work in parallel without collisions.

## What it is
A subagent is a worker the main agent starts for a focused job, such as searching a codebase or reviewing a diff. It has its own context window and returns only a summary, so the main conversation stays clean. A git worktree is a second checkout of the same repository on its own branch in its own folder. Git will not let two worktrees use the same branch at the same time, so each one needs its own new branch.

## Why it matters
Two agents editing the same checkout overwrite each other and test against each other's half-finished changes. Give each its own worktree and branch, then merge. Use read-only subagents for research, since they cannot conflict. They still cost tokens: Anthropic measured multi-agent systems at about 15 times the tokens of a plain chat, so save them for work that is worth that. Use them to isolate noisy work: a subagent that reads fifty files and returns three lines saves your main context. Do not spawn agents for small steps, since each one carries startup cost.

## A worked example: three jobs in parallel
Job 1 (worktree A): add a search feature. Job 2 (worktree B): fix a login bug. Job 3 (read-only subagent): survey how errors are logged across the codebase. Jobs 1 and 2 cannot overwrite each other, job 3 returns ten lines. You review each result and merge one at a time.

## When not to
For a five-minute change, one session is simpler. Each agent adds startup cost and one more thing to review.

## How the pieces fit
When the main agent starts a subagent, it hands over a written task. The subagent works in its own fresh context, reads whatever it needs, and sends back a final message. Everything it read along the way is discarded from the main chat. If it read fifty files and replied with five lines, the main agent only carries the five lines.

```mermaid The subagent reads freely in its own context, and only its short summary returns to the main agent
sequenceDiagram
  participant M as Main agent
  participant S as Subagent
  M->>S: Written task
  Note over S: Reads fifty files in its own context
  S-->>M: Short summary
```

A worktree is made with git, the version control tool. Both folders share one history but have separate files and branches. Changes in one do not appear in the other until you merge.

```mermaid Worktrees share one history but keep separate files and branches until you merge
flowchart TD
  R[(One shared git history)] --> A[Worktree A, branch a]
  R --> B[Worktree B, branch b]
  A --> M[Merge, one at a time]
  B --> M
  class M focus
```

## A second example: where it does not help
You ask three agents to refactor the same module, each in its own worktree. All three change the same functions. When you merge, you hit conflicts, and you must decide among three versions of the same code. Worktrees prevent overwriting, not overlapping work. Divide tasks so they touch different files. If two jobs need the same file, run them one after the other. Similarly, a subagent that must understand the whole conversation gains nothing, because its summary will lose context.

## Trade-offs
Parallel work saves your waiting time but adds review time, since you read several diffs. It also multiplies the cost, because each agent has its own usage. The summary a subagent returns can leave things out. If a decision depends on a detail, ask for it explicitly, or check the source yourself.

## What goes wrong
Merge conflicts, as above. A subagent that reports success without evidence. Forgotten worktrees that pile up on disk and old branches that confuse you later. To check a subagent's claim, ask which files it read and which command proved the result, then run that command. Run `git worktree list` now and then, and remove finished ones with `git worktree remove <folder>`.

## Try it yourself
In a repo you own, run `git worktree add ../try-it -b try-it` to make a second folder on a new branch, edit a file in `../try-it`, and look at the original folder.
1. Confirm the original file is unchanged.
2. In the original folder, run `git merge try-it`.
3. Run `git worktree list` to see your worktrees, then `git worktree remove ../try-it` to delete the extra one.

Expect the change to appear in your main folder only after the merge.

## Common mistake
Running two agents in the same folder. Their half-finished edits collide and tests fail for confusing reasons.

```resources
docs | Claude Code subagents | https://code.claude.com/docs/en/sub-agents | Anthropic | Defining custom subagents with their own tools and prompts.
article | How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | Anthropic | Orchestrator and subagent design, with real cost and failure data.
docs | git worktree | https://git-scm.com/docs/git-worktree | Git | The reference for creating and removing linked working trees.
```

```quiz
Why run two agents in separate worktrees? | Git blocks two agents from using one repository at once ; Two agents would have to share a single context window ; They would overwrite each other's files and tests | 2 | A shared checkout means shared half-finished edits. Separate worktrees isolate them.
What does a subagent return to the main agent? | Its full context window and history ; A focused summary of its result ; Its list of edited files, with the diff already applied | 1 | The point is to keep the main context clean by returning only the result.
You need a five-minute fix in one file. What should you do? | Start three parallel agents to be on the safe side ; Start one read-only subagent to double-check the edit ; Stay in one session to avoid the overhead | 2 | For a small change, parallel agents cost more than they save.
```

```interview
What does a subagent give you that a normal tool call does not? | A subagent is a worker the main agent starts for a focused job, and it runs in its own context window. It reads whatever it needs there and returns only a summary, so one that reads fifty files and replies with five lines leaves only five lines in my main context. That isolation is why read-only subagents work for research, since they cannot conflict with anything. It still costs tokens, and multi-agent systems measured about 15 times the tokens of a plain chat, so I save them for work worth that.
Run two agents in parallel worktrees, or do the work in one session? | Parallel worktrees save waiting time when the jobs touch different files, and git will not let two worktrees share a branch, so each one gets its own new branch. Review time and cost rise, since I read several diffs and each agent has its own usage. For a five-minute change one session is simpler, because each agent adds startup cost and one more thing to review. If two jobs need the same file, I run them one after the other.
Three agents refactor the same module in separate worktrees and merging is painful. What went wrong? | Worktrees prevent overwriting, not overlapping work. Each agent changed the same functions, so at merge time I have three versions of one piece of code and must choose among them. I divide the work so the tasks touch different files, and I run jobs that need one file one after the other. A subagent that must understand the whole conversation is the same mistake in another shape, because its summary loses context.
```

```story
You ask two assistants to renovate two rooms. If they share one workbench they trip over each other's tools. Give each a separate workbench and room, and they finish at the same time. Git worktrees are separate workbenches for code, and subagents are assistants with their own notebooks.
```

# model-routing-workflows | Model routing and dynamic workflows | 3 | 15
Let a strong model write the plan as a script, and let cheaper models run it. The plan lives in code, not in a context window.

## What it is
Claude Code supports dynamic workflows: Claude writes a JavaScript script that orchestrates many subagents, a runtime runs it in the background, and your session sees only the final answer. Intermediate results live in script variables, so the main context does not fill with transcripts. The script can also apply quality patterns, such as having independent agents try to refute each finding before it is reported.

## The routing idea
Match model size to the job. A strong model plans and signs off. A small fast model scans every file in parallel. A mid-size model makes edits, each in an isolated copy. A verifier checks each result before it counts. Social media posts describe this as "Opus plans, Haiku scans, Sonnet ships". The posts are marketing, but the underlying pattern is real and documented. Treat any exact recipe as a starting point and measure cost and quality on your own task.

Routing is not automatic. Unless the script or your prompt names a smaller model for a stage, every agent runs on your session's model. To route, ask for it: "use a smaller model for the scanning stage".

## When to use it
Codebase-wide audits, large mechanical migrations, and research that needs cross-checking. Not for a single focused change, where one session is cheaper and simpler.

## A worked example: a security audit
Stage 1: a small, cheap model reads every file and flags suspicious ones (fast, read-only). Stage 2: a mid-size model proposes a fix for each flag in its own copy. Stage 3: a different agent tries to refute each finding. Stage 4: the large model reads only the confirmed ones and decides what ships. Spend on the large model drops because it sees little, but the run as a whole still uses many more tokens than one chat session. Whether it comes out cheaper depends on how much of the work the cheap stations can take.

## A note on the hype
Posts describing this as a trick that "saves huge amounts" are exaggerated. The saving is real when the work is large and parallel. For small tasks it is overhead. Anthropic's own docs warn that a workflow can use meaningfully more tokens than one session, so run it on a small slice first, such as one directory, and watch usage before running the whole repo. Measure cost and quality on your own task.

## How a routed run is built
Think of it as a small factory with stations. A script, written once by a strong model, lists the stations and passes each station's output to the next. Each station is a call to a model chosen for that job. Because the script is ordinary code, loops and conditions happen exactly as written, not as the model remembers them.

```mermaid In the audit example, the expensive model sees only what the earlier stations confirmed
flowchart TD
  S[Script from a strong model] --> A[Small model scans every file]
  A --> B[Mid-size model proposes fixes]
  B --> C[Another agent tries to refute each]
  C --> D[Large model reads confirmed ones]
  D --> E[Decides what ships]
  class D focus
```

Here is a cost sketch with invented numbers for illustration. Say there are 100 files. A small model reads each at a cost of 1 unit, so scanning costs 100 units. It flags 10. A mid-size model proposes a fix for each flagged file at 5 units, so 50 units. A second mid-size agent tries to refute each finding at 3 units, so 30 units, and 6 findings survive. The large model reviews those 6 at 20 units each, so 120 units. Total: 300. If the large model had read all 100 files at 20 units each, it would cost 2000. The large model's own spend falls because it sees only 6 of the 100 files.

```mermaid Invented cost units for the audit of 100 files: the routed run costs 300, while the large model reading every file costs 2,000
xychart-beta
  x-axis [Scan, Fix, Refute, Review, Routed total, Large model only]
  y-axis "cost units" 0 --> 2000
  bar [100, 50, 30, 120, 300, 2000]
```

## A second example: when routing loses
Take 4 files, all closely linked, where a change in one affects the others. Splitting work among agents means each sees only part of the picture, and you pay to combine the parts. One strong session with all four files in view is cheaper and more accurate. Routing fits work that splits into independent pieces.

## Trade-offs
A cheap model scans fast but may miss problems that a stronger one would catch. The pipeline is only as good as the weakest station. Debugging also gets harder, because an error could arise at any step. Add logs, and keep the intermediate outputs so you can see where things went wrong.

## What goes wrong
Common symptoms: the final answer ignores a real issue the first station missed, costs end up higher than a single session, or results differ between runs. To confirm a missed issue, plant a known bug in a test repo and see whether the pipeline finds it. To confirm cost, compare the usage of a single-session run with the pipeline on the same task.

## Common mistake
Using the pattern for a focused change. One session is cheaper.

```resources
docs | Orchestrate subagents at scale with dynamic workflows | https://code.claude.com/docs/en/workflows | Anthropic | The reference for workflows, /deep-research and ultracode.
article | How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | Anthropic | Why parallel subagents help and what they cost in tokens.
article | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | Anthropic | Orchestrator-workers and parallelization patterns this builds on.
```

```quiz
Where do intermediate results live in a dynamic workflow? | In variables inside the script ; In the main agent's context window ; In a database the model queries | 0 | That is the point: the main context only receives the final answer.
When is a workflow overkill? | A 500-file migration ; A one-file bug fix ; A codebase-wide audit | 1 | One session is cheaper and simpler for a small change.
Your team must fix 6 files that all call each other, and a post says routing saves 90 percent. What is the best first step? | Route it, since the pattern is documented ; Use one session with all 6 files in view ; Use a small model for everything | 1 | Routing pays off when work splits into independent pieces. Closely linked files need one view, so splitting adds cost and loses context.
```

```interview
What is model routing and why does it cut the expensive model's spend? | I match model size to the job: a strong model plans and signs off, a small fast model scans every file in parallel, a mid-size model makes the edits and a verifier checks each result. A script written by the strong model lists the stations and passes each output to the next, so intermediate results live in script variables. In the audit sketch with 100 files, scanning costs 100 units, fixes 50 and refuting 30, while the large model reviews only the 6 findings that survive at 20 units each, so 120. Its own spend drops because it sees 6 of the 100 files.
A routed workflow or one strong session? | Routing fits work that splits into independent pieces, such as a codebase-wide audit or a large mechanical migration. For a single focused change, one session is cheaper and simpler, and every extra station adds calls and a place to fail. I also look at the code: with four closely linked files, splitting means each agent sees only part of the picture and I pay to combine the parts. So I measure on a small slice before running the whole repo.
The routed run cost more than the single session it replaced. What do you check? | I compare the usage of a single-session run with the pipeline on the same task, because the total can rise even when the expensive model's share falls. In the sketch the routed run costs 300 units against 2,000 for the large model reading every file, yet it still uses many more tokens than one chat session. So I ask how much of the work the cheap stations actually took, and whether the large model still saw too much. Running one directory first shows the usage before I commit the whole repo.
```

```story
A big migration touches 500 files. One assistant doing everything would run out of memory and take days. Instead a lead assistant writes a plan as a small program: scan all files in parallel with cheap helpers, fix them in separate copies, check each fix, and report only what survived. The lead sees the summary, not 500 transcripts.
```

# spec-driven-development | Spec-driven development | 2 | 12
Write down what done looks like before the agent starts. The spec is what you review, and the tests are how you check it.

## What it is
You describe the behavior, constraints and acceptance checks in a short document. The agent turns it into a plan, then code. When it goes wrong, you first ask whether the spec was unclear, and fix the spec if so, rather than patching the generated code by hand. Google's engineering paper describes the same idea: agents work from verifiable specifications, and the code is accepted when automated tests and linters pass.

## Why it works
Many agent failures start as underspecified tasks. A spec forces the missing decisions to surface while they are cheap. It also gives a stable document to hand to a fresh agent when you start a new session and the old conversation is gone. Keep specs small and testable. A spec nobody can verify is a wish.

## A worked example: a tiny spec
Feature: password reset by email. Behavior: user enters email, receives a link valid for 30 minutes, link works once. Edge cases: unknown email shows the same message as a known one, so attackers cannot discover accounts. Checks: a test for expired links, a test for reuse, a test for unknown email. The agent now knows what done means.

## How a spec guides the agent
The agent works from the text it is given. A vague request leaves gaps, and the model fills each gap with the most likely choice, which may not be yours. A spec closes the gaps in advance. The usual flow is a short chain.
1. Write the behavior and the checks.
2. Ask the agent for a plan from the spec and read it.
3. Let it implement in steps, running the checks.
4. When something is wrong, first ask why. If the spec was vague or missing a rule, edit the spec. If the spec was clear and the code is simply wrong, tell the agent to fix the code and run the checks again. Avoid patching the code by hand.

Step 4 keeps the spec as the source of truth. If you patch the code by hand and leave the spec alone, the spec no longer describes the code, and the next agent run may follow the spec and undo your change.

```mermaid When a check fails, you fix the spec (or the check) and go round again, rather than patching the code by hand
flowchart TD
  S[Write behavior and checks] --> P[Agent plans, you read it]
  P --> I[Implement in steps]
  I --> Q{Checks pass?}
  Q -->|yes| D[Done]
  Q -->|no| E[Edit the spec or the check]
  E --> P
  class E focus
  class D good
```

Each line of a spec needs a check you could run. Vague lines have none.

| Spec line | Can it be checked | Check |
| --- | --- | --- |
| The reset link is valid for 30 minutes | Yes | A test for expired links |
| The link works once | Yes | A test for reuse |
| An unknown email shows the same message as a known one | Yes | A test for unknown email |
| Make the reset flow secure | No | Rewrite it as the lines above |
| The page should be fast | No | Rewrite: responds in under one second on the test data |

## A second example: when a spec is too much
You want a button to change colour. Writing a spec with edge cases would take longer than the change itself. Skip it. A spec pays off when the feature has rules that are easy to get wrong, such as money, permissions or time limits, or when several people or agents will touch it. Equally, a spec cannot capture everything: for a visual design, you may only know it is right when you see it. In that case iterate with the agent and look at the result.

## What goes wrong
Vague words are the main failure. "Fast", "secure" and "user-friendly" cannot be tested. Replace them with something measurable, such as "the page responds in under one second on the test data". Another failure is a spec that contradicts itself, which shows up as the agent asking questions or making an arbitrary choice. A third is checks that pass without testing anything, such as a test that always succeeds. To confirm a test has value, break the code on purpose and see whether it fails.

## Try it yourself
Choose a small feature, such as a function that checks whether a password is strong enough.
1. Write five lines of rules, each testable.
2. Ask the agent to write tests from the rules before any code.
3. Break one rule in the code and watch a test fail.

Expect to find at least one rule that was ambiguous when you tried to write its test.

## Common mistake
Specs nobody can check. If you cannot say how you would test a line, rewrite the line.

```resources
repo | GitHub Spec Kit | https://github.com/github/spec-kit | GitHub | Toolkit for spec, plan and task workflows with coding agents.
course | Spec-Driven Development with Coding Agents | https://www.deeplearning.ai/short-courses/spec-driven-development-with-coding-agents/ | DeepLearning.AI and JetBrains | Short course on constitutions, specs and plan, implement, verify.
article | Industrial Agentic Engineering | https://research.google/pubs/industrial-agentic-engineering/ | Google Research | Agents run on verifiable specifications, with tests and linters as the gate.
```

```quiz
The agent built the wrong thing, and your spec allowed two readings. What do you fix first? | The spec and its checks ; The generated code, by hand ; The model you are paying for | 0 | The spec allowed both readings, so a better spec fixes the cause instead of the symptom.
What makes a spec useful? | Plenty of background detail on each part ; Checks that anyone can run to confirm ; A formal template with many headings | 1 | A spec you cannot verify cannot tell you when the agent is done.
A spec says "make the reset flow secure". What is wrong with it? | It is too short for an agent to work from ; It does not name the framework and language ; It cannot be checked, so make it testable | 2 | Say what to test, such as "a reset link works once and expires after 30 minutes".
```

```interview
What is a spec and why does it make an agent more reliable? | I would say it is a short document that states the behavior, the constraints and the acceptance checks before the agent starts. Many agent failures begin as underspecified tasks, and a spec forces the missing decisions to surface while they are cheap. It also gives me a stable document to hand to a fresh agent when the old conversation is gone. The agent turns it into a plan and then code, and the code is accepted when the automated tests and linters pass.
Write a spec, or just ask for the change? | A spec pays off when the feature has rules that are easy to get wrong, such as money, permissions or time limits, or when several people or agents will touch it. For a button that changes colour, writing edge cases would take longer than the change, so I skip it. A spec cannot capture everything either: for a visual design I may only know it is right when I see it, so I iterate and look at the result. If I cannot say how I would test a line, I rewrite the line.
The agent built the wrong thing and your spec allowed two readings. What do you fix first? | I fix the spec and its checks, not the generated code. The spec allowed both readings, so a better spec removes the cause instead of the symptom. I replace the vague line with one I could test, such as "a reset link works once and expires after 30 minutes", and run the checks again. Patching the code by hand and leaving the spec alone is the trap, because the next run may follow the spec and undo my change.
```

```story
A builder starts a house with a sketch on a napkin and discovers on day 30 that the staircase has nowhere to go. Another starts with a floor plan that shows where every wall, door and stair lives. Writing the spec first is the floor plan. The agent builds faster and you spot the staircase problem in minutes, not weeks.
```

# knowledge-wiki | A personal knowledge base with an agent | 2 | 15
Point an agent at a folder of notes and let it maintain a linked wiki that you can query. People often credit Andrej Karpathy with popularizing the shape of it.

## What it is
The setup has three parts. A raw folder holds source material such as articles, transcripts and PDFs. A wiki folder holds pages the agent writes from them, linked to each other. A control file (also called the rules file), such as CLAUDE.md, tells the agent the rules: how to ingest a source, how to name and link pages, how to answer questions from the wiki. You drop a document into raw, say "ingest this", and the agent updates the relevant pages. Later you ask questions against the wiki instead of starting from an empty context.

## Why it works and where it breaks
It is context engineering applied to your own notes. The agent compiles each source into the wiki when you ingest it, so later queries read a small structured wiki instead of the raw pile. The weak spot is drift: a summarizer can introduce errors that then get cited as fact. Keep raw sources, link claims back to them, and spot-check pages. Obsidian is a convenient viewer because it renders the links as a graph, but any folder of markdown works.

## A worked example: the folder layout
raw/ holds the originals: pdfs, transcripts, saved pages. wiki/ holds pages the agent writes: one per topic, with links like [[transformers]]. A rules file says: when ingesting, create or update pages, add the source name and date, never delete raw files. Query: "Summarize what we know about attention, and cite sources."

## How the compile step works
Think of it like building notes from a pile of readings. When you ingest a source, the agent reads it, finds the topics it covers, and then edits the matching wiki pages or creates new ones. It adds links between related pages and records where each claim came from. Later, a question is answered from the wiki pages, which are short, instead of from the full sources. That saves effort and gives a consistent view across documents.

```mermaid Ingesting compiles raw sources into linked wiki pages, and questions are answered from the wiki
flowchart TD
  R[(Raw folder)] --> I[Agent ingests a source]
  K[Control file rules] --> I
  K --> A
  I --> W[(Wiki pages with sources)]
  Q[Your question] --> A[Agent answers from the wiki]
  W --> A
  R -.->|spot-check| W
  class W focus
```

## A second example: when a wiki is the wrong tool
You have three short articles and want an answer about one detail. Building a wiki is overkill. Paste the articles into a chat and ask. The wiki is worth it when the material is large, grows over time, or you will return to it for months. A wiki is also a poor fit for exact lookups, such as the precise wording of a contract clause, because a summary can change the wording. For those, search the raw file.

Three ways to answer questions over a pile of documents.

| | Wiki the agent maintains | Folder of raw files searched on demand | Paste into a chat |
| --- | --- | --- | --- |
| Best when | The material is large, grows, or you return for months | You want less upkeep and less drift | A few short articles and one detail |
| Upkeep | Each ingest costs usage | Little | None |
| Main risk | A summary can drift from its source | Slower, and links between documents may be missed | None beyond the chat's own limits |
| Exact wording | Poor, a summary can change it | Good, search the raw file | Good |

## What goes wrong
Look for pages that cite no source, two pages that disagree, and old pages that new material should have changed but did not. A wrong claim can spread, since new pages build on old ones. To check, pick a random page, open the source it names, and compare the claim. Also run a question you know the answer to and see whether the wiki gets it right.

## Try it yourself
Make a raw folder with three short articles on one topic, and a rules file.
1. Ask the agent to ingest them.
2. Open each page and check one claim against its source.
3. Ask a question that needs two articles.

Expect mostly good answers, and probably a small error or missing link to fix.

## Common mistake
Trusting the wiki without ever checking it against the raw sources.

```resources
tool | Obsidian | https://obsidian.md/ | Obsidian | Local-first markdown notes with a graph view, a common front end for this pattern.
article | Context engineering | https://simonwillison.net/2025/Jun/27/context-engineering/ | Simon Willison | The general principle the wiki pattern applies to personal notes.
repo | mem0 | https://github.com/mem0ai/mem0 | Mem0 | A memory layer for agents if you want a library instead of plain files.
```

```quiz
Why keep the raw sources next to the wiki? | So the agent can re-ingest them if the wiki is rebuilt ; To save disk space on the notes folder ; So pages link to each other automatically ; So claims can be traced and errors caught | 3 | Summaries can drift. Raw sources let you verify what a page claims.
What does the control file do? | It tells the agent how to file and answer ; It holds the notes themselves inside one file ; It encrypts the notes folder so others cannot read it | 0 | It holds the rules the agent follows each session, such as how to ingest, name, link and answer.
Your wiki says a contract allows 30-day cancellation. What is the safest way to confirm it? | Ask the agent the same question again ; Open the raw contract and read the clause ; Check that the page has links to other pages | 1 | A summary can change wording, so exact claims are checked against the raw file.
```

```interview
How does the wiki pattern work? | It has three parts: a raw folder of sources, a wiki folder of linked pages the agent writes, and a control file such as CLAUDE.md that holds the rules. When I ingest a source, the agent reads it, finds the topics it covers, edits or creates the matching pages, and records where each claim came from. Later questions are answered from the short wiki pages instead of the full sources. It is context engineering applied to my own notes, so each query reads a small structured view.
Maintain a wiki, or just search the raw files? | A wiki is worth it when the material is large, grows over time, or I will return to it for months. For three short articles and one detail, pasting them into a chat is enough, and building a wiki is overkill. A folder of raw files searched on demand needs less upkeep but is slower, and links between documents may be missed. For exact wording such as a contract clause, I search the raw file, because a summary can change the wording.
A wiki page makes a claim about a contract that you are not sure of. What do you check? | I open the raw source the page names and compare the claim against it, since a summarizer can introduce errors that later get cited as fact. I also look for pages that cite no source, two pages that disagree, and old pages that new material should have changed but did not. Asking a question I already know the answer to is a quick check of the wiki as a whole. If the page is wrong, I keep the raw source and fix the page from it.
```

```story
You read fifty articles about a topic and forget most of them. Someone set up a folder where each new article is dropped in and an assistant updates a small wiki: a page per concept, linked to the others, with sources noted. A month later they can ask "what do we know about X and where did it come from?" and get a real answer.
```

