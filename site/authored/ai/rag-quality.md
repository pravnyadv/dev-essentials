# rag-evaluation | Evaluating RAG | 3 | 15
Measure retrieval and generation separately, so you know which one to fix.

## Retrieval metrics
Build a set of questions, each with the chunk or document that answers it. Recall at k: how often the right chunk is in the top k results. Precision at k: what fraction of the top k are relevant. MRR (mean reciprocal rank): the average of 1 / rank of the first right result, so rank 1 scores 1 and rank 4 scores 0.25. Example: ranks of 1, 4 and 2 across three questions give (1 + 0.25 + 0.5) / 3 = 0.58.

$$\mathrm{MRR} = \frac{1}{N} \sum_{i=1}^{N} \frac{1}{\mathrm{rank}_i}$$

## Generation metrics
Faithfulness: is every claim in the answer supported by the retrieved chunks? Answer relevance: does it address the question? Context relevance: how much of the retrieved text is actually about the question (RAGAS context precision is a related but rank-aware metric; DeepEval has a contextual relevancy metric). These are usually scored by a model judge with a rubric, calibrated against a sample you labeled yourself. RAGAS and DeepEval implement these metrics.

## Retrieval and answer metrics by name

| Metric | Meaning in one line |
|---|---|
| Precision at k | Of the k chunks returned, the share that are relevant |
| Recall at k | The share of all relevant chunks that the top k returned |
| Hit rate at k | Share of questions with at least one relevant chunk in the top k |
| MRR | Average of 1 divided by the rank of the first relevant chunk |
| MAP | Mean average precision: for each question, average the precision at the rank of each relevant chunk, then average over questions |

Five chunks come back, two relevant, and the corpus holds three relevant chunks. Precision at 5 is 2 / 5 = 0.4 and recall at 5 is 2 / 3 = 0.67. Hit rate at 5 is 1.0, since a relevant chunk appeared. Hit rate says "did we find anything", recall says "how much of the answer did we find", and precision says "how much of what we returned is usable".

RAGAS names its scores after these ideas. Context precision checks whether the relevant chunks sit above the irrelevant ones in the retrieved list. Context recall checks whether the retrieved text covers what the reference answer needs. Faithfulness checks each claim in the answer against the returned chunks and catches invented detail. Response relevancy (called answer relevancy in older RAGAS versions) asks whether the answer addresses the question, and catches a fluent reply to another one. Noise sensitivity is the share of claims in the answer that are wrong; a high score means the answer breaks when retrieval returns noisy or irrelevant chunks (lower is better).

## The loop
Change one thing, such as chunk size, embedding model or reranker, and rerun both sets of metrics. Keep the change only if it helps enough to justify the added cost or latency.

```mermaid The evaluation loop: score retrieval and generation, change one thing, rerun, and keep it only if it helps
flowchart TD
  Q[Test questions with known chunks] --> R[Retrieval metrics]
  Q --> G[Generation metrics]
  R --> C[Change one thing]
  G --> C
  C --> RE[Rerun both sets]
  RE --> K{Better enough?}
  K -->|Yes| Y[Keep the change]
  K -->|No| N[Drop the change]
  class Y good
```

## A worked example: scoring retrieval
Five test questions. The right chunk is ranked 1st, 3rd, not found in the top five, 1st and 2nd. Recall at 5 is 4 out of 5 = 0.8. Reciprocal ranks: 1, 0.33, 0, 1, 0.5, so MRR = 2.83 / 5 = 0.57. Change the chunk size and rerun. If recall rises to 1.0 (5 of 5), that is one more question found. It is only a single flip, so check it on a bigger set before you keep the change.

The table scores each of the five questions. Recall at 5 counts the hits, and MRR averages the last column.

| Question | Rank of the right chunk | In the top 5? | Reciprocal rank |
|---|---|---|---|
| 1 | 1 | Yes | 1 |
| 2 | 3 | Yes | 0.33 |
| 3 | Not found | No | 0 |
| 4 | 1 | Yes | 1 |
| 5 | 2 | Yes | 0.5 |
| Total | | 4 of 5, recall 0.8 | 2.83 divided by 5, MRR 0.57 |

## Building the test set
Start with 30 to 50 questions. Take them from real user logs if you have them, and write the rest by hand. For each, record the chunk or page that answers it. Include some questions the documents cannot answer, with the expected result "I do not know". Score these separately: count a pass when the answer says it does not know, and a fail when it gives a confident answer. Cover the types your users ask: exact lookups, vague questions and follow-ups.

## A second example: scoring faithfulness
Faithfulness checks each claim in an answer against the retrieved chunks. The chunk says "Employees receive 25 days after 12 months." The answer "25 days" has one claim, and it is supported: 1 out of 1. The answer "25 days, plus 5 sick days" has two claims, and only the first is supported: 1 out of 2, a faithfulness of 0.5. The retrieval was fine here. The generation step added something unsupported, so the fix is in the prompt, not the index.

## What goes wrong
Small test sets are noisy. With 10 questions, one question is 10 percentage points, so 0.8 against 0.9 may be a single flip. With 50 questions, one is 2 points. Do not celebrate a small gain on a small set.

Tuning on the same questions you score on overfits: you pick settings that suit those questions and nothing else. Keep some questions aside as a final check. A model judge can also be wrong or favor longer answers, so read a sample of its verdicts yourself.

## Trade-offs
More questions mean more reliable numbers but more labeling work. Model judges are cheap and fast, but need calibration. Human review is slow and trustworthy. A practical split is a model judge on every change and human review on a small sample.

## Common mistake
Changing three things at once. You will not know which one helped.

```resources
repo | RAGAS | https://github.com/vibrantlabsai/ragas | Vibrant Labs | Metrics for retrieval and generation quality.
repo | DeepEval | https://github.com/confident-ai/deepeval | Confident AI | Unit-test style evals for LLM apps, including RAG metrics.
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | The look-at-your-data loop that applies to RAG.
docs | Ragas docs | https://docs.ragas.io/en/stable | Ragas | Metrics for faithfulness, context precision and recall.
docs | DeepEval docs | https://deepeval.com/docs/introduction | Confident AI | Test-case style evaluation for RAG and agents.
```

