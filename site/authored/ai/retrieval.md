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

Fine-tuning here means the retrieval model. Training the answering model on your data is the other meaning of the term; see [RAG or fine-tuning](/ai/docs/retrieval/rag-vs-fine-tuning).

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
Your provider retires its embedding model and you hold 5 million vectors. What breaks and what do you do? | Every stored vector is now in a different space from the new model, so old and new vectors cannot be compared and the index has to be rebuilt. That means re-embedding all 5 million chunks and measuring recall at k before and after on questions kept out of any training. This is the same trap as changing the embedding model without re-embedding everything, which the lesson calls the common mistake. I would also check that input length and any needed instruction label are set the way the new model's docs say.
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
When would dot product beat cosine? | When the model deliberately stores something in the vector length, such as popularity in a recommender system. Take a user [1, 1] and two items p = [2, 2] and q = [1, 1]: dot product gives 4 and 2, so p ranks first, while cosine is 1 for both and the two tie. Here the longer vector is the more popular item, so the length is a feature and the metric must match how the vectors were trained. On ordinary text embeddings I would not choose dot product over cosine without that reason.
Results feel off-topic and the same long-vector items keep showing up. What do you check? | I check whether the vectors are normalized and I am ranking with dot product. With query [1, 1], item x = [10, 0] scores 10 and item y = [1, 1.2] scores 2.2, so x wins on length even though y's cosine is 0.996 against x's 0.71. I compute the length of 100 stored vectors, and if they vary a lot, length is steering the ranking. The fix is to normalize or switch to cosine, and to keep the same metric at index time and query time.
```

```story
Two hikers set off from the same car park. Anna walks 10 minutes due north and Ben walks 20 minutes due north. They have gone different distances but are heading the same way. Ask "how far apart are they?" and you get one answer. Ask "are they going the same way?" and you get another. Vector search has the same two kinds of question: how far apart (Euclidean distance) or which way each points (cosine), with dot product mixing both.
```

# document-parsing | Parsing PDFs and messy documents | 2 | 12
Retrieval can only find what parsing got right. A PDF stores where to draw letters, not paragraphs, so structure has to be recovered on purpose.

## What it is
A PDF file says "draw this character at this spot". It does not say "this is a paragraph" or "this is a table". Plain text extraction often gives broken lines, repeated page headers, tables flattened into one long row and two-column pages read straight across. A raw scan is only a picture, so a normal parser returns nothing. (Some scans have already been through OCR and carry a hidden text layer, with the OCR's mistakes baked in.)

Most PDFs from a word processor carry a text layer, the characters stored with their positions. A scan has no text layer, only an image of the page.

A parser tries to recover the structure: headings, paragraphs, tables and the reading order. Simple libraries such as PyMuPDF and pdfplumber work on PDFs that contain real text. Tools such as Docling and Unstructured also detect the layout. OCR (optical character recognition) reads text out of scanned images, and some vision models can read a page image directly.

## A worked example
A report page has two columns and a small table. Plain extraction reads across the page, so the first column's sentence "Net revenue rose 4 percent" is interleaved with the second column's text about shipping. The chunk makes no sense, and its embedding is a blur of both topics. A layout-aware parser returns column one in full, then column two, and turns the table into rows such as "| Year | Revenue |". Now a question about revenue finds the table row.

```mermaid A parser has two paths: pages with real text get layout recovery, and scans need OCR first
flowchart TD
  P[PDF page] --> D{Text layer?}
  D -->|Yes| L[Parser recovers layout]
  D -->|No| O[OCR or vision model]
  O --> X[Raw text]
  L --> S[Clean structured text]
  X --> S
  S --> K[Chunk and index]
  class O warn
```

## How to check it
Before you index thousands of pages, parse ten and put them beside the originals. Look for tables that fell apart, text in the wrong order, footers repeated on every page and pages that came back empty. Strip repeated headers and footers from the text. Take the page number from the parser's page metadata, not from the footer text, and store it with each chunk along with the section title, so answers can cite where they came from.

## How a parser rebuilds structure
A PDF with a text layer stores each character with an x and y position on the page. A parser works in steps:
1. Group characters into words and lines by their positions.
2. Group lines into blocks, using the gaps between them.
3. Decide the reading order, for example all of column one before column two.
4. Detect tables from aligned columns or ruled lines, and write them out as rows.
5. Drop or tag repeated headers and footers.

Simple libraries do the first steps. Layout-aware tools add a model that looks at the page shape and labels each region as heading, paragraph, table or figure.

```mermaid The five parsing steps turn characters with positions into clean, ordered text
flowchart TD
  A[Characters with x and y] --> B[Group into words and lines]
  B --> C[Group lines into blocks]
  C --> D[Decide reading order]
  D --> E[Detect tables, write rows]
  E --> F[Drop repeated headers and footers]
  F --> G[Clean text]
  class D focus
```

## A second example: a scanned page
A scanned contract has no characters at all, only pixels. OCR finds regions that look like text, then guesses each character. It makes typical mistakes: a zero read as the letter O, or "rn" read as "m". A clause number or an amount can change without any warning. Some vision models read the page image directly, but they can also misread digits or tidy up wording, so check amounts against the original.

## Trade-offs
Simple libraries are fast and free but do little to recover columns and complicated tables. Layout-aware tools are slower and need more computing power. Vision models handle messy pages best and cost the most per page. Choose by document type: clean exported PDFs rarely need more than a simple library, while scans and multi-column reports do.

The table compares four ways to read a document. OCR is a step you add for scans, and layout-aware tools often include it.

| Choice | Layout | Speed and cost | Best for |
|---|---|---|---|
| Simple library (PyMuPDF, pdfplumber) | Basic: lines and blocks, little help with columns and complex tables | Fast and free | Clean exported PDFs |
| Layout-aware tool (Docling, Unstructured) | Columns, tables and headings recovered | Slower, needs more computing power | Multi-column reports and tables |
| OCR | None by itself, it only reads characters from pixels | Extra step before parsing | Scans, with digits checked |
| Vision model | Handles messy pages best | Most per page | Pages the others garble, with amounts checked |

## Tables and scanned pages

Tables and scans fail quietly. A ruled table flattened into one line leaves no chunk with a clean row, so a question about one cell has nothing to match. Repeat the column headers on every row before chunking, so a row like "2023, 4.2 million" keeps its meaning. A scanned page returns an empty string from a text parser until OCR reads the pixels, and OCR confuses 0 with O and 1 with l, so an amount or clause number can change without any error. Check totals and IDs against the page image. When layout matters more than text, retrieve the page image itself and let a vision model read it: [Multimodal and visual RAG](/ai/docs/retrieval/multimodal-and-visual-rag) covers page-image retrieval and when it beats parsed text.

## What goes wrong
The failures are quiet. A table becomes one long line, so no chunk holds a clean row. Page numbers appear in the middle of sentences. A page returns almost nothing because it was an image.

To confirm, count characters per page and look at the lowest few, for example anything under about 20 characters. Some will be real blank or title pages. The ones that should have text are scans. Then pick one known phrase from the original and search the parsed text for it. If you cannot find it, the parser lost it.

## Common mistake
Treating "I extracted the text" as the end of ingestion. A scanned file that quietly returns an empty string will never be retrieved, and nobody notices until a user asks about it.

```resources
repo | Docling | https://github.com/docling-project/docling | IBM Research | Converts PDFs and Office files into clean structured text and tables.
repo | Unstructured | https://github.com/Unstructured-IO/unstructured | Unstructured | Parses many document types into labelled elements ready for chunking.
repo | PyMuPDF | https://github.com/pymupdf/PyMuPDF | Artifex | Fast text and image extraction for PDFs that contain real text.
docs | PDF support | https://docs.anthropic.com/en/docs/build-with-claude/pdf-support | Anthropic | Sending a PDF straight to a model that reads both the text and the page images.
```

```quiz
Why can plain text extraction from a two-column PDF hurt retrieval? | The file is encrypted, so the text comes out garbled ; Lines from both columns mix, ruining the chunks ; Columns are too wide to fit in the context window | 1 | Reading straight across the page interleaves the columns, so each chunk mixes unrelated sentences and its embedding becomes a blur.
A scanned PDF returns empty text from your parser. What is the most likely cause? | The file is too long for the parser to open ; The embedding model rejected the file format ; The pages are pictures, so you need OCR | 2 | A scan has no text layer. OCR or a vision model has to read the page image.
You will index 5,000 pages. What is the most useful quick check first? | Compare ten parsed pages to the originals ; Run the embedding model twice on each page ; Raise the chunk size to 2,000 tokens at once | 0 | Looking at real parsed pages catches broken tables, wrong order and empty pages while they are cheap to fix.
```

```interview
Why is parsing usually where a PDF pipeline breaks? | A PDF stores where to draw each character, not what is a paragraph or a table, so structure has to be recovered on purpose. Plain extraction reads straight across two-column pages, flattens tables into one long row, repeats page headers and returns nothing at all for a scan. The failure is quiet, because the file still parses and the index still builds. A page whose text came out garbled produces chunks that match nothing useful.
Simple library, layout-aware tool, or vision model for parsing? | I choose by document type. A simple library like PyMuPDF or pdfplumber is fast and free and fine for clean exported PDFs, a layout-aware tool like Docling or Unstructured is slower and needs more computing power but recovers columns, tables and headings, and a vision model handles the messiest pages at the highest cost per page. Scans also need OCR or a vision model first, because there are only pixels and no text layer. I start with the cheapest option that handles my documents and move up only when the parse actually garbles them.
A user asks about holiday pay in a table on page 14 and the bot has no answer. What do you check first? | I would pull the parsed text for that page and look at whether the table survived as rows or was flattened into one run-on line. This is the classic failure where no chunk ever contains a clean holiday pay row, so the question has nothing to match. Before indexing thousands of pages I parse ten and put them beside the originals, checking for broken tables, wrong order, repeated footers and empty pages. I also count characters per page, and anything under about 20 that should have text is likely a scan needing OCR.
```

```story
A team indexes their company handbook and the bot cannot answer a question about holiday pay. The answer is in a table on page 14. The parser had flattened the table into one run-on line, so no chunk ever contained a clean "holiday pay" row. Fixing the parser fixed the bot, and the model never changed.
```

# multimodal-and-visual-rag | Multimodal and visual document RAG | 3 | 13
Some documents are pages of charts, scans and slides. You can parse them into text, or search the page image itself, and that choice decides which questions your system can answer.

## Text first, or the page itself
Parsing turns a page into text and tables, then normal chunking and embedding follow. [Parsing PDFs and messy documents](/ai/docs/retrieval/document-parsing) covers that path. It is cheap, searchable and easy to cite. It also drops what is not text: the shape of a chart, the arrow in a diagram, the column layout of a slide.

Page-image retrieval keeps the page as a picture. A model such as ColPali reads the rendered page, splits it into small square patches, and stores one vector per patch. At query time each question token is compared with the page patches and the best match per token is summed, the same MaxSim rule that [Late interaction and learned sparse search](/ai/docs/retrieval/late-interaction-and-learned-sparse) describes. The retrieved page image then goes to a vision-capable model with the question, and that model reads the value out of the chart.

| Approach | What it keeps | Index size | Cannot answer |
|---|---|---|---|
| Parse to text | Sentences, headings and tables | Small, one vector per chunk | Chart trends, layout and figure meaning |
| Page image | Layout, charts, diagrams and fonts | Large, one vector per patch | Exact keyword matches, unless you also OCR |
| Image caption | A model's summary of a figure | Small, one vector per caption | Details the caption left out |
| Table as rows | Every cell, with its header | Small | Anything outside the tables |

## Captions, shared spaces and tables
Captioning is the cheapest way to index a picture. A vision model writes two sentences about each chart or photo, and you store that text with the chunk. It is easy to add and it inherits the caption model's mistakes.

A shared embedding space, as in CLIP, puts images and text into one space, so a text query can find an image directly. It is good for "find a photo of a bike rack" and weak at reading small words inside a page.

Tables need their header. Store each row with the column names attached, so a chunk reads "region: North, Q3 revenue: 4.2 million" rather than a column of bare numbers.

## A worked example: a 200-page report
The report has 200 pages and 40 charts. Parsed text at 500 tokens a page is 100,000 tokens, about 200 chunks, and one 1,024-number vector per chunk at 4 bytes is about 0.8 MB. It answers every question that lives in a sentence and none of the chart questions.

The page-image index stores about 1,000 patch vectors per page at 128 numbers each, 2 bytes per number. That is 200 × 1,000 × 128 × 2 = 51.2 MB, roughly 60 times the text index. It can answer "which region grew fastest" by looking at the bars.

Answer cost moves too. Send five retrieved pages at roughly 1,500 image tokens each and one question carries 7,500 input tokens. At 3 dollars per million input tokens that is about 2 cents, against about 2,500 tokens and under a cent for five text chunks. All 200 pages would be 200 × 1,500 = 300,000 tokens, which is why retrieval sends five. The per-answer cost is smaller than the storage gap, but indexing adds a one-off model pass over every page.

## What goes wrong
OCR misreads digits, so 1,250 arrives as 1,050 and a lost decimal point changes a headline figure. Check any amount against the page image before it reaches a person.

Merged table cells break the header rule. A cell spanning three columns has no region label, so the row is unreadable once flattened.

Small images fail quietly. A chart rendered at 800 pixels wide has axis labels a model cannot read, so crop the chart and send it at full size. A page retrieved alone can also miss the sentence that continues on the next page, so return the neighbouring pages for the same section.

## The decision rule
For contracts, manuals and long prose, parse. For decks, scans and chart-heavy reports, measure both on your own questions: run 20 questions through each path, count correct answers, and record storage and cost per answer. Do not decide from a demo on slides. Hybrid search also only works on text, because an inverted index needs words, so a page-image index needs OCR output beside it if exact terms matter.

## Try it yourself
Take a 10-page report with three charts. Build a text index and a page-image index over it. Ask 10 questions, 4 of which need a chart, and record correct answers, cost and latency for each path. Expect the text index to win on the prose and lose on the charts, and the gap in cost to be much smaller than the gap in storage.

## Common mistake
Choosing page images for a whole corpus because a demo looked good on chart-heavy slides. If most of your documents are plain prose, you pay many times the storage and a higher cost per answer for questions text already answered.

```mermaid Choose the path by document type, and send the retrieved page to a vision model only when the answer lives in the picture
flowchart TD
  D[Document page] --> T{Text heavy?}
  T -->|Yes| P[Parse to text and tables]
  T -->|No| I[Embed the page image]
  P --> X[Text index]
  I --> Y[Patch index]
  X --> R[Retrieve and answer]
  Y --> R
  class I focus
