# what-are-embeddings | What are embeddings? | 1 | 15
An embedding turns a piece of text, an image or a sound into a list of numbers so that similar meanings end up close together.

## The idea
Computers cannot compare meaning directly, but they can compare numbers. An embedding model reads a sentence and outputs a vector, which is a list of numbers, often 384 to 3,072 of them. The model is trained so that sentences with similar meaning get vectors that land close together. "How do I reset my password?" and "I forgot my login" end up near each other. "Best pizza in Rome" ends up far away.

## A tiny example
Imagine a 2-number embedding where the first number means "about animals" and the second "about vehicles". "cat" might be [0.9, 0.0], "dog" [0.8, 0.1], "truck" [0.0, 0.9]. The cat and dog vectors are close. Cat and truck are far apart. Real embeddings have hundreds of dimensions that are not human-readable like this, but the geometry works the same way.

Plot the three as points on a graph, with "animals" along one axis and "vehicles" along the other. Cat and dog land in the same corner. An arrow from the middle of the graph to each point is the vector's direction, so "pointing the same way" just means "landing in the same corner".

The table scores each pair from the tiny example, so you can see that cat and dog have a cosine near 1 and cat and truck have a cosine of 0.

| Pair | Dot product | Cosine similarity | Straight-line distance |
|---|---|---|---|
| cat, dog | 0.72 | 0.992 | 0.141 |
| cat, truck | 0 | 0 | 1.273 |
| dog, truck | 0.09 | 0.124 | 1.131 |

A cosine near 1 and a small distance both say "close". The cat and dog pair wins on both.

## Where embeddings are used
Semantic search (find documents by meaning), retrieval for RAG, clustering similar items, recommendations, duplicate detection and classification with few labels.

## Try it
Use the two sliders in the demo above to turn each arrow. The cosine depends only on the angle between them. The dot product also depends on their lengths, which stay fixed here.

## A worked example: three sentences
A: "How do I reset my password?" B: "I forgot my login details." C: "What is the weather in Rome?" Scored with cosine similarity (a closeness score where 1 means the same direction and 0 means unrelated), A to B might get 0.82 and A to C 0.08. No shared keyword between A and B, yet the model knows they are about the same thing. That is why a help center search can answer "can't sign in" with the password-reset article.

## How a model learns where to put text
Embedding models are usually trained on pairs of texts that belong together, such as a question and the passage that answers it. Each round nudges the model's weights so the pair moves closer. The same round pushes the pair away from unrelated texts in the same batch (a batch is a group of examples handled together). After millions of rounds, topics form clusters.

Here is one round with invented numbers:
1. The pair is "reset password" and "forgot login". The model scores them 0.20.
2. It scores "reset password" against "pizza in Rome" at 0.35, which is wrong.
3. Training shifts the weights a little so the first score rises and the second falls, say to 0.25 and 0.30. The order is still wrong, but the gap has narrowed.
4. Millions more rounds repeat this until the related pair clearly wins.

## A second example: where embeddings blur
Take "The hotel was clean" and "The hotel was not clean". The words are almost identical and the meanings are opposite. Embeddings often rate such a pair as very close, because both are about a hotel and its cleanliness. The same happens with "refund within 30 days" and "refund within 3 days": the number changes and the vector barely moves.

Embeddings capture topic well and fine detail poorly. Negations, numbers, rare names and error codes are the weak spots. Later lessons cover the fixes: keyword search catches exact strings, and a reranker reads question and passage together.

## How to tell it is working
Write 10 pairs of sentences: five that should match and five that should not, and make a few of the non-matching ones tricky (a negation, a changed number). Embed all of them and compute the cosine similarity for each pair. Ideally every matching pair scores above every non-matching pair. A tricky pair that breaks this tells you the model's blind spot, so note what kind it was.

Compare scores only within one model. A score of 0.82 from one model has no fixed meaning in another, because each model spreads its scores differently.

## Common mistake
Expecting an embedding to answer a question. It only finds related text, and a model still has to read that text and respond.

## The math, when you are ready
Closeness between two embeddings is measured with a dot product or cosine similarity. [Vectors and similarity](/ai/docs/building-blocks/vectors-and-similarity) works through both with small numbers. The next lessons here explain what you need, so you can skip it for now.

```resources
article | What are embeddings? | https://vickiboykis.com/what_are_embeddings/ | Vicki Boykis | A free book-length explainer from word counts to modern embeddings.
article | The Illustrated Word2vec | https://jalammar.github.io/illustrated-word2vec/ | Jay Alammar | Visual intuition for why vectors capture meaning.
tool | Embedding Projector | https://projector.tensorflow.org/ | Google | Explore real embeddings in 3D in your browser.
docs | Embeddings guide | https://platform.claude.com/docs/en/build-with-claude/embeddings | Anthropic | Anthropic offers no embedding model of its own. This guide points to Voyage AI and shows how to get and use embeddings from it.
course | LLM University | https://cohere.com/llmu | Cohere | Free lessons on embeddings, search and RAG.
docs | Introduction to embeddings | https://docs.cohere.com/docs/embeddings | Cohere | Using embeddings for search and classification.
```

```quiz
What do embeddings of similar sentences have in common? | They share most of their exact words ; Their vectors lie close together ; They have the same character count | 1 | The model is trained to place similar meanings close together.
A search for "refund within 3 days" returns the page about "refund within 30 days" as the top match. What best explains this? | The model ignores all of the words ; The page contains the exact phrase ; Embeddings capture topic well but fine detail like numbers poorly | 2 | Both texts are about refunds, so their vectors land close, and the changed number barely moves the vector.
"I forgot my login" and "How do I reset my password?" share no keyword. How can search still match them? | A keyword filter links the two phrases ; Their embeddings are close in meaning ; A dictionary marks them as exact synonyms | 1 | Embedding similarity captures meaning, not just shared words.
```