```quiz
The right answer ranks 1st, 4th and 2nd for three questions. What is the MRR? | About 2.33 ; About 0.6 ; About 0.25 | 1 | (1 + 0.25 + 0.5) / 3 is about 0.58.
Why evaluate retrieval separately from generation? | Because retrieval scores are cheaper, so skip generation checks ; Because a good retrieval score guarantees a good answer ; Because it shows which stage to fix | 2 | A wrong answer can come from either, and the fix differs.
You change the chunk size and the reranker at once and recall rises. What is the problem? | You cannot tell which change did it ; The test set changed, so the recall number is invalid ; You should have tuned only the reranker, as it matters more | 0 | Change one thing at a time so you know what to keep.
```

```interview
How do you evaluate a RAG system? | I measure retrieval and generation separately, so I know which stage to fix. For retrieval I use recall at k, precision at k, hit rate, MRR and MAP, with questions that each name the chunk that answers them. For generation I use faithfulness, answer relevance and context relevance, usually scored by a model judge with a rubric calibrated against a sample I labeled myself. Then I change one thing and rerun both sets, keeping it only if it helps enough to justify the added cost or latency.
Model judge or human review for scoring answers? | Model judges are cheap and fast but need calibration, and they can favor longer answers, so I read a sample of their verdicts myself. Human review is slow but is the reference I calibrate against, provided two people label a sample with one written rule and I check where they disagree. A practical split is a model judge on every change and human review on a small sample. With 10 questions one question is 10 percentage points, and with 50 it is 2.
Recall rose after we changed the chunk size. Is that a win? | Not on its own, because a rise from 0.8 to 1.0 on five questions is a single flip, so I would check it on a bigger set first. I would also make sure we changed one thing, since changing chunk size and the reranker at once leaves no way to tell which helped. Tuning on the same questions you score on overfits, so I keep some questions aside as a final check. A retrieval gain also does not guarantee better answers, since the generation step can still add unsupported claims.
```

```story
A team improves their prompt and the demo answers look better. Two weeks later support complains of more wrong answers. They had been judging by a handful of examples. A set of fifty questions with known sources would have shown that retrieval got worse while the wording got nicer.
```

# ndcg-and-golden-sets | nDCG and golden sets | 3 | 15
A golden set is a fixed batch of questions with the passages that answer them. nDCG turns those labels into one number for how well a ranking puts the best passages near the top.

## Where the questions come from
Pull real questions from your search logs first. They carry the words users actually type, including misspellings and half-finished follow-ups. Then write questions by hand for the gaps, such as a topic no user has asked about yet. Last, generate questions from your chunks with a model, and have a person read every one. Generated questions are a supplement, not the base. They copy the document's wording, so they test matching more than the way people ask.

## Label and split
For every question, list the passages that help and grade each one. Grade 2 answers the question directly. Grade 1 is useful background or covers part of the answer. Grade 0 is irrelevant. Write the rule down and use it for every label. When two people label a few questions alone, their disagreements point to a fuzzy rule. Keep questions your documents cannot answer too, with the expected result that the system says so. Then hold back about a quarter of the questions as a held-out set. Tune on the rest and check the held-out part once at the end. If you tune on it as well, it stops measuring anything new.

## Scoring a ranking with nDCG
nDCG at k gives one score for the order of the top k results. Add each grade divided by the log base 2 of its position plus one. That sum is DCG. Do the same for the best possible order of the same grades, which is IDCG. Divide DCG by IDCG, and the score runs from 0 to 1.

$$\mathrm{DCG}_k = \sum_{i=1}^{k} \frac{\mathrm{rel}_i}{\log_2(i+1)}$$

A question has two passages that matter: P1 grade 2 and P2 grade 1. System A returns P1 first, a grade 0 second, P2 third, then another grade 0. System B returns a grade 0 first, P1 second, a grade 0 third, P2 fourth.

For A, the terms are 2/log2(2) = 2, 0, 1/log2(4) = 0.5 and 0, so DCG is 2.5. For B they are 0, 2/log2(3) = 1.262, 0 and 1/log2(5) = 0.431, so DCG is 1.693. The ideal order puts P1 first and P2 second: 2 + 1/log2(3) = 2.631. That makes nDCG at 4 equal to 2.5/2.631 = 0.95 for A and 1.693/2.631 = 0.64 for B.

The table works out each position.

| Position | A grade | A points | B grade | B points |
|---|---|---|---|---|
| 1 | 2 | 2.000 | 0 | 0 |
| 2 | 0 | 0 | 2 | 1.262 |
| 3 | 1 | 0.500 | 0 | 0 |
| 4 | 0 | 0 | 1 | 0.431 |
| DCG | | 2.500 | | 1.693 |

## What recall and MRR miss
Recall at 4 is 1.0 for both systems above, because both lists contain the two passages that matter. MRR looks only at the first relevant result: 1.0 for A, since P1 is first, and 0.5 for B, since P1 is second. Neither number sees that B also pushed the grade 1 passage to the bottom. nDCG uses the grades and every position, so it separates the two. Recall is still the right tool for one question: is the passage in the candidate list at all? MRR is a quick read on the top result.

## Calibrating a judge and picking a size
An LLM judge can grade answers against a rubric, but its grades drift between runs and models. Label 30 to 50 answers yourself, run the judge on the same ones, and read every case where you disagree. Rewrite the rubric where it was vague. If agreement is high on the sample, use the judge on the rest. Start with a few dozen questions that cover your question types, then grow to a few hundred. One question is 2 points out of 50, so a small gain is noise. Rerun the set on every change to prompts, chunks, embeddings, filters or the model.

```mermaid A golden set is built from three sources, labeled, split, and scored on every change
flowchart TD
  L[Real questions from logs] --> Q[(Golden set)]
  G[Hand written for gaps] --> Q
  M[Generated from chunks] --> H[A person reads them]
  H --> Q
  Q --> R[Grades 0 1 2 and a held-out split]
  R --> S[Score nDCG on every change]
  class R focus
```

## What goes wrong
The set drifts away from real use. It holds questions only the team wrote, in the team's words, and the score climbs while users still complain. Refresh it from the logs every few months. A single labeler with a private rule is another quiet failure, because scores cannot be compared across weeks. A third is scoring only the final answer. A strong model can hide a bad ranking by recovering at answer time, and that disguise disappears when you change models.

## Try it yourself
Take 20 real questions and label their passages with grades 0, 1 and 2. Build two ranked lists on purpose, one with the best passage first and one with it third. Compute nDCG for both. Check that the first scores higher and that recall at 4 is the same.