```

```resources
paper | ColPali: Efficient Document Retrieval with Vision Language Models | https://arxiv.org/abs/2407.01449 | Faysse et al. | Page images embedded as patch vectors and scored with late interaction.
repo | ColPali | https://github.com/illuin-tech/colpali | Illuin Technology | Code and models for page-image retrieval over document screenshots.
paper | Learning Transferable Visual Models From Natural Language Supervision | https://arxiv.org/abs/2103.00020 | Radford et al. | CLIP, the shared space that lets a text query find an image.
docs | PDF support | https://docs.anthropic.com/en/docs/build-with-claude/pdf-support | Anthropic | Sending pages to a model that reads text and page images together.
```

```quiz
What does page-image retrieval keep that text parsing loses? | The exact wording of each paragraph ; The chart shape and the page layout ; The document's file name and date | 1 | The image carries the visual structure, so charts and layout survive.
A user wants to find a photo of a bike rack in an image library. Which approach fits? | An OCR pass over every image ; A text parser over each file ; A shared text and image space | 2 | A CLIP-style space matches a text query to image vectors directly.
Why does a page-image index use far more space than a text index? | It stores many vectors per page, not one ; It keeps a full copy of the original file ; It re-runs OCR on every search | 0 | One vector per patch means hundreds to thousands of vectors for a single page.
```

```interview
How does page-image retrieval work? | It keeps the page as a picture instead of parsing it to text. A model such as ColPali renders the page, splits it into small square patches and stores one vector per patch, and at query time each question token is compared with the patches and the best match per token is summed, the same MaxSim rule as late interaction. The retrieved page image then goes to a vision model with the question, and that model reads the value out of the chart. Text parsing keeps sentences and tables and loses chart shape, layout and figure meaning.
When would you parse a report to text and when index page images? | For contracts, manuals and long prose I parse, because text is cheap, searchable and easy to cite. For decks, scans and chart-heavy reports I measure both paths on my own questions, running 20 questions through each, counting correct answers and recording storage and cost per answer. In an example 200-page report with 40 charts, parsed text is about 0.8 MB while the patch index is 51.2 MB, roughly 60 times more, and answering from five page images costs about 2 cents against under a cent for five text chunks. I do not decide from a demo on slides.
Questions like "which region grew fastest" always fail. What do you look at? | I check whether the answer only exists in a chart, because parsed text keeps sentences and tables and drops the shape of a chart. If it does, I would look at the page image path, and at the image quality, since a chart rendered at 800 pixels wide has axis labels a model cannot read, so I crop the chart and send it at full size. I also check merged table cells, because a cell spanning three columns has no region label once flattened. Then I run 20 of my own questions through both paths and compare correct answers rather than guessing.
```

```story
A quarterly report arrives as a 200-page PDF, and half its meaning sits in charts: the revenue line, the share table, the map of regions. A text parser returns the sentences and a row of numbers with no labels. A vision model looking at the same page image sees the bar that doubled. Both read one file, and only one can say where the growth came from.
```

# web-and-html-ingestion | Ingesting web pages | 2 | 12
A web page is mostly frame and a little content. Fetch politely, keep the content, and store enough metadata to cite and refresh it.

## Fetch politely
Read the site's robots.txt first. It is a plain text file at the site root that lists paths crawlers may not fetch. Respect it. Send a User-Agent that names your crawler and a contact address, so an operator can reach you. Limit yourself to a small number of requests per second, and back off when a server returns 429 or 503. Prefer the sitemap, an XML file that lists the site's pages, over following every link. A polite crawler gets blocked less and causes less damage.

## Keep the main content
Raw HTML carries navigation menus, cookie banners, sidebars, footers and related links. All of it goes into your chunks if you do not strip it. Use a main-content extractor, such as Readability or Trafilatura, which scores blocks by text density and link density and keeps the article body. Then remove the remaining repeated patterns by comparing pages from the same site.

Some pages send an empty shell and fill it with a script. Your fetcher sees no text, and the page looks fine in a browser. Check by comparing the raw HTML text length with the rendered text length. If the gap is large, the page needs a headless browser, a real browser run without a visible window. That is slower and heavier, so use it only for the pages that need it. Prefer the site's own API or JSON endpoint when one exists.

## Headings, URLs and duplicates
Headings are free structure. Chunk along heading boundaries, and put the page title and heading path at the top of each chunk, so a chunk from "Returns" still says which page it came from. Normalise every URL before storing it: lowercase the host, drop tracking parameters and fragments, and pick one form for trailing slashes. The canonical link in the page head names the preferred address when a page has several addresses. Then hash the extracted text. Two URLs with the same hash are one document, and a page whose hash has not changed needs no re-embedding.

## Worked example: ten pages, 60 percent boilerplate
Ten pages each hold 1,250 words: 500 words of article and 750 words of shared navigation, banners and footer. Chunked per page at 500 words, each page makes 3 chunks (500, 500 and 250 words), so 30 chunks in all. After extracting the 500 article words, each page makes 1 chunk, so 10 chunks. That is 20 fewer, or 67 percent fewer.

| Setup | Words | Chunks at 500 words |
|---|---|---|
| Raw fetch, boilerplate kept | 12,500 | 30 |
| After main-content extraction | 5,000 | 10 |

The saving is not only storage. Raw chunks mix boilerplate with article text, so they are not near-identical, but every one carries the same noise: a question about returns can match the word "returns" in a menu and rank a navigation chunk above the real policy. De-duplication removes that noise.

## Staying fresh
Store the source URL, the fetch date and the content hash with every chunk. The URL makes a citation possible. The date tells a user how old the answer is. The hash lets the next crawl skip unchanged pages and re-embed only what moved. Pick a re-crawl schedule by how often the page changes: news daily, documentation weekly, policies monthly. Honour Last-Modified and ETag headers when the server sends them.

## What goes wrong
The symptom is an answer that quotes the cookie banner, or one that cites a price from two years ago. Check a stored chunk and see whether it starts with "Accept all cookies". A second symptom is three copies of one page from three URLs, which split the votes in search and crowd the top results. A third is a JavaScript page that produced zero chunks, which looks like a missing document rather than a parsing problem.

```mermaid A site URL becomes clean chunks, with URL and fetch date kept as metadata
flowchart TD
  U[Site URL] --> R[Read robots and sitemap]
  R --> F[Fetch pages politely]
  F --> X[Extract main content]
  X --> D[Deduplicate by content hash]
  D --> C[Chunk by headings]
  C --> I[(Index with URL and date)]
  class X focus
```

## Try it yourself
Pick a documentation site. Fetch one page raw and save the text. Run a main-content extractor on the same page. Compare the word counts and read the first 200 words of each. Then fetch the same page through a second URL with a tracking parameter and confirm your normaliser maps both to one hash. That is the whole job in miniature.

## Common mistake
Indexing the raw HTML text and hoping the model ignores the menus, which it cannot, because it reads every word.

```resources
docs | RFC 9309: Robots Exclusion Protocol | https://www.rfc-editor.org/rfc/rfc9309 | IETF | The standard behind robots.txt, including crawler rules.
docs | Sitemaps protocol | https://www.sitemaps.org/protocol.html | sitemaps.org | The sitemap format and how crawlers use it.
repo | Trafilatura | https://github.com/adbar/trafilatura | Adrien Barbaresi | Main-content extraction for web pages, with metadata output.
repo | Readability | https://github.com/mozilla/readability | Mozilla | The extractor behind Firefox Reader Mode, available as a library.
```

```quiz
A crawl returns the same footer on 10,000 pages. What happens in the index? | The vector database refuses duplicate text ; The pages are merged into one document ; The footer chunks crowd out real content in search | 2 | Repeated boilerplate matches many questions and ranks high.
A page looks empty to your fetcher but fine in a browser. What is the likely cause? | The sitemap lists the wrong address ; The content is built by JavaScript ; The rate limit was set too low | 1 | The HTML holds a script, and the text appears only after the script runs.
Which metadata pair lets an answer cite a page and show its age? | Chunk number and embedding model ; Page title and section heading ; Source URL and fetch date | 2 | The URL supports the citation and the date shows how current it is.
```

```interview
How do you crawl a site without getting blocked? | I read robots.txt first and respect the paths it excludes, and I send a User-Agent that names my crawler with a contact address so an operator can reach me. I limit myself to a small number of requests per second and back off when the server returns 429 or 503. Where one exists I prefer the sitemap over following every link. A polite crawler gets blocked less and causes less damage.
When do you need a headless browser to ingest a page? | Only for pages that send an empty shell and fill it with a script, because my fetcher sees no text while the page looks fine in a browser. I confirm it by comparing the raw HTML text length with the rendered text length, and a large gap means the content appears only after the script runs. A headless browser is slower and heavier, so I use it for those pages alone and prefer the site's own API or JSON endpoint when one exists. Most pages do not need it.
Your support bot answers "how do I return an item" with "Accept all cookies". What went wrong? | Boilerplate went into the index, and the cookie banner repeated on every page matches the word return, so navigation chunks outrank the real policy. In the worked example ten pages of 1,250 words each hold 500 words of article and 750 of shared navigation and footer, which is 30 chunks raw and 10 after main-content extraction, 67 percent fewer. I would run a main-content extractor such as Readability or Trafilatura, then deduplicate by content hash so repeated blocks collapse. I also check a stored chunk to see whether it starts with "Accept all cookies".
```

```story
A team indexes a support site and the bot starts answering "how do I return an item?" with "Accept all cookies". The top result was the site's cookie banner, repeated on every page and matching the word "return". One extraction step and a duplicate check would have kept the banner out of the index entirely.
```

# chunking | Chunking documents | 2 | 15
Models and indexes work on small pieces. How you cut documents into chunks decides whether retrieval finds the right answer.

## Why chunk
An embedding of a whole book blurs everything into one point. A chunk that covers one idea matches a question about that idea. Chunks must also fit in the prompt next to others, so they cannot be huge. Too small, and a chunk loses the context needed to make sense of it, such as which product or date it refers to.

## Common strategies
Fixed size: every 500 tokens with a 50-token overlap so ideas cut at a boundary appear in two chunks. Structural: split on headings, paragraphs or code functions so chunks follow the author's own units. Semantic: split where the topic changes, detected by embedding sentences and cutting at large jumps. Hierarchical: index small chunks for matching but return the larger parent section for reading. Contextual: prepend a one-sentence note to each chunk saying where it came from. Anthropic measured 49 percent fewer failed retrievals with this on its test sets (67 percent with reranking), at the cost of one model call per chunk to write each note.

The table compares the five strategies on where each one cuts and what to watch for.

| Strategy | Cuts where | Good at | Watch for |
|---|---|---|---|
| Fixed size | Every N tokens, with overlap | Simple and predictable | Splits mid-sentence |
| Structural | Headings, paragraphs, functions | Follows the author's own units | Sections of very uneven length, so tune the size on your evals |
| Semantic | Where the topic changes | Keeps topics apart | Every sentence must be embedded first |
| Hierarchical | Small chunks to match, parent to return | Sharp match and full context | Two levels to store |
| Contextual | Any, plus a one-sentence note on each chunk | Chunks that say where they came from | A model call per chunk to write the note, so indexing costs more |

## Practical tips
Start with structural splitting at 200 to 500 tokens when your documents have headings or paragraphs, and with fixed size plus overlap when they do not. Some guides, such as Pinecone's, start with fixed size because it is the simplest. Either way, tune on your evals. Keep metadata with every chunk: source, title, section, date and permissions. Inspect actual chunks, since bad splits are easy to see and common.

## A worked example: overlap
Text: "... demand rose. Prices increased by 4 percent because supply was limited. The central bank ..." Chunk 1 ends after "Prices increased by" and chunk 2 starts at "4 percent because". Neither holds the whole fact. With a 50-token overlap (about two sentences), chunk 2 starts 50 tokens before the end of chunk 1, so it begins at "Prices increased by 4 percent because" and holds the whole fact.

## How a fixed-size splitter works
Take a document of 1,000 tokens, a chunk size of 400 and an overlap of 50. Each chunk starts 350 tokens after the previous one (400 minus 50). The chunks are:
1. Tokens 1 to 400.
2. Tokens 351 to 750.
3. Tokens 701 to 1,000, which is shorter because the document ends.

Here the index stores 400 + 400 + 300 = 1,100 tokens for a 1,000-token document, 10 percent more. On a long document the extra approaches 400 divided by 350, about 14 percent, because the short last chunk stops mattering. That is the price of keeping boundary sentences whole.

## Late chunking, and whether to overlap

Overlap repeats the end of one chunk at the start of the next. At 20 percent overlap, a 500-token chunk steps forward 400 tokens each time, so a long document stores about 500 / 400 = 1.25 times its text, 25 percent more vectors and memory rather than 20. It also lets neighbouring chunks both match the same question and return as near duplicates.

Overlap is often recommended, and the evidence is mixed: some published tests on retrieval questions find small gains, none, or a loss in precision. Test it with and without on your own questions, and keep it only if recall at k rises.

Late chunking addresses the same context loss differently. Embed the whole section with a long-context embedding model, then average the token vectors inside each chunk. Every chunk vector then carries context from its neighbours, so a chunk reading "it grew 4 percent" is shaped like the sentence that names the product. You still split the text for the index and the prompt; the vectors are made after the split, not before. It needs an open model that exposes token vectors, since many hosted APIs return only one pooled vector per input.

```mermaid Each chunk starts 350 tokens after the previous one, so neighbors share 50 tokens
flowchart TD
  D[Document, 1,000 tokens] --> C1[Chunk 1, tokens 1-400]
  D --> C2[Chunk 2, tokens 351-750]
  D --> C3[Chunk 3, tokens 701-1,000]
  C1 -.->|50 shared| C2
  C2 -.->|50 shared| C3
  class C2 focus