```interview
What is an embedding and why does it help search? | An embedding is a list of numbers that a model produces for a piece of text, an image or a sound, placed so that similar meanings land close together. The model outputs a vector of often 384 to 3,072 numbers, and it is trained on pairs of texts that belong together. In a tiny two-number example, cat is [0.9, 0.0] and dog is [0.8, 0.1], so they sit near each other, while truck at [0.0, 0.9] sits far away. That is why "I forgot my login" can match "How do I reset my password?" even with no shared keyword.
Where do embeddings alone fail, and what do you add? | Embeddings capture topic well and fine detail poorly, so negations, numbers, rare names and error codes are the weak spots. "The hotel was clean" and "The hotel was not clean" often score as very close, and "refund within 30 days" barely moves from "refund within 3 days". I would add keyword search to catch exact strings and a reranker that reads question and passage together. A single cosine score is not enough for that kind of detail.
A search for "refund within 3 days" returns the 30-day refund page first. What do you check? | I would first confirm this is the known blind spot rather than a bug, since both texts are about refunds and the changed number barely moves the vector. I would build ten pairs, five that should match and five that should not, including a negation and a changed number, and compute cosine for each. A tricky pair that breaks the ordering tells me the kind of blind spot, and I note it. Then I add keyword search for the exact string or a reranker, and I compare scores only within one model, because 0.82 from one model has no fixed meaning in another.
```

```story
Ask a librarian for "books about getting over a breakup" and they will not search for those exact words. They know that books about heartbreak, moving on and healing belong nearby. Embeddings give a computer the same sense of nearness: texts about similar things get similar numbers, even when they share no words.
```

# embedding-models | Choosing an embedding model | 2 | 12
Embedding models differ in quality, size, languages, input length and price. Pick by testing on your own data.

## What differs
Dimensions: the vector length. More dimensions can carry more detail and cost more to store and search. Some models support Matryoshka embeddings, which let you truncate a vector to a shorter length with small quality loss. After truncating, some models need you to rescale the vector to length 1 again, and the model's docs say whether. Context length: the longest text the model accepts per input. Languages: some models are English-only, others multilingual. Domain: code, legal and medical text often benefit from specialized models. Hosting: a paid API, or an open model such as one from the Sentence Transformers library, which you run yourself.

## A worked example: a 20-minute bake-off
Collect 30 real questions and note which document answers each. Embed all documents with three candidate models. For each question, check whether the right document is in the top five. Example results (invented for illustration): model X 24 out of 30, model Y 27, model Z 21. Pick Y unless X is much cheaper or faster. Repeat when your documents change character.

## Fine-tuning embeddings

Fine-tuning an embedding model trains it on pairs that should be close. Reach for it when your vocabulary is specialised (part numbers, legal citations, clinical terms) and hybrid search plus a reranker still leaves a measured gap on your own test questions. It is a last step, not the first.

How: collect pairs of a question and the chunk that answers it. Add hard negatives, chunks that look relevant but are not, such as the same policy for another country. Generate synthetic questions from chunks, then have a person read each one, because generated questions copy the document's wording. Train with a contrastive loss, which pulls matching pairs together and pushes unrelated ones apart.

The cost lands after training. A new model produces vectors in a new space, so every document needs re-embedding and the index is rebuilt. At 5 million chunks that is 5 million chunks to re-embed. Measure recall at k before and after on questions kept out of training, never on the pairs you trained with.

Fine-tuning here means the retrieval model. Training the answering model on your data is the other meaning of the term; see [RAG or fine-tuning](/ai/docs/rag-foundations/rag-vs-fine-tuning).

```mermaid The bake-off: every candidate model embeds the same documents, and the same questions decide the winner
flowchart TD
  Q[30 real questions] --> E[Embed documents with each model]
  E --> S[Search each question]
  S --> C[Is the right document in the top five?]
  C --> T[Count hits per model]
  T --> P[Pick the best, weigh cost and speed]
  class T focus
```

## What you pay for each choice
Dimensions cost storage. Most vectors store each number as a 32-bit float, which takes 4 bytes. With invented numbers: 1,000,000 vectors of 1,024 numbers at 4 bytes each is 4,096,000,000 bytes, about 4.1 GB. The same vectors at 256 numbers (for a model that supports shorter outputs) take about 1 GB. Search also gets faster, but each vector holds less detail.

```mermaid Storage for 1,000,000 vectors grows in a straight line with the number of dimensions, at 4 bytes per number
xychart-beta
  x-axis "dimensions per vector" [256, 512, 768, 1024, 1536, 3072]
  y-axis "gigabytes" 0 --> 14
  bar [1.02, 2.05, 3.07, 4.1, 6.14, 12.29]
```

A hosted API means no servers to run, but your text leaves your machine and the provider may retire a model, which forces a re-embed. An open model you host keeps data in-house and the model fixed, but you run the hardware.

Input length matters too. Text longer than the model's limit is cut off by some providers and rejected by others, so check the docs and chunk below the limit.

## What goes wrong
The most common failure is a language or domain mismatch. Your documents are in Spanish, the model was trained mostly on English, and results look nearly random. Confirm it by running 10 questions in Spanish and counting how often the right document appears in the top five.