## Common mistake
Reporting a score from the questions you tuned on, so every gain is an illusion.

```resources
article | Discounted cumulative gain | https://en.wikipedia.org/wiki/Discounted_cumulative_gain | Wikipedia | The DCG and nDCG formulas with graded relevance.
article | BEIR: A Heterogeneous Benchmark for Zero-shot Evaluation of Information Retrieval Models | https://arxiv.org/abs/2104.08663 | Thakur et al. | How retrieval benchmarks are built and scored across many datasets.
repo | RAGAS | https://github.com/vibrantlabsai/ragas | Vibrant Labs | Open metrics for retrieval and answer quality, with test-set generators you must still review.
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | Building a test set from real data and looking at the failures.
```

```quiz
A system ranks the grade 2 passage third and the grade 1 passage first. What does nDCG show that recall at 3 does not? | That both passages were found, so the order does not matter ; That the order is worse than one with the grade 2 passage first ; That the grade 1 passage should be removed from the golden set entirely | 1 | nDCG weights each grade by its position, so a lower grade above a higher one loses points.
You tune chunk size, k and a reranker on 60 questions and report the score. What is missing? | A held-out set kept aside from all tuning ; A second model to grade every answer ; More questions generated from the documents | 0 | Without a held-out set, the score reflects the settings that suited those questions.
Questions written by a model from your chunks all share the document's wording. What is the risk? | They need a much bigger embedding model to score them ; They make the test set too large to label ; They test exact wording more than real questions | 2 | Real users phrase things differently, so a set built from source text flatters keyword matching.
```

```interview
What is nDCG and why use it instead of recall? | A golden set is a fixed batch of questions with the passages that answer them, graded 2 for a direct answer, 1 for useful background and 0 for irrelevant. nDCG turns that into one score for the order of the top k results: add each grade divided by the log base 2 of its position plus one, then divide by the best possible order. In the lesson's example recall at 4 is 1.0 for both systems and MRR is 1.0 against 0.5, but nDCG separates them at 0.95 against 0.64. It uses the grades and every position, so it catches a lower-grade passage ranked above a higher one.
Where should the questions in a golden set come from? | Real questions from search logs first, because they carry the words users actually type, including misspellings and half-finished follow-ups. Then questions written by hand for gaps, such as a topic no user has asked about yet. Last, questions generated from chunks with a model, and a person reads every one. Generated questions copy the document's wording, so they test matching more than the way people ask, which makes them a supplement rather than the base.
Recall at 5 rose from 0.82 to 0.86 but a customer still cannot find her page. What happened? | Most likely the right page sits low in the top 5, behind pages that only mention the topic, so recall inched up while the order got worse, and a graded set with nDCG would show that. I would pull her query and check where her page ranks. I would also check whether the set has drifted to team-written questions in the team's words, and refresh it from the logs every few months while holding out about a quarter.
```

```story
A team reports that their search got better because recall at 5 rose from 0.82 to 0.86. A customer still cannot find the page that answers her question, because the right page now appears at position 5 behind four pages that only mention the topic. A graded set and nDCG would have shown the order getting worse while recall inched up.
```

# rag-debugging-runbook | Debugging a bad RAG answer | 2 | 13
When an answer is wrong, find the stage that dropped the right text instead of rewriting the prompt and hoping.

## One answer, five stages
A RAG answer passes five stages. Indexing turns documents into chunks. Retrieval finds candidates. Ranking decides which candidates reach the prompt. Prompt assembly fits them into the window. Generation reads them and writes the answer.

## The order of checks
Work backwards from the answer, then test each stage in pipeline order. Each stage has one cheap check. The table gives the check and the usual fixes.

| Stage | The one check | Fix families |
|---|---|---|
| Indexing | Search the index by document title and count chunks | Parser, OCR, chunk size |
| Retrieval | Log the top 50 chunk ids for a known question | Query rewriting, hybrid search, embeddings |
| Ranking | Compare the reranker order with the order sent | Reranker, k, fetch more candidates |
| Prompt | Print the final prompt and look for the chunk | Truncation, order, token budget |
| Generation | Ask the model to quote the chunk before answering | Instructions, grounding, model size |

```mermaid Five checks in order lead from a bad answer to the stage at fault
flowchart TD
  B[Bad answer] --> D1{Indexed and parsed?}
  D1 -->|No| X[Fix at this stage]
  D1 -->|Yes| D2{In the top 50?}
  D2 -->|No| X
  D2 -->|Yes| D3{Ranked high enough?}
  D3 -->|No| X
  D3 -->|Yes| D4{In the prompt intact?}
  D4 -->|No| X
  D4 -->|Yes| D5{Model used it?}
  D5 -->|No| X
  class X focus
```

## How the first three checks run
Search the index by a phrase from the document, or by its title, and count the chunks. Zero chunks means parsing failed. A scanned PDF with no text layer parses to an empty string, so nothing is embedded. Garbled chunks mean the parser lost the structure. Read one chunk to check where it starts and ends.

Take a question you know the corpus answers and log the chunk ids of the top 50. A chunk id is the unique label the index gives each chunk. If the answering chunk is not in the list, retrieval missed it. Common causes are a follow-up searched without its history, a rare code that embeddings blur, and chunks too small to hold the fact. Fix query rewriting, hybrid search or the chunking.

If the chunk is in the top 50 but not in the handful sent, ranking is the fault. Compare the order before and after the reranker for that question. A reranker can push the right chunk down when the question and the passage use different words. Check k too, since many systems send 5 chunks and stop. Fetch more candidates, raise k for questions with several parts, or swap the reranker.

## Worked example: three bad answers
A user asks about parental leave and gets "the policy does not cover it". The right document is a scan, and the index has no chunks for it. Stage: indexing. Check: search by title and find zero. Fix: run OCR and re-index.

A user asks "can I return a gift card?" and gets the general returns policy. The gift card chunk says "store credit only", so the embedding ranks it 87th. Stage: retrieval. Check: the top 50 list lacks the chunk id. Fix: add keyword search for "gift card" or rewrite the question.

A user asks for the full warranty for a model and gets only the first two sections. The manual is one long page and the app kept the first five chunks in stored order. Stage: prompt assembly. Check: print the final prompt and see sections 4 to 6 missing. Fix: sort by score, send fewer but larger sections, or put the best chunk first and last.