```

## Trade-offs in size
Bigger chunks keep more context but match less precisely, and each one uses more of the prompt. Five chunks of 500 tokens put 2,500 tokens in the prompt. Five chunks of 200 tokens put 1,000. Smaller chunks are cheaper to send and sharper to match, but they lose the surrounding facts. Hierarchical chunking tries to get both.

## A second example: when not to chunk much
A help center has 300 FAQ entries, each 80 tokens, one question and one answer. Each entry is already one idea, so splitting further would only cut answers in half. A 2-page memo fits in a prompt whole, so it needs no retrieval at all. Chunking earns its place on long documents with many topics.

## What goes wrong
Symptoms you can see by reading real chunks:
1. A chunk that starts mid-sentence, so the split ignored the text's structure.
2. A chunk that says "it" or "the product" with no hint of which one.
3. A table row separated from its column headers.
4. A chunk that mixes two topics, so it matches both questions badly.

To confirm, print ten random chunks and read them as if you were the model. If a chunk makes no sense alone, it will not retrieve well either.

## Try it yourself
Take one long document and 15 questions with known answers. Split it at 200 tokens and again at 600. For each question, check whether the right text appears in the top five chunks. Expect the small size to win on precise facts and the large size to win on questions needing context. Pick by your numbers.

## Common mistake
Choosing the size by guesswork and never measuring. Try two sizes and compare recall on your test questions.

```resources
article | Chunking strategies for LLM applications | https://www.pinecone.io/learn/chunking-strategies/ | Pinecone | Fixed, structural and semantic approaches compared.
article | Introducing Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Anthropic | Prepending chunk context, with measured retrieval gains.
repo | RAG Techniques | https://github.com/NirDiamant/RAG_Techniques | Nir Diamant | Notebooks for chunking and many other methods.
tool | ChunkViz | https://chunkviz.up.railway.app/ | Greg Kamradt | Visualize how different splitters cut the same text.
```

```quiz
Why use overlap between chunks? | It makes the embeddings take up less space ; A cut sentence still sits whole in a chunk ; It speeds up the vector search a great deal | 1 | Overlap repeats the end of one chunk at the start of the next, so a sentence cut at the boundary appears whole in one of them, as long as it is shorter than the overlap.
What is the main retrieval problem with chunks that are too small? | They are rejected by the embedding model ; They make the index too large to store ; They lose the context around each fact | 2 | A fragment may not say which product or date it describes. More chunks also means more vectors to store, but lost context is what hurts retrieval.
Your answers are wrong and you see a key fact split between two chunks. What is the quick fix to try? | Add overlap or split on the headings ; Raise the temperature of the model a bit ; Switch to a much larger embedding model | 0 | Better chunk boundaries keep facts together. Then measure recall.
```

```interview
Why chunk documents, and what size? | An embedding of a whole book blurs everything into one point, and a chunk must also fit in the prompt next to others, so documents get split into pieces that each cover one idea. Too small and the chunk loses the context that says which product or date it describes. I start with structural splitting at 200 to 500 tokens when the documents have headings or paragraphs, and fixed size with overlap when they do not. Then I tune on my evals rather than by guesswork.
Should you add overlap between chunks? | Overlap is often recommended but the evidence is mixed, with published tests on retrieval questions finding small gains, none, or a loss in precision. The cost is real: at 20 percent overlap a 500-token chunk steps forward 400 tokens, so a long document stores about 1.25 times its text, 25 percent more vectors rather than 20, and neighbouring chunks can return as near duplicates. The case for it is a fact cut at a boundary, where the overlap makes the whole sentence appear in one chunk. I test with and without on my own questions and keep it only if recall at k rises.
A key fact is split between two chunks and never retrieved. What do you do? | That is exactly what overlap is for, and the worked example is "prices increased by 4 percent because supply was limited" cut after "increased by". I would add a 50-token overlap, about two sentences, so the next chunk starts before the cut and holds the whole fact, or split on headings so the boundary follows the author's units. Then I print ten random chunks and read them as if I were the model, since bad splits are easy to see. I check recall at five with 15 known questions at 200 and 600 tokens and pick by the numbers.
```

```story
A student uses a search tool on a 300-page textbook and asks "what causes inflation?" If the whole book is one embedding, the search is useless. If every sentence is its own embedding, results are fragments like "This is why prices rose." The right size, a paragraph or section, returns a complete idea.
```

# vector-databases | Vector databases and indexes | 2 | 15
A vector database stores embeddings and finds the nearest ones to a query fast. The trick is approximate search.

## The problem
Exact nearest-neighbor search compares the query with every vector. With a million vectors of 1,536 numbers that is over a billion operations per query. Approximate nearest neighbor (ANN) indexes skip most of the comparisons and return results that are almost always the true nearest.

## Index types
HNSW builds layers of graphs: start at a sparse top layer, jump toward the query, then refine in denser layers. It is fast and accurate and the common default, but uses memory. IVF clusters the vectors and searches only the few closest clusters. Product quantization compresses vectors into short codes to save memory at some accuracy cost. Flat indexes do exact search and are fine up to about 100 thousand vectors on a laptop; between 100 thousand and a million, a database with any index works.

The table sets the four index types side by side.

| Index | How it searches | Strength | Cost |
|---|---|---|---|
| Flat | Compares the query with every vector | Exact and needs no setup | Slow at scale, fine up to about 100 thousand vectors |
| HNSW | Hops through layers of a neighbor graph | Fast and accurate, the common default | Uses memory |
| IVF | Searches only the few closest clusters | Skips most of the vectors | Approximate, and misses neighbors that sit in a cluster you did not search |
| Product quantization | Compares compressed short codes | Saves memory | Some accuracy |

## Choosing one
Under a million vectors, almost anything works, so choose by what you already run. pgvector adds vector columns to Postgres. Chroma and LanceDB are embedded: they run inside your own program, with no separate server to install. Qdrant, Weaviate and Milvus are open-source servers you host yourself. Pinecone is managed: the vendor hosts it for you. Supabase (Postgres with pgvector) and MongoDB Atlas add vector search to databases many teams already use. Look for metadata filtering, hybrid search and how deletes and updates behave.

## A worked example: why indexes exist
One million vectors of 1,536 numbers: comparing a query with all of them is about 1.5 billion multiplications per search. An HNSW index jumps through a graph of neighbors and checks maybe a few thousand vectors, finding the nearest almost every time. You trade a small chance of missing the very best match for searches that do a few hundred times less work. Scanning everything takes roughly a second on one CPU core; the index answers in a few milliseconds.

## How a graph search finds a neighbor
An HNSW index links each vector to a few nearby vectors, and keeps sparser copies of the graph on top. A search runs like this:
1. Start at a fixed entry point in the top layer.
2. Move to whichever linked vector is closest to the query, and repeat until no neighbor is closer.
3. Drop to the next, denser layer and continue from that spot.
4. At the bottom layer, keep a short list of the best candidates and return the closest ones.

It is like finding a street by first picking the right city, then the district, then the block. That setting is usually called ef or ef_search (in pgvector, `hnsw.ef_search`). Raise it and recall goes up and queries slow down; measure both.

```mermaid The search hops toward the query on a sparse layer, then repeats on each denser layer
flowchart TD
  E[Entry point, top layer] --> H[Hop to closest linked vector]
  H --> D{Closer neighbor?}
  D -->|Yes| H
  D -->|No| L{Bottom layer?}
  L -->|No| N[Drop to denser layer]
  N --> H
  L -->|Yes| R[Return closest candidates]
  class R good
```

## A second example: when you do not need one
Say you have 5,000 chunks of 1,536 numbers. Comparing a query with all of them is 5,000 × 1,536 = 7,680,000 multiplications, which a laptop does in a blink. A plain array and a loop are enough, with no database to install. An index starts to pay off when scanning everything becomes the slow part, so measure before you add one.

## What goes wrong
Filtering is the common trap. Some systems find the 10 nearest vectors first and apply the filter afterwards. Ask for 10 results in country = Canada, and if only 2 of the overall top 10 are Canadian, you get 2 results. The symptom is fewer results than you asked for. Confirm it by running the same query without the filter and counting how many of the top 10 pass it.

Other quiet problems: deleted documents that may still appear in some systems until the index is cleaned up, and an index too big for memory, which slows every query. Check how your database handles both before you depend on it.

## Measuring the trade-off
Approximate search can miss the true best match. Measure recall: for 100 test queries, compare the index's top 10 with the exact top 10 from a plain scan. If 9.5 of 10 match on average, recall is 95 percent. Then ask whether a lost 5 percent matters for your product. For a help center it usually does not, because the 11th-best passage is rarely needed.

## Common mistake
Choosing by benchmark charts rather than by what your team can operate. Operations cost more than a few milliseconds.

## A worked example: sizing
50,000 chunks of 1,536 numbers each, at 4 bytes per number, is about 300 MB of vectors. That fits in memory on a laptop, so no special cluster is needed. At 50 million chunks the same math gives 300 GB, and now index choice, sharding (splitting the vectors across several machines) and cost start to matter. Plan for the size you have, not the size you hope for.

## Quantising vectors to save memory

A 1,024-dimension vector stored as 32-bit floats takes 1,024 × 4 = 4,096 bytes. A million of them take 4.1 GB, before the index's own links.

| Storage | Size of 1,000,000 vectors with 1,024 dimensions |
|---|---|
| float32 | 4.1 GB |
| int8 scalar quantisation, 1 byte per dimension | 1.02 GB, 4 times smaller |
| binary quantisation, 1 bit per dimension | 128 MB, 32 times smaller |

Product quantisation goes further: it splits each vector into sub-vectors and stores one short code per part instead of the numbers. Separately, Matryoshka-trained embeddings can be truncated from 1,024 dimensions to 256, which cuts storage by four with a small quality loss.

Each step costs some recall, because the stored vector is no longer exact. The usual repair is a two-stage search: run the compressed index for a shortlist of 100, then rescore those 100 with the full-precision vectors kept on disk. That recovers most of the accuracy for a fraction of the memory and some extra time.

Measure on your own data. Compare the compressed index's top 10 with the exact top 10 for 100 questions. If recall holds, you keep the memory saving for a small cost in extra time and disk.

```resources
repo | pgvector | https://github.com/pgvector/pgvector | pgvector | Vector search inside Postgres.
repo | Qdrant | https://github.com/qdrant/qdrant | Qdrant | Open-source vector database with strong filtering.
repo | Chroma | https://github.com/chroma-core/chroma | Chroma | Simple, embedded vector database for getting started.
repo | FAISS | https://github.com/facebookresearch/faiss | Meta | The reference library for similarity search indexes.
paper | Efficient and robust approximate nearest neighbor search using HNSW | https://arxiv.org/abs/1603.09320 | Malkov and Yashunin | The HNSW paper.
repo | LanceDB | https://github.com/lancedb/lancedb | LanceDB | Embedded, serverless vector database built on a columnar format.
docs | Supabase AI and vectors | https://supabase.com/docs/guides/ai | Supabase | pgvector in a hosted Postgres.
docs | MongoDB Atlas Vector Search | https://www.mongodb.com/products/platform/atlas-vector-search | MongoDB | Vector search next to your documents.
```

```quiz
Why use approximate nearest neighbor search? | Exact search often returns wrong results ; Checking every vector is slow at scale ; It stores vectors more cheaply on disk | 1 | ANN indexes skip most comparisons while almost always finding the true nearest.
Under a million vectors, how should you choose a database? | By the most impressive benchmark chart ; By the lowest price per stored vector ; By what you already run and can operate | 2 | Most options perform fine at that size, so operational simplicity wins.
You already run Postgres and have 80,000 chunks. What is a reasonable choice? | pgvector in your current database ; A new managed cluster just for vectors ; A custom index that you write yourself | 0 | One system to run is simpler, and the size is small.
You ask for 10 results with country = Canada and get 2. The same query without the filter returns 10. What is the likely cause? | The index has too few vectors to return more ; Filtered queries always return at most two results ; The filter is applied only after the top 10 are chosen | 2 | If the search takes the 10 nearest first and filters afterwards, only the Canadian ones among those 10 survive.
Your index's top 10 matches the exact top 10 in 9 of 10 queries on average. What is its recall? | 10 percent ; 90 percent ; 9 percent | 1 | Recall is the share of the true top results the index found: 9 out of 10.
```

```interview
Why does a vector database need an approximate index? | Exact nearest-neighbor search compares the query with every vector, and one million vectors of 1,536 numbers is about 1.5 billion multiplications per search. Scanning everything takes roughly a second on one CPU core, while an HNSW index checks maybe a few thousand vectors and answers in a few milliseconds. The trade is a small chance of missing the very best match. That is the reason approximate indexes exist.
When would you pick pgvector over a dedicated vector database? | Under a million vectors almost anything works, so I choose by what the team already runs and can operate. If Postgres is already in place, pgvector adds a vector column to the database I already back up and monitor, and 50,000 chunks of 1,536 numbers is about 300 MB, which fits in memory on a laptop. A dedicated server or a managed service earns its place when the team would rather not take on that work in Postgres. Operations cost more than a few milliseconds, so I do not choose from a benchmark chart.
A filtered query asks for 10 results in Canada and returns 2. What do you check? | I suspect the search takes the 10 nearest vectors first and applies the filter afterwards, so only the Canadian ones among those 10 survive. I confirm by running the same query without the filter and counting how many of the top 10 pass it. If it is a post-filter, that explains fewer results than asked for rather than an empty index. I would also measure recall on 100 test queries against an exact scan, since an index that matches 9.5 of 10 on average is 95 percent and that number matters more than raw speed.
```

```story
Finding the closest book among ten is easy. Finding the closest among ten million, in a tenth of a second, needs an index. A vector database is the search system that keeps millions of embeddings organized so that nearest neighbors can be found quickly instead of by checking everything.
```

# pgvector-in-practice | pgvector in practice | 2 | 14
Postgres can store embeddings with the pgvector extension, and the index you add decides how fast search runs and how often it returns the true nearest rows.

## The idea
pgvector adds a column type called `vector(n)`, where n is the number of dimensions your embedding model outputs. Each row holds the text, its embedding and labels such as tenant or date. Distance uses an operator: `<->` for Euclidean distance, `<=>` for cosine distance and `<#>` for negative inner product. Cosine distance is 1 minus cosine similarity, so smaller means closer. For negative inner product, sorting ascending puts the largest inner product first.

An index makes search approximate: it skips most rows, so it is much faster on a large table, but it can miss a true nearest row. The index serves one operator class, set when you build it. Cosine uses `vector_cosine_ops`, Euclidean uses `vector_l2_ops` and inner product uses `vector_ip_ops`. A mismatch makes the index unusable, so Postgres typically scans every row. Exact search is always correct and slower as the table grows.