Another quiet failure is a missing instruction. Some models expect a short label telling them whether the text is a question or a document. Leaving it out lowers quality without any error message. The model's documentation says whether it is needed.

A leaderboard score is an average over many tasks. It says little about your contracts, your slang or your product names.

## A second example: when a small model is enough
A team has 200 short FAQ entries and users who copy wording from the page. A small, cheap model gets 28 of 30 test questions right (invented numbers). A large model gets 29. The extra point does not justify a higher bill and slower calls, so they keep the small one. Paying for a bigger model only makes sense when your own test shows it helps.

## Try it yourself
Take 15 questions from real users and the documents that answer them. Test two models, one small and one large, and count how often the right document lands in the top five. Time both. Expect the gap to be small for easy, well-worded questions and larger for vague ones. Write the result down with the date, so you can rerun it when a new model appears.

## Common mistake
Changing the embedding model later without re-embedding everything. Old and new vectors cannot be compared.

```resources
tool | MTEB Leaderboard | https://huggingface.co/spaces/mteb/leaderboard | Hugging Face | Compares embedding models across retrieval, clustering and more.
repo | Sentence Transformers | https://github.com/huggingface/sentence-transformers | Hugging Face, originally UKP Lab | The standard library for running open embedding models.
paper | Matryoshka Representation Learning | https://arxiv.org/abs/2205.13147 | Kusupati et al. | Embeddings that stay useful when truncated.
docs | OpenAI embeddings guide | https://platform.openai.com/docs/guides/embeddings | OpenAI | Models, dimensions and use cases.
docs | Gemini embeddings | https://ai.google.dev/gemini-api/docs/embeddings | Google | Task types and truncating dimensions.
docs | Jina embeddings | https://jina.ai/embeddings | Jina AI | Multilingual and long-context embedding models.
tool | Embedding models on Hugging Face | https://huggingface.co/models?pipeline_tag=feature-extraction | Hugging Face | Browse open embedding models by size and downloads.
```

```quiz
Can you mix vectors from two different embedding models in one index? | Yes, if you scale every vector to length 1 ; No, each lives in its own space ; Yes, if both have equal dimensions | 1 | Each model defines its own space, so distances across models are meaningless.
Model A tops a public leaderboard and model B is cheaper. What do you do first? | Use A, because it tops the leaderboard ; Use B, because cheaper is usually as good ; Test both on 30 of your own questions | 2 | A leaderboard average says little about your own text, so measure on your own questions.
Your provider retires its embedding model and you hold 5 million stored vectors. What must you plan for? | Re-embedding all 5 million documents with a new model ; Keeping the old vectors and embedding only new text ; Truncating the old vectors to match the new model | 0 | A new model makes a different space, so every stored document needs a fresh vector.
```

```interview
How do you pick an embedding model for a new product? | I run a small bake-off on my own data instead of trusting a leaderboard. I collect 30 real questions, note which document answers each, embed the documents with three candidates, and count how often the right document is in the top five. In an invented example model X gets 24 out of 30, model Y 27 and model Z 21, so I pick Y unless X is much cheaper or faster. I write the result down with the date and repeat it when the documents change character.
Hosted embedding API or an open model you run yourself? | A hosted API means no servers to run, but my text leaves my machine and the provider may retire the model, which forces a full re-embed. An open model such as one from Sentence Transformers keeps the data in house and the model fixed, but I run the hardware. I also weigh dimensions, because storage grows in a straight line: one million vectors of 1,024 numbers at 4 bytes each is about 4.1 GB, and at 256 numbers about 1 GB with less detail per vector. The safe answer is to test both on 30 of my own questions and let the numbers decide.
Your provider retires its embedding model and you hold 5 million vectors. What breaks and what do you do? | Every stored vector lives in the old model's space, so old and new vectors cannot be compared and I cannot embed only new text. I would re-embed all 5 million chunks with the replacement model into a new index built beside the old one, and first estimate the token cost and the time before the retirement date. Then I run my eval set on both, comparing recall at k on the same questions, switch the application to the new index and keep the old one for a short rollback window. I would also check that input length and any instruction label match the new model's docs.
```

```story
A team picks an embedding model that scored best on a leaderboard, then finds it does badly on their legal contracts because it was trained mostly on web text. A cheaper model fine for general English wins on their data after a 20-minute test. Leaderboards shortlist. Your data decides.
```

# similarity-metrics | Measuring similarity: cosine, dot product, distance | 2 | 12
Search ranks vectors by a score. The three common scores are cosine similarity, dot product and Euclidean distance.

## The scores
Dot product multiplies matching entries and adds them. It grows with both direction match and vector length. Cosine similarity divides out the lengths, so only direction counts, from -1 to 1. Euclidean distance is the straight-line distance between the two points: the square root of the sum of squared differences. For dot product and cosine, a bigger number means more similar. For Euclidean distance, a smaller number means more similar.

$$d(a,b) = \sqrt{\sum_i (a_i - b_i)^2}$$

## Example
a = [3, 4], b = [6, 8], c = [4, -3]. Dot $a \cdot b$ = 18 + 32 = 50. Cosine a,b = 50 / (5 × 10) = 1: same direction. Euclidean a,b = √(9 + 16) = 5: they differ in length. Dot $a \cdot c$ = 12 - 12 = 0, cosine 0: unrelated.