## What goes wrong: fixing the wrong stage
The usual mistake is changing the prompt for a retrieval fault. The symptom is a system that improves on the demo question and fails on the next one. Confirm the stage by logging four things for one known question: chunk count, top 50 ids, ids sent, and the final prompt text.

## When to stop debugging
If the chunk is missing from the final prompt, check the token budget and the order. If the chunk is there and the answer ignores it, the model had what it needed. More retrieval will not help. Work on the instruction, the grounding rule or the model. Also stop when the documents do not contain the answer. The right result is then "the sources do not say", and the fix is in the prompt and the eval set, not the pipeline.

## Try it yourself
Take one question with a known answer and one copy of your pipeline. Print the four log lines above. All four lines should name the same chunk. Then break one stage on purpose, such as lowering k to 1 or deleting the document, and check that the logs point to the right stage.

## Common mistake
Changing three stages at once, then calling the answer fixed without knowing which change did it.

```resources
article | Introducing Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Anthropic | Prepending chunk context and combining BM25 with embeddings to cut retrieval misses, with measured results.
repo | RAG Techniques | https://github.com/NirDiamant/RAG_Techniques | Nir Diamant | Notebooks for chunking, retrieval and reranking, useful for reproducing a failure.
article | Patterns for Building LLM-based Systems and Products | https://eugeneyan.com/writing/llm-patterns/ | Eugene Yan | RAG, guardrails and feedback loops as design patterns.
repo | RAGAS | https://github.com/vibrantlabsai/ragas | Vibrant Labs | Metrics that separate retrieval quality from answer quality.
```

```quiz
The right document is in the index but never appears in the top 50. Which stage do you fix? | Query rewriting, embeddings or the first search ; Parsing and chunking of the source document file ; The order and length of the prompt text | 0 | A miss inside the candidate list is a retrieval problem, before reranking or prompting.
The right chunk reached the prompt but the answer ignores it. What is the first check? | Whether the chunk was cut off by truncation ; Whether the index needs rebuilding again ; Whether the instruction and model use the text | 2 | If the text arrived intact, the fault is in the instruction, grounding or model.
Three bad answers: a scanned PDF with no text, a vague follow-up, and a long manual cut short. Which stages? | All three are really the same retrieval ranking problem ; Embedding, reranking and model choice ; Parsing, query rewriting and prompt truncation | 2 | Each failure points to a different stage, and the check finds which.
```

```interview
What stages does a RAG answer pass through? | Five: indexing turns documents into chunks, retrieval finds candidates, ranking decides which candidates reach the prompt, prompt assembly fits them into the window, and generation reads them and writes the answer. I work backwards from the bad answer, then test each stage in pipeline order, because each stage has one cheap check. The checks are a title search and chunk count, the top 50 chunk ids, the reranker order against the order sent, the final prompt text, and a request for the model to quote the chunk. That order tells me which stage dropped the right text.
When do you stop debugging the pipeline? | When the chunk is missing from the final prompt, I check the token budget and the order rather than the retriever. When the chunk is there and the answer ignores it, the model had what it needed, so more retrieval will not help and I work on the instruction, the grounding rule or the model. I also stop when the documents do not contain the answer, because the right result is then "the sources do not say", and the fix belongs in the prompt and the eval set.
A user asks about parental leave and the bot says the policy does not cover it. What is your first check? | I would search the index by the document title and count the chunks, because zero chunks means parsing failed. A scanned PDF with no text layer parses to an empty string, so nothing is embedded. If that is the case the fix is to run OCR and re-index. For a known question I would log four things: chunk count, top 50 ids, ids sent and the final prompt text, so the logs point at the stage.
```

```story
A support lead reports that the bot "cannot find anything about the new returns policy". An engineer spends a day rewriting the prompt. The log, printed in five minutes, shows the new policy PDF produced zero chunks because it was a scan. One OCR run fixed a day of prompt edits that were never going to work.
```

# grounding-and-refusals | Grounding answers and refusing | 2 | 13
Make the model answer only from the retrieved excerpts, say so when they do not contain the answer, and check afterwards that every claim is supported.

## The idea
Grounding ties each claim in an answer to the text that supports it. Do it with two gates. Before generation, refuse when retrieval is too weak to answer. After generation, check that each claim appears in a cited excerpt and that every citation points at an excerpt you really sent. The first gate stops answers built on clearly irrelevant retrieval. The second catches a model that cites a real chunk for a claim the chunk does not make.

```mermaid Grounding has a gate before the model call and a check after the answer
flowchart TD
  Q[Question] --> R[Retrieve chunks]
  R --> G{Top score above floor}
  G -->|No| X[Refuse]
  G -->|Yes| P[Prompt with rules and excerpts]
  P --> A[Answer with citations]
  A --> C{Every claim supported}
  C -->|No| X
  C -->|Yes| S[Send to user]
  class G focus
```

## The prompt rules
The prompt should state the rules before the excerpts and use one exact sentence for refusal, so your tests can detect it.

```text
Answer only from the excerpts below.
Cite the excerpt number for every claim.
If the excerpts do not contain the answer, reply exactly:
"The provided documents do not cover this."
Do not use outside knowledge.
```

The exact refusal phrase matters. If the model improvises "I could not find that" on one run and "The context does not say" on another, your evaluation cannot count refusals reliably. Keep the rules short and put the excerpts after them, with the question last.

## Order, budget and the middle of a long context
A widely cited study found that models use information at the start and end of a long context better than in the middle, an effect called lost in the middle. Put the strongest chunks first and last, and keep the excerpt budget modest, for example 4,000 tokens. Sending 50 chunks to be safe pushes useful text into the middle, where it is easier to miss.

| Position in the prompt | Typical use of the text |
|---|---|
| First few chunks | Strong |
| Middle chunks | Weaker |
| Last few chunks | Strong |

The pattern is a default, not a law. Test your own model with a question whose answer sits in the middle chunk.

## Refusing when retrieval is weak
Set a similarity floor for your embedding model and corpus. If the best chunk scores below it, skip the model call and refuse. Each model spreads its scores differently, so calibrate the floor on labeled questions.

Suppose the floor is 0.55. A question about the X200 warranty returns its best chunk at 0.31, about the older X100. Refuse. If the best chunk scores 0.62 but is about a different product, it passes the floor and still cannot answer. A floor is a first filter, not a complete check.

