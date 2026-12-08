# why-evals | Why evals come first | 1 | 12
An eval is a repeatable test for AI output. Without one, you are judging each change by a few examples you happened to try, and a demo only shows the cases that worked.

## What it is
You collect example inputs, decide what a good output looks like, and score the system's outputs automatically or with a rubric. Run it before and after every change to a prompt, model or tool. Anthropic's guide to agent evals reports the same: without evals, teams get stuck fixing production failures, where one fix creates others.

```mermaid The eval loop: score a fixed set of examples, change one thing, then score the same set again
flowchart TD
  X[Example inputs] --> R[Run the system]
  R --> S[Score each output]
  S --> P[Pass rate]
  P --> C[Change prompt, model or tool]
  C --> R
  class P focus
```

## Two kinds of check
Code-based checks cover what is deterministic: valid JSON, the right field, the tests pass. Judgment-based checks cover what is not: is the summary accurate, is the tone right. Those use human review, a labeled dataset or a model acting as the grader. Use code checks wherever you can, since they are cheap and exact.

## Start small
Ten to fifty real examples, including the failures you have already seen, are enough to begin. Add every new bug you find as a new test case. The set grows with the product.

## A worked example: your first test set
Collect 30 real or realistic questions. For each, write what a good answer must contain (the refund window is 30 days) and what it must not (a promise of free shipping). Run the bot. Score each answer pass or fail. You now have a number: 22 of 30, 73 percent. Change the prompt, rerun, and see if it moved. That is the whole loop.

## Where evals pay off
Choosing between models, changing a prompt without fear, catching regressions when a provider updates a model, and persuading others with data instead of opinions. For retrieval, [Evaluating RAG](/ai/docs/rag-quality/rag-evaluation) scores retrieval and generation apart.

## How to read a small change
Say 22 of 30 cases pass before your edit and 24 of 30 pass after. That is 73 percent against 80 percent. It looks like progress, but one case flipping moves the score 3.3 points. With only 30 cases, the score can easily wobble by about 8 points just from which cases you happened to pick (statisticians call this the standard error). Run-to-run variation in a non-deterministic system, one that can give a different answer to the same input, comes on top of that. A 7 point gain is inside that noise.

```mermaid How much the pass rate wobbles shrinks slowly with more cases, for a pass rate near 73 percent
xychart-beta
  x-axis "test cases" [10, 30, 100, 300, 1000]
  y-axis "standard error, percentage points" 0 --> 16
  bar [14.0, 8.1, 4.4, 2.6, 1.4]
```

To check, run the unchanged system twice and compare. If it passes 22 once and 25 the next time, a gain of two cases means nothing. Trust a change when the gain is clearly larger than that gap, or when you add more cases until it is.

## What goes wrong: tuning to the test
You rewrite the prompt until all 30 cases pass, one failing case at a time. The prompt now quietly contains fixes for those exact questions. Symptom: the set scores 29 of 30 while real users still complain.

To confirm, set 10 of your 40 cases aside before you start and never look at them while editing. Invented numbers for illustration: 29 of 30 on the cases you tuned against, but 6 of 10 on the ones you set aside. A gap that big says the prompt was fitted to the cases it saw. With only 10 set-aside cases the score is rough, so treat it as a warning, not an exact figure.

## Common mistake
Waiting for a perfect test set. Start with ten cases, add every new failure you meet.

```resources
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | The practical case, with a worked example of building the loop.
article | Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Anthropic | Graders, tasks and trials, and how to evaluate agents.
article | A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | Hamel Husain | Error analysis first, then metrics and tooling.
repo | promptfoo | https://github.com/promptfoo/promptfoo | promptfoo | Open-source test runner for prompts, models and agents.
```

```quiz
A prompt change takes your test set from 22 of 30 passing to 24 of 30. What should you do first? | Ship it, since it improved by 7 points ; Run the unchanged prompt again to see how much the score moves alone ; Delete the 6 failing cases so it passes more | 1 | With 30 cases the score can wobble by about 8 points, so a 2-case gain may be noise. Rerunning the unchanged system shows the size of that wobble.
Which kind of check should you prefer when you can? | Code checks, which are exact ; Model grading, which is flexible ; Human review, which is thorough | 0 | Deterministic checks are fast and unambiguous. Save judgment for what code cannot check.
You change a prompt and answers look better in three tries. What should you do before shipping? | Ship it, since three tries is enough ; Pick whichever version feels better to you ; Run a test set and compare pass rates | 2 | A fixed set shows whether the change helps across cases, not just the ones you tried.
```

```interview
What is an eval, and why is a demo not enough | An eval is a repeatable test for AI output: a fixed set of example inputs scored the same way each time. A demo shows the system can work once, while an eval shows how often it works. Without one I am judging each change by a few examples I happened to try. I start with ten to fifty real examples, including the failures I have already seen.
When do you use a code check over a model or human judge | I use a code check wherever the answer can be turned into a rule, because it is cheap and exact: valid JSON, the right field, the tests pass. Judgment-based checks are for what code cannot see, like whether a summary is accurate or the tone is right, and those use human review or a model grader. I take code first and judgment only where a rule cannot reach.
Your pass rate moves from 22 of 30 to 24 of 30 after a prompt change. What do you check first | I rerun the unchanged system to see how much the score moves on its own. With 30 cases, one case flipping moves the score 3.3 points and the standard error is about 8 points, so a 7 point gain sits inside the noise. If the unchanged run passes 22 once and 25 the next time, a two case gain means nothing. I add more cases until a real gain stands out.
```

```story
A team demos their new support bot to executives. It answers five hand-picked questions perfectly and everyone applauds. In week two real customers ask things the team never tried, and 30 percent of answers are wrong. The demo proved the bot could work once. A test set would have measured how often it does.
```

# eval-types | Kinds of evals: code, model and human | 2 | 12
Pick the cheapest check that can reliably tell good from bad, and combine kinds.

## The three kinds
Deterministic evals use code: valid JSON, the right field, an exact answer, a regular expression, unit tests passing, a SQL query returning the expected rows. They are fast, cheap to run and exact about the rule you wrote, though they can only check what you can turn into a rule. Model-based evals use a model with a rubric to judge qualities such as faithfulness or tone. They scale, but need checking against human labels. Human evals use people for the final word: expert review, side-by-side comparison, user ratings. They are the most trustworthy and the slowest.

## Combining them
Run deterministic checks on every change, model-based checks on every release candidate, and human review on samples and on disagreements. Have people label a sample of outputs, run the model judge on the same sample, and compare. Where they disagree, fix the judge's rubric until it agrees with the people most of the time. This is what "calibrating" the judge means here. After that, the judge can cover far more outputs than people can.

```mermaid Cheap code checks run on every change, and the costlier checks run less often. Each kind runs on its own schedule. An output does not have to pass through all three.
flowchart TD
  C[Change] --> D[Code checks, every change]
  D --> M[Model checks, release candidates]
  M --> H[Human review, samples and disagreements]
  H -.->|labels check the judge| M
  class D good
  class H focus
```

The table compares the three kinds on what they cost and when to run them.

| Kind | Speed | Cost | Trust | Run it |
|---|---|---|---|---|
| Code check | Instant | Almost free | Exact for the rule you wrote | On every change |
| Model judge | Seconds | Tokens per verdict | Needs checking against human labels | On release candidates |
| Human review | Slow | A person's time | Highest | On samples and disagreements |

