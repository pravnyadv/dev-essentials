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

Keyword and embedding search are not the only two choices. Learned sparse models such as SPLADE build a keyword-style index that a model has expanded, so "laptop" also matches "notebook computer", and their scores fuse with the others in the same step. ColBERT keeps a vector per token and compares question tokens against passage tokens at query time, a method called late interaction: sharper than one vector per chunk, but it stores far more and does more work per query. SPLADE sits between BM25 and dense vectors. ColBERT is a dense method that scores token by token. [Late interaction and learned sparse retrieval](/ai/docs/rag-search/late-interaction-and-learned-sparse) covers how each works, what it costs, and when to pick one.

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

The word late describes when the texts meet. A bi-encoder meets them only through two stored vectors. A cross-encoder, described in [Reranking search results](/ai/docs/rag-search/reranking), reads question and passage together in one model and is the slowest. Late interaction meets token by token at query time, so it is sharper than one vector and cheaper than a cross-encoder.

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

Reciprocal rank fusion, covered in [Semantic, keyword and hybrid search](/ai/docs/rag-search/semantic-and-hybrid-search), gives each chunk 1 / (k + rank) from each list and adds the scores. It reads only positions, so lists with scores on different scales merge cleanly. The common shape is three cheap lists, fused, then a cross-encoder or ColBERT over the merged top 50. The expensive scorer goes last, where it sees the fewest chunks.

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
Fetch 30 to 100 candidates, rerank them, keep 3 to 10. The reranker adds time, often tens to a few hundred milliseconds depending on the model and the number of passages, and some cost. Measure it: run your test questions and take your test questions, and for each one check whether the correct passage is in the top 5 results. The share of questions where it is, is your recall at 5. Compare that number before and after adding the reranker ([Evaluating RAG](/ai/docs/rag-quality/rag-evaluation) goes deeper). Keep the reranker only if the gain is worth the delay.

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