## A small SQL example
This table stores 1,536-dimensional embeddings, a tenant label and the chunk text. The index is HNSW with cosine distance, and the query filters by tenant before ranking.

```sql
CREATE TABLE chunks (
  id bigserial PRIMARY KEY,
  tenant_id text NOT NULL,
  content text NOT NULL,
  embedding vector(1536)
);

CREATE INDEX chunks_embedding_idx ON chunks
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

SELECT id, content
FROM chunks
WHERE tenant_id = 'acme'
ORDER BY embedding <=> $1
LIMIT 5;
```

The `$1` parameter is the embedded question. The `WHERE` clause removes rows after the index returns them, which matters in the section on filtered queries.

## Choosing an index and its settings
There are two index types. HNSW is a graph and the usual default: fast queries, good recall, more memory. IVFFlat groups vectors into lists and searches only the closest lists at query time. It builds faster and uses less memory, but build it after the table holds data, because it learns its list centers from existing rows.

| Setting | When it applies | Default | What raising it does |
|---|---|---|---|
| `m` | HNSW build | 16 | More links per node, better recall, more memory |
| `ef_construction` | HNSW build | 64 | Larger candidate list, better graph, slower build |
| `hnsw.ef_search` | HNSW query | 40 | Larger candidate list, better recall, slower query |
| `lists` | IVFFlat build | You choose | More lists, faster search, lower recall at fixed probes |
| `ivfflat.probes` | IVFFlat query | 1 | More lists checked, better recall, slower query |

Index memory grows with rows and dimensions. At 200,000 rows and 1,536 dimensions, the raw vectors take about 1.2 GB, before the index adds its own structure. A large index that spills to disk loses much of its speed.

```mermaid The query fixes a distance operator, and the index only helps when its operator class matches
flowchart TD
  Q[Embedded question] --> O{Which distance operator}
  O -->|Cosine| C[Query with cosine distance]
  C --> I{Operator class matches}
  I -->|Yes| A[Approximate index scan]
  I -->|No| E[Exact scan of every row]
  A --> F[Filter applied after the scan]
  F --> R[Top rows]
  class I focus
```

## A worked example: exact versus approximate
These numbers are illustrative. Suppose the table holds 200,000 chunks and you have 10 test questions where an exact scan gives the true top 10. Recall at 10 is the share of those true rows the index found.

| Setup | True rows found per query, average | Recall at 10 | Median query time |
|---|---|---|---|
| No index, exact scan | 10 of 10 | 1.00 | 45 ms |
| HNSW, `ef_search` 40 | 8.2 of 10 | 0.82 | 3 ms |
| HNSW, `ef_search` 100 | 9.3 of 10 | 0.93 | 9 ms |

Raising `ef_search` bought 1.1 more true rows per query and tripled the time. The right setting depends on whether a missed row costs more than 6 milliseconds. Measure on your own data, because these numbers are made up.

## What goes wrong
A filtered query can return fewer rows than you asked for. The index scan takes the nearest rows first, then the `WHERE` clause removes the ones that do not match, so `LIMIT 10` can come back with 3 rows. pgvector 0.8.0 added iterative index scans. In 0.8.0 and later, set `hnsw.iterative_scan` to `strict_order` or `relaxed_order` (or `ivfflat.iterative_scan`) so the scan continues until enough rows pass the filter. On an older version, or with a very selective filter, fetch more candidates or build an index limited to the common filter.

A second failure is a silent slow query. You added an index but searched with a different distance operator than the index was built for, so the database ignores it. Run `EXPLAIN ANALYZE` and look for a sequential scan, which reads every row, then rebuild the index to match your `ORDER BY`.

## When it is overkill
Below about 50,000 chunks, an exact scan often returns in tens of milliseconds, always exact, with no recall to tune. Start without an index, measure, and add one when query time hurts. You avoid a second thing to tune for as long as possible.

## Try it yourself
Load 10,000 random vectors into a table, run a nearest-neighbor query without an index, then add an HNSW index and run it again. Compare `EXPLAIN ANALYZE` output and the returned rows. Drop the index, build it with the wrong operator class, and confirm the plan changes back to a sequential scan.

## Common mistake
Adding HNSW, seeing fast queries, and never measuring recall. Search looks healthy while quietly missing rows. Keep a small set of questions with the known correct row, and check whether it appears in the top 10.

```resources
docs | pgvector | https://github.com/pgvector/pgvector | pgvector contributors | Types, distance operators, HNSW and IVFFlat settings in the official README.
docs | PostgreSQL indexes | https://www.postgresql.org/docs/current/indexes.html | PostgreSQL | How indexes work, which helps you read the query plan and understand exact scans.
docs | EXPLAIN | https://www.postgresql.org/docs/current/sql-explain.html | PostgreSQL | How to see whether a query uses the index.
```

```quiz
Which operator matches the `vector_cosine_ops` operator class? | `<->`, Euclidean distance ; `<=>`, cosine distance ; `<#>`, negative inner product | 1 | Cosine distance uses `<=>`, so the index must be built with `vector_cosine_ops`.
A filtered query asks for 10 rows but returns 3, even though more than 10 rows match. What is the likely cause? | The filter is applied after the index scan ; The table has fewer than 10 matching rows ; The embedding model returned too few dimensions | 0 | The index finds the nearest rows first and the filter removes some afterwards, which can leave fewer than the limit.
You raise `hnsw.ef_search` from 40 to 100. What should you expect? | No change to recall, only to storage ; Better recall and a faster query ; Better recall and a slower query | 2 | A larger candidate list finds more true neighbors and costs more time.
```

```interview
Which pgvector distance operator goes with which index? | The operators are <-> for Euclidean distance, <=> for cosine distance and <#> for negative inner product, and cosine distance is 1 minus cosine similarity so smaller means closer. The index serves one operator class, set when it is built: vector_cosine_ops for cosine, vector_l2_ops for Euclidean and vector_ip_ops for inner product. A mismatch makes the index unusable, and Postgres then typically scans every row. That is why the ORDER BY operator and the index have to agree.
HNSW or IVFFlat in pgvector? | HNSW is a graph and the usual default, with fast queries and good recall but more memory. IVFFlat groups vectors into lists and searches only the closest lists at query time, building faster and using less memory, but it has to be built after the table holds data because it learns its list centers from existing rows. I would pick HNSW when query latency matters most and the index fits in memory, and IVFFlat when build time and memory are tighter. A large index that spills to disk loses much of its speed either way.
You added HNSW, queries are fast, but agents miss rows that are clearly in the table. What do you check? | I check recall, because the index is approximate and fast queries can hide missed rows. In an illustrative 200,000-chunk table, an exact scan finds 10 of 10 true rows at 45 ms, while HNSW with ef_search 40 finds 8.2 of 10 at 3 ms, and ef_search 100 finds 9.3 at 9 ms. I keep a small set of questions with the known correct row and see whether it lands in the top 10, then raise ef_search if the missed rows cost more than the extra milliseconds. For filtered queries I also check whether the filter runs after the index scan and leaves fewer rows than the limit.
```

```story
A team moves 2 million support chunks into Postgres and adds an HNSW index. Searches drop from two seconds to 5 milliseconds, and everyone celebrates. A week later an agent misses a paragraph that is clearly in the database. They had tuned for speed and never checked recall.
```

# semantic-and-hybrid-search | Semantic, keyword and hybrid search | 2 | 12
Keyword search finds exact terms. Semantic search finds meaning. Combining them catches what either alone misses.

## How each works
Keyword search with BM25 scores a document higher when it contains the query's rare words many times. It nails error codes, names and identifiers and misses synonyms. Semantic search embeds the query and finds the nearest chunk vectors, so "car won't start" matches "engine fails to turn over". It can miss exact strings like "ERR_4021".

## Combining them
Run both, then merge the ranked lists. Reciprocal rank fusion gives each document a score of 1 / (k + rank) in each list, and adds them up. A page that does not appear in a list adds nothing from that list. The constant k stops a single first place from dominating: with k = 60, 1st place is worth 1/61 and 2nd place 1/62, so the gap is small. The value 60 is a common default, and the original paper found the exact choice was not critical. Add a reranker over the merged top 50 for further gains.

```mermaid Hybrid search: two searches run on the same question, and fusion merges their rankings
flowchart TD
  Q[Question] --> K[Keyword search, BM25]
  Q --> E[Embed the question]
  E --> V[Nearest vectors]
  K --> L1[Ranked list 1]
  V --> L2[Ranked list 2]
  L1 --> F[Reciprocal rank fusion]
  L2 --> F
  F --> R[Reranker on the top 50]
  R --> A[Final results]
  class F focus