## Metrics
Choose metrics that match the task. Accuracy or F1 for sorting items into labels, such as spam or not spam (both are explained in the precision and recall section below). Pass rate for code: the share of tests that pass. Recall at k for search: how often the right document is in the top k results. Win rate for comparisons: how often judges prefer answer A over answer B. Track cost and latency alongside quality. A better score that doubles cost may not be better.

## A worked example: one task, three checks
Task: summarize a meeting. Code check: the summary is under 150 words and mentions every attendee's name. Model check: a judge with a rubric asks whether every action item in the notes appears in the summary. Human check: a manager reads ten summaries a week and marks the ones they would send. Code checks run on every change, the judge on every release candidate, and the manager on a sample.

## When a code check lies
Code checks are exact about the rule you wrote, not about what you meant. Suppose the rule is "the answer equals Paris". The reply "The capital is Paris." fails it, though it is correct. The opposite also happens: a summary under 150 words that names every attendee passes, even if it is nonsense.

Symptom: code checks and your own reading disagree on some outputs. Confirm by reading ten failures and ten passes. Fix the rule, for example by checking that the answer contains the key fact, and add a model or human check for what the rule cannot see.

## Precision and recall by example
Accuracy can hide a useless system. Take 100 emails, 5 of them spam. A filter that flags nothing is right 95 times, so accuracy is 95 percent, yet it catches no spam.

Now a filter flags 10 emails and 4 are truly spam. Precision is the share of flags that were right: 4 of 10, or 40 percent. Recall is the share of real spam it found: 4 of 5, or 80 percent. Which matters more depends on the cost of each mistake. Blocking a real email may hurt more than letting spam through.

The table counts all 100 emails for that filter. Precision reads the Flagged column, 4 of 10. Recall reads the Really spam row, 4 of 5.

| | Flagged | Not flagged | Total |
|---|---|---|---|
| Really spam | 4 | 1 | 5 |
| Not spam | 6 | 89 | 95 |
| Total | 10 | 90 | 100 |

Accuracy for this filter is (4 + 89) out of 100, 93 percent, which is lower than the 95 percent of the filter that flags nothing.

## Common mistake
Trusting a model judge you have never compared with people. Symptom: the judge gives most outputs a high score while users still complain. Check: label 20 outputs yourself, run the judge on the same 20, and count the disagreements.

```resources
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | Three levels: unit tests, human and model review, then A/B tests. Also shows how to align a model judge with human labels.
repo | DeepEval | https://github.com/confident-ai/deepeval | Confident AI | Unit tests and metrics for LLM apps.
repo | promptfoo | https://github.com/promptfoo/promptfoo | promptfoo | Declarative test cases across models and prompts.
article | Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Anthropic | Graders of each kind.
```

```quiz
A filter flags 20 emails and 15 are really spam. There are 30 spam emails in all. What is its recall? | 50 percent ; 75 percent ; 15 percent | 0 | Recall is the share of real spam that was found: 15 of 30, or 50 percent. 75 percent is the precision, 15 of 20.
Your model judge says 90 percent of answers are good, but you have never compared it with people. What is the first step? | Switch off the judge and use code checks only ; Label a sample by hand and measure how often the judge agrees ; Run the judge on more outputs to get a bigger average | 1 | A judge is only worth trusting once it agrees with people on a sample. Without that, the 90 percent may mean nothing.
A summary must name every attendee. Which check is cheapest and exact? | A model judge scoring each one ; A manager reading each summary ; A code check for each name | 2 | When the rule is exact, test it in code.
```

```interview
What are the three kinds of eval and when does each run | Deterministic evals are code checks, model-based evals use a model with a rubric, and human evals use people for the final word. I run code checks on every change, the model judge on every release candidate, and people on samples and on disagreements. The rule is to pick the cheapest check that can reliably tell good from bad, then combine kinds.
When would you choose a model judge over a human reviewer | The judge scales, covering far more outputs than people can, at token cost per verdict, and it can judge faithfulness or tone where code cannot write a rule. Human review is the most trustworthy and the slowest, so I use it on samples and where the judge and the people disagree. The judge only earns that scale after I calibrate it against human labels.
Your code check requires the answer to equal Paris and the reply is "The capital is Paris." What do you do | I read ten failures and ten passes to confirm the pattern, then fix the rule so it checks that the answer contains the key fact. The opposite also happens, where a summary under 150 words that names every attendee passes even if it is nonsense, so I add a model or human check for what the rule cannot see. A code check is exact about the rule I wrote, not about what I meant.
```

```story
A baker checks bread three ways. A thermometer says whether it is baked through: a fixed rule, the same answer every time. An assistant who has been given a scorecard (smell, crust, crumb) tastes every loaf and scores it quickly, but the baker has to check now and then that the assistant scores like a real expert. The baker herself tastes a few loaves and listens to the customers who complain, and that is the final word. Code checks, model judges and human reviewers work the same way.
```

# error-analysis | Error analysis | 2 | 15
Before building metrics, read your failures. A pile of real examples tells you what to measure.

## The method
Collect a sample of real traces, the full record of each run including inputs, tool calls and outputs. Read them one by one and write a short note on what went wrong in each. After around fifty (a common starting size, not a rule), group the notes into categories such as "wrong tool", "ignored the instruction", "stale source". Count each category. The largest ones are what you fix first, and each category becomes an automated check.

```mermaid Error analysis turns a pile of traces into counted categories, and each category becomes a test
flowchart TD
  T[Sample real traces] --> N[Write a note per trace]
  N --> G[Group notes into categories]
  G --> K[Count each category]
  K --> F[Fix the largest first]
  F --> A[Add a check per category]
  F -.->|read again| T
  class K focus
```

## Why it works
Generic metrics such as "helpfulness score" miss your product's specific failures. Reading traces finds them. It also builds the intuition to write good graders and good prompts. Do it again after each round of fixes, because new failure modes appear once the old ones are gone.

## A worked example: fifty traces
Open fifty failed conversations. Next to each, write one line: "ignored the date filter", "quoted an old policy", "called the wrong tool", "answered a question it should refuse". Group the lines. Counts: old policy 17, wrong tool 11, ignored filter 9, other 13. Fix "old policy" first (probably stale documents). The 13 in "other" deserve a second look later: reread them and see if two or three more categories hide in there. Then rerun and read another fifty.

```mermaid Counts from the fifty traces show where to start, with old policy the biggest group
xychart-beta
  x-axis "failure category" ["Old policy", "Wrong tool", "Ignored filter", "Other"]
  y-axis "traces" 0 --> 20
  bar [17, 11, 9, 13]
```

## The full procedure
1. Sample. Take about 50 traces. Mix random ones with flagged ones (thumbs-down, a failed code check, an escalation to a human). Say which is which, because flagged traces overstate failure rates. Keep the sample fixed while you label.
2. Open coding. Read each trace and write one free-text note about the first thing that went wrong. Do not use a category list yet. Pre-made labels make you see what you expected. Traces with no failure get the note "ok".
3. Group. Read all notes, cluster similar ones and name each cluster for one fixable cause. This is often called axial coding. Rename and split as you go.
4. Count. Relabel every trace with its final category and tally. The tally must add up to the number of traces.
5. Rank by frequency times severity. Give each category a severity from 1 (cosmetic) to 3 (wrong action or wrong fact the user may act on), then multiply by the count.
6. Fix, then repeat on a fresh sample.

## A worked ranking
Using the fifty traces from the example above, with invented severities:

| Category | Traces | Severity | Count x severity |
|---|---|---|---|
| Old policy | 17 | 2 | 34 |
| Ignored filter | 9 | 3 | 27 |
| Wrong tool | 11 | 1 | 11 |
| Other (not yet split) | 13 | not scored | none |

The counts add to 17 + 11 + 9 + 13 = 50. By count alone the order is old policy, other, wrong tool, ignored filter. After weighting, ignored filter moves above wrong tool, because a skipped date filter returns wrong data the user may act on while a wrong tool, in this example, is caught and retried by the agent. Severity is your judgment, so write down why you chose each number.

## How sure are the counts
Fifty traces is a small sample. If 17 of 50 traces show old policy, the rate is 34%, and the usual 95% interval from the binomial formula is about plus or minus 13 points (1.96 x the square root of 0.34 x 0.66 / 50, which is 0.13). Use the counts to order work, not to promise a fix rate. Re-count after each fix on new traces.

## Make each category a test
For every category, add two or three real examples to the test set. Run those tests on every change, and the same mistake is much less likely to return unnoticed.

## How to write a good note
One trace often has several problems. Note the first thing that went wrong, because later errors often follow from it. If the search returned an old policy, the answer was wrong and the tone was confident. Label it "old policy", not three separate failures.

Write what happened, not a judgment. "Quoted the 2022 return window" is useful. "Bad answer" is not, and it cannot be fixed or counted.

## When to stop reading
Stop when new traces stop producing new categories. Invented numbers: the first 30 traces give six categories, the next 20 add one. That is a good sign you have seen most of the common failures.

## What goes wrong: categories nobody agrees on
Symptom: the biggest group is "other" or "bad answer". Confirm by having a colleague label the same 20 traces without seeing your labels. If you differ on many of them, the category names are too vague. Split them until two people pick the same label.

Another trap is reading only conversations with a thumbs-down. Unhappy users are a biased sample, so also read some random ones.

## When reading traces is not enough
If failures are rare, say 1 in 500, a random sample of 50 may show none. Pull traces that a cheap code check or a user report already flagged. If the product has no users yet, there are no traces. Write realistic inputs yourself first.

## Common mistake
Starting with abstract scores like "helpfulness 7 out of 10" before reading a single trace.

```resources
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | Includes the look-at-your-data loop.
article | A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | Hamel Husain | Error analysis, with examples of what to count.
repo | Arize Phoenix | https://github.com/Arize-ai/phoenix | Arize | Open-source tracing and evaluation UI for inspecting runs.
```

```quiz
What is a trace? | A step-by-step record of one run ; One summary score for the whole run ; A bug report written by a user | 0 | You read traces to see how a run went wrong.
What do you do with failure categories? | Send them to the vendor and wait ; Count them, fix the biggest first ; Fix the most recent one, then stop | 1 | Counting directs effort and the categories become tests.
After 50 traces your biggest group is "other" with 20 notes. What do you do first? | Delete it, since it is not a real failure ; Fix that group, because it is the biggest ; Reread the notes and split them into clearer groups | 2 | A catch-all that big means the labels are too vague to act on. Split it until each label names one thing you could fix.
```

```interview
What is error analysis and how do you run it | I collect a sample of real traces, read them one by one, and write a short note on the first thing that went wrong in each. After around fifty, a common starting size but not a rule, I group the notes into categories and count them. I rank the categories by count times severity, so a rarer failure that returns wrong data a user acts on can outrank a common cosmetic one. Each top category becomes an automated check, and I repeat on a fresh sample after fixing.
How do you write the note when one trace has several problems | I write down the first thing that went wrong, because the later errors usually follow from it. If the search returned an old policy, the answer was wrong and the tone was confident, but I label it old policy rather than three separate failures. I also write what happened instead of a judgment: "quoted the 2022 return window" is useful, "bad answer" cannot be fixed or counted.
After fifty traces your biggest group is other with 20 notes. What do you do first | A catch-all that big means the labels are too vague to act on, so I reread those notes and split them until each label names one thing I could fix. To confirm, I have a colleague label the same 20 traces without seeing my labels, and if we differ on many the categories need splitting. I also check that I am not reading only thumbs-down conversations, because unhappy users are a biased sample.
```

```story
A restaurant owner reads fifty customer comments and groups them: 18 say slow service, 9 say cold food, 4 mention noise. They fix service first. Reading real failures and counting them beats guessing what to improve. AI teams who skip this spend weeks tuning things that were never the problem.
```

# eval-sets-from-production | Building eval sets from production traces | 3 | 20
An eval set is only as good as the cases in it. Build yours from real traces, label them pass or fail with a reason, include rare costly cases, and keep part of the set untouched so you do not tune to it.

## What it is
A golden set is a fixed collection of inputs with a known verdict, run after every change. For a passage ranking, grade each one and score nDCG, as [nDCG and golden sets](/ai/docs/rag-quality/ndcg-and-golden-sets) shows. [Error analysis](/ai/docs/evals/error-analysis) tells you which failures exist. This lesson covers turning traces (see [Tracing and observability](/ai/docs/evals/observability)) into a set you can rerun. With no users yet, write realistic inputs yourself. With users, the traces are the better source: they hold phrasing and edge cases you would not think of.

```mermaid From production traces to a set you can trust, and back again through new failures
flowchart TD
  T[Production traces] --> S[Sample, stratified]
  S --> L[Label pass or fail plus reason]
  L --> D[Dev set: you tune against it]
  L --> H[Held-out set: untouched until a release check]
  D --> C[Change prompt or model]
  C --> R[Score on dev set]
  R --> V[Check on held-out set]
  V --> P[Ship]
  P --> T
  class H focus
```

## Sampling and stratifying
A random sample shows the common cases and misses the rare ones. Rare does not mean harmless: a refund request that should escalate to a human may be 1 in 200 traces and the costliest failure you have. So stratify, which means splitting traces into groups and sampling from each group on purpose. Useful groups: intent or topic, input length, language, tool used, a thumbs-down or complaint, and a flag from a cheap code check. Take a fixed number from each group, then add a smaller purely random slice so you still see what you did not think to group.

Stratified sampling changes the meaning of the score. If rare cases are 20 percent of the set but 1 percent of traffic, the set pass rate is not the production pass rate. Report it per group, and weight by traffic share if you need one production estimate.

## Labels: pass or fail, plus a reason
Label each case with a binary verdict and a one-line reason ("quoted the 2022 return window"). The reason is what lets someone else audit the label and what you turn into a rubric for a [judge](/ai/docs/evals/llm-as-judge). Skip 1 to 5 scales: two people disagree on what a 3 means far more often than on pass or fail.

## Agreement between labelers
Have two people label the same 100 traces. Raw agreement flatters you when most cases pass. Cohen's kappa corrects for the agreement expected by chance: kappa = (observed agreement - chance agreement) / (1 - chance agreement).

## A worked example: kappa
An invented example. Two labelers, 100 traces. Both say pass on 70, both say fail on 10, A passes and B fails on 10, A fails and B passes on 10.
1. Observed agreement: (70 + 10) / 100 = 0.80.
2. Each labeler passes 80 of 100, so chance of both saying pass is 0.8 x 0.8 = 0.64, and both saying fail is 0.2 x 0.2 = 0.04. Chance agreement is 0.68.
3. Kappa = (0.80 - 0.68) / (1 - 0.68) = 0.12 / 0.32 = 0.375.