## A worked example: a question with no supporting chunk
The question is "Does the Pro plan include phone support?" The top three chunks are a pricing table at 0.58, support hours at 0.54 and an SLA at 0.51. None mentions phone support. The floor passes at 0.58, so the model is called; the outcome now depends on the prompt rules and the post-check.

| Behaviour | What the user sees | Grounded? | Why it is wrong or right |
|---|---|---|---|
| Guess from general knowledge | "Yes, phone support is included" | No | Fluent, confident and unsupported |
| Refuse | "The provided documents do not cover this" | Yes | Correct when the sources lack the answer |
| Invent a claim with a real citation | "Yes, 24/7 phone support, see [3]" | No | The citation is real but the claim is not in it |

The third is the most dangerous because it looks sourced; the citation check catches it.

## Checking groundedness after generation
Split the answer into claims, usually one per sentence. For each claim, take the cited chunk and ask a second model, or an entailment model, whether that chunk supports the claim. The share of supported claims is faithfulness. A simple check can run without a model: does the claim's key phrase appear in the cited text? It catches invented details but misses paraphrase.

Also verify citation ids. A model can write "[7]" when only five excerpts were sent. This check is deterministic and cheap, so run it on every answer. Log the answer, the chunk ids sent and the chunk ids cited, so a person can audit a failure later.

## What goes wrong
The common failure is a model that answers from general knowledge because the prompt did not forbid it. The symptom is a fluent answer with no citation, or a citation that does not contain the claim. A weak floor lets too many questions through; an over-strict one refuses answerable questions. Measure both wrong answers and wrong refusals.

A prompt that changes between runs makes the refusal phrase differ, so the eval miscounts. Version the prompt. A long context can also bury the right chunk in the middle, which looks like a retrieval failure but is a prompt-order problem.

Test this on 10 questions, five the documents answer and five they do not. Count correct answers, guesses, correct refusals and wrong refusals, and keep both kinds of question in your eval set. Compare guesses and wrong refusals with and without each rule.

## Common mistake
Judging only whether the answer sounds right. A correct-sounding sentence with a real but unrelated citation passes a quick read and fails the grounding check.

```resources
article | Lost in the Middle: How Language Models Use Long Contexts | https://arxiv.org/abs/2307.03172 | Liu et al. | The study behind placing important text at the start or end.
article | Enabling Large Language Models to Generate Text with Citations | https://arxiv.org/abs/2305.14627 | Gao et al. | A benchmark for answer and citation quality.
docs | Reduce hallucinations | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations | Anthropic | Grounding, citation and refusal techniques with examples.
```

```quiz
An answer cites chunk 3, but the sentence is not in chunk 3. Which check catches it? | The similarity floor applied before retrieval ; The token budget for excerpts ; The claim-to-citation check | 2 | The post-generation check compares each claim with the chunk it cites.
A key sentence sits in chunk 9 of 10. What is the best placement? | Keep the strongest chunk in the middle of the list ; Move strong chunks to the start and end ; Put every chunk in random order | 1 | Models use the start and end of a long context better than the middle.
The best chunk scores below your similarity floor. What should happen? | Refuse before calling the model ; Call the model and let it decide ; Lower the floor for that question | 0 | A weak retrieval result is a reason to refuse, not a reason to let the model guess.
```

```interview
What does grounding mean in practice? | It means tying each claim in an answer to the text that supports it, using two gates. Before generation, refuse when the best retrieval score is too weak to answer. After generation, check that each claim appears in a cited excerpt and that every citation points at an excerpt you really sent. The second gate catches a model that cites a real chunk for a claim the chunk does not make, which is the most dangerous case because it looks sourced.
Where do you put the strongest chunks, and how many should you send? | First and last, because models use information at the start and end of a long context better than in the middle, which is the lost in the middle result. I keep the excerpt budget modest, for example 4,000 tokens, so a handful of chunks rather than 50, since sending 50 to be safe pushes useful text into the middle. The pattern is a default, not a law, so I test my own model with a question whose answer sits in the middle chunk.
The best chunk scores 0.31 against a floor of 0.55, but another question's best chunk scores 0.62 and is about the wrong product. What do you do? | The first one I refuse before calling the model, because weak retrieval is a reason to refuse, not a reason to let it guess. The second passes the floor and still cannot answer, so a floor is a first filter and not a complete check. The prompt rules and the post-generation claim check have to handle that case. I would calibrate the floor on labeled questions, since each model spreads its scores differently, and measure both wrong answers and wrong refusals.
```

```story
A customer asks whether the Pro plan includes phone support. The documents discuss pricing, support hours and response times, but never phone support. One bot says yes because most business plans include it. A grounded bot says the documents do not cover it. The second answer is less helpful and still the correct one.
```

# comparing-models-on-rag | Comparing models on a RAG app | 3 | 15
Models differ in quality, price and speed on your questions. Fix everything else, and treat a small gap as noise until paired counts say otherwise.

## What to hold fixed
A comparison asks: with the same material, which model answers best for the money? Keep the golden set of questions, the chunks, prompt and temperature the same for every model. Save the chunks retrieval returned, with ids and scores, and replay them to every model. The frozen pass runs retrieval once and keeps noise out, so no model wins on retrieval luck.

```mermaid Freeze retrieval and the prompt so every model answers the same questions from the same chunks
flowchart TD
  Q[Golden questions] --> R[Retrieve once and save chunks]
  R --> P[Same prompt and temperature]
  P --> A[Model A]
  P --> B[Model B]
  P --> C[Model C]
  A & B & C --> S[Score quality cost and latency]
  S --> D[Pick the cheapest that clears the bar]
  class S focus
```

Then run the real pipeline. Some models handle noise better, which the frozen pass hides. When the two passes agree, trust the result. When they disagree, read the changed questions.

## What to measure
Score every model the same:

1. Correctness against the reference: exact for numbers, a judge for prose.
2. Groundedness: every claim is supported by the sent chunks. This is the faithfulness check from [Evaluating RAG](/ai/docs/rag-quality/rag-evaluation).
3. Citation accuracy: each citation points at a sent chunk that supports its claim.
4. Correct refusal rate: on unanswerable questions, how often the model says it does not know.
5. Format validity: valid JSON, required fields, length inside the limit.