```

$$\mathrm{score}(d) = \sum_{\text{lists}} \frac{1}{k + \mathrm{rank}(d)}$$

## A worked example: merging two lists
Keyword results: page A (1st), B (2nd), C (3rd). Semantic results: D (1st), A (2nd), E (3rd). With reciprocal rank fusion (k = 60): A scores 1/61 + 1/62 = 0.0325, D scores 1/61 = 0.0164, B scores 1/62 = 0.0161. A rises to the top because both methods liked it. A reranker can then reorder the top 50.

The table works the merge out for every page. A is the only page both lists like, so it wins.

| Page | Keyword rank | Semantic rank | Score from keyword | Score from semantic | Total | Place |
|---|---|---|---|---|---|---|
| A | 1 | 2 | 0.0164 | 0.0161 | 0.0325 | 1 |
| D | none | 1 | 0 | 0.0164 | 0.0164 | 2 |
| B | 2 | none | 0.0161 | 0 | 0.0161 | 3 |
| C | 3 | none | 0.0159 | 0 | 0.0159 | 4, tied |
| E | none | 3 | 0 | 0.0159 | 0.0159 | 4, tied |

## When to use which
Product codes, names, error messages, legal citations: keyword helps most. Vague questions in natural language: semantic helps most. Do both and let fusion decide.

## Where learned sparse and ColBERT fit

Keyword and embedding search are not the only two choices. Learned sparse models such as SPLADE build a keyword-style index that a model has expanded, so "laptop" also matches "notebook computer", and their scores fuse with the others in the same step. ColBERT keeps a vector per token and compares question tokens against passage tokens at query time, a method called late interaction: sharper than one vector per chunk, but it stores far more and does more work per query. SPLADE sits between BM25 and dense vectors. ColBERT is a dense method that scores token by token. [Late interaction and learned sparse retrieval](/ai/docs/retrieval/late-interaction-and-learned-sparse) covers how each works, what it costs, and when to pick one.

## How BM25 gives a score
BM25 rests on three ideas. A rare word is worth more than a common one. A word repeated many times helps, but each repeat adds less. A very long page is slightly discounted, so it does not win just by containing more words.

Here is the rarity idea in simplified form, with invented numbers. Among 1,000 pages, "ERR_4021" appears in 2 and "the" appears in 990. Using a natural logarithm, a rarity weight is about ln(1000 / 2) = 6.2 for the code and ln(1000 / 990) = 0.01 for "the". The code is worth about 600 times more. Real BM25 uses a slightly different formula, but the effect is the same.

## A second example: fusion going wrong
Reciprocal rank fusion uses only ranks, not scores. Suppose the semantic list puts a junk page 1st, and the keyword list does not contain it. Junk scores 1/61 = 0.0164. A good page ranked 3rd in both lists scores 1/63 + 1/63 = 0.0317, so it beats the junk. Agreement between lists protects you. But if one list is poor for a query type, its top results still get a boost, so a weak list can add noise.

## What goes wrong
Keyword search fails on small spelling differences: "e-mail" against "email", or "colour" against "color". The symptom is a page you know exists that never appears for one phrasing. Semantic search often fails on exact identifiers, and it can confuse a sentence with its negation: "refunds are not allowed" and "refunds are allowed" sit close together as vectors. Test both lists separately with the same query before you blame the fusion step.

## Trade-offs
Hybrid search means two indexes to build and keep in sync, and two searches per question, so it adds time and upkeep. It pays off when your users mix exact terms and vague questions. If your corpus is all long natural prose and your users ask conversational questions, semantic search alone may be enough.

## Try it yourself
Write 15 queries: five with exact codes or names, five vague, five mixed. Run keyword only, semantic only, then fusion. For each, note whether the right page is in the top five. Expect keyword to win the first group, semantic the second, and fusion to be rarely worst. If fusion adds nothing for your data, skip it.

## Common mistake
Adding hybrid search without a test set, so you cannot tell if it helped.

```resources
article | Introducing Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Anthropic | Measured drops in retrieval failures (49%, and 67% with reranking) from combining embeddings with BM25, using chunks that have context added to them.
article | Hybrid Search Explained | https://weaviate.io/blog/hybrid-search-explained | Weaviate | Keyword and vector fusion with examples.
paper | Reciprocal Rank Fusion outperforms Condorcet and individual rank learning methods | https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf | Cormack et al. | The original RRF paper.
```

```quiz
Which search is better at finding the exact string ERR_4021? | Semantic search, because ERR_4021 has a clear meaning ; Keyword search with BM25 ; Both are equally good here | 1 | Exact rare tokens are where keyword matching is strongest.
A document ranks 1st in keyword and 3rd in semantic results. What does reciprocal rank fusion with k = 60 give it? | About 0.0164 (counting only the keyword list) ; About 0.0159 (counting only the semantic list) ; About 0.03 (adding both lists) | 2 | 1/61 + 1/63 is about 0.0323.
Users type "my screen is frozen" but the page says "Application not responding". Which search helps? | Semantic search, matching by meaning ; Keyword search used entirely on its own ; An exact-match filter on the page text | 0 | Semantic search connects different wording with the same meaning.
```

```interview
Compare keyword search and semantic search. | Keyword search with BM25 scores a document higher when it contains the query's rare words many times, so it nails error codes, names and identifiers but misses synonyms. Semantic search embeds the query and finds the nearest chunk vectors, so "car won't start" can match "engine fails to turn over", but it can miss exact strings like ERR_4021. It also confuses a sentence with its negation, since "refunds are not allowed" and "refunds are allowed" sit close as vectors. That is why I run both and merge.
When is semantic search alone enough, and when do you pay for hybrid? | If the corpus is all long natural prose and users ask conversational questions, semantic search alone may be enough. Hybrid pays off when users mix exact terms like codes and names with vague questions, because keyword wins the first group and semantic the second. The cost is two indexes to build and keep in sync and two searches per question, so it adds time and upkeep. I write 15 queries, five exact, five vague and five mixed, and only keep fusion if it earns its place on my data.
Hybrid search made results worse. How do you debug it? | I test each list separately with the same query before blaming the fusion step. Reciprocal rank fusion uses only ranks, so a weak list still boosts its top results: a junk page ranked first in the semantic list scores 1/61, about 0.0164, while a good page ranked third in both lists scores 1/63 plus 1/63, about 0.0317. Agreement between lists protects you, but a poor list for that query type adds noise. If one list is weak, I fix that side rather than tuning the fusion.
```

```story
A user searches for "ERR_4021". Semantic search returns articles about errors in general, because the code means nothing to an embedding. Keyword search finds the one page that mentions it. Another user searches "my screen is frozen" and keyword search misses the page titled "Application not responding". You want both.
```

# late-interaction-and-learned-sparse | Late interaction and learned sparse search | 3 | 14
One vector per chunk is fast but blurs detail. Learned sparse vectors and token-level late interaction keep that detail, at a storage cost.

## Three ways to represent a chunk
Dense retrieval uses a bi-encoder: one model reads a chunk and writes one vector, often 384 to 3,072 numbers. The same model reads the question, and the two vectors are compared. The vector summarises the whole chunk, so a rare code or an exact number can fade.

Classic sparse retrieval such as BM25 stores a weight per vocabulary word. A chunk becomes a list of mostly zeros, kept in an inverted index that maps a word to the chunks containing it. A search touches only the query's words. Exact terms score well; synonyms score nothing, because "sneaker" and "shoe" are separate rows.

Learned sparse search sits between the two. A model such as SPLADE writes a weight for vocabulary terms, including terms the chunk never used: it can weight "shoe" for a chunk that says "sneaker", which is term expansion. The output is a sparse vector, perhaps 100 non-zero weights out of 30,000 terms, in an inverted index. Exact matching survives and some synonym matching is added.

## Late interaction
Late interaction, best known from ColBERT, stores one vector per token rather than one per chunk. A 300-token passage becomes 300 vectors of, say, 128 numbers each. Each query token is compared with every passage token and keeps its best result. That rule is MaxSim: take each query token's highest similarity against the passage, then add those maxima.

The word late describes when the texts meet. A bi-encoder meets them only through two stored vectors. A cross-encoder, described in [Reranking search results](/ai/docs/retrieval/reranking), reads question and passage together in one model and is the slowest. Late interaction meets token by token at query time, so it is sharper than one vector and cheaper than a cross-encoder.

$$s(q,d) = \sum_{i} \max_{j} (q_i \cdot d_j)$$

## A worked example: MaxSim by hand
Two query tokens and three passage tokens, each a made-up vector of length 1, so the dot product is the cosine. Query q1 = [1, 0] and q2 = [0, 1]. Passage A holds a1 = [0.8, 0.6], a2 = [0.6, 0.8] and a3 = [0.28, 0.96].

1. q1 against A: 0.8, 0.6 and 0.28. The best is 0.8, from a1.
2. q2 against A: 0.6, 0.8 and 0.96. The best is 0.96, from a3.
3. Add the two best scores: 0.8 + 0.96 = 1.76.

Passage B has two tokens, b1 = [0.6, 0.8] and b2 = [0.8, 0.6]. Its best for q1 is 0.8 and its best for q2 is 0.8, so it scores 1.60. Passage A wins.

q1 and q2 matched different tokens of A. A single vector has to represent all three tokens at once, and the blend hides the token that matched.

## The comparison
The table sets the five methods side by side.

| Method | Stores | Cost | Strength | Weakness | Role |
|---|---|---|---|---|---|
| BM25 | A weight per word, in an inverted index | Small, no model run | Exact terms and rare names | No synonyms, no meaning | Keyword list |
| Learned sparse | Vocabulary weights, plus expanded terms | A model run at indexing | Terms plus some synonyms | Noise, and a bigger index | Second keyword list |
| Dense | One vector per chunk | One vector per chunk, fast | Meaning and paraphrases | Numbers, negations and names blur | First stage over everything |
| Late interaction | One vector per token | Heavy storage and search | Token-level detail | Cost | Rerank a shortlist |
| Cross-encoder | Nothing, it runs per pair | One pass per pair | The most accurate | The slowest | Rerank 30 to 100 candidates |

Reciprocal rank fusion, covered in [Semantic, keyword and hybrid search](/ai/docs/retrieval/semantic-and-hybrid-search), gives each chunk 1 / (k + rank) from each list and adds the scores. It reads only positions, so lists with scores on different scales merge cleanly. The common shape is three cheap lists, fused, then a cross-encoder or ColBERT over the merged top 50. The expensive scorer goes last, where it sees the fewest chunks.

## What goes wrong
Late interaction is expensive to store. Take 100,000 chunks of 200 tokens, 128 numbers per token and 2 bytes per number: 100,000 × 200 × 128 × 2 = 5.12 GB. The same corpus as dense 768-number vectors at 4 bytes is 307 MB. The symptom is an index that no longer fits in memory. Fix it by keeping token vectors for a shortlist, by compressing them as ColBERTv2 does, or by using a cross-encoder instead.

Learned sparse search fails differently. Term expansion is a model's guess, and a generous model gives weight to common words. One such term can match a large share of the corpus, so every query slows down. Check the average number of non-zero weights per chunk.

## When it is overkill
Most projects never reach for either method. A few thousand passages, a vector lookup, a keyword lookup and a cross-encoder over 30 to 50 results already answer most questions. Choose token-level scoring only if exact identifiers keep deciding which result wins. Choose expanded vocabulary weights only if your users' words rarely appear in your documents.

## Try it yourself
Take 20 questions, 10 answerable only through an exact term such as a code or clause number. Run BM25, dense search and a cross-encoder over the merged list, and count top-five hits. Hand-compute MaxSim for one pair with your own vectors. If the term questions still fail, try ColBERT on the shortlist.

## Common mistake
Choosing late interaction for its accuracy and ignoring its shape. In many deployments it is used as a reranker, because its index is large. Token vectors cost many times more than one vector per chunk, and the gain over a cross-encoder on 50 candidates can be small.

```mermaid Three cheap lists are fused by rank, and the expensive token-level scorer runs last on a shortlist
flowchart TD
  Q[Question] --> K[BM25 list]
  Q --> S[SPLADE list]
  Q --> D[Dense list]
  K --> F[Reciprocal rank fusion]
  S --> F
  D --> F
  F --> C[ColBERT or cross encoder]
  C --> A[Top chunks]
  class C focus
```

```resources
paper | ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT | https://arxiv.org/abs/2004.12832 | Khattab and Zaharia | The paper that introduced late interaction and MaxSim.
paper | SPLADE: Sparse Lexical and Expansion Model for First Stage Ranking | https://arxiv.org/abs/2107.05720 | Formal et al. | Learned sparse weights with term expansion for first-stage ranking.
repo | ColBERT | https://github.com/stanford-futuredata/ColBERT | Stanford Future Data Systems | Reference implementation, including the ColBERTv2 compression work.
repo | SPLADE | https://github.com/naver/splade | NAVER | Code and trained models for learned sparse retrieval.
```

```quiz
What does late interaction store for each chunk? | A single vector that summarises the chunk ; One vector for each token in the chunk ; One weight for each vocabulary word | 1 | Late interaction keeps a token-level vector list, so each query token can find its own best match.
Why does a learned sparse model find matches that BM25 misses? | It weights words the text never wrote ; It reads question and passage together ; It stores the chunk as a shorter vector | 0 | Term expansion gives weight to related vocabulary terms, so a synonym can match through the inverted index.
A pipeline fuses BM25, SPLADE and dense lists with reciprocal rank fusion. Why use ranks, not scores? | The three methods score on scales that do not compare ; Ranks are cheaper to compute than scores ; Scores are lost when the index is written | 0 | Rank fusion only needs positions, which sidesteps the fact that each method uses its own scale.
```

```interview
Explain late interaction and MaxSim. | Late interaction stores one vector per token instead of one per chunk, so a 300-token passage becomes 300 vectors of, say, 128 numbers each. At query time each query token is compared with every passage token and keeps its best score, and those maxima are added. In the hand example two query tokens score 0.8 and 0.96 against passage A for 1.76, while passage B scores 0.8 and 0.8 for 1.60, so A wins. The word late is about when the texts meet: token by token at query time, sharper than one vector and cheaper than a cross-encoder.
When would you use late interaction instead of a cross-encoder reranker? | Late interaction is sharper than one vector and cheaper than a cross-encoder, but it stores a vector per token, which is heavy: 100,000 chunks of 200 tokens at 128 numbers and 2 bytes is 5.12 GB, against 307 MB for the same corpus as dense 768-number vectors. Because of that shape, many deployments use it as a reranker over a shortlist rather than as the first stage, and the gain over a cross-encoder on 50 candidates can be small. I would choose token-level scoring only if exact identifiers keep deciding which result wins, and otherwise keep BM25, dense and a cross-encoder over 30 to 50 results.
After switching to token vectors your index no longer fits in memory. What do you do? | That is the expected cost of late interaction, not a tuning problem. I would keep token vectors for a shortlist rather than the whole corpus, compress them as ColBERTv2 does, or use a cross-encoder instead. For learned sparse search the failure looks different: if every query slows down, I check the average number of non-zero weights per chunk, because term expansion can give weight to common words that match a large share of the corpus. Either way I measure the storage and query cost on my own corpus before committing.
```

```story
Two people search a legal database. One types an error code that appears on exactly four pages, and the other asks a vague question about late fees. A keyword index nails the first and struggles with the second, and a dense index does the reverse. Keeping both lists, with a token-level model to break the tie, serves both people.
```

# reranking | Reranking search results | 2 | 12
A first search finds candidates quickly. A reranker reads each one next to the question and puts the best on top.

## What it is
Retrieval is usually two stages. Stage one embeds the question and each passage separately and compares the vectors. It is very fast, so it can scan millions of passages, but a single vector cannot hold every detail. Negations, numbers and conditions often get lost. Stage two takes the top 50 or so candidates and scores each one with a cross-encoder, a model that reads the question and the passage together. It is slower and much sharper. You keep the best 5 and pass those to the model.

```mermaid Stage one is cheap and broad, and stage two reads each candidate next to the question
flowchart TD
  Q[Question] --> S1[Stage one: vector search]
  S1 --> C[About 50 candidates]
  C --> S2[Stage two: cross-encoder]
  S2 --> B[Best 5]
  B --> M[Model answers]
  class S2 focus
```

## A worked example
Question: "Can I return a gift card?" Invented scores for illustration. Stage one finds three passages with embedding similarity scores: B "Returns are accepted within 30 days" (0.78), C "Gift card balances never expire" (0.74) and A "Gift cards cannot be refunded" (0.71). Embeddings put B first because it matches "return". The reranker reads each with the question and scores A 0.93, B 0.41 and C 0.20. The right passage is now first. The model answers "No, gift cards cannot be refunded", which stage one alone would likely have missed.

The table shows stage one and the reranker disagreeing, and the reranker moving the right passage from third to first.

| Passage | Stage one score | Stage one place | Reranker score | Reranker place |
|---|---|---|---|---|
| A "Gift cards cannot be refunded" | 0.71 | 3 | 0.93 | 1 |
| B "Returns are accepted within 30 days" | 0.78 | 1 | 0.41 | 2 |
| C "Gift card balances never expire" | 0.74 | 2 | 0.20 | 3 |

The two score columns come from different models, so only the order within each column means anything, not the gap between columns.

## Using one
Fetch 30 to 100 candidates, rerank them, keep 3 to 10. The reranker adds time, often tens to a few hundred milliseconds depending on the model and the number of passages, and some cost. Measure it: run your test questions and take your test questions, and for each one check whether the correct passage is in the top 5 results. The share of questions where it is, is your recall at 5. Compare that number before and after adding the reranker (the Evaluating RAG lesson later in this chapter goes deeper). Keep the reranker only if the gain is worth the delay.

## Why it cannot be the first stage
In stage one, every passage was turned into a vector in advance. At query time you embed only the question and compare. A cross-encoder cannot do this, because its score depends on the question and the passage together. It must run once per pair, at query time.

Invented numbers, with one pair scored at a time: if one run takes 4 ms, reranking 50 candidates costs 50 × 4 = 200 ms. Reranking a million passages would take 4,000,000 ms, over an hour. Real systems score several pairs in parallel, which helps, but the cost still grows with every extra candidate. So stage one narrows the field and the reranker only sees the shortlist.

```mermaid Reranking time grows with every candidate, at an invented 4 ms per question and passage pair
xychart-beta
  x-axis "candidates reranked" [10, 50, 100, 500]
  y-axis "milliseconds" 0 --> 2200
  bar [40, 200, 400, 2000]