80 percent agreement sounds fine, but kappa of 0.375 says much of it is chance. Read the 20 disagreements, rewrite the criterion until two people converge, then relabel. Do not treat a kappa threshold as a rule: what matters is that disagreements shrink and the rubric sharpens.

## Size, refresh and the flywheel
There is no correct size. Start with 30 to 50 cases (not a rule), then grow until the noise in your score is smaller than the changes you care about (see [Why evals come first](/ai/docs/evals/why-evals) for the arithmetic). Refresh on a schedule, since users, documents and models change: retire cases that no longer match traffic, and add new traces.

The data flywheel is the loop in the diagram. Each production failure, complaint or red-team finding becomes a labeled case that guards against it from then on, and the set grows toward what your users actually do. Also feed the cases to [regression testing](/ai/docs/evals/regression-testing).

## Keeping a held-out set
Split the labeled cases before you start tuning, for example 70 dev and 30 held-out. Iterate on the dev set only. Look at the held-out score at release checks, and do not read its failures while editing. If you do read them, they are dev cases now: draw fresh held-out cases from newer traces.

## What goes wrong
Leakage. The same conversation appears in dev and held-out because you split by trace and one user sent five near-identical messages. To confirm, search the held-out inputs for near duplicates of dev inputs, and split by user or session rather than by message.

Stale sets. Invented numbers: 94 percent on the set, with complaints rising. Sample 30 fresh traces, label them, and compare; if they score 78 percent, the set stopped representing traffic.

## Common mistake
Labeling only failures. A set with no passing cases cannot show a change that breaks working behaviour.

```resources
article | A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | Hamel Husain | Error analysis on real conversation logs, with an example of turning a failure into a test.
article | Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Anthropic | Where tasks come from and how teams build and maintain them.
```

```quiz
Rare cases are 20 percent of your set but 1 percent of traffic. What does the set pass rate mean? | It equals the production pass rate on live traffic ; It is not the production rate, so read per group ; It only matters if above 90 percent | 1 | Oversampling rare cases shifts the overall number, so read it per group or weight it by traffic share.
Two labelers agree on 80 of 100 traces and kappa is 0.375. What should you do? | Treat 80 percent as good enough and move on ; Drop every label they disagreed on and continue ; Read the disagreements and sharpen it | 2 | A low kappa says much of the agreement is chance, so fix the rubric, then relabel.
When should you look at the failures in your held-out set? | Never while editing, only at release checks ; After every prompt edit, to see what broke next ; Whenever the dev set score stops improving | 0 | Reading them while editing turns them into dev cases, and you lose an unbiased check.
```

```interview
How do you build an eval set from production traces? | I sample traces and stratify them, which means taking a fixed number from groups such as intent, input length, language and thumbs-down, plus a smaller random slice. I label each as pass or fail with a one-line reason, then split into dev and held-out before I start tuning. I report the score per group, because oversampling rare cases means the set pass rate is not the production rate.
Why use Cohen's kappa instead of raw agreement? | Raw agreement is inflated when most cases pass, because labelers agree by chance. Kappa subtracts the chance agreement: in my example 80 percent observed with 68 percent expected by chance gives 0.12 divided by 0.32, which is 0.375. A low kappa tells me the criterion is vague, so I read the disagreements and rewrite it.
Your set scores 94 percent but complaints are rising. What do you do? | I suspect the set no longer matches traffic. I sample 30 fresh traces, label them with the same rubric and compare. If they score much lower, I refresh the set by adding new cases, retiring stale ones, and making sure failures from complaints become new cases. I also check for leakage between dev and held-out.
```

```story
A school gives the same practice exam every year, and teachers coach students on those exact questions. Scores climb while the final results do not. A team that tunes a prompt against one fixed set does the same thing. Keeping a held-out set, and refreshing both from real traces, is the fresh exam.
```

# online-evals-and-red-teaming | Online evals, A/B tests and red teaming | 3 | 20
Offline evals tell you a change looks safe on known cases. Online evals measure it on live traffic, and red teaming looks for failures nobody has thought of yet.

## What it is
An offline eval runs a fixed set before release (see [Regression testing](/ai/docs/evals/regression-testing)). An online eval scores real traffic after or during release. You need both: the offline set cannot contain what users will do next week. Online scoring uses the [traces](/ai/docs/evals/observability) you already store. A cheap code check or a [judge](/ai/docs/evals/llm-as-judge) scores a sample of live runs, and the scores go on a dashboard with alerts.

```mermaid A new version moves from offline eval to shadow mode to a small A/B test to full rollout, with guardrail metrics watched at every step
flowchart LR
  O[Offline eval] --> SH[Shadow mode]
  SH --> AB[A/B test on a slice]
  AB --> FULL[Full rollout]
  AB -.->|guardrail breached| RB[Roll back]
  class AB focus
  class RB bad
```

## Feedback signals
Signals from users are noisy but free. Explicit ones: thumbs up or down, a rating, a written complaint. Implicit ones: the user rephrases the question, copies the answer, abandons the chat, escalates to a human, or edits the draft you gave them. Treat each as a pointer, not a verdict. Few users click thumbs, and the ones who do are not typical, so a thumbs-down is a biased sample (the same warning as in [Error analysis](/ai/docs/evals/error-analysis)). Route flagged traces to a person, label them, and add them to your set (see [Building eval sets from production traces](/ai/docs/evals/eval-sets-from-production)).

## Shadow mode
Shadow mode runs the new prompt or model on real inputs beside the live one, stores its output, and shows users nothing. You compare the two outputs offline, using a judge or a person on a sample. It costs extra model calls and reveals failures on real traffic at no user risk. It cannot show how users react, since they never see the output.

## A/B tests of prompts or models
Send a random share of users to version B, the rest to version A, and compare one pre-chosen primary metric: task success rate, escalation rate or a judge pass rate. Randomize by user, not by message, so one person does not see both versions.

The comparison is a difference of two proportions. Its noise (standard error) is the square root of p1(1-p1)/n1 + p2(1-p2)/n2.

## A worked example: is 5 points real?
An invented example. A passes 70 percent and B passes 75 percent.
1. With 200 users per arm: 0.7 x 0.3 / 200 = 0.00105 and 0.75 x 0.25 / 200 = 0.0009375. Sum 0.0019875, square root 0.0446, so about 4.5 points.
2. A 5 point gain is about 1.1 standard errors. Differences under roughly two standard errors (about 9 points here) are easily chance.
3. With 1,000 users per arm the sum is 0.00021 + 0.0001875 = 0.0003975, square root 0.0199, so about 2 points. Now 5 points is about 2.5 standard errors: much harder to explain as luck.

Roughly, quadrupling the sample halves the noise. Decide the sample size and the metric before you look, and do not stop the test the first time B is ahead, since early peeks find false winners.

## Guardrail metrics
A guardrail metric is one that must not get worse while you improve the primary one. Examples: cost per request, latency, refusal rate, rate of policy violations and escalations. B can win on success rate while doubling latency. Set a limit for each before the test, and roll back when one is breached. See [Guardrails and human approval](/ai/docs/safety/human-in-the-loop) for runtime checks.