Record cost per answer (input and output tokens times their prices), time to first token, total time and throughput. Report the median (p50) and 95th percentile (p95), not the average.

## Judging answers
Use a rule when one can decide: valid JSON, a required field, a sent citation id, an exact number. For the rest, use an LLM judge with one narrow rubric, such as whether every claim has support in the chunks. Calibrate it on your own labels, as the [LLM as judge](/ai/docs/evals/llm-as-judge) lesson shows.

Use a judge outside the comparison, since a model tends to favour its own style. Compare each pair in both orders, and count a win only when the judge agrees twice. The rest are ties. This cancels position bias, the pull toward one position.

## Telling a real gap from noise
Suppose A is right on 82 of 100 questions and B on 78. Both were right on 75, both wrong on 15, A alone on 7 and B alone on 3. The 4-point gap lives entirely in those 10 questions.

Is 7 to 3 a real edge? If the models were equal, each of the 10 would be close to a coin flip. A split this lopsided, in either direction, happens about one time in three. Treat it as a hint and run more questions.

A bootstrap checks this: resample the 100 questions with replacement and repeat 1,000 times. If the range includes zero, the sign is not settled.

## A worked example: three models
Illustrative: 100 questions, frozen chunks. Each answer sends 2,000 input tokens and writes 300. Made-up prices per million tokens: small USD 0.20 in and 0.80 out, mid USD 1.00 and 4.00, large USD 5.00 and 15.00.

Per 1,000 answers that is 2 million input and 0.3 million output. Small costs USD 0.64, mid USD 3.20, large USD 14.50.

| Model | Correct | Only right vs mid | p50 | p95 | Cost per 1,000 |
|---|---|---|---|---|---|
| Small | 78 | 6 | 0.9 s | 2.4 s | USD 0.64 |
| Mid | 84 | none | 1.1 s | 2.8 s | USD 3.20 |
| Large | 86 | 5 | 1.9 s | 6.1 s | USD 14.50 |

Mid alone was right 12 times against Small, 3 against Large. Large's median looks fine, but one answer in twenty takes over six seconds.

## Choosing a model
Set the bar before seeing results. The product sets it: the cost of a wrong answer. At a bar of 82 of 100, Small misses, Mid clears, and Large adds two questions for more than four times the price. Pick Mid.

Send easy requests to the small model, hard ones to a larger one. [Routing requests between models](/ai/docs/rag-advanced/request-routing-and-cascades) covers routers and cascades.

Re-run when a model version, prompt or index changes. Keep each run in a versioned file with the date and versions. Self-hosted open-weight models use machine cost, not token price. A single model and a small FAQ need 20 questions.

## What goes wrong
1. Tuning the prompt for one model, then comparing. Each gets a flattering prompt. Use one prompt, pick the winner, then tune it.
2. A judge that prefers its own style or longer answers. Use an outside judge, swap the order, and read 20 verdicts.
3. Comparing only on easy questions. Models agree there, so the expensive one looks pointless. Add hard, multi-chunk and unanswerable questions.
4. Ignoring tail latency. The median looks fine while one answer in twenty is slow. Report p95 and the over-limit count.

## Common mistake
Judging from one run per question. A model can answer the same question differently twice, and that variation lands in your score. Run each question at least twice, and compare averages.

```resources
docs | Model comparison charts | https://artificialanalysis.ai/ | Artificial Analysis | Compares price, speed and quality across hosted models.
article | Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Anthropic | Task design, graders and handling non-deterministic output.
article | LLM-as-a-Judge guide | https://hamel.dev/blog/posts/llm-judge/ | Hamel Husain | Binary judgments and calibrating a judge against human labels.
repo | promptfoo | https://github.com/promptfoo/promptfoo | promptfoo | Runs the same test cases across several models and compares the results.
```

```quiz
Why freeze the retrieved chunks for every model in a comparison? | The embedding model runs only once per question ; Each model can use the context it prefers ; Retrieval noise cannot decide the winner | 2 | With one saved chunk set, every model reads the same passages, so the comparison measures the models and not their searches.
Two models score 82 and 78 of 100, and both were right on 75. Where do you look next? | At the overall averages, which settle it ; At the questions where only one was right ; At the model with the faster median | 1 | The overall gap comes from the few questions where the models disagree, so those questions are the evidence.
A judge grades answers written by the same model. What is the risk? | It may favour its own style and longer answers ; It may run slower than a simple code check ; It may refuse to give any verdict at all | 0 | A model tends to prefer answers that look like its own, so use a judge outside the comparison and swap the order.
```

```interview
Why freeze retrieval when comparing models on a RAG app | With one saved set of chunks, every model reads the same passages, so the comparison measures the models and not their searches. I keep the golden questions, the chunks, the prompt and the temperature the same, and save the chunk ids and scores to replay to each model. Otherwise a model can win on retrieval luck, and the frozen pass keeps that noise out.
Model A scores 82 of 100 and model B 78, and both were right on 75. Where do you look next | I look at the ten questions where they disagree, because the four point gap lives entirely there: A alone on 7 and B alone on 3. If the models were equal, a split that lopsided in either direction happens about one time in three, so I treat it as a hint and run more questions. I can also resample the 100 questions 1,000 times and look at the range of the score difference; if it includes zero, the sign is not settled.
The large model's median latency looks fine but users complain about slowness. What do you check | The median hides the tail, so I look at p95 and the over-limit count. In the worked example the large model's median is 1.9 seconds but one answer in twenty takes over six seconds. That is why I report p50 and p95 rather than the average, and set a bar on latency before I see results.
```

```story
A team picks a model for a contract assistant. On 100 questions the cheap model is right 84 times and the expensive one 86, and both were right on 75. They read the 20 questions where only one won, and 11 of the expensive model's wins are questions about two clauses at once. They keep the cheap model for single-clause lookups and send the multi-clause ones to the expensive one.
```

# rag-observability | Observing a RAG system | 2 | 12
A RAG answer is the end of a chain: rewrite, filter, retrieve, prompt, generate. A trace records every step, so a bad answer can be explained without guessing.

## What one trace records
A useful trace holds, for one question:
- the original question and a session id
- the rewritten query
- the filters applied
- every candidate chunk id, its score and its rank
- the chunks actually sent to the model
- the prompt token count
- the model name and version
- the latency of each stage
- the cost of the call
- the answer
- the confidence score and the decision
- the user feedback, when it arrives