## Which to use
Most text embedding models are trained for cosine similarity or produce vectors of length 1, in which case dot product and cosine give the same ranking. Use the metric the model's documentation recommends. Normalizing means dividing a vector by its own length so the new length is 1. [3, 4] has length 5, so it becomes [0.6, 0.8]. Take query q = [1, 0] and unit items u = [0.6, 0.8] and v = [0, 1]. Dot product and cosine: u scores 0.6, v scores 0. Distance: u is √(0.16 + 0.64) = 0.89, v is √(1 + 1) = 1.41. Every metric picks u first, so on unit-length vectors all three metrics give the same ordering.

## A worked example: why cosine ignores length
a = [1, 2] and b = [10, 20]. They point the same way, b is just ten times longer. Dot product: 1×10 + 2×20 = 50, large. Cosine: 50 / (√5 × √500) = 50 / 50 = 1, a perfect match. Euclidean distance: √(81 + 324) = 20.1, far apart. For comparing meaning you usually want cosine, so the size of the vector (how long the arrow is) does not decide the ranking, only the direction does. This is the length of the vector, not the length of the text that was embedded.

The table scores b and c against a = [1, 2]. Dot product and cosine rank b first (bigger is better). Distance ranks c first (smaller is better).

| Compared with a = [1, 2] | Dot product | Cosine | Euclidean distance |
|---|---|---|---|
| b = [10, 20] | 50 | 1.0 | 20.12 |
| c = [2, 1] | 4 | 0.8 | 1.41 |

## A third example: when length is a feature
Some recommender systems learn vectors where a longer vector means a more popular item. Take a user u = [1, 1] and two items p = [2, 2] and q = [1, 1]. Dot product: $u \cdot p$ = 2 + 2 = 4 and $u \cdot q$ = 1 + 1 = 2, so p ranks first. Cosine is 1 for both, a tie. Here the dot product is what you want, because the model deliberately stored popularity in the length. The metric must match how the vectors were trained.

## What goes wrong
Suppose your vectors are not normalized and you rank with the dot product. Use query [1, 1], item x = [10, 0] and item y = [1, 1.2]. Dot product: x scores 10 and y scores 2.2, so x wins. Cosine: x is 10 / (10 × 1.414) = 0.71 and y is 2.2 / (1.414 × 1.562) = 0.996. Item y points almost exactly where the query points, yet x wins on length alone.

The symptom is results that feel off-topic but oddly confident, often the same items with the longest vectors showing up for many queries. Most text-embedding models return unit-length vectors, so this applies when yours do not. To confirm, compute the length of 100 stored vectors. If the lengths vary a lot and you use the dot product, length is steering the ranking.

## Reading the scores
A cosine score has no universal meaning. 0.8 can be a strong match with one model and a weak one with another. Do not copy a cutoff such as "keep results above 0.75" from a blog post. Look at the scores for 20 of your own queries, mark which results were right, and pick a cutoff from that.

## Try it yourself
In a spreadsheet, enter the vectors a = [1, 2], b = [10, 20] and c = [2, 1]. Compute dot product, cosine and Euclidean distance for a against b and a against c. You should find that cosine says b is a perfect match for a (1.0) and c is 0.8, while Euclidean distance says c is closer. Check: $a \cdot c$ = 2 + 2 = 4, and 4 / ($\sqrt{5} \times \sqrt{5}$) = 0.8. Seeing the two metrics disagree on the same data explains why the choice matters.

## Common mistake
Mixing metrics between indexing and querying. Many vector databases fix the metric when you create the index, because the index layout is built around it. If you index for cosine and then compare by Euclidean distance, or switch the metric after the fact, the scores mean something different and the ranking can change. With unit-length vectors the ordering happens to survive; with ordinary vectors, like the b and c example above, it does not.

```resources
video | Dot products and duality | https://www.youtube.com/watch?v=LyGKycYT2v0 | 3Blue1Brown | Why the dot product measures alignment.
article | Vector similarity explained | https://www.pinecone.io/learn/vector-similarity/ | Pinecone | Compares the three metrics with diagrams.
docs | NumPy linalg.norm | https://numpy.org/doc/stable/reference/generated/numpy.linalg.norm.html | NumPy | Compute vector lengths for normalizing.
```

```quiz
Your query is [1, 1]. Item x = [6, 0] and item y = [2, 2.4]. Which metric ranks y first? | Dot product, which rewards a long vector ; Cosine similarity, which compares direction only ; Neither, since every metric agrees | 1 | Cosine ignores length, so y, which points almost the same way as the query, wins. Dot product gives x 6 and y 4.4, so it rewards x for being long.
After normalizing all vectors to length 1, how do cosine and dot product rank results? | Differently, since dot product favors longer vectors ; Randomly, since the order is arbitrary ; Identically, since with all lengths 1 dot product equals cosine | 2 | With unit lengths the dot product equals cosine.
You index with cosine but query with Euclidean distance. What is the problem? | Scores differ, so the ranking may be off ; Nothing, since all metrics rank the same ; Euclidean distance cannot be used on vectors | 0 | Use the same metric for indexing and querying, as the model recommends.
```