## Red teaming
Red teaming is deliberate adversarial testing: people try to make the system fail in ways ordinary users would not. Who: engineers who did not write the prompt, security staff, domain experts who know what a harmful answer looks like, and sometimes outside testers. Categories to try can follow OWASP's Top 10 for LLM applications (2025 edition, from the OWASP Gen AI Security Project, as of December 2026): prompt injection, sensitive information disclosure, improper output handling, excessive agency, system prompt leakage, misinformation and unbounded consumption. OWASP's own prompt injection page lists adversarial testing and attack simulation among its mitigations, and says it is unclear whether foolproof prevention exists. So you test, you do not assume. Start from [Prompt injection and the lethal trifecta](/ai/docs/safety/prompt-injection).

Every finding becomes a regression test: record the exact attack input, the unsafe behaviour and the expected safe one, add it to the set with a reason, and rerun it on every change.

## What goes wrong
Metric gaming: the primary metric rises but real quality does not, for example a judge that rewards longer answers. Confirm by reading 30 B outputs the metric liked best. Peeking: the test is called early. Confirm by checking whether the sample size was fixed beforehand.

## Common mistake
Shipping on a gain smaller than the noise, or running red teaming once and never turning the findings into tests.

```resources
docs | OWASP Top 10 for LLM Applications | https://genai.owasp.org/llm-top-10/ | OWASP Gen AI Security Project | The current list of ten risk categories, 2025 edition.
docs | LLM01:2025 Prompt Injection | https://genai.owasp.org/llmrisk/llm01-prompt-injection/ | OWASP Gen AI Security Project | Description of the risk and mitigations, including adversarial testing.
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | Tracing and looking at live data as part of the eval loop.
```

```quiz
A passes 70 percent and B passes 75 percent with 200 users each. Noise is about 4.5 points. What does this say? | B is clearly better, since 5 is above 4.5 ; The 5 point gap is within noise, so collect more data ; B is worse, since the sample is small | 1 | The gap is about 1.1 standard errors, and under roughly two it is easily chance.
Why set guardrail metrics before an A/B test? | They raise the main metric faster ; They replace the need for a sample size ; Winning on one metric may hurt another | 2 | Guardrails such as latency, cost and violation rate set limits that trigger a rollback.
What do you do with a successful red-team attack? | Record it as a regression test and rerun ; Patch the prompt once and then move on ; Delete the trace so it cannot leak out | 0 | A finding that is not turned into a test can return unnoticed after the next change.
```

```interview
What is the difference between offline and online evals? | Offline evals run a fixed set before release, so they catch regressions on known cases. Online evals score a sample of real traffic, using code checks or a judge, plus feedback such as thumbs-down, rephrasing or escalation. I need both, because the fixed set cannot contain what users will do next week.
How do you decide if a prompt B beats prompt A in an A/B test? | I pick one primary metric and the sample size before looking, randomise by user, and do not stop early when B pulls ahead. The noise of a difference of two proportions is the square root of p1(1-p1)/n1 plus p2(1-p2)/n2. With 70 and 75 percent at 200 users per arm that is about 4.5 points, so a 5 point gain is only about 1 standard error. At 1,000 per arm the noise is about 2 points, so the same gain is about 2.5 standard errors and I would call it real if guardrails such as cost and latency held.
How would you red team a support bot before launch? | I get people who did not write the prompt to attack it across categories like prompt injection, sensitive information disclosure, excessive agency and system prompt leakage, from the OWASP list. Each successful attack becomes a regression test with the exact input and the expected safe behaviour. I rerun those on every change, since OWASP itself says foolproof prevention may not exist.
```

```story
A bakery tests a new recipe on the staff first, then hands out samples to a few customers, then sells it in one shop before all ten. Meanwhile one employee keeps trying to ruin the recipe on purpose, with wrong oven temperatures and swapped ingredients, to see what breaks. Online evals, shadow mode and red teaming play the same three roles for a model.
```

# llm-as-judge | LLM as judge | 2 | 12
A model can grade outputs at scale, but only after you check the grader against human judgments.

## What it is
You prompt a model with the input, the output and a rubric, and ask for a verdict. It is useful for questions code cannot answer, such as whether a summary is faithful to its source. Prefer a binary pass or fail on one narrow criterion over a one to ten score, since scores are noisy and hard to act on.

## Make it trustworthy
Calibrating a judge means checking its verdicts against your own labels and adjusting the rubric until they match. Label a sample, run the judge on it, measure agreement and how many bad cases it caught, then fix the rubric where you differ. Use a separate model or prompt from the one that generated the output. Judges often favor answers that look like their own, though studies disagree on how strong this is, so it is cheap to avoid. Keep checking agreement over time, because the system and the data drift.

```mermaid Calibrating a judge: compare its verdicts with your own labels, read the disagreements, fix the rubric, and run it again
flowchart TD
  L[Your labels on a sample] --> C[Compare verdicts]
  J[Judge runs on same sample] --> C
  C --> D[Read the disagreements]
  D --> R[Fix the rubric]
  R -.-> J
  class C focus
```

## A worked example: a narrow rubric
Question for the judge: "Does the answer contain any claim that is not supported by the source text? Reply PASS or FAIL and quote the unsupported claim if any." Run it on fifty answers you have already labeled. If it agrees on 46 of 50, look at the four disagreements and adjust the rubric. Check that those 50 include enough bad answers (at least 10 or so), or 46 of 50 tells you little. Then run it on thousands.

## Biases to watch
Judges prefer longer answers, often favor their own style, and can be swayed by confident tone. Use a different model than the one that wrote the answer, compare pairs in both orders, and keep spot-checking.

## Agreement can fool you
Suppose you label 50 answers and 45 are good, 5 are bad. A judge that always says PASS agrees with you on 45 of 50, which is 90 percent. It catches nothing.

The table lays out the judge that always says PASS. Agreement looks high, yet the Bad row shows the judge said FAIL on none of the 5.

| Your label | Judge says PASS | Judge says FAIL |
|---|---|---|
| Good (45 answers) | 45 | 0 |
| Bad (5 answers) | 5 | 0 |

Agreement: 45 + 0 = 45 of 50, 90 percent. Bad answers caught: 0 of 5.

So also count the cases that matter. Of the 5 bad answers, how many did the judge mark FAIL? If it caught 2, it found 40 percent of the failures, however high the agreement looks. Check both numbers.

## Testing for order bias
When a judge compares two answers, the position can sway it. To measure this, run each pair twice with the order swapped. Invented numbers: of 20 pairs, the judge picks the same answer both ways in 12. The other 8 flipped with order, so 40 percent of its verdicts are partly noise.

Fixes: count a pair as a win only when the judge picks the same answer in both orders, and call the rest ties.

## When a judge is the wrong tool
A judge cannot check facts it cannot see. Asked "is this answer correct?" with no source, it guesses from its own memory. Give it the source text or a reference answer, or use a code check when the answer is exact, like a date or a number. On a RAG app it also checks grounding and citations, as [Comparing models on a RAG app](/ai/docs/rag-quality/comparing-models-on-rag) shows.

## Common mistake
Scores from 1 to 10 are noisy and hard to act on; pass or fail on one criterion.

```resources
article | Using LLM-as-a-Judge For Evaluation: A Complete Guide | https://hamel.dev/blog/posts/llm-judge/ | Hamel Husain | Binary judgments and calibrating against a domain expert.
paper | Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena | https://arxiv.org/abs/2306.05685 | Zheng et al. | Measures judge agreement with humans and documents biases.
repo | OpenAI Evals | https://github.com/openai/evals | OpenAI | Framework and registry of evals.
```