## A worked example: one bad answer
A customer asks: "What is the notice period for contractors in Germany?" The bot answers "30 days". Here is the trace, with invented values.

| Field | Value | What it shows |
|---|---|---|
| Rewritten query | notice period contractors | The word Germany was dropped |
| Filters | none | The country filter never applied |
| Top score | 0.61 | A weak match |
| Chunks sent | c_881, c_902, c_917, c_930, c_944 | The German contract chunk c_865 scored 0.58 and sat at rank 7 |
| Prompt tokens | 3,900 | A normal prompt size |
| Answer | 30 days | The UK policy, quoted with confidence |

Read together, the fields say the retriever ranked the right chunk below the cut, so the prompt never contained it. The fix is the rewrite and the filter, not the model. Without chunk ids you would be guessing.

```mermaid Every stage writes to the same trace, so one bad answer can be followed back to its cause
flowchart TD
  Q[Question] --> W[Rewrite]
  W --> F[Filters]
  F --> R[Retrieval]
  R --> P[Prompt]
  P --> M[Model]
  M --> A[Answer and confidence]
  A --> T[(One trace row)]
  class T focus
```

## Alerts
Five alerts earn their place. The median top retrieval score falls week over week. Empty results rise above a set share. The share of questions passed to a person rises. Cost per answer rises. The 95th percentile latency rises. Set each on a rolling window and compare it with the week before. A fixed number is hard to set because score scales differ between embedding models, so watch for a change rather than a level.

## The weekly review
Take the 20 answers with the lowest confidence and read them with their traces. Mark each as a retrieval miss, a generation miss, or a question the documents cannot answer. The three counts tell you what to fix next, and the review catches threshold drift before customers do. Twenty is small enough to finish in an hour and large enough to show a pattern.

## Sampling and retention
Keep every trace for questions passed to a person and for low-confidence answers, and sample normal traffic at 5 to 10 percent. Keep raw traces for 30 to 90 days, depending on what you promise customers, then keep the aggregates. Aggregates carry the trends and the cost numbers and weigh far less. Sample at write time, because storing everything and pruning later costs money and creates a copy you must protect.

## Keeping personal data out
A trace holds the question, the chunks and the answer, which can all contain personal data. Redact emails, phone numbers and account ids before writing, or store a hash of the user id. Restrict who can read traces, because together they form a record of customer conversations. [Personal data and privacy in RAG](/ai/docs/rag-advanced/pii-and-privacy-in-rag) goes further.

## What goes wrong
The common failure is logging only the question and the answer. When a customer says the answer is wrong, you cannot tell whether retrieval missed or the prompt failed. The second is logging without ids: chunk text changes when documents are re-indexed, so a copy of the text is not enough to reproduce the search. Store the chunk id and the index version. The third is a dashboard of averages only, where a rise in empty results hides behind a healthy mean.

## Common mistake
Building the dashboard before deciding which fields you need to debug one answer.

```resources
docs | Langfuse docs | https://langfuse.com/docs | Langfuse | Tracing for model calls, retrieval steps and cost.
docs | OpenTelemetry | https://opentelemetry.io/docs/ | OpenTelemetry | The open standard for traces and metrics.
repo | Phoenix | https://github.com/Arize-ai/phoenix | Arize | Open-source tracing and evaluation for LLM apps.
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | Reading traces by hand to find failures.
```

```quiz
A bad answer arrives. What tells you whether retrieval or generation failed? | The answer's length and tone ; The chunks sent and scored ; The model name and its price | 1 | The retrieved chunks show what the model was given, which separates a retrieval miss from a prompt miss.
Which alert is the best early sign that retrieval broke? | The top retrieval score falls ; The average answer length rises ; The number of new users grows | 0 | A falling top score points at the index or the query step before customers notice.
Which traces should you keep in full? | A random 1 percent of all traffic ; Only the traces that cost the most ; Every low-confidence answer | 2 | The answers most likely to be wrong deserve a full record, and normal traffic can be sampled.
```

```interview
What does a useful trace of one RAG question contain? | It records the chain from question to answer, so a bad answer can be explained without guessing. That means the original question and session id, the rewritten query, the filters, every candidate chunk id with its score and rank, the chunks actually sent, the prompt token count, the model name and version, the latency of each stage, the cost and the answer. I also store the confidence score, the decision and the user feedback when it arrives.
Why sample normal traffic instead of keeping every trace? | Raw traces are large and can hold personal data, so keeping everything costs money and creates a copy I must protect. I would keep every trace for questions passed to a person and for low-confidence answers, and sample normal traffic at 5 to 10 percent. Keep raw traces for 30 to 90 days, then keep the aggregates, and sample at write time rather than pruning later.
A customer says the bot gave the wrong notice period for contractors in Germany. How do you find the cause? | I would open the trace and read the fields together, because that shows which stage failed. In the worked example the rewritten query dropped the word Germany and no country filter applied, and the German chunk c_865 scored 0.58 at rank 7, so it never reached the prompt. The fix is the rewrite and the filter, not the model.
```

```story
A customer says the bot gave the wrong refund window. The team opens the trace and sees the query was rewritten without the word "EU", so the filter never ran. The fix takes ten minutes, and it is a fix to the rewrite prompt, not the model. Without the trace, the team would have spent the day swapping models.
```

# confidence-and-handoff | Confidence scores and human handoff | 2 | 13
A RAG bot has to decide, for every question, whether to answer or pass it to a person. That decision is a confidence score compared with a threshold, and both are tuned from labelled examples.

## The signals
Four signals do most of the work.
- The top retrieval score: the similarity of the best chunk to the question.
- The gap: the difference between the best and the second-best score. A wide gap says one passage clearly won.
- Support: whether the retrieved text actually contains the answer, which a small check model or a claim-by-claim check can test.
- The model's own rating: usually the weakest of the four, because a model asked "how sure are you" often reports high confidence even when it is wrong.

## One score
Turn each signal into a number between 0 and 1 and take a weighted sum. A simple start is half the top score, a quarter the gap and a quarter the support check. Keep the weights few and readable. Log every component, and change one weight at a time on the labelled set. The combined score is a ranking tool. What matters is where the threshold sits on it.

## A worked example: ten questions
The numbers are invented. Each row is one question from a test set, with its top retrieval score, the gap to the second chunk, whether the top chunk supports an answer, and whether the answer was right.