```interview
Cosine similarity and dot product, what is the difference? | The dot product multiplies matching entries and adds them, so it grows with both how well the directions match and how long the vectors are. Cosine divides out the lengths, so it only measures direction and runs from -1 to 1. With unit-length vectors the two give the same ranking, which is why models that return length-1 vectors work the same either way. I use whatever metric the model's documentation recommends.
When would dot product beat cosine? | I would pick dot product when the model deliberately stores something in the vector length, such as popularity in a recommender system. Take a user [1, 1] and two items p = [2, 2] and q = [1, 1]: dot product gives 4 and 2 so p ranks first, while cosine is 1 for both and the two tie. I also use dot product when the model was trained for it, as some text retrieval models are, or when vectors are unit length, where it ranks the same as cosine and is cheaper to compute. In every case I follow the model's documentation and keep the same metric at index and query time.
Results feel off-topic and the same long-vector items keep showing up. What do you check? | I check whether the vectors are normalized and I am ranking with dot product. With query [1, 1], item x = [10, 0] scores 10 and item y = [1, 1.2] scores 2.2, so x wins on length even though y's cosine is 0.996 against x's 0.71. I compute the length of 100 stored vectors, and if they vary a lot, length is steering the ranking. The fix is to normalize or switch to cosine, and to keep the same metric at index time and query time.
```

```story
Two hikers set off from the same car park. Anna walks 10 minutes due north and Ben walks 20 minutes due north. They have gone different distances but are heading the same way. Ask "how far apart are they?" and you get one answer. Ask "are they going the same way?" and you get another. Vector search has the same two kinds of question: how far apart (Euclidean distance) or which way each points (cosine), with dot product mixing both.
```

# rag | Retrieval-augmented generation | 2 | 20
Retrieve relevant text first, then ask the model to answer using it. It is how you give a model knowledge it was not trained on.

## The three parts
Indexing (preparing the documents ahead of time): split them into chunks, embed each one and store it with metadata, which means extra labels such as title or date. Retrieval: embed the question, fetch the closest chunks, optionally filter (keep only chunks with the right label, such as a year) and rerank them. Generation: put the chunks in the prompt with instructions to answer only from them and to cite which chunk each claim came from.

## Why use it
It adds private or fresh knowledge without retraining, lets you cite sources, lets you update by re-indexing, and keeps access control possible because you decide which chunks a user can see. It does not make a model reason better. It gives it better material.

## Try it
The demo above steps one question through query time: embedding it, searching the chunks that indexing already stored, keeping the best few, building the prompt and getting a cited answer.

## A worked example: one question end to end
Index time: the handbook is split into 400 chunks, each embedded and stored with its title. Query time: the question is embedded, the five nearest chunks are fetched, a short prompt says "Answer only from these excerpts and cite them. If they do not contain the answer, say so." The model replies with the answer and a citation. A person can click the citation and verify.

## What the model actually receives
The model never sees your database. It sees one long prompt that your code assembled. In order, it holds the rules (answer only from the excerpts, cite them, admit gaps), then each retrieved chunk with a label such as its title and section, then the user's question. The model reads it like any other text. Because of this, a RAG answer can only be as good as what your code pasted in.

```mermaid The model never touches the database: your app searches, builds the prompt and sends it
sequenceDiagram
  participant U as User
  participant A as Your app
  participant D as Vector database
  participant M as Model
  U->>A: Question
  A->>D: Embed question, fetch nearest chunks
  D-->>A: Top chunks
  A->>M: Prompt with rules, chunks, question
  M-->>A: Answer with citations
  A-->>U: Answer
```

Here is a prompt the app might build for the vacation question in the story below. The first excerpt is quoted from the story and the second is invented. The model reads all of it as one block of text.

```text
RULES
Answer only from the excerpts below. Cite the excerpt title.
If the excerpts do not contain the answer, say so.

EXCERPTS
[1] Time Off policy, section 3: Employees receive 25 days after 12 months.
[2] Time Off policy, section 4: Up to 5 unused days carry over to the next year.

QUESTION
How many vacation days do I get after one year?
```

## A second example: when RAG is the wrong tool
"Summarize this 3-page contract" needs no retrieval, because the whole text fits in the prompt. Retrieval would only risk leaving out a clause. A question like "How many of our policies mention data retention?" is also a poor fit. Retrieval returns a fixed number of top chunks (five in our example), not every match, so the count would be wrong. Questions that need the whole collection need a different tool, such as a database query (a precise lookup written in a language like SQL).

## What goes wrong
Failures you will see:
1. A confident wrong answer, because the right chunk was missing and the prompt did not allow "I do not know".
2. A blended answer, because two chunks disagree (a 2019 policy and a 2024 one) and the model mixed them.
3. A citation that does not support the claim. The model attached a real source to a sentence it made up.
4. An outdated answer, because the index was not rebuilt after the document changed.

For each, look at the retrieved chunks first (log them in your code). Then ask two questions in order: was the right chunk there, and did the answer use it? The first decides whether to fix retrieval. The second decides whether to fix the prompt.

In many RAG systems, bad answers come from retrieval: the right chunk was not retrieved, was split badly or ranked below noise. Check this first because it is quick to test. Common fixes are better chunking, short notes on each chunk saying where it came from (contextual notes), combining keyword and meaning search (hybrid search) and a reranker.

## Try it yourself
Paste five short paragraphs from any handbook into a chat with a model. Ask three questions the paragraphs answer and two they do not. Add the instruction to answer only from the excerpts and admit gaps. Expect correct, cited answers to the first three and "the excerpts do not say" to the last two. Remove the instruction and ask the two unanswerable questions again. Compare how often the model guesses instead.

## Common mistakes
Skipping the "say you do not know" instruction. Letting retrieval pull documents a user is not allowed to see. Store each chunk's allowed readers as metadata and filter on it during retrieval, before anything reaches the prompt. Filtering the answer afterwards is too late, because the model has already read the text.

## Where this connects
You will need a way to tell whether answers are getting better. [Evaluating RAG](/ai/docs/rag-quality/rag-evaluation) covers that, and [Why evals come first](/ai/docs/evals/why-evals) explains the habit. Retrieved text can also contain instructions: see [Prompt injection and the lethal trifecta](/ai/docs/safety/prompt-injection).