```quiz
How do you know your judge is any good? | It matches human labels on a sample ; It sounds confident in its verdicts ; It is a large, expensive model | 0 | Validate the grader against human judgments before trusting its scores.
Why prefer pass or fail to a 1 to 10 score? | It makes the judge run faster on every answer ; Each verdict is clear and less noisy ; Models cannot output numbers at all | 1 | Narrow binary criteria give a clearer signal.
The judge and the writer are the same model. What bias should you expect? | Strictness about every small mistake ; No bias, since they agree on facts ; Leniency toward its own answers | 2 | Judges tend to favor their own style of answer, so use a different judge and spot-check.
A judge says PASS on every answer. You labeled 45 good and 5 bad. Why is its 90 percent agreement misleading? | It missed all 5 bad answers ; It was wrong on 45 answers ; Agreement cannot be computed for PASS | 0 | It marks every answer PASS, so it caught none of the failures even though it agrees on the 45 good ones.
```

```interview
What is LLM as judge and how do you make it trustworthy | I prompt a model with the input, the output and a rubric, and ask for a verdict, which grades things code cannot answer, like whether a summary is faithful to its source. To trust it I calibrate: label a sample myself, run the judge on the same sample, measure agreement and how many bad cases it caught, then fix the rubric where we differ. In the worked example the judge agreed on 46 of 50, so I read the four disagreements before running it on thousands.
Why prefer pass or fail over a one to ten score | A binary verdict on one narrow criterion is clearer and less noisy, and it is easier to act on. Scores from one to ten are noisy and hard to act on. A narrow rubric also tells the judge what to quote, for example the unsupported claim when it says FAIL.
A judge says PASS on every answer and you labeled 45 good and 5 bad. Why is 90 percent agreement misleading | It agrees on the 45 good ones and catches none of the 5 bad ones, so the agreement figure says nothing about the failures. I count both numbers: overall agreement and how many of the bad answers the judge marked FAIL. If it caught 2 of 5, it found 40 percent of the failures however high the agreement looks.
```

```story
A teacher cannot read ten thousand essays, so she trains an assistant to grade them with a checklist. First she grades fifty herself, then compares with the assistant's grades and fixes the checklist where they disagree. A model judge works the same way: it scales you up, but only after you calibrate it.
```

# regression-testing | Regression testing prompts and models | 2 | 12
Every change to a prompt, model, tool or retrieval setting can break something that worked. A fixed test set catches that before users do.

## The loop
Keep a versioned set of cases with expected behavior. Run it on every change in CI. Compare against the last accepted results (the baseline) and block merges that lower the pass rate beyond a threshold you chose. Store the outputs, so a failing case can be opened and read, and a human can accept an intentional change by updating the baseline.

```mermaid A CI gate compares each change with the baseline and blocks the merge when the pass rate drops too far
flowchart TD
  C[Change to prompt or model] --> T[Run test set in CI]
  T --> Q{Past threshold?}
  Q -->|Yes| B[Block the merge]
  Q -->|No| M[Allow the merge]
  B --> O[Open the failing cases]
  class B bad
  class M good
```

## Handling variability
Outputs vary, so a single failure may be noise. Run each case several times and compare pass rates, or lower the temperature (and set a seed where the provider offers one). That reduces variation but rarely removes it, so still run each case several times. Use deterministic assertions where you can and a calibrated judge where you cannot.

## Model upgrades
A new model version is a code change, like a library upgrade. Run the full suite on it and compare cost and speed before switching. Keep the old version as a tested fallback, because providers retire models. After switching, watch production metrics, since your test set will never cover everything.

## A worked example: a CI gate
Test set: 60 cases. Baseline: 55 pass (92 percent). A change drops it to 51 pass (85 percent). The pipeline fails the merge and lists the four newly failing cases. The author looks, finds that a new instruction confused the date format, fixes it, and the suite returns to 55 pass (92 percent). The cost: a few minutes and some tokens.

## Setting the threshold
Run the unchanged system five times on the 60 cases. Invented results: 54, 55, 53, 55 and 54 passes. The spread is two cases, or 3.3 points, with no change at all. A threshold tighter than that blocks good merges at random. Set it above the natural spread, for example 5 points. Five runs underestimate the real spread, so leave some margin.

```mermaid Five runs of the same unchanged system on 60 cases swing by two cases, with invented results
xychart-beta
  x-axis "run" [1, 2, 3, 4, 5]
  y-axis "cases passed out of 60" 50 --> 60
  line "cases passed" [54, 55, 53, 55, 54]
```

## The total can hide swaps
Pass counts can match while the behavior changed. A new prompt fixes 3 old failures and breaks 3 cases that used to pass. The total stays at 55, and the gate stays green.

The table lists only the six cases that changed, three fixed and three broken. Both totals are 55 passes, so only the case-by-case view shows the regressions.

| Case | Old prompt | New prompt | Change |
|---|---|---|---|
| A | Fail | Pass | Fixed |
| B | Fail | Pass | Fixed |
| C | Fail | Pass | Fixed |
| D | Pass | Fail | Regression |
| E | Pass | Fail | Regression |
| F | Pass | Fail | Regression |

So compare case by case, not only the totals. List the cases that went from pass to fail. Those are the regressions, even when other cases improved.

## What goes wrong: the flaky gate
Symptom: the build fails, someone reruns it, it passes, and nobody looks at the failure any more. To confirm, run the same commit five times. If the result changes, the gate is noisy. Run each case three times and take the majority, or replace the noisy checks with exact ones. A gate people learn to ignore is worse than none.

## Common mistake
Updating baselines casually. Only accept a lower score when a person has decided the trade is worth it.

```resources
repo | promptfoo | https://github.com/promptfoo/promptfoo | promptfoo | Runs test suites in CI and compares prompts and models.
article | A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | Hamel Husain | Where test cases come from: real user data when you have it, synthetic cases when you do not.
repo | OpenAI Evals | https://github.com/openai/evals | OpenAI | A framework and registry of tests.
```

```quiz
Two runs of the unchanged system pass 53 and 55 of 60 cases. Which merge threshold is sensible? | Block any drop at all, even one case ; Block drops of 1 point or more ; Block drops larger than the natural spread, such as 5 points | 2 | Unchanged runs already differ by about 3 points, so a tighter threshold blocks good changes at random.
Why run each case several times? | Outputs vary, so one failure may be noise ; Repeated runs warm up the provider's cache ; Later runs are cheaper than the first | 0 | Compare pass rates, not single outcomes.
A provider retires your model version next month. What is the safe approach? | Switch on the retirement date and hope ; Run your suite on the new version ; Wait until users start reporting errors | 1 | Treat a model version change like a library upgrade and test it first.
A new prompt passes 55 of 60 cases, the same as the old prompt. Is it safe to ship? | Only if you check which cases changed ; Yes, because the totals match ; Yes, if temperature is 0 | 0 | Three fixes and three new failures give the same total. Only the case-by-case view shows the regressions.
```

```interview
How does a regression test gate work | I keep a versioned set of cases with expected behavior, run it in CI on every change, and compare against the last accepted results. A drop past a threshold I chose blocks the merge and lists the newly failing cases. Outputs are stored so a person can open the failing case and accept an intentional change by updating the baseline.
How do you set the threshold when outputs vary | I run the unchanged system five times on the set and look at the spread with no change at all. In the worked example the passes were 54, 55, 53, 55 and 54, a spread of two cases or 3.3 points, so a tighter threshold blocks good merges at random. I set it above the natural spread, for example 5 points, and leave margin because five runs underestimate the real spread.
A new prompt passes 55 of 60, the same total as before. Is it safe to ship | Not from the total alone. Three fixes and three new failures give the same 55, so the gate stays green while behavior changed. I compare case by case and list the cases that went from pass to fail, because those are the regressions even when other cases improved.
```