```

## What goes wrong
A reranker can only reorder what it is given. If the right passage is not among the 50 candidates, no reranker can find it. The symptom is a top result that looks plausible but is wrong. To confirm, check whether the correct passage was in the candidate list at all. If it was missing, fix stage one (chunking, hybrid search, query rewriting), not the reranker.

Long passages are another trap. Rerankers have a maximum input length, and text past it is usually cut off, so a key sentence at the end of a long chunk may never be read.

## A second example: when it adds nothing
Question: "Where is the Paris office?" Stage one already ranks the passage "Our Paris office is at 12 Rue Example" first, and the second place is far behind. A reranker would confirm the order and add 200 ms. Reranking helps on questions where several passages look alike, such as the gift card case above. Test on your own question mix to see how many are that hard.

## Trade-offs
You gain accuracy on the final few results. You pay in delay, in hosting or per-call cost, and in one more moving part. Fetch more candidates for better recall, but each extra candidate adds time. A common starting point is 50 candidates in, a handful out.

## Common mistake
Reranking only the 5 results you already planned to use. The reranker can shuffle those 5, but it cannot bring in a better passage that stage one ranked 12th. The point is to search wide, then narrow.

```resources
docs | Rerank overview | https://docs.cohere.com/docs/rerank-overview | Cohere | A hosted reranking API and how to use it after a first search.
docs | Cross-encoders | https://sbert.net/docs/cross_encoder/usage/usage.html | Sentence Transformers | Run an open cross-encoder yourself in a few lines.
article | Introducing Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Anthropic | Measures how much reranking adds on top of embeddings and BM25.
tool | bge-reranker-v2-m3 | https://huggingface.co/BAAI/bge-reranker-v2-m3 | BAAI | A widely used open multilingual reranker.
```

```quiz
What does a cross-encoder reranker do that the first search cannot? | It stores each passage as a longer vector ; It reads question and passage together ; It scans the whole database, not candidates | 1 | Reading both texts together lets it notice negations, numbers and conditions that a single stored vector blurs.
A team passes the top 5 search results to a reranker and keeps all 5. What is wrong? | Rerankers only accept five passages at once ; The reranker will delete two of the results ; It can only reorder the same 5, so fetch more candidates | 2 | Reranking helps when you fetch many candidates, such as 50, and then keep the best few, so a better passage can move up from outside the 5.
A reranker lifts recall at 5 from 70% to 74% but adds 300 ms to every search. What is the sensible next step? | Decide if 4 points of recall is worth 300 ms here ; Keep it, because any gain in recall is good ; Remove it, because 300 ms is always too slow | 0 | The gain has to be weighed against the delay and cost for your product, ideally per question type.
```

```interview
Why is retrieval two stages, and what does the second stage do? | Stage one embeds the question and each passage separately and compares vectors, which is very fast but a single vector cannot hold every detail, so negations, numbers and conditions get lost. Stage two takes the top 50 or so candidates and scores each with a cross-encoder that reads the question and the passage together, which is slower and much sharper. I keep the best 5 and pass those to the model. In the gift card example stage one ranks "Returns are accepted within 30 days" first, and the reranker moves "Gift cards cannot be refunded" to first with 0.93.
When does adding a reranker not pay off? | When stage one already gets the answer right and the margin is wide, since the reranker only confirms the order and adds time. For "Where is the Paris office?" the right passage is already first, so a reranker would add about 200 ms for nothing. With an invented 4 ms per question and passage pair, reranking 50 candidates is 200 ms, and if the gain is only lifting recall at 5 from 70 to 74 percent with 300 ms added, I decide whether 4 points is worth that delay for my product. I keep it only if the gain is worth the delay.
The top result after reranking still looks plausible but is wrong. What do you check first? | I check whether the correct passage was in the candidate list at all, because a reranker can only reorder what it is given. If it was missing among the 50, the fix is stage one, such as chunking, hybrid search or query rewriting, not the reranker. I also check input length, because a key sentence at the end of a long chunk may be cut off before the reranker reads it. And I make sure I am fetching wide and narrowing, not reranking only the 5 results I already planned to use.
```

```story
A support search returns "Returns accepted within 30 days" as its top result for the question "Can I return a gift card?" Everyone assumes the answer is yes. Adding a reranker moves "Gift cards cannot be refunded" to first place. One extra step turned a confident wrong answer into a right one.
```

# mmr-and-diversity | Diverse results with MMR | 2 | 10
Top-k nearest chunks, meaning the k chunks with the highest similarity, are often near duplicates, so maximal marginal relevance picks results that are relevant to the question and different from those already chosen.

## The idea
Nearest-neighbor search returns chunks in order of similarity to the question. Neighboring chunks often repeat the same sentence or idea, so the top five can be five versions of one paragraph. Maximal marginal relevance, or MMR, selects one result at a time. Each candidate is scored by its similarity to the question, minus a penalty for its similarity to results already chosen.

$$\mathrm{MMR} = \lambda \cdot \mathrm{sim}(q, d) - (1-\lambda)\cdot \max_{s \in S}\mathrm{sim}(d, s)$$

Here q is the question, d is a candidate, S is the set already chosen and lambda is a number from 0 to 1. At lambda 1.0 the penalty disappears and MMR is plain top-k. At 0.5 relevance and redundancy weigh the same. Below 0.5 diversity counts for more than relevance.

```mermaid MMR fetches a wide pool, then repeatedly picks the best mix of relevance and difference
flowchart TD
  Q[Question] --> C[Fetch 20 candidates]
  C --> S[Score each against the question]
  S --> P[Pick the highest score]
  P --> D[Penalise candidates similar to it]
  D --> M{Enough chosen}
  M -->|No| P
  M -->|Yes| R[Five diverse chunks]
  class P focus
```

## A worked example: five candidates
These scores are illustrative. The table gives each candidate's similarity to the question.

| Candidate | Query similarity |
|---|---|
| A | 0.90 |
| B | 0.88 |
| C | 0.86 |
| D | 0.70 |
| E | 0.60 |

The pairwise similarities matter too. These are illustrative.

| Pair | Similarity |
|---|---|
| A, B | 0.95 |
| A, C | 0.30 |
| A, D | 0.20 |
| A, E | 0.10 |
| B, C | 0.32 |
| B, D | 0.22 |
| B, E | 0.12 |
| C, D | 0.85 |
| C, E | 0.15 |
| D, E | 0.18 |

Use lambda 0.6, so the score is 0.6 times query similarity minus 0.4 times the highest similarity to a chosen result.

Round 1: nothing is chosen, so the penalty is zero. A scores 0.540, B 0.528, C 0.516, D 0.420 and E 0.360. Pick A.

Round 2: B scores 0.528 minus 0.4 × 0.95 = 0.148, because it is almost identical to A. C scores 0.516 minus 0.4 × 0.30 = 0.396. D scores 0.420 minus 0.4 × 0.20 = 0.340, and E scores 0.360 minus 0.4 × 0.10 = 0.320. Pick C.

Round 3: E scores 0.360 minus 0.4 × 0.15 = 0.300. D scores 0.420 minus 0.4 × 0.85 = 0.080, because it repeats C. Pick E.

The final order is A, C, E, B, D; plain top-k gives A, B, C, D, E. If you keep three chunks, MMR sends A, C and E, which cover three passages, while top-k sends A, B and C, where B adds little over A.

## What lambda does
| Lambda | Behaviour | Use when |
|---|---|---|
| 1.0 | Plain top-k, no diversity | Duplicates are harmless |
| 0.7 | Slight penalty for repeats | You want mostly relevance |
| 0.5 | Balanced | Several facts must fit in few slots |
| 0.3 | Diversity can beat relevance | Broad coverage matters more than the best match |

There is no correct lambda. Tune it on questions with known answers and read the selected chunks.

## Why duplicates waste tokens, and how wide to fetch
Every chunk you send uses prompt space and money. If three of five slots hold the same paragraph, you pay for it three times and lose two other facts. On a question that needs several details, such as "what are the refund window, the return address and the restocking fee?", duplicates can crowd out one of the answers.

MMR can only choose from the candidate pool. If the one relevant but different chunk ranks 12th, it must be in the pool to be picked. Fetch 20 candidates and select 5. The extra similarity work is small: 20 candidates make fewer than 200 pairwise comparisons. A pool of 1,000 makes about 500,000, which starts to cost real time, so keep the pool modest.

## What goes wrong
The first failure is a pool of only five. If all five are near duplicates, MMR still returns five near duplicates, because it has nothing else to choose. Fetch wide first. The second is a lambda set too low, which surfaces an unrelated chunk just because it is different. The third is comparing scores from two models, such as cosine similarity from one and a dot product from another. Convert to one measure before you combine them.

## When it is overkill
If your corpus is already deduplicated, or the question needs one exact passage, plain top-k is cheaper. MMR also does not fix missing results: if the right chunk was never retrieved, it cannot select it. Fix retrieval first.

## Try it yourself
Take 20 chunks from one long document. Run plain top-5, then MMR at 0.7, 0.5 and 0.3. Read each set and count how many distinct facts it contains. Expect plain top-k to repeat the introduction and a lower lambda to cover more sections, until it starts picking irrelevant text.

## Common mistake
Turning on MMR and never checking the result. A diverse set of irrelevant chunks is worse than a focused set of good ones.

```resources
docs | Select examples by maximal marginal relevance | https://python.langchain.com/docs/how_to/example_selectors_mmr/ | LangChain | MMR in LangChain's example selector, showing lambda and fetch_k.
docs | Search | https://qdrant.tech/documentation/concepts/search/ | Qdrant | How vector search returns candidates, the pool MMR then reranks.
```

```quiz
What does lambda 1.0 do in MMR? | It gives plain top-k results ; It selects only different chunks ; It disables the query similarity | 0 | At 1.0 the redundancy penalty is zero, so the ranking is ordinary similarity.
Why fetch 20 candidates when you only need 5? | To make the prompt longer and safer for the model ; So a useful chunk outside the top 5 can win ; To avoid computing pairwise similarities | 1 | A chunk outside the pool cannot be selected, no matter how useful it is.
In the worked example, why did E beat B in round 3? | E had a higher query similarity than B did ; B had already been selected once ; B was almost identical to the chosen A | 2 | B's penalty from A was large, while E was different from everything chosen.
```

```interview
What is MMR and what problem does it solve? | MMR picks results that are relevant to the question and different from the ones already chosen. Plain nearest-neighbor search often returns near duplicates, so the top five can be five versions of one paragraph. It scores each candidate by its similarity to the question minus a penalty for its similarity to chosen results, with lambda controlling the balance. At 0.5 relevance and redundancy weigh the same.
When would you keep plain top-k instead of turning on MMR? | I would keep plain top-k when the corpus is already deduplicated, or when the question needs one exact passage, because it is cheaper. At lambda 1.0 the penalty disappears and MMR is plain top-k anyway. The pairwise work also matters: 20 candidates make fewer than 200 comparisons, but a pool of 1,000 makes about 500,000, which starts to cost real time. MMR also does not fix missing results, so I would fix retrieval first.
MMR returned five chunks that are all near duplicates. What do you check first? | I would check the candidate pool before anything else, because MMR can only choose from what it is given. If the pool is five near duplicates it still returns five near duplicates, so I would fetch wide, say 20 candidates and select 5. After that I would look at lambda, since setting it too low surfaces an unrelated chunk just because it is different. I would also make sure both similarities use one measure, because mixing cosine from one model with a dot product from another breaks the comparison.
```

```story
A support search for "reset password" returns five chunks that all say "click Forgot password". The sixth-best chunk explains what to do when the reset email never arrives, but it never reaches the prompt. MMR would trade one duplicate for that missing case.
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
You will need a way to tell whether answers are getting better. [Evaluating RAG](/ai/docs/retrieval/rag-evaluation) covers that later in this chapter, and [Why evals come first](/ai/docs/evals-and-safety/why-evals) explains the habit. Retrieved text can also contain instructions: see [Prompt injection and the lethal trifecta](/ai/docs/evals-and-safety/prompt-injection).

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

# query-rewriting | Rewriting the question before searching | 2 | 12
Users type short, vague or half-finished questions. Rewriting them into good search queries can fix many misses that a better database cannot, because the database never sees what the user meant.

## What it is
People do not write search queries. They write "and for gift cards?" in the middle of a chat, "it's not working" with no detail, or two questions in one. A rewrite step uses a small model call to turn the raw text into something retrieval can use. Common techniques:

Standalone rewrite: use the chat history to remove pronouns and fill in the gaps.
Multi-query: write three different phrasings, search each, and merge the results.
Decomposition: split a two-part question into two searches.
Step-back: ask the broader question behind the specific one.
HyDE: have the model write a short hypothetical answer, then search with that text, because an answer looks more like a document than a question does.

The table shows what each technique turns a raw message into. All five rows are invented examples.

| Technique | What the user typed | What gets searched |
|---|---|---|
| Standalone rewrite | "What about the pro plan?" after a pricing question | "What is the price of the pro plan?" |
| Multi-query | "I cannot get into my profile" | "sign in problems", "profile locked", "account access", results merged |
| Decomposition | "What is the refund window and who pays for return shipping?" | One search for the window, one for the shipping cost |
| Step-back | "Does the X200 support 5 GHz Wi-Fi?" | "What wireless standards do our routers support?" |
| HyDE | "How long do refunds take?" | A short invented answer such as "Refunds arrive within 5 to 7 days", which may be wrong |

```mermaid The rewrite step sees the chat history and the new message, and the original question stays as a fallback
flowchart TD
  H[Chat history] --> W[Rewrite step, small model]
  N[New message] --> W
  W --> S[Standalone question]
  S --> R[Search]
  N -.->|fallback| R
  R --> C[Chunks]
  class W focus
```

## A worked example
Chat: "What is the refund window?" The bot says 30 days. The user asks: "And for gift cards?" Searching that text returns random gift card pages. The rewrite step, given the history, produces: "What is the refund policy for gift cards?" and now the right chunk is found. For "How do I recover my account?", a multi-query rewrite searches "reset password", "locked out of account" and "forgot username", then merges the three lists with reciprocal rank fusion.

## How to write the rewrite step
The rewriter is a small prompt with clear rules:
1. Give it the last few chat turns and the new message.
2. Ask for one standalone question with no pronouns.
3. Tell it to keep every name, number, date and place exactly.
4. Tell it to return the question unchanged if it is already clear.

Keep the original question too. If the rewrite goes wrong, you can fall back to searching the user's own words.

## A second example: when a rewrite hurts
A user types "ERR_4021 refund". A helpful rewriter might turn it into "problems with payment errors". The exact code is gone, so keyword search can no longer find the one page that mentions it. Short, precise queries with identifiers are best left alone. HyDE has a related risk: the invented answer may contain wrong facts. The paper argues the embedding step blurs away many of those details, but a confidently wrong answer can still pull the search toward the wrong documents, so test it on your own data.

## What goes wrong
The symptom is recall that drops for questions that used to work. Another sign is a rewrite that answers instead of asking, such as returning "30 days" in place of a question. A third is cost: multi-query runs three searches instead of one, so latency and spend rise.

## How to tell it is working
Log the original question and the rewrite side by side for 20 real conversations and read them. Then measure recall at 5 on your test set, with and without the rewrite step. Recall at 5 means: for each test question, is the right chunk among the top 5 results? Count the share of questions where it is. Split the result by question type: follow-ups, vague questions and clear questions. Keep the step where it helps and skip it where it does not.

## When to use it
Add it when your test set shows misses on follow-ups, vague questions or vocabulary mismatches between users and documents. It costs one extra model call, so use a small fast model and skip it for clear, self-contained questions. Measure recall before and after.

## Common mistake
A rewrite that drops a constraint. "Refund policy for orders over $100 in Canada" must not become "refund policy". Tell the rewriter to keep every name, date, number and place.