```resources
course | RAG Techniques | https://github.com/NirDiamant/RAG_Techniques | Nir Diamant | Notebooks for dozens of RAG methods with explanations.
article | Introducing Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Anthropic | Prepending chunk context and combining BM25 with embeddings.
paper | Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks | https://arxiv.org/abs/2005.11401 | Lewis et al. | The paper that named RAG.
article | Patterns for Building LLM-based Systems and Products | https://eugeneyan.com/writing/llm-patterns/ | Eugene Yan | RAG, evals, guardrails and feedback as design patterns.
repo | RAGFlow | https://github.com/infiniflow/ragflow | InfiniFlow | An open-source RAG engine with document parsing.
```

```quiz
A user asks about the 2024 leave policy and the bot quotes the 2019 one. The 2024 chunk was never retrieved. Which fix fits? | Reword the prompt to sound firmer ; Filter by year or improve the chunking ; Lower the model temperature setting | 1 | The right chunk never reached the prompt, so the fix belongs in retrieval, not in the wording or the model settings.
What should the prompt tell the model to do when the sources lack the answer? | Give its best guess at the answer ; Answer from general knowledge but add a citation ; Say that the sources do not cover it | 2 | Allowing "I do not know" cuts confident wrong answers.
The right chunk was retrieved but the answer ignores it. What should you adjust? | The prompt that tells it to use them ; The vector database index settings ; The size and overlap of each chunk | 0 | Retrieval did its job, so the instruction or the model is the weak link.
```

```interview
What are the three parts of a RAG system? | Indexing prepares documents ahead of time by splitting them into chunks, embedding each one and storing it with metadata. Retrieval embeds the question, fetches the closest chunks, optionally filters and reranks them. Generation puts those chunks in the prompt with rules to answer only from them and cite which chunk each claim came from. The model never sees the database, only the prompt your code assembled, so the answer is only as good as what you pasted in.
When is RAG the wrong tool? | It is the wrong tool when the whole text already fits in the prompt, like summarizing a 3-page contract, because retrieval only risks leaving out a clause. It also fails on questions that need the whole collection, such as how many policies mention data retention, since retrieval returns a fixed number of top chunks and the count would be wrong. Those need a precise lookup, such as a database query. Retrieval also does not make a model reason better, it just gives it better material.
A RAG answer is confidently wrong. What do you check first? | I would log the retrieved chunks and ask two questions in order: was the right chunk there, and did the answer use it. The first decides whether to fix retrieval, the second whether to fix the prompt. For example, if a user asks about the 2024 leave policy and the 2024 chunk was never retrieved, the fix belongs in retrieval, not the wording. I would also check that the prompt actually allows the model to say it does not know, since a missing chunk plus no permission to decline produces the confident wrong answer.
```

```story
A new hire asks the company bot: "How many vacation days do I get after one year?" A plain model guesses a typical number. A RAG bot first searches the HR handbook, finds "Employees receive 25 days after 12 months", pastes that paragraph into the prompt and replies "25 days, per the Time Off policy, section 3." The model did not become smarter. It was given the right page.
```

# rag-vs-fine-tuning | RAG or fine-tuning? | 2 | 10
RAG gives a model knowledge. Fine-tuning changes its behavior. Most projects need RAG first.

## The difference
RAG puts the right facts in the prompt at question time. The model is unchanged. Fine-tuning updates the model's weights on examples so it adopts a style, format or narrow skill. Fine-tuning is weak at adding facts, hard to update and hard to audit. RAG is easy to update and to cite.

## A decision guide
Does the model need facts that change or are private? Use RAG. Does it need a consistent tone, a fixed output format or to follow a complicated procedure reliably? Try prompts and examples, then consider fine-tuning. Do you need a small cheap model to match a big one on a narrow task? Fine-tune it on the big model's outputs (this is called distillation). Check the big model's terms of use first, because some providers do not allow it. Many production systems use both: a fine-tuned model for style and format, and RAG for facts.

```mermaid Match the need to the tool: facts go to RAG, behavior goes to prompts first and then fine-tuning
flowchart TD
  N[What does the model need?] --> F[Changing or private facts]
  N --> B[Tone, format, procedure]
  N --> S[Small model matching a big one]
  F --> R[RAG]
  B --> P[Prompts and examples first]
  P --> T[Then fine-tuning]
  S -->|train on big model outputs| T
  class R good
```

## What each one costs you
RAG adds work on every call: a search, extra prompt text and sometimes a reranker. Its setup is light, and updating knowledge means re-indexing a document (running it through chunking and embedding again). Fine-tuning has the opposite shape. It needs a set of good example inputs and outputs that you write or collect, a training run and a test that the model did not get worse elsewhere (a regression test). Once trained, calls are not slower, and the prompt can be shorter.

Changing a fact is the clearest difference. With RAG you edit the document. With fine-tuning you must prepare new examples and train again, and you cannot easily point to where a fact lives in the weights.

The table compares the three tools on what each one costs and changes.

| | Prompt and examples | RAG | Fine-tuning |
|---|---|---|---|
| Best for | Fixed format or tone | Changing or private facts | Style, a narrow skill, a small model matching a big one |
| Changing a fact | Edit the prompt | Edit the document and re-index | Prepare new examples and train again |
| Work on every call | Examples add prompt text | A search and extra prompt text | None, and the prompt can be shorter |
| Setup | Write the instruction and examples | Light | Examples, a training run and a regression test |
| Try it | First | When facts matter | Last |