| Question | Top score | Gap | Supported | Outcome |
|---|---|---|---|---|
| 1 | 0.93 | 0.21 | Yes | Right |
| 2 | 0.90 | 0.15 | Yes | Right |
| 3 | 0.87 | 0.09 | Yes | Right |
| 4 | 0.84 | 0.05 | Yes | Right |
| 5 | 0.80 | 0.12 | Yes | Right |
| 6 | 0.77 | 0.03 | No | Wrong |
| 7 | 0.71 | 0.18 | Yes | Right |
| 8 | 0.66 | 0.02 | No | Wrong |
| 9 | 0.58 | 0.11 | Yes | Right |
| 10 | 0.44 | 0.04 | No | Wrong |

Two wrong answers (rows 6 and 8) outrank right ones (rows 7 and 9), so a cut-off on the top score alone either lets in a wrong answer or sends right ones to a person. A support check catches rows 6 and 8.

## Choosing the threshold
The table sweeps a threshold over those ten questions, treating each row as ten questions out of a hundred. Passing a question to a person costs about 2 dollars of agent time. A wrong answer costs about 10 dollars in refunds, repeat contact and lost trust. The prices are invented and the shape is what matters.

| Threshold | Answered per 100 | Wrong among answered | Handoffs | Estimated cost |
|---|---|---|---|---|
| 0.90 | 20 | 0 | 80 | 160 dollars |
| 0.85 | 30 | 0 | 70 | 140 dollars |
| 0.80 | 50 | 0 | 50 | 100 dollars |
| 0.75 | 60 | 10 | 40 | 180 dollars |
| 0.70 | 70 | 10 | 30 | 160 dollars |

The best point here is 0.80. Lowering to 0.75 answers ten more questions but lets in the wrong answer at 0.77, and ten wrong answers cost more than ten more questions sent to people. Your own prices will move the best point, so run the sweep with yours.

Log every verdict: the signals, the combined score, the decision, the answer, and later whether a person corrected it. Rerun the sweep monthly and after any change to the index or the model, because a threshold tuned on last quarter's documents drifts. Watch two numbers weekly: the share of questions passed to people and the share of answered questions that a person marks wrong. When either moves, check the threshold first.

## The handoff flow
1. Mark the conversation as needing a person and stop the bot from answering more turns.
2. Send the transcript, the question and the retrieved chunks to a queue.
3. Tell the customer that a person is coming, and when.
4. A person replies, and the customer sees who is answering.
5. When the person closes the thread, return control to the bot with a short note of what was decided.

Give the person the retrieved chunks, because the first thing they will do is search for the same answer.

## What goes wrong
A confident wrong answer is worse than passing the question to a person. The customer acts on it, and nobody learns that the bot was unsure. The usual cause is a threshold set by feel, or no threshold at all because the prompt says "say you do not know" and everyone trusts it. Another cause is a self-rating used as the only signal. A third is a threshold that passes almost everything to people, which looks safe and quietly overloads the queue. Confirm by sampling answered questions and reading them.

## Try it yourself
Take 20 questions with known answers and run them through your pipeline. Record the top score and whether the answer was right, then sort by score and walk down the list. Find the point where the next question is wrong. That score is roughly your threshold, and the count above it is what you gain by lowering it.

## Common mistake
Treating the model's own confidence rating as the score.

```mermaid The score decides the path, and every verdict is written down so the threshold can be retuned
flowchart TD
  Q[Question and chunks] --> S[Collect signals]
  S --> C{Score above threshold?}
  C -->|Yes| A[Bot answers]
  C -->|No| H[Flag for a person]
  H --> R[Human replies]
  R --> B[Control returns to the bot]
  class C focus
```

```resources
article | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | Anthropic | Where a human check belongs in a workflow.
paper | Teaching Models to Express Their Uncertainty in Words | https://arxiv.org/abs/2205.14334 | Lin, Hilton and Evans | Shows a model can be trained to state calibrated confidence in words. Off-the-shelf models are usually overconfident.
docs | Ragas docs | https://docs.ragas.io/en/stable | Ragas | Measures faithfulness and context precision, which feed a confidence rule.
article | Your AI product needs evals | https://hamel.dev/blog/posts/evals/ | Hamel Husain | Reading real answers to find where a rule fails.
```

```quiz
Which signal is the weakest on its own? | The top retrieval similarity score ; The model's own rating ; The gap to the second-best chunk | 1 | Models often report high confidence for a wrong answer, so the self-rating misleads when used alone.
Your handoff threshold is too high. What happens? | The queue fills with easy questions ; The bot answers questions it should pass on ; The cache stops returning any hits | 0 | A high bar for answering sends easy cases to people and wastes their time.
A wrong answer costs five times as much as a handoff. What should you do? | Lower the threshold and answer more ; Remove the threshold and always answer ; Raise the threshold and pass more on | 2 | The cost ratio decides the point where answering stops being worth the risk.
```

```interview
Which signals feed a confidence score, and which is weakest? | The four signals are the top retrieval score, the gap between the best and second-best score, whether the retrieved text supports the answer, and the model's own rating. The self-rating is usually the weakest, because a model asked how sure it is tends to report high confidence even when it is wrong. I would leave it out at first and start with half the top score, a quarter the gap and a quarter the support check.
How do you choose the handoff threshold? | I would sweep it over labelled questions with the cost of each outcome, because the best point depends on your prices. In the worked example a handoff costs about 2 dollars and a wrong answer about 10, so 0.80 is the best point, while lowering to 0.75 answers ten more questions but lets in the wrong answer at 0.77. I would rerun the sweep monthly and after any change to the index or the model.
The share of questions passed to people jumps, and answered questions marked wrong rise too. What do you check first? | I would check what changed upstream first, a re-index, new documents or a model swap, because both rates rising means the score distribution shifted, and a mis-set threshold would usually cut wrong answers rather than raise them. The lesson says to check the threshold first, so I also rerun the sweep on labelled questions to see where the best point sits now. I look at the share passed to people and the share marked wrong together, since a threshold that passes almost everything looks safe and quietly overloads the queue.
```

```story
A customer asks whether their policy covers a specific treatment. The chunks are about a different plan, and the top score is low. The bot answers anyway, in a confident tone, and the customer delays a call to the insurer. A rule that passed this question to a person would have cost a few minutes of agent time and avoided a wrong decision.
```