```story
A company upgrades to a newer model because it is advertised as better. Two days later, a prompt that extracted dates correctly starts returning them in a different format, and a downstream report breaks. A saved test set would have flagged it in the pull request, before any customer saw it.
```

# agent-evals | Trajectory evals for agents | 3 | 12
For agents you check two things: whether the final result is right, and whether the path was sound.

## What it is
Output evaluation asks if the final artifact is correct: do the tests pass, is the answer right. Trajectory evaluation inspects the sequence of steps: did the agent choose the right tools, avoid unsafe actions, and skip needless work? An answer that looks right but skipped its verification steps is easy to miss, because it passes casual review.

Anthropic's guidance is to grade the outcome first and add path checks only for rules that matter, such as no forbidden action. A held-out test the agent cannot edit would also catch a deleted test, but a path check tells you it happened.

```mermaid An agent run is checked twice: once on the final result and once on the steps it took
flowchart TD
  T[Task with checkable end state] --> A[Agent run]
  A --> O[Final result]
  A --> P[Steps taken]
  O --> OC[Outcome check]
  P --> PC[Path check]
  OC & PC --> V[Pass rate over several runs]
  class PC focus
```

## How to run them
Define tasks with a checkable end state, such as a database row, a file or a passing test suite. Run each task several times, since agents vary from run to run, and report pass rate. Record the full transcript so you can read failures. Track cost and number of steps as well as success.

## A worked example: scoring a run
Task: "Upgrade the library and keep tests passing." Outcome check: tests pass (yes). Path checks: did it modify test files (yes, 3, suspicious), did it run the tests after the change (yes), did it touch files outside the project (no), how many steps (14), what did it cost ($0.42). Outcome passed, path flagged: someone should read that transcript.

The table scores that run check by check. The outcome passes, but one path check raises a flag.

| Check | Kind | Result | Verdict |
|---|---|---|---|
| Tests pass | Outcome | Yes | Pass |
| Tests run after the change | Path | Yes | Pass |
| Files outside the project touched | Path | No | Pass |
| Test files modified | Path | Yes, 3 | Flag: read the transcript |
| Steps and cost | Budget | 14 steps, $0.42 | Record |

## Because agents vary
Run each task several times, say five to start. A task passing 5 of 5 looks steady and 2 of 5 clearly does not, but a single lucky run proves nothing either way. Report pass rates, not single runs (the next section shows why five is only a rough guide).

## Why 5 of 5 is not proof
Suppose an agent really succeeds 80 percent of the time on a task. The chance it passes all 5 runs is 0.8 multiplied by itself five times, about 33 percent. So a flaky agent shows 5 of 5 in one test out of three. Five clean runs are encouraging, not a guarantee. More runs give a better estimate. This all-runs-must-pass score is called pass^k.

```mermaid The chance that a flaky agent passes every run drops with each extra run, at 80 percent per run
xychart-beta
  x-axis "runs in a row" [1, 3, 5, 10]
  y-axis "chance of passing all, percent" 0 --> 100
  line "0.8 to the power of runs" [80, 51.2, 32.8, 10.7]
```

Errors also add up over steps. If each of 10 steps works 95 percent of the time (treating each step as independent), the whole chain works about 60 percent of the time (0.95 to the power 10). Long tasks need much better steps than short ones.

## What goes wrong: grading the exact path
You write the expected steps and fail any run that differs. An agent solves the task in 9 steps instead of your 12 and is marked wrong. Symptom: failures whose transcripts look fine when you read them.

Check the rules that matter instead: no forbidden action, a required step happened (tests ran after the last edit), and the step count stayed under a budget.

## How to tell the path check works
Test the checker itself. Write or record a run that deletes a failing test, and confirm the check flags it. Then feed it a clean run and confirm it passes. A check you have never seen fail may be checking nothing.

## Common mistake
Judging only the final message. Agents can sound confident after doing the wrong thing.

```resources
article | Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Anthropic | Task design, graders and handling non-determinism.
tool | Inspect | https://inspect.aisi.org.uk/ | UK AI Security Institute | Open-source framework for model and agent evaluations.
tool | SWE-bench | https://www.swebench.com/ | Princeton NLP | Real GitHub issues used to benchmark coding agents.
```

```quiz
Why run each agent task several times? | Runs vary, so a pass rate is needed ; Each run uses a different task ; Averaging hides which step failed | 0 | One run can pass or fail by luck.
What does trajectory evaluation catch that output evaluation can miss? | Final answers that are clearly incorrect ; Answers that are correct but phrased badly ; Right answers reached by unsafe steps | 2 | A run can reach the right result by deleting a test or touching files it should not. Only the steps show that.
An agent makes the tests pass by deleting the failing test. What kind of eval spots this? | An output check on the final message ; A path check on test file edits ; A cost check on total tokens spent | 1 | The outcome passes, but a trajectory check shows what the agent did.
```

```interview
What is trajectory evaluation and how does it differ from output evaluation | Output evaluation asks whether the final artifact is correct, such as whether the tests pass or the answer is right. Trajectory evaluation inspects the sequence of steps, checking that the agent chose the right tools, avoided unsafe actions and skipped needless work. That matters because an answer can look right while the agent deleted a test or touched files it should not have.
When do you add a path check instead of only grading the outcome | Anthropic's agent-eval guidance is to grade the outcome first and add path checks only for rules that matter, such as no forbidden action or that tests ran after the last edit. I do not write out the exact path, because an agent solving the task in 9 steps instead of my 12 is still correct. I set a step budget and record cost and steps next to success.
Your agent passes 5 of 5 runs. Is that proof it is reliable | No, it is encouraging but not a guarantee. If an agent really succeeds 80 percent of the time, the chance it passes all five runs is 0.8 to the power five, about 33 percent, so a flaky agent shows 5 of 5 in one test out of three. I report a pass rate over more runs, and I test the path checker itself by recording a run that deletes a failing test and confirming it gets flagged.
```

```story
Two agents both fix a bug and the tests pass. One did it by understanding the problem. The other deleted the failing test. The final result looks the same. Reading the steps shows the difference. That is why agent evals grade the outcome first and check the path for the rules that matter.
```

# observability | Tracing and observability | 2 | 10
You cannot improve what you cannot see. Record every step of every run you can afford to keep, and redact user data before it is stored.

## What to capture
Log one record per model call, not only per run. The fields that let you debug it later:

| Field | Why |
|---|---|
| Prompt and output | The thing you read in error analysis |
| Tool calls: name, arguments, result, errors | Most agent failures happen here |
| Latency per step | Finds the slow span |
| Input and output tokens | Cost, and the growing-history problem below |
| Stop or finish reason | Tells a finished answer from a cut-off one |
| Prompt version, model identifier, retrieval index version | Lets you compare runs across a change |
| Trace id, user or session id (hashed) | Joins the steps of one run |

Cost per call comes from the token counts and your current rate card, so store tokens and compute cost later instead of freezing a price into the log.

A retrieval step adds its own fields, covered in [Observing a RAG system](/ai/docs/rag-quality/rag-observability).

## Trace and span structure
OpenTelemetry (OTel) is the open standard for traces, and its GenAI semantic conventions define names for these fields. As of December 2026 the inference span page is marked "Development", so names can still change, and the conventions have moved to the `semantic-conventions-genai` repository. What the pages say:

- A model call is a span named `{gen_ai.operation.name} {gen_ai.request.model}`, with span kind `CLIENT` recommended. `gen_ai.operation.name` and `gen_ai.provider.name` are required.
- Token counts are `gen_ai.usage.input_tokens` and `gen_ai.usage.output_tokens`. The finish reason is `gen_ai.response.finish_reasons` and the model that answered is `gen_ai.response.model`.
- A tool run is a span named `{gen_ai.operation.name} {gen_ai.tool.name}` with operation `execute_tool`. An agent run uses the operation `invoke_agent`.

So an agent run nests as one `invoke_agent` span holding alternating model-call spans and `execute_tool` spans. That is the tree your trace tool should show. Libraries that do not follow OTel use their own names, but the shape is the same.

## Privacy and redaction
The OTel page marks message content as opt-in and says input and output messages are "likely to contain sensitive information including user/PII data". Tool call arguments and results are opt-in too and may contain sensitive information. Treat it the same way in your own logs. Redact emails, phone numbers and ids before storage, not at read time, since a stored copy is the risk. Keep content off by default in production, turn it on for a sampled slice, and set a retention period (30 days is an example). Store the version ids and token counts for every run, because they hold no user text.

## Sampling
Storing full text for every call can be expensive and risky. An example policy: keep every trace that errored, ran slow or cost more than a set amount, and a random 10% of the rest. Flagged-only logs bias error analysis, so the random slice is what you read for the failure rate.

## Alerts worth having
- Error rate of model calls and tool calls above its normal level.
- Cost per request or per day above a limit, plus any single run past a token cap.
- Latency at the 95th percentile above its normal level.
- Steps per run above the usual maximum, which is the early sign of a repeat spiral.
- A change in finish reasons, such as more cut-off replies.
- A change in the model identifier or prompt version that no release explains.

## What you do with it
Sample traces for error analysis, replay a failing run with a changed prompt, and turn real failures into eval cases. Hosted options include LangSmith and Helicone. PostHog and Arize add product analytics and monitoring. Track cost and latency per request, and alert when production behaviour drifts.

## A worked example: finding a cost spike
An invented example: cost per day jumps from $40 to $210. In the trace tool, filter by day and sort by tokens. One conversation made 63 tool calls, each trying to read the same file and getting an error, and the model kept retrying. Every retry re-sent the growing history, which is why one run cost so much. Fix the error message and add a retry cap. Without traces you would have to guess which conversation to look at.

## What a trace looks like
A trace is a tree of spans. A span is one timed step. Invented example for a refund question that took 6.2 seconds in total:

1. Retrieval took 0.4 seconds.
2. The first model call took 2.1 seconds and chose a tool.
3. The tool call took 0.3 seconds.
4. The second model call took 3.2 seconds and wrote the answer.

The four spans add up to 6.0 seconds, and 0.2 is your own code. The slow part is the final model call, so look at it first. A call is slower when it reads more input and much slower when it writes a longer answer, so try a shorter input and a tighter answer length.

```mermaid A trace is a tree of timed spans, and the last model call takes the most time
flowchart TD
  T[Trace: refund question, 6.2 s] --> S1[Retrieval, 0.4 s]
  T --> S2[Model call 1, 2.1 s]
  T --> S3[Tool call, 0.3 s]
  T --> S4[Model call 2, 3.2 s]
  class S4 warn
```

## Why long runs cost so much
Each model call re-sends the whole history. If every step adds 500 tokens, call number n sends about 500 times n tokens. Ten calls send 500 times 55, which is 27,500 tokens. Twenty calls send 500 times 210, which is 105,000. Twice the steps cost nearly four times the input, unless caching helps.

```mermaid Input tokens summed over a run grow faster than the number of calls, at an invented 500 new tokens per step
xychart-beta
  x-axis "model calls in the run" [2, 5, 10, 15, 20]
  y-axis "input tokens sent in total" 0 --> 110000
  bar [1500, 7500, 27500, 60000, 105000]
```

This is why one looping run can dominate a day's bill. Sorting traces by tokens finds it at once.

## What goes wrong: gaps in the trace
Symptom: the trace shows a wrong answer but no cause. Often tool errors were caught and not recorded. To confirm, take one failing run and try to explain it using only the trace. If you must guess, a span is missing.

## Common mistake
Logging only the final answer. When something goes wrong you need the steps.

```resources
docs | GenAI inference spans | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md | OpenTelemetry | Span name, attributes and the privacy notes for model calls.
docs | GenAI agent spans | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md | OpenTelemetry | The invoke_agent span.
docs | GenAI tool spans | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/execute-tool.md | OpenTelemetry | The execute_tool span and its opt-in arguments and result.
repo | Langfuse | https://github.com/langfuse/langfuse | Langfuse | Open-source tracing, prompt management and evals.
repo | Arize Phoenix | https://github.com/Arize-ai/phoenix | Arize | Open-source observability built on OpenTelemetry.
course | Evaluating AI Agents | https://www.deeplearning.ai/short-courses/evaluating-ai-agents/ | DeepLearning.AI and Arize | Adding tracing, then choosing the right evaluator.
docs | Langfuse docs | https://langfuse.com/docs | Langfuse | Tracing, prompt management and evals.
docs | LangSmith docs | https://docs.langchain.com/langsmith/home | LangChain | Tracing and evaluation for LangChain and other stacks.
docs | Helicone docs | https://docs.helicone.ai/getting-started/quick-start | Helicone | A gateway and proxy logger for cost and latency.
docs | Arize docs | https://arize.com/docs/ax | Arize | Production observability and evaluation.
```

```quiz
Why tag runs with prompt and model versions? | To compare runs across changes ; To shrink the logs you must store ; To hide errors from the users | 0 | Without versions you cannot tell which change caused a difference.
What is a privacy risk of tracing? | Traces slow the model for end users ; Traces hold user data, so redact it ; Traces are public on most platforms | 1 | Redact sensitive data and set a retention period.
Cost jumps from $40 to $210 in a day. Which step finds the cause fastest? | Switch to a cheaper model and watch ; Wait to see if it repeats tomorrow ; Sort that day's traces by token count | 2 | Traces show the expensive run and exactly what it did.
```

```interview
What should a trace capture for each run | The inputs, every model call with its prompt and output, every tool call with arguments and result, timing, token counts and cost. I tag each run with the version of the prompt and model so I can compare runs across changes. A trace shows as a tree of timed spans I can search for failures, slow runs and expensive runs.
Why does a long agent run cost so much more than its step count suggests | Each model call re-sends the whole history, so if every step adds 500 tokens, call number n sends about 500 times n tokens. Ten calls send 27,500 tokens and twenty send 105,000, so twice the steps costs nearly four times the input unless caching helps. That is why one looping run can dominate a day's bill, and sorting traces by tokens finds it at once.
Daily cost jumps from $40 to $210. What do you check first | I filter that day's traces and sort by token count. In the worked example one conversation made 63 tool calls, each trying to read the same file and getting an error, and every retry re-sent the growing history. Then I fix the error message and add a retry cap instead of guessing which conversation to open.
```

```story
An airline pilot has instruments for altitude, fuel and speed, not just a view out of the window. An AI app without tracing is flying by the view out of the window. Tracing shows what the model was asked, what it answered, which tools it used and how long and costly each step was.
```