## A second example: neither is needed
A team wants replies in a fixed three-line format. They try a clear instruction plus three example replies in the prompt, and the format comes out right in 19 of 20 tests (invented numbers). That costs nothing to maintain. Fine-tuning would add training and testing for a gain they do not need. For tone and format, always try a prompt with examples first. For changing facts, go to RAG.

## What goes wrong
A fine-tuned model states old facts with full confidence, because they are baked into its weights. To check, ask it a question whose answer changed after training. A RAG system fails differently: the right chunk is not found, so the model guesses or declines. Look at the retrieved chunks to tell which one you have.

Fine-tuning on a small, uneven set can also narrow the model. It copies the style of the examples and gets worse on other tasks, which is why you test on questions outside the training set.

## Try it yourself
Pick one task, such as answering questions about a small policy document. Use a policy document long enough that it will not fit in one prompt (say 50 pages). Try three setups on the same 10 questions: the prompt alone, the prompt with the first few pages pasted in, and the prompt with retrieved excerpts. Score each by counting correct answers. Expect the first to guess and the third to win. That gap is what RAG buys, with no training at all.

## Common mistake
Reaching for fine-tuning first because it sounds advanced. It is usually the more expensive, slower, harder-to-update option.

```resources
article | RAG vs fine-tuning | https://www.ibm.com/think/topics/rag-vs-fine-tuning | IBM | A balanced comparison with trade-offs.
article | Patterns for Building LLM-based Systems and Products | https://eugeneyan.com/writing/llm-patterns/ | Eugene Yan | When to retrieve and when to fine-tune.
paper | Fine-Tuning or Retrieval? Comparing Knowledge Injection in LLMs | https://arxiv.org/abs/2312.05934 | Ovadia et al. | Finds retrieval beats fine-tuning for new knowledge.
```

```quiz
Your product docs run to thousands of pages, change weekly, and the model must answer from them. Best choice? | Fine-tuning the model every week ; RAG over the current documents ; A far longer system prompt | 1 | Thousands of pages will not fit in a prompt, and re-indexing a changed page is cheap and keeps answers citable.
When does fine-tuning make sense? | To teach the model brand new facts ; To avoid having to write any evals ; To lock in a style or a format | 2 | Fine-tuning is for behavior, not for facts.
Your assistant needs both a formal tone and up-to-date prices. What fits? | A prompt for tone (fine-tune only if that fails), RAG for prices ; Fine-tuning the model for both tone and prices ; RAG over documents for both tone and prices | 0 | Tone is behavior, so try a prompt first and fine-tune only if that is not enough. Prices change, so they belong in documents the model retrieves.
```

```interview
What is the core difference between RAG and fine-tuning? | RAG puts the right facts in the prompt at question time and leaves the model unchanged. Fine-tuning updates the model's weights on examples so it adopts a style, a format or a narrow skill. Fine-tuning is weak at adding facts and hard to update and audit, while RAG is easy to update and to cite. Most projects need RAG first.
When would you fine-tune instead of using RAG? | When the need is behavior rather than facts: a consistent tone, a fixed output format, or following a complicated procedure reliably. I would try prompts and examples first and only then fine-tune, since a team got a three-line format right in 19 of 20 tests with just an instruction and examples (invented numbers). Distillation is another case, where I fine-tune a small cheap model on the big model's outputs after checking the provider's terms of use. Many production systems use both, a fine-tuned model for style and RAG for facts.
A fine-tuned model confidently states an old fact. How is that different from a RAG failure? | With a fine-tuned model I ask a question whose answer changed after training, and if it answers with the old fact and full confidence, the fact is in its weights. A RAG failure looks different: the right chunk was not found, so the model guesses or declines, and the logged retrieved chunks show it. The fixes differ too. For RAG I fix the document or the retrieval and re-index, while for the fine-tuned model I need new training examples and another training run, and I cannot point to where the fact is stored. That is why I keep changing facts in documents and use fine-tuning for style and format.
```

```story
A company wants its assistant to know the new product catalog and to always answer in a formal tone. For the catalog, which changes weekly, retrieval is ideal: update the documents and the answers update. For the formal tone, fine-tuning or a good system prompt fits. The mistake would be fine-tuning on the catalog every week.
```

# long-context-vs-rag | Long context or RAG? | 2 | 11
A model with a large context window can read your whole corpus. That does not make it the cheapest or the best way to answer each question.

## What changes when you paste everything
A long context lets you skip indexing and search. You put the entire document set into the prompt and ask the question. That removes a whole pipeline and can help tasks that need the whole text, such as comparing two clauses or summarizing one contract. The trade is that you send the corpus on every call. You also give up the chunk ids that make citations easy, and the filters that keep one user's documents away from another's.

## The cost of sending the corpus every time
Input tokens are billed on every call. Take a 100,000-token corpus and an illustrative price of $3 per million input tokens. Pasting the corpus costs 100,000 × 3 / 1,000,000 = $0.30 per question. Retrieving 4,000 tokens costs 4,000 × 3 / 1,000,000 = $0.012. That is 25 times less, before output.

At 10,000 questions a day the difference is $3,000 against $120. The table shows the same arithmetic. The prices are illustrative, and the ratio matters more than the exact numbers.

| Setup | Input per question | Cost at $3 per million | Per 10,000 questions |
|---|---|---|---|
| Paste 100,000 tokens | 100,000 | $0.30 | $3,000 |
| Retrieve 4,000 tokens | 4,000 | $0.012 | $120 |