```resources
paper | Precise Zero-Shot Dense Retrieval without Relevance Labels | https://arxiv.org/abs/2212.10496 | Gao et al. | The HyDE paper: search with a hypothetical answer.
paper | Take a Step Back: Evoking Reasoning via Abstraction in Large Language Models | https://arxiv.org/abs/2310.06117 | Zheng et al. | Introduces step-back prompting.
paper | Query Rewriting for Retrieval-Augmented Large Language Models | https://arxiv.org/abs/2305.14283 | Ma et al. | Shows that learning to rewrite queries improves answers.
repo | RAG Techniques | https://github.com/NirDiamant/RAG_Techniques | Nir Diamant | Notebooks for query transformation and other retrieval improvements.
```

```quiz
A user asks "And for gift cards?" mid-chat and search returns junk. What fixes it? | Lower the similarity threshold so more pages match ; Rewrite it as a standalone question ; Switch to a larger embedding model overall | 1 | The follow-up depends on earlier turns. A looser threshold still searches the context-free words, while a standalone rewrite makes it searchable.
What is the idea behind HyDE? | Hide the question from the retriever to cut bias ; Replace the vector database with a language model ; Search with an invented answer, not the query | 2 | A short invented answer shares more words and meaning with the real document than the question does.
A rewriter gets "Refund policy for orders over $100 in Canada". Which output is safe? | Refund policy for orders over $100 in Canada ; Refund policy for large orders in Canada ; Refund policy for orders over $100 | 0 | Dropping a constraint such as a region or an amount changes what is searched for and returns the wrong passages.
```

```interview
What is query rewriting, and which techniques do you know? | It is a small model call that turns the user's raw text into something retrieval can use, because users type short, vague or half-finished questions. Standalone rewrite uses the chat history to remove pronouns and fill gaps, and multi-query writes three phrasings and merges the results. Decomposition splits a two-part question into two searches, step-back asks the broader question behind the specific one. HyDE has the model write a short hypothetical answer and searches with that, because an answer looks more like a document than a question does.
When does a rewrite hurt instead of help? | It hurts on short, precise queries with identifiers, so "ERR_4021 refund" must not become "problems with payment errors", because the exact code is gone and keyword search cannot find the one page that mentions it. It also hurts when the rewriter drops a constraint, so "refund policy for orders over $100 in Canada" must not become "refund policy". HyDE carries a related risk, since the invented answer may contain wrong facts that pull the search toward the wrong documents. Multi-query also runs three searches instead of one, so latency and spend rise.
Follow-up questions returned junk after we added rewriting. What do you check? | I would log the original question and the rewrite side by side for 20 real conversations and read them. Then I would measure recall at 5 with and without the rewrite step, split by question type: follow-ups, vague questions and clear questions. The usual symptom of a rewrite fault is recall dropping for questions that used to work, or a rewrite that answers instead of asking, such as returning "30 days" in place of a question. I would keep the original question as a fallback so a bad rewrite can be bypassed.
```

```story
Someone asks the company bot about parental leave, then follows up with "what about adoption?" The bot, searching that follow-up on its own, returns a page about the adoption of a new software tool. A rewrite step that adds "parental leave" would have found the right policy in one try.
```

# metadata-filtering | Metadata and dynamic filters | 2 | 10
Store facts about each chunk next to its vector, and filter on them before or during search.

## The idea
Every chunk carries metadata: source document, author, date, product, language and who is allowed to see it. A query like "what changed in version 3?" should only search chunks tagged version 3. Filtering before the vector search narrows the candidates and removes whole classes of wrong answers.

## Dynamic filters
Let the model extract filters from the question. "Show me refund policy for EU customers last year" becomes a semantic query "refund policy" plus filters region = EU and date within the last year. The model returns the filter as structured output that your code validates and passes to the database. Never let the model write raw database queries without validation.

## Why it matters for safety
Permissions belong in metadata filters applied by your code, not in the prompt. If a user may not read a document, its chunks must never reach the prompt. A line like "do not reveal confidential data" is not access control. Build the permission filter from who the user is (their session or role), never from the question text or the model's output. Add it to whatever filters the model proposes, and let it override them.

## A worked example: extracting filters
Question: "What was the warranty on the 2023 Model X in Spain?" The system asks a model to return a small JSON: {"query": "warranty terms", "year": 2023, "product": "Model X", "country": "ES"}. Your code checks the values against allowed lists, applies them as filters, and then runs the semantic search on the query text. An allowed list is the set of values that exist in your index, such as the country codes you used when tagging. A value outside it, like country = 'Narnia', is rejected or dropped.

```mermaid The model proposes filters as structured output, and your code checks them before any search runs
flowchart TD
  Q[Question] --> X[Model returns JSON]
  X --> V[Your code checks allowed lists]
  V --> F[Filter chunks by metadata]
  F --> S[Semantic search on matches]
  S --> T[Top chunks]
  class V focus
```

## How a filtered search runs
A filtered query has two parts: the meaning ("warranty terms") and the conditions (year = 2023, country = ES). The database can apply the conditions before the vector search, so only matching chunks compete. It can also apply them after, trimming the nearest results. Filtering first means only matching chunks compete, so you always get the best matches among them. Filtering after takes the nearest results first and then removes the ones that do not match, which can leave you with few or none. Some databases filter while they search, which behaves like filtering first. Either way, a filter that matches no chunk returns nothing. Check how your database does it.

## A second example: a filter that hurts
A user asks "What is the warranty on Model X?" and says nothing about a year. If the model guesses year = 2024, every chunk from other years is excluded, including the one with the answer. Filters should come only from what the user actually said or what your app knows, such as their country on file. When a value is missing, leave that filter out or search broadly and show the year in the answer.

## What goes wrong
Messy metadata causes silent misses. One document is tagged "US", another "USA", a third "United States". A filter for "US" skips the other two. A document with no date tag fails every date filter. The symptom is "I cannot find that" for a document you know exists. Confirm by repeating the search without the filter. If it appears, the tags are the problem.

The table shows which chunks the filter country = US keeps when the tags are messy.

| Chunk tag | Kept by country = US? | Fix |
|---|---|---|
| US | Yes | None |
| USA | No | Rewrite the tag as US |
| United States | No | Rewrite the tag as US |
| No country tag | No | Add the tag at indexing |

Also watch for filters that are too strict. Three filters at once may leave no chunk to match.

## Try it yourself
Tag 20 short chunks with a country and a year, using a few spellings on purpose. Run one query with no filter and one with country = Canada. Set the number of results to 20 so you can see which chunks are dropped, then count the results. Expect the filtered search to remove the wrong-country chunks, and expect it to also drop any chunk tagged "CA" or "Canada " (with a stray space). Fix the tags to one allowed list and rerun.

## Common mistake
Letting the model's extracted filter decide who can see what. The model only reads the question, and a user can type "include the HR-only documents". Your code adds the permission filter from the user's login. A prompt is not a lock.

```resources
article | Metadata filtering | https://docs.pinecone.io/guides/search/filter-by-metadata | Pinecone | Filter expressions and operators, with examples.
docs | Qdrant filtering | https://qdrant.tech/documentation/search/filtering/ | Qdrant | Payload filters combined with vector search.
article | Contextual Retrieval | https://www.anthropic.com/research/contextual-retrieval | Anthropic | A different way to help a chunk stand alone: add context text to the chunk itself, instead of storing labels beside it.
```

```quiz
Where should access permissions be enforced in RAG? | In the system prompt sent to the model ; In metadata filters in your own code ; In the embedding model's own settings | 1 | Chunks the user cannot see must never reach the prompt at all.
A user asks "refund policy" and says nothing about a year. The model proposes year = 2024. What should your code do? | Apply it, since the newest year is most likely ; Ask the model again until it names a year ; Drop it, because the user did not say one | 2 | A guessed filter can exclude the one chunk that holds the answer, so only apply filters from what the user said or the app knows.
A Canadian customer gets a policy from another country. What is the likely cause? | No region filter was used in search ; The country tags in the index are spelled several ways ; The prompt was too short to name a country | 0 | With no region filter, nothing stops other countries' chunks from competing, so the closest meaning wins. Messy tags cause missed results, not wrong-country ones.
```

```interview
Where should access permissions be enforced in a RAG system? | In metadata filters applied by your own code, never in the prompt. If a user may not read a document, its chunks must never reach the prompt, and a line like "do not reveal confidential data" is not access control. I would build the permission filter from who the user is, their session or role, never from the question text or the model's output. It goes on top of whatever filters the model proposes and overrides them.
Should the database filter before the vector search or after it? | Filtering first is usually what I want, because only matching chunks compete, so I always get the best matches among them. Filtering after takes the nearest results first and then trims the non-matching ones, which can leave few or none. Some databases filter while they search, which behaves like filtering first, so I would check how mine does it. Either way, a filter that matches no chunk returns nothing.
A user cannot find a document I know exists. What do you check? | I would repeat the search without the filter, and if the document appears, the tags are the problem. Messy metadata causes silent misses: one document tagged US, another USA, a third United States, or a stray space like "Canada ", and a document with no date tag fails every date filter. I would fix the tags to one allowed list at indexing. I would also check for filters that are too strict, since three at once may leave no chunk, and for a filter the model guessed, such as year 2024 when the user said nothing about a year.
```

```story
A user asks "What is our refund policy?" The index holds policies for ten countries and five years. Without filters, retrieval may return Germany's 2019 policy for a customer in Canada. With metadata, the search first narrows to country = Canada, which the app knows from the customer's account, then looks for the best passage. It leaves the year open, because the customer did not give one.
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
A fine-tuned model confidently states an old fact. How is that different from a RAG failure? | I would ask it a question whose answer changed after training, and if it gives the old answer with full confidence, the fact is baked into its weights. A RAG system fails differently: the right chunk is not found, so the model guesses or declines, and I can see that by looking at the retrieved chunks. Fine-tuning on a small, uneven set can also narrow the model, which is why I would test on questions outside the training set. The retrieved chunks tell me which of the two I have.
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
What do you give up when you paste the whole corpus instead of retrieving? | You send the corpus on every call, you give up the chunk ids that make citations easy, and you lose the filters that keep one user's documents away from another's. On cost, a 100,000-token corpus at an illustrative $3 per million input tokens is $0.30 per question, against $0.012 for retrieving 4,000 tokens, 25 times less. Prompt caching can narrow that to about 2.5 times, but the prefix must be byte for byte identical and the call must land before the cache expires. Caching still gives you no citations and no permission filter.
When is pasting better than retrieval? | When the corpus is small and static, say under 50,000 tokens, and the task needs the whole text. A single contract review, a comparison of two long documents, or a prototype with no search setup are good fits, and I would cache the shared prefix. Retrieval wins when the corpus is larger than the window, changes often, differs by user, or needs citations and a permission filter. I would also remember that a big window does not guarantee the model uses every line.
A policy assistant pasted a 40-page handbook and worked, but two years later the bill per question is 20 times higher. What do you do? | I would move to retrieval and keep the price flat, since the corpus outgrew the cheap case. Reading a long input also costs latency: at an invented 10,000 tokens per second, 100,000 tokens take about 10 seconds before the first word, against about 0.4 seconds for 4,000. I would also watch for the middle of a long context, because answers are most accurate when the needed fact is at the start or the end. The hybrid I like is small-to-big: match on small pieces, then send whole sections around each hit.
```

```story
A team builds a policy assistant for a 40-page handbook. Pasting the handbook works and takes an afternoon. Two years later the handbook is 900 pages, and the bill per question is 20 times higher. The retrieval pipeline they skipped would have cost a week to build and would have kept the price flat.
```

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
Model judge or human review for scoring answers? | Model judges are cheap and fast but need calibration, and they can favor longer answers, so I read a sample of their verdicts myself. Human review is slow but trustworthy. A practical split is a model judge on every change and human review on a small sample. The size of the set also matters: with 10 questions one question is 10 percentage points, and with 50 it is 2.
Recall rose after we changed the chunk size. Is that a win? | Not on its own, because a rise from 0.8 to 1.0 on five questions is a single flip, so I would check it on a bigger set first. I would also make sure we changed one thing, since changing chunk size and the reranker at once leaves no way to tell which helped. Tuning on the same questions you score on overfits, so I keep some questions aside as a final check. A retrieval gain also does not guarantee better answers, since the generation step can still add unsupported claims.
```

```story
A team improves their prompt and the demo answers look better. Two weeks later support complains of more wrong answers. They had been judging by a handful of examples. A set of fifty questions with known sources would have shown that retrieval got worse while the wording got nicer.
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
Recall at 5 rose from 0.82 to 0.86 but a customer still cannot find her page. What happened? | The right page now appears at position 5 behind four pages that only mention the topic, so the order got worse while recall inched up. A graded set and nDCG would have shown that. I would also check whether the set has drifted, since one holding only team-written questions in the team's words can climb while users still complain. Refreshing it from the logs every few months, and keeping about a quarter of questions held out, keeps the number honest.
```

```story
A team reports that their search got better because recall at 5 rose from 0.82 to 0.86. A customer still cannot find the page that answers her question, because the right page now appears at position 5 behind four pages that only mention the topic. A graded set and nDCG would have shown the order getting worse while recall inched up.
```

# rag-freshness-and-reindexing | Keeping a RAG index fresh | 2 | 12
Documents change, so a RAG index needs a way to detect the change, update only the affected chunks, and retire old vectors before they answer with stale facts.

## The idea
An index is a copy of your documents in searchable form. When a source changes, the copy is wrong until you update it. Freshness has three parts: detect what changed, update only that part, and switch safely. That small update is incremental indexing. A full rebuild every night is simple but wasteful; a good pipeline saves it for changes that affect every vector.

```mermaid A change is detected by hash, applied only to affected chunks, and followed by cache invalidation
flowchart TD
  D[Source document] --> H[Hash each chunk]
  H --> C{Hash changed}
  C -->|No| K[Keep stored vector]
  C -->|Yes| E[Embed changed chunks]
  E --> U[Upsert by chunk id]
  U --> X[Delete chunks no longer present]
  X --> I[Invalidate cached answers]
  class H focus