Prompt caching can narrow the gap. It stores the processed start of a prompt, so an identical prefix costs less on the next call. A cached read at a tenth of the price brings the pasted cost to about $0.03, or 2.5 times retrieval. Two conditions apply: the prefix must be byte for byte identical, and the call must land before the cache expires. Caching also does not give you citations or a permission filter.

## Latency and attention
Reading a long input takes time before the first word appears. With an invented rate of 10,000 tokens per second, 100,000 tokens take about 10 seconds and 4,000 take about 0.4 seconds. Long inputs also strain attention. Research on long-context models found that answers are most accurate when the needed fact is at the start or the end of the input, and less accurate when it sits in the middle. A big window does not guarantee that the model uses every line.

## Which one to pick
Retrieve when the corpus is larger than the window, changes often, or differs by user. A permission filter needs chunk-level metadata. Citations need a chunk or page id. Cost at volume also favours retrieval, because you pay to index once and pay a little per question. Paste when the corpus is small and static, say under 50,000 tokens, and the task needs the whole text. A single contract review, a comparison of two long documents, or a prototype with no search setup are good fits. Cache the shared prefix so repeated calls do not pay full price.

## A hybrid that usually wins
Retrieve broadly, then give the model whole sections around each hit. The search finds the right page, and the prompt carries the page's surrounding text instead of one isolated 300-word chunk. This is often called small-to-big retrieval: match on small pieces, send larger ones. You keep the cost low and give the model enough context to avoid quoting half a rule.

```mermaid The size and the change rate of the corpus decide between pasting and retrieving
flowchart TD
  Q[How big and how stable is the corpus?]
  Q --> S[Small and static]
  Q --> L[Large, changing or permissioned]
  S --> P[Paste it and cache the prefix]
  L --> R[Retrieve chunks]
  R --> H[Send whole sections around each hit]
  class Q focus
```

## Try it on your own questions
Take 30 real questions. Run one setup that pastes the corpus and one that retrieves 4,000 tokens. For each question record three things: whether the answer was right when you checked it, the input tokens, and the time to first token. Compare the totals. If pasting wins on quality by a wide margin, it may be worth the cost for that task. If the answers tie, retrieval wins on price.

## What goes wrong
The common failure is assuming the window removes the need to retrieve, then watching the corpus grow past the limit. Another is pasting everything for a question that needs one fact, and paying 25 times more for the same answer. A third is a long prompt where the key clause sits in the middle and the model skips it. If you paste, put the most relevant text near the start or repeat the question after the documents.

## Common mistake
Pasting the whole corpus because the window allows it, then paying many times more per question and losing citable sources.

```resources
article | Lost in the Middle: How Language Models Use Long Contexts | https://arxiv.org/abs/2307.03172 | Liu et al. | Evidence that models use facts at the start and end of long inputs better than facts in the middle.
docs | Prompt caching | https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching | Anthropic | How a shared prefix is cached, priced and expired.
article | Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Anthropic | Choosing what goes into the window and when to retrieve it.
```

```quiz
A 100,000-token corpus is pasted on every call at $3 per million input tokens. What does one question cost in input alone? | Three cents ; Thirty cents ; Three dollars | 1 | 100,000 × 3 / 1,000,000 = $0.30.
When does pasting a small static corpus beat retrieval? | When the corpus changes every hour ; When answers must cite many specific sources ; When the corpus fits and the prefix is cached | 2 | A stable prefix can be cached, and no search step is needed.
Long inputs often lose details in the middle. What does that favour? | Raising the output token limit much higher ; Retrieving the few passages that matter ; Pasting the whole corpus in one call | 1 | A shorter, targeted prompt puts the needed text where the model attends to it.
```

```interview
What do you give up when you paste the whole corpus instead of retrieving? | I would be sending the corpus on every call, giving up the chunk ids that make citations easy, and losing the filters that keep one user's documents away from another's. At an illustrative $3 per million input tokens, a 100,000-token corpus is $0.30 per question against $0.012 for retrieving 4,000 tokens, 25 times less. Prompt caching can cut the pasted cost to about $0.03, or 2.5 times retrieval, but only if cache reads are priced at a tenth, the prefix is byte for byte identical and calls arrive before the cache expires. A cache write also costs more than a normal read, and caching still gives me no citations and no permission filter.
When is pasting better than retrieval? | When the corpus is small and static, say under 50,000 tokens, and the task needs the whole text. A single contract review, a comparison of two long documents, or a prototype with no search setup are good fits, and I would cache the shared prefix. Retrieval wins when the corpus is larger than the window, changes often, differs by user, or needs citations and a permission filter. I would also remember that a big window does not guarantee the model uses every line.
A policy assistant pasted a 40-page handbook and worked, but two years later the bill per question is 20 times higher. What do you do? | The handbook outgrew the cheap case, so I would move to retrieval and keep the per-question input roughly constant, after checking quality on 30 real questions. Reading a long input also costs latency: at an invented 10,000 tokens per second, 100,000 tokens take about 10 seconds before the first word against about 0.4 seconds for 4,000. Long inputs can also lose facts in the middle, as the Lost in the Middle paper found on older models, so I would test that on my own questions rather than assume it. I like small-to-big retrieval: match on small pieces, then send whole sections around each hit.
```

```story
A team builds a policy assistant for a 40-page handbook. Pasting the handbook works and takes an afternoon. Two years later the handbook is 900 pages, and the bill per question is 20 times higher. The retrieval pipeline they skipped would have cost a week to build and would have kept the price flat.
```