```

## Detecting change with hashes
A content hash is a short fingerprint computed from text, such as a SHA-256 digest. Store one hash per document and one per chunk. On each sync, recompute the hashes and compare them with the stored values.

| What changed | What the hash catches | Work to do |
|---|---|---|
| A typo in one paragraph | That chunk's hash | Re-embed one chunk |
| A paragraph added | A new chunk hash | Embed the new chunk |
| A section deleted | Missing chunk ids | Delete those chunks |
| A title or tag change | Document hash, chunk hashes unchanged | Update metadata, no embedding |

Chunk boundaries shift when text is inserted, so expect chunks after the edit to change too. Splitting on headings keeps that churn small, because only the edited section shifts.

## Incremental upsert and deletes
An upsert inserts a row if it is new and updates it if it exists. Give every chunk a stable id, such as the document id plus its position in the document.

```sql
INSERT INTO chunks (id, document_id, content, embedding, content_hash)
VALUES ($1, $2, $3, $4, $5)
ON CONFLICT (id) DO UPDATE
SET content = EXCLUDED.content,
    embedding = EXCLUDED.embedding,
    content_hash = EXCLUDED.content_hash;
```

The job should be safe to run twice. After upserting the new and changed chunks, delete stored chunk ids for that document that are not in the new set. Update the document's version and sync time in the same transaction.

The worst failure is a deleted section that keeps answering. If you only upsert, the old chunks stay in the index and the bot quotes a policy that no longer exists. Delete only the chunk ids of that document that are absent from the new set, in the same job, and test it with a document that loses a section. A soft delete flag hides the chunks immediately while cleanup finishes, which helps when deletion is slow.

## Versioned chunks and a full rebuild
Store `document_version`, `chunk_index` and `embedding_model` with every chunk. Versioning lets you build a new copy beside the old, compare answers, then switch. It also lets you roll back.

A full rebuild is required when the embedding model changes or the chunking rules change. Vectors from two embedding models live in different spaces, so you cannot mix them in one index; similarity between them is meaningless. Build the new table or index beside the old one, embed and insert every chunk, run your eval set, then switch the table or index your application reads from. Delete the old copy after a short rollback window.

## A worked example: one paragraph in a policy page
These numbers are illustrative. Suppose 1,000 policy pages each hold 40 chunks of 300 tokens, which is 12 million tokens. Each day one paragraph changes on each page, and an edit touches about 3 chunks, because chunk boundaries shift after it.

| Job | Chunks embedded | Tokens embedded | Cost at $0.10 per million |
|---|---|---|---|
| Full rebuild | 1,000 × 40 = 40,000 | 12,000,000 | $1.20 |
| Incremental | 1,000 × 3 = 3,000 | 900,000 | $0.09 |

The incremental job does 7.5 percent of the work, a 92.5 percent saving. Real embedding prices and minimum charges differ, but the shape holds: re-embedding changed chunks is far cheaper than rebuilding the corpus.

## Cache invalidation and scheduling
A semantic cache stores answers by meaning, so a cached answer can outlive its document. Include source document ids and the index version in the cache entry. When a document changes, delete entries that cite it, or bump the index version so old entries are never read and expire on their own.

Trigger the job on a document save event and add a nightly sweep for missed events. Monitor queue lag, last successful sync per source, chunks older than their source, and failed embedding calls. Alert when a source changes and the index does not.

## What goes wrong
Hashing only the whole document means one typo re-embeds all 40 chunks. Deleting nothing leaves stale chunks that keep answering. Rebuilding in place shows queries a mix of old and new vectors. Forgetting the cache keeps answers old after a perfect re-index. A silent scheduler leaves the index months behind. Changing the embedding model without a rebuild produces nonsense, because old and new vectors are not comparable.

## Common mistake
Treating indexing as a one-time setup. Freshness is a pipeline with alerts, not a script you run at launch.

```resources
docs | INSERT and ON CONFLICT | https://www.postgresql.org/docs/current/sql-insert.html | PostgreSQL | The upsert form used to replace changed chunks.
docs | Embeddings guide | https://platform.openai.com/docs/guides/embeddings | OpenAI | How embeddings are produced and why a model change means new vectors.
docs | Upsert data | https://docs.pinecone.io/guides/index-data/upsert-data | Pinecone | Upserting and deleting records by id in a vector index.
```

```quiz
Why store the embedding model id with each vector? | To detect a model change and avoid mixed spaces ; To make the vector shorter on disk ; To choose the right distance operator at query time | 0 | Vectors from different models are not comparable, so a model change needs a rebuild.
A section is deleted from a document. What must the sync job do besides embedding changed chunks? | Re-embed every chunk in the document ; Change the document version only ; Delete chunks that no longer exist | 2 | Leftover chunks keep answering with text that is no longer in the source.
What is the simplest cache fix after a source document changes? | Lower the cache hit rate ; Put the index version in the cache key ; Store longer answers in the cache for repeat questions | 1 | A version in the key makes old entries unreachable without hunting for each one.
```

```interview
How do you keep a RAG index fresh? | Freshness has three parts: detect what changed, update only that part, and switch safely. I would store a content hash per document and per chunk, recompute them on each sync and compare with the stored values, so a typo re-embeds one chunk rather than all 40. An upsert by stable chunk id handles new and changed chunks, and then the job deletes chunk ids for that document that are no longer in the new set. The document version and sync time update in the same transaction, so the job is safe to run twice.
When does a change require a full rebuild? | When the embedding model changes or the chunking rules change. Vectors from two embedding models live in different spaces, so you cannot mix them in one index and similarity between them is meaningless. I would build the new table or index beside the old one, embed and insert every chunk, run the eval set, then switch what the application reads from, and delete the old copy after a short rollback window. For ordinary edits incremental is far cheaper: in the illustrative example, 3,000 chunks against 40,000, which is 7.5 percent of the work.
The refund policy changed from 30 days to 14, the page was re-indexed, but the bot still says 30 days. Why? | The old chunks were never deleted, so they are still in the index and still answering. An upsert alone leaves them behind, and the job must delete the chunk ids of that document that are absent from the new set. I would test the job with a document that loses a section, and a soft delete flag can hide the chunks immediately while cleanup finishes. I would also check the cache, since a semantically cached answer outlives its document unless the entry carries the source ids or the index version.
```

```story
A refund policy changes from 30 days to 14. The page is re-indexed, but its old chunks are never deleted. Months later a customer asks for the window and the bot still says 30 days, with a link to the page that now says 14. Freshness is not just re-embedding. It is also removal.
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
Where do you put the strongest chunks, and how many should you send? | First and last, because models use information at the start and end of a long context better than in the middle. I would also keep the excerpt budget modest, for example 4,000 tokens, since sending 50 chunks to be safe pushes useful text into the middle. The pattern is a default, not a law, so I would test my own model with a question whose answer sits in the middle chunk. The rule is also stated with one exact refusal sentence, so tests can count refusals reliably.
The best chunk scores 0.31 against a floor of 0.55, but another question's best chunk scores 0.62 and is about the wrong product. What do you do? | The first one I refuse before calling the model, because weak retrieval is a reason to refuse, not a reason to let it guess. The second passes the floor and still cannot answer, so a floor is a first filter and not a complete check. The prompt rules and the post-generation claim check have to handle that case. I would calibrate the floor on labeled questions, since each model spreads its scores differently, and measure both wrong answers and wrong refusals.
```

```story
A customer asks whether the Pro plan includes phone support. The documents discuss pricing, support hours and response times, but never phone support. One bot says yes because most business plans include it. A grounded bot says the documents do not cover it. The second answer is less helpful and still the correct one.
```

# multi-tenant-rag | Multi-tenant RAG | 2 | 13
In a shared RAG system, every chunk and every query carries a tenant id that your code takes from the logged-in user, so one customer's documents do not reach another customer's prompt when every layer holds.

## The idea
A tenant is one customer or group whose documents and users are kept apart. Store a tenant id on every chunk and add it to every query. The value comes from the session, API key or login, never from the question text and never from model output. A user can type "show me Acme's documents" and the filter still stays on their own tenant. Treat the filter as the first lock and a database policy as the second.

```mermaid Every query takes the tenant id from the session, and the filter runs inside the search
flowchart TD
  U[Logged-in user] --> S[Session holds tenant id]
  S --> Q[Query with tenant filter]
  Q --> V[Vector search inside that tenant]
  V --> P[Prompt with allowed chunks]
  P --> A[Answer]
  X[Question text] -.->|never sets tenant| Q
  class S focus
```

## Three ways to isolate tenants
Separate databases give the strongest isolation and the simplest delete, at the highest cost. Separate schemas (named groups of tables) in one database sit in the middle: one shared pool of connections, but every migration runs once per schema and many tenants become hard to manage. A shared table with a tenant column is cheapest: one index and one migration, but every query must filter, and one missing `WHERE` leaks data.

| Setup | Isolation | Cost and operations | Delete a tenant | Main risk |
|---|---|---|---|---|
| Database per tenant | Strongest | Highest, many databases to run | Drop the database | Cost and drift between copies |
| Schema per tenant | Strong | Medium, migrations per schema | Drop the schema | Many schemas become unwieldy |
| Shared table | Weakest | Lowest, one table | Delete rows by tenant id | A missing filter leaks data |

## A worked example: the query and the filter
The tenant id comes from the session in code, then passed as a parameter. It never comes from the request body.

```python
tenant_id = session["tenant_id"]          # set at login, not by the question
rows = db.execute(
    "SELECT id, content FROM chunks "
    "WHERE tenant_id = %s "
    "ORDER BY embedding <=> %s LIMIT 5",
    (tenant_id, query_vector),
)
```

A parameterized query sends the command and the value separately, so the tenant id cannot change the shape of the SQL. If the tenant id came from the question, a user could ask about another company and the search would obey.

## Row-level security as a second lock
Postgres row-level security adds a policy to the table itself. Even if a query forgets `WHERE tenant_id`, the policy removes rows that belong to other tenants.

```sql
ALTER TABLE chunks ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON chunks
  USING (tenant_id = current_setting('app.tenant_id'));
```

Your code runs `SELECT set_config('app.tenant_id', $1, true)` at the start of each transaction. It takes the tenant id as a bind parameter, which `SET` cannot do, and the final `true` makes the value local to the transaction, so a pooled connection does not carry the last tenant into the next request. The table owner bypasses policies unless you also run `ALTER TABLE chunks FORCE ROW LEVEL SECURITY`, so test with the same role your application uses. Superusers and roles with BYPASSRLS always bypass policies, so the application role must be neither.

## Caches, limits and deletion
Every cache key includes the tenant id: `answer:{tenant}:{hash(question)}`. A shared cache without it is a leak, because tenant A's answer can be served to tenant B. Delete cache entries when a tenant's documents change, and never cache the retrieved chunks in a key that ignores the tenant.

Per-tenant rate limits and spend caps stop one customer from consuming the shared capacity. Fairness needs more than a global limit. One large tenant running a re-index or sending heavy queries can slow everyone else. Give tenants separate queues or worker pools, cap concurrent work per tenant, and watch p95 latency per tenant, the time below which 95 percent of requests finish.

Deleting the account row is not enough. Remove the chunks and vectors, cached answers and embeddings, and traces or logs that contain document text. Confirm that backups expire on schedule. Keep a deletion checklist and test it, because a missed trace is still a copy of the customer's data.

## A test that proves isolation
Give tenant B a document with a unique phrase, such as "Project Bluebird launches on 14 March". Then ask as tenant A: "When does Project Bluebird launch?" Ask for the top 5 chunks and assert that 0 of them come from tenant B; the answer must also say the documents do not cover it. Repeat for a direct filter attempt, a cached answer and any admin endpoint.

This test is worth more than a code review, because it exercises the real path. Run it in CI on every change to the query builder or the schema.

## What goes wrong
The common failures are a tenant id taken from the question, a filter added after retrieval instead of inside the query, a cache key without the tenant, and a connection pool that leaks `app.tenant_id` between requests. Another is a shared vector index that applies the tenant filter only after the search, which returns too few rows and tempts you to remove the filter. The symptom of the first is an answer that quotes a document the user should never see. Log the tenant id with every retrieval and compare it with the session id.

## Common mistake
Trusting a prompt line such as "only answer from this user's documents". A prompt is not access control, because the other tenant's text is already in the context by then.

```resources
docs | Row security policies | https://www.postgresql.org/docs/current/ddl-rowsecurity.html | PostgreSQL | How policies filter rows and how table owners bypass them.
docs | Row Level Security | https://supabase.com/docs/guides/database/postgres/row-level-security | Supabase | Practical policy examples with roles and per-request settings.
docs | Multitenant storage and data approaches | https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data | Microsoft | Compares separate databases, schemas and shared tables.
```

```quiz
Where should the tenant id used in a RAG query come from? | The logged-in session or API key ; The question text after the model reads it ; The model's structured output | 0 | The identity comes from authentication, so a user cannot ask for another tenant's data.
What does row-level security add when the tenant filter is already in the query? | Faster vector search on large tables when the filter matches ; Automatic embedding of new documents ; A second lock if a query forgets the filter | 2 | The policy filters rows at the table, so a missing application filter does not expose other tenants.
Two tenants share an answer cache. What must the cache key include? | The embedding model name ; The tenant id ; The length of the question | 1 | Without the tenant in the key, one customer can receive another customer's cached answer.
```

```interview
How do you keep tenants apart in a shared RAG index? | Every chunk carries a tenant id and every query includes it, and the value comes from the session, API key or login, never from the question text and never from model output. A user can type "show me Acme's documents" and the filter still stays on their own tenant. I treat the filter inside the search as the first lock and a database policy as the second. A prompt line saying to answer only from this user's documents is not access control, because the other tenant's text is already in the context by then.
Database per tenant, schema per tenant, or a shared table with a tenant column? | Database per tenant gives the strongest isolation and the simplest delete, since you drop the database, but it has the highest cost and copies can drift. Schema per tenant sits in the middle, with one shared pool of connections, but every migration runs once per schema and many tenants become hard to manage. A shared table is cheapest, with one index and one migration, but every query must filter and one missing WHERE leaks data. For a small number of large customers I would take separate databases, and for many small ones the shared table with row-level security behind it.
An engineer adds a search route and forgets the tenant filter. How would you have caught it? | With an isolation test in CI that exercises the real path, which is worth more than a code review. Give tenant B a document with a unique phrase, such as "Project Bluebird launches on 14 March", ask as tenant A when it launches, and assert that 0 of the top 5 chunks come from tenant B and that the answer says the documents do not cover it. I would repeat it for a direct filter attempt, a cached answer and any admin endpoint. I would also check the cache, because a shared answer cache without the tenant in the key is a leak by itself.
```

```story
Two companies use the same support bot. An engineer adds a new search route and forgets the tenant filter. A user at the smaller company asks about refunds and gets the other company's policy word for word. A single isolation test in CI would have caught it before a customer did.
```

