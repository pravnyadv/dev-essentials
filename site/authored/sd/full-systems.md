# design-notion | Design Notion: the whole system in one map | 3 | 18
Notion turns a page into a tree of small database records called blocks. Opening it, typing, seeing an edit, searching and asking AI all read or derive from those records. This lesson follows that path in one interactive map, and labels what Notion has written down, what clients have observed, and what is standard but undocumented.

## Requirements and scope
In scope: a workspace of block pages; opening a page; saving and merging concurrent edits; pushing changes and working offline; finding a page by keyword or meaning; signing in through a company identity provider; uploading files; and deriving search, analytics and AI answers.

Out of scope: billing, comments, notifications, editor input handling and the language model.

The constraints: a save must not be lost, two editors must converge, a page must never leak to another workspace, and background work must not slow saving.

## Estimates: why this lesson has no traffic numbers
An estimate needs a request rate and a data size, and the sources give one without the other. They report more than 200 billion block rows by the July 2024 post, hundreds of terabytes compressed, doubling every 6 to 12 months, but no users or page views, so any request rate would be invented. In 2023 the fleet held 480 logical shards across 96 Postgres hosts. This is a storage problem split by tenant, and the design follows.

## The one big idea: everything is a block
A page is a block, and so are a heading, a paragraph, a to-do and a database row. A block has two edges: `content`, an ordered list of child ids, and `parent`, one id pointing up. Content decides what to draw and in what order; parent decides ownership, and permissions are inherited up that edge to the workspace root. Content cannot decide ownership, because Notion once allowed a block in several arrays, which made inheritance ambiguous, so permissions follow the single parent pointer.

## The data model in ten lines
```
block
  id             uuid, unique
  type           text, such as page, heading, text
  properties     json, fields that depend on type
  content        uuid list, ordered child ids
  parent         uuid, the owning block
  space_id       uuid, the workspace, and the shard key
  created_time, last_edited_time   timestamps
  has_children, in_trash          flags the public API returns
```
The 2021 description covers the first five fields. The public API adds the timestamps, `has_children` and `in_trash`. Exact storage types are not published, so read this as a sketch. `space_id` is documented as the shard key and search routing key, not as a column in the 2021 post.

## The map: five columns
Pick a flow and step through it, or choose Everything to light every arrow. The columns: clients, edge, stateless services, the source of truth, and the copies built from it. Each step is tagged **Documented**, **Observed** or **Standard design, inferred**.

## How a page loads
1. The client paints from blocks it already holds, in memory on the web and in a SQLite cache on desktop and mobile.
2. On a miss it calls `loadPageChunk` with the page's block id, and the server walks the content array.
3. The response carries the blocks and their dependencies. A deep page means many round trips, so caching helps.
4. The public API exposes the same shape as Retrieve block children, where `has_children` says what else to fetch.

## How an edit becomes durable
An edit is an operation on one block, and each block is its own record, so the write is small. Text used to be last write wins; in July 2025 Notion moved it to a sequence CRDT (a text type whose copies merge without a lock, RGA-based, with Peritext for rich-text marks), and the server handles millions of operations per minute. "Text instances" and "search labels" tell the server which blocks an operation needs, and labels use a compact encoding. Deletes become tombstones, placeholders that keep a deleted character's place for later edits. After a failover, the editor can show a saving spinner for about a second.

## Real-time updates and offline
When the server applies a batch of updates, it emits a message on that page's channel, and offline clients subscribe a channel for each offline page. The transport is not documented, so the map shows a typical WebSocket fan-out service and marks it inferred. Offline is more than a cache: desktop and mobile keep SQLite pages, one `offline_page` row per page and one `offline_action` row per offline reason. The page stays offline while any reason row remains. On reconnect the client compares `lastDownloadedTimestamp` with `lastUpdatedTime`.

## Sharding by workspace
Postgres is split by workspace id, the shard key. Most reads, writes and permission checks stay inside one workspace, so there is no cross-shard join. In 2021 Notion ran 480 logical shards as schemas on 32 databases, 15 each, and chose 480 because it divides evenly as hosts grow from 32 to 40 to 48. Routing lives in application code.

The split has costs: cross-workspace queries visit many shards, and moving data means moving schemas. The 2021 post lists what forced sharding: VACUUM (Postgres cleaning up dead rows) stalls, transaction ID wraparound risk, unsafe catalog migrations and no path to vertical scaling. In 2023 the fleet went to 96 databases, still 480 shards, 5 per host. Shards above 90 percent CPU, IOPS (disk reads and writes per second) near the limit, and PgBouncer (a connection pooler in front of Postgres) connection limits led to it. The migration ran in 4 groups of 24 databases; sync time fell from 3 days to 12 hours, and peak CPU and IOPS to about 20 percent. See [sharding](/sd/docs/data/sharding) and [consistent hashing](/sd/docs/data/consistent-hashing).

## Search and permissions
Lexical search runs on Elasticsearch, updated online on every edit. Permissions are resolved per document when the index document is generated, and each document is routed by workspace id. The sources do not say how lexical search filters at query time, so the map marks that filter inferred: a typical design filters inside the search so a stale document cannot leak. Semantic search keeps permission metadata on every span and filters at query time, and a permission-only change patches metadata with no re-embedding.

## What is derived, and why it is asynchronous
The search index, the lake and the vector store are copies, never the truth. Debezium (a change-capture tool that reads the database log) runs one connector per host and writes Kafka (a message log), one topic per table; all 480 shards feed the same topic. Hudi (a table format on object storage) on S3, driven by Spark (a batch engine), keeps an update-friendly copy of blocks and their permission tree, chosen over Iceberg and Delta for update-heavy loads and native Debezium integration. Embeddings arrive by Spark batch and Kafka consumers, and a DynamoDB (a managed key-value store) table of span hashes re-embeds only changed spans (short passages). A full snapshot takes over ten hours, so this runs off the primary.

## Evidence tags: documented, observed, inferred
**Documented** means Notion published it. **Observed** means an outside client reported it. **Standard design, inferred** means no source describes it, so this lesson says "a typical design does X", never "Notion does X".

The inferred items are the message store and WebSocket fan-out, the pre-signed upload, a shared Redis page cache (Redis is documented only as a task queue), the context JWT, a global identity database, PgBouncer pooling and the lexical query-time filter. The 2021 post names SQLite or IndexedDB under the client cache; which one the web client uses today is unknown.

## A worked example: one sentence typed into a page
Priya types a sentence. Her client appends an operation and reruns the CRDT locally, so the words appear at once. The operation reaches the API fleet, which picks the shard from her workspace id and writes the block record; the search label goes to the same database. A delete would write a tombstone.

Debezium then sees the change, Kafka carries it, and Spark lands it in the lake. The lexical index updates, and the vector pipeline re-embeds only spans whose hash changed. The page channel tells her colleague's client, which merges the operation. This sequence joins separately documented parts; the order between hops is a typical design. If the database fails over, her editor may spin for about a second, then the retry lands.

## What goes wrong: a shard at 90 percent CPU
Symptom: loads and saves slow down for some workspaces while others are fine. By late 2022 some shards passed 90 percent CPU, with IOPS and connections near their limits. Confirm with per-shard CPU, IOPS and connections, not a fleet average that hides one hot shard.

The fix is the 2023 re-shard: more databases, fewer shards each, migrated in groups. Notion's lessons: shard earlier, aim for zero downtime, and use a combined primary key. The next growth step still needs a migration.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| One large Postgres, replicated | One transaction everywhere | Notion's own 2021 ceilings: 500 GB per table, 10 TB per database | A small tenant |
| Native partitioning | One connection, one catalog | A second workspace-to-partition routing layer besides the app's | Few hundred tenants |
| A table per workspace (generic, not Notion's) | Strong isolation | Thousands of tables and connections | A few tenants |
| Logical shards in schemas (chosen) | Moves schemas, not rows | Routing is yours | Many tenants |
| A document per page | Flexible | No relational queries | A prototype |

## Common mistake
Copying permissions into each block or the content array. Ownership lives on the parent edge, and a permission check walks that chain to the workspace root. A block listed in several arrays in the past made inheritance unclear.

## Follow-up pointers
Read [sharding](/sd/docs/data/sharding), [consistent hashing](/sd/docs/data/consistent-hashing), [message queues](/sd/docs/async/message-queues), [change data capture](/sd/docs/async/change-data-capture) for Debezium and Kafka, and [cache-aside](/sd/docs/caching/cache-patterns) for the cache the map marks as typical.

```card Notion
Requirements | A workspace of block trees that loads fast, saves every edit, merges concurrent typing, works offline, respects inherited permissions and feeds search, analytics and AI.
Scale | More than 200 billion block rows by the July 2024 post, hundreds of terabytes compressed, and 480 logical shards across 96 Postgres hosts in 2023.
Key decision | One block record with two edges, content for rendering and parent for permissions, sharded by workspace id so most work stays on one shard.
Main risk | A shard grows hotter than the others, and the only fix is a migration that moves every workspace on it.
```

```resources
docs | The data model behind Notion's flexibility | https://www.notion.com/blog/data-model-behind-notion | Notion | Blocks, content arrays, the parent pointer and how a page load walks the tree.
docs | How Notion handles concurrent editing with CRDTs | https://www.notion.com/blog/how-notion-handles-concurrent-editing-with-crdts | Notion | The move from last write wins, search labels, tombstones and operation volume.
docs | Sharding Postgres at Notion | https://www.notion.com/blog/sharding-postgres-at-notion | Notion | The 480 logical shards, workspace id as the shard key, and the problems that followed.
docs | The great re-shard | https://www.notion.com/blog/the-great-re-shard | Notion | Moving from 32 to 96 databases, PgBouncer limits and the migration groups.
docs | Building and scaling Notion's data lake | https://www.notion.com/blog/building-and-scaling-notions-data-lake | Notion | Debezium, Kafka, Hudi and Spark, and why analytics left the primary database.
docs | How we made Notion available offline | https://www.notion.com/blog/how-we-made-notion-available-offline | Notion | SQLite pages, the offline action table, per-page channels and timestamp comparison.
```

```quiz
A block keeps both an ordered content array and a parent pointer. Why not one edge? | Content controls render order; the parent makes inheritance unambiguous ; The parent is a spare copy in case content is damaged ; Content is only there for the public API | 0 | Notion once allowed a block in several content arrays, which made inheritance ambiguous, so the owner comes from the single parent pointer.
What does the 480 in Notion's Postgres layout count? | Physical database hosts after the 2023 change ; Logical shards, on 96 hosts ; Tables inside each Postgres database | 1 | The logical shards stayed at 480; the physical hosts went from 32 to 96, so each host held 5 instead of 15.
Why does the lake keep a denormalized copy of blocks with permission data? | So search and AI skip the primary ; Because Postgres cannot store JSON columns ; To replace the block table as the source of truth | 0 | The copy serves analytics and AI, and the primary stays free for saves.
```

```story
A writer in Tokyo and an editor in Berlin open the same page. Both type into one paragraph, and the writer's laptop loses signal in a tunnel. Her unsent edits queue locally in a typical design (Notion documents why pages are stored, not a pending-edit table). When the signal returns, the client compares timestamps and sends the operations, and the CRDT merges both versions; Notion does not document that merge step. The page holds both sentences, and search finds them a minute later.
```

```interview
Why two edges, content and parent | Content is the ordered list of child ids, which is what the renderer walks. Parent points up to the block that owns it, and permissions are inherited along that chain. I keep both because Notion once allowed a block in several content arrays, which made inheritance ambiguous, so content cannot decide ownership. The cost is that the two edges can disagree, so a write has to maintain both.
Why shard by workspace id instead of by page id | A workspace is the unit of access, so most reads, writes and permission checks stay on one shard and I avoid cross-shard joins. Page ids would spread one workspace across every shard. The cost is that a query across workspaces visits many shards, and heavy workspaces make shards uneven: by late 2022 some shards passed 90 percent CPU, which led to the 2023 re-shard from 32 to 96 databases.
What happens when one shard runs hot | I would look at per-shard CPU, IOPS and PgBouncer connection counts, not the fleet average, because one hot shard hides inside a healthy average. The durable fix is more physical databases with fewer logical shards each, migrated in groups. Notion reports sync time fell from 3 days to 12 hours, and peak CPU and IOPS fell to about 20 percent after the move.
```

# database-design-interviews | Answering database design questions | 3 | 14
A database design question is not a request for a schema dump. The interviewer wants to hear how you find the entities, how they will be read, what the tables look like, which indexes and constraints protect them, and how the data grows. This lesson gives a five-step script, worked on Notion's block model and a ticket booking.

## The five-step answer
Say the five steps aloud before you draw: entities, access patterns, schema, indexes and constraints, growth. Each takes about a minute, as a rule of thumb, and each narrows the next: you cannot pick a key before you know the entity.

## Step 1: entities and relationships
Start with the nouns in the prompt and turn each into a candidate entity. For every one, say who owns it, whether it can exist alone, and whether the link is one to one, one to many or many to many. A workspace has many pages, a page many blocks, a block one parent and many children, and a block can point at a file. An entity with no owner or cardinality is a report, not a table.

## Step 2: access patterns before tables
List the five reads and five writes that matter, in product order. For Notion: open a page as a tree; edit one block; list a page's children; search by text; check access to a block. Writes: insert, update text, move, delete, change a permission. Mark which must be fast and which may lag. A schema that serves the top reads is good; one that anticipates every query becomes unused indexes.

## Step 3: schema
Now draw tables, with keys, types, nullability and the JSON decision. A primary key should be stable and unique, and a UUID or a Snowflake id removes coordination; random UUIDs scatter inserts across the index, while time-ordered ids keep them local. Nullable means "a real state", not "we forgot". Use JSON for fields that vary by type and are rarely filtered. A key inside JSON gets no foreign key or type, and only an expression or GIN index, so promote anything you filter, join or constrain on to a column. On Notion the row is `id`, `type`, `properties` as JSON, `content` as an ordered id list, and `parent` as one id.

## Step 4: indexes and constraints
Every access pattern from step 2 must name an index. Opening a page needs a block's children, so an index on `parent` or a fetch of the `content` ids. Search needs an index on the workspace and the label, and a permission check walks the parent index. Put equality columns before range columns in a composite index, as a rule of thumb. Constraints are the last defence: a unique key on the id and on the business rule, and a foreign key where both rows share a shard. Across shards, check in code and plan the repair job.

## Step 5: growth
Name the shard key, the hot key, the first thing that breaks, and how a migration runs. Notion shards by workspace id, so a workspace's blocks, permissions and index route stay together. The hot key is one enormous workspace, and what breaks is any query that spans workspaces. A large migration goes in expand and contract steps: add the column, backfill in batches, read both, switch writes, remove the old one. Changing the shard key later is the expensive one.

## Estimates: the numbers that decide the schema
An interviewer may ask for volume. Two numbers change the answer: rows per page, which sets the tree's fan-out, and writes per second, which sets the shard size. Use their numbers when given. When not, state an assumption and say what changes at ten times the load. This lesson puts no numbers on Notion beyond block totals, because the sources report no page views or edit rates.

## Worked example: Notion's block model
Three ways to store a tree. An adjacency list gives each row one parent id: writes are one row, and a subtree read is a recursive walk. A closure table stores one row per ancestor and descendant pair: subtree queries are one lookup, but moves rewrite many rows and storage grows with depth. A materialized path stores the route as a string: a prefix search finds a subtree, and every move rewrites descendants.

Notion's record has one parent id per block, an adjacency list, with a twist: `content` is the ordered edge for rendering, and `parent` is the ownership edge for permissions. A page load follows content down; a permission check follows parent up to the workspace root, which is why a move must fix both edges. The recursive read is made acceptable by loading from the page down and caching.

```mermaid A page is a block tree: content points down for rendering, parent points up for permissions
flowchart TD
  P[Page block] -->|content| H[Heading block]
  P -->|content| T[Text block]
  T -->|content| C[Callout block]
  H -.->|parent| P
  T -.->|parent| P
  C -.->|parent| T
```

## A short contrast: a ticket booking
A ticket booking has events, seats, holds and orders. Reads: a seat map, a seat's status, a buyer's order. Writes: a hold, a confirm, an expiry sweep. So `seats` is keyed by `(event_id, seat_id)` and carries a status and hold expiry. `orders` gets a partial unique index on `(event_id, seat_id)` over live orders, for example `WHERE status <> 'cancelled'`, so a cancelled order frees the seat for resale. A plain unique key would block that resale; the partial index keeps the rule that even a bug in the hold logic cannot sell one seat twice.

Growth shards by event, and the hot key is one popular event. The contrast matters: concurrent block edits can merge, so a CRDT is fine. Two buyers for one seat cannot merge, so this schema needs a conditional update or unique constraint, and a transaction covering the seat and the order. See [transactions and isolation](/sd/docs/data/transactions-and-isolation).

## What goes wrong: tables before access patterns
Symptom: many tables and no index for the query the product runs most, or a join that crosses the shard key. Confirm by writing the top five queries and checking each against an index; `EXPLAIN` shows the planner's answer. The fix is to go back to step 2, list the reads, then add only their indexes. A second version is a rule enforced only in application code, which loses the race when two requests arrive together.

## Interview traps
Normalising by reflex. Third normal form is a default, not a goal; denormalise when one read is hot and you can own the copy. Designing tables first shows in the first minute. A missing shard key answer ("we will scale later") fails the growth step. Ignoring migrations makes a change on a billion rows sound like a rename. Forgetting permissions, or putting every field in JSON, removes the constraints that keep the design safe.

## Alternatives considered
| Option | Strength | Weakness | Fits when |
| --- | --- | --- | --- |
| Adjacency list (chosen for blocks) | One row per block, cheap writes | Subtree read is recursive | Trees read from the root |
| Closure table | Fast subtree and ancestor lookups | Costly moves | Deep trees, heavy permissions |
| Materialized path | Prefix query finds a subtree | Moves rewrite descendants | Mostly static trees |
| JSON for every field | Flexible | No type or foreign key inside; needs expression or GIN indexes | Unknown shape, rarely filtered |

## Common mistake
Drawing tables first. Without the reads and writes on the board, every key, index and shard choice is a guess, and an interviewer can hear the guess in the first sentence.

## Follow-up pointers
Read [relational vs NoSQL](/sd/docs/data/sql-vs-nosql) for storage choice, [indexes](/sd/docs/data/indexes) for query use, [sharding](/sd/docs/data/sharding) for growth, [transactions and isolation](/sd/docs/data/transactions-and-isolation) for the ticket race, and [change data capture](/sd/docs/async/change-data-capture) for copies.

```card Database Design Interview Answer
Requirements | Turn a database design question into entities, access patterns, a schema, indexes, constraints and a growth plan, spoken in about five minutes as a rule of thumb.
Scale | Whatever the interviewer states; when they give none, state an assumption and say what changes at ten times the load.
Key decision | Name the five access patterns before drawing a table, then let the keys, indexes and shard key follow from those.
Main risk | Drawing tables first, which produces indexes nobody needs and no answer for the growth question.
```

```resources
docs | The data model behind Notion's flexibility | https://www.notion.com/blog/data-model-behind-notion | Notion | Blocks, the content array, the parent pointer and permissions inherited up the tree.
docs | Retrieve a block | https://developers.notion.com/reference/block | Notion | The block object the public API returns, including parent, has_children and in_trash.
docs | Multicolumn indexes | https://www.postgresql.org/docs/current/indexes-multicolumn.html | PostgreSQL | Why the order of columns decides which queries a composite index can serve.
docs | Unique indexes | https://www.postgresql.org/docs/current/indexes-unique.html | PostgreSQL | How a unique index rejects a duplicate row at insert time, under a race.
docs | Explicit locking | https://www.postgresql.org/docs/current/explicit-locking.html | PostgreSQL | Row locks, and what a conditional update or a select for update actually holds.
```

```quiz
What should be listed before any table is drawn? | The five reads and writes that matter ; Every column each entity might need ; The cloud vendor and the region | 0 | The access patterns decide the keys, indexes and shard key, so they come before the schema.
Why is a unique key on event and seat stronger than a check in application code? | It is faster to write than a normal index ; The database rejects the second insert under a race ; It removes the need for any transaction | 1 | Two requests can both pass an application check. Only one insert can satisfy the unique key.
Which tree layout makes a subtree query cheapest but a move most expensive? | An adjacency list with a parent id ; A JSON column of child ids ; A closure table of ancestor pairs | 2 | A closure table answers a subtree in one lookup, but a move rewrites every ancestor pair.
```

```story
An interviewer asks for a schema for a ticket site. The candidate draws seats, orders and payments, then stops. Asked how two buyers are kept off the same seat, they say the application checks first. The interviewer asks what happens when both checks pass at once. The answer was one unique constraint, and the candidate had it all along, just not in the answer.
```

```interview
How do you start a database design question | I say the five steps aloud: entities, access patterns, schema, indexes and constraints, growth. Then I name the entities and their owners, because that decides the keys. I do not draw a table until I have listed the reads and writes that matter. That order keeps the answer tied to the product instead of to a template.
When would you denormalise a table | When one read is hot enough that a join or a second lookup is the bottleneck, and when I can own the copy: write it in the same transaction or rebuild it from a change stream. I keep the normalised source as the truth and treat the copy as a materialized view. If I cannot say how the copy gets fixed when it drifts, I do not add it.
How do you answer the growth question | I name the shard key, the hot key and the first thing that breaks. For Notion I would shard by workspace, accept that cross-workspace queries get expensive, and say that a huge workspace is the hot key. Then I describe the migration: expand and contract, backfill in batches, dual read, switch writes, remove the old column. Changing the shard key later is the answer I would call expensive.
```

# llm-rag-system | Design a RAG Question-Answering System | 3 | 15
A RAG system (retrieval-augmented generation) answers questions from a company's own documents by finding relevant passages (chunks, a few hundred tokens each, embedded and searched on their own) and handing them to a language model. This lesson covers the system around the model: the ingestion pipeline, the query path, capacity, cost and failure handling. How retrieval itself works is taught in the AI track: [Retrieval-augmented generation](/ai/docs/rag-foundations/rag).

## Use cases and constraints
In scope: a multi-tenant assistant inside a business product. Users ask questions in chat and get a streamed answer with citations. Answers may use only documents that user is allowed to read. Edited documents must be searchable within 5 minutes (an assumed target). Out of scope: agents that take actions, and training models.

Non-functional: first words in under 2 seconds at p95 (the time 95 percent of requests beat), no cross-tenant leaks, and a useful degraded mode when the model provider is down.

## Estimates
Every number is an assumption. Input tokens are the prompt you send and output tokens the reply, and the model charges them differently. The $3 per million input and $15 per million output prices come from the [cost and latency](/ai/docs/production/cost-and-latency) lesson; assume $0.10 per million embedding tokens.

1. Traffic: 40,000 daily users times 5 questions is 200,000 questions a day.
2. Average rate: 200,000 divided by 86,400 seconds is 2.3 a second. Peak at 5 times average is 11.6, call it 12 a second.
3. Open streams: an answer of 400 tokens at 50 tokens a second lasts 8 seconds. By Little's law (arrivals times duration), 12 times 8 is 96 streams open at peak.
4. Corpus: 500 tenants, 10,000 documents each, is 5,000,000 documents. At 10 chunks each that is 50,000,000 chunks. At 300 tokens each that is 15,000,000,000 tokens.
5. First embedding run: 15,000 million tokens times $0.10 per million is $1,500.
6. Vectors at 1,024 numbers, 4 bytes each: 4,096 bytes. Times 50,000,000 is 204.8 GB.
7. Index links add about 50 percent (assumed for a graph index, which stores links between nearby vectors to make search fast): 204.8 times 1.5 is 307.2 GB. int8 stores each number in 1 byte instead of 4, so 204.8 divided by 4 is 51.2 GB, times 1.5 for links is 76.8 GB. This 4 times saving is this lesson's assumption, not taken from the AI lesson. See [vector databases](/ai/docs/rag-search/vector-databases) for quantising.
8. Nodes with 64 GB of RAM, 75 percent usable for the index (48 GB): 307.2 divided by 48 is 6.4, so 7 shards at float32. 76.8 divided by 48 is 1.6, so 2 shards at int8. Add one replica of each.
9. Chunk text and metadata at 1.4 KB each: 70 GB, kept on disk, not in RAM.
10. Edits: 2 percent of documents a day is 100,000 documents. Comparing content hashes means about 3 chunks re-embed per edit: 300,000 chunks a day, or 3.5 a second. At 300 tokens that is 90 million tokens, $9 a day.
11. Answer cost: 4,000 input tokens times $3 per million is $0.012. 400 output tokens times $15 per million is $0.006. Total $0.018 per question.
12. Daily: 200,000 times $0.018 is $3,600, so $108,000 a month. A small model rewriting the question adds 200,000 times $0.0001, about $20 a day.

The model call is almost all of the bill.

## API and data model
```
POST /v1/chat      { conversation_id, message }   -> SSE stream: sources, token..., done
POST /v1/feedback  { answer_id, rating, comment }
GET  /v1/documents/{id}/status                    -> indexed_version, indexed_at
```
Streaming uses [server-sent events](/sd/docs/foundations/client-server-http) so tokens reach the browser as they are produced. The `sources` event goes first, so citations render before the first word.

Tables: `documents(id, tenant_id, version, content_hash, acl_groups, source_uri)`, `chunks(id = doc_id:position, doc_id, tenant_id, acl_groups, text, content_hash, embedding_model, doc_version, embedding)` and `answers(id, tenant_id, user_id, chunk_ids, model, tokens, latency_ms)`. Chunks store group ids, not user ids. A user's groups are looked up on each request and cached for 60 seconds, so removing someone from a group takes effect within about a minute with no re-indexing. For an instant cutoff on sensitive groups, skip the cache and pay one extra lookup per request.

## High level design
Two paths share the vector store and nothing else. The ingestion path is asynchronous and tolerates delay. The query path is synchronous and has a latency budget.

```mermaid Ingestion is a chain of queues and only changed chunks reach the paid embedding call
flowchart TD
  S[Source change event] --> Q1[Ingest queue]
  Q1 --> P[Parse worker]
  P --> OS[(Raw files and text)]
  P --> CH[Chunk and hash]
  CH --> D{Hash changed}
  D -->|No| K[Skip]
  D -->|Yes| Q2[Embed queue]
  Q2 --> EM[Embed workers]
  EM --> UP[Upsert chunks]
  UP --> VS[(Vector store)]
  UP --> CI[Invalidate answer cache]
  P -->|fails| DL[Dead letter queue]
  class DL bad
  class D focus
```

```mermaid The tenant and group filter travel inside the search, and sources reach the user before the first token
sequenceDiagram
  participant U as User
  participant A as Chat API
  participant S as Search service
  participant M as Model provider
  U->>A: Question and session
  Note over A: Resolve tenant and groups
  A->>S: Rewrite, embed, hybrid search with filter
  S-->>A: Reranked chunks
  A-->>U: Sources event
  A->>M: Prompt with chunks
  M-->>A: Token stream
  A-->>U: Tokens and citations
```

## Ingestion in depth
A change event (webhook or nightly sweep) lands in a queue, so a burst of edits waits instead of overloading the parser. Delivery is at least once, so every step must be safe to run twice (see [delivery guarantees](/sd/docs/async/delivery-guarantees)). The chunk id is the document id plus position, and the upsert (write a row, replacing any row with the same id) replaces by id. Each chunk also has a content hash, and chunks are compared by hash, not by position. A chunk whose hash already exists in that document keeps its stored vector and only gets its new position, so it skips the embedding call. Without this, inserting a paragraph near the top would shift every later chunk and re-embed them all. After upserting, the job deletes chunk ids missing from the new version, then bumps the document's `indexed_version`. Details: [parsing](/ai/docs/rag-ingestion/document-parsing), [chunking](/ai/docs/rag-ingestion/chunking) and [freshness](/ai/docs/rag-ingestion/rag-freshness-and-reindexing).

A file that cannot be parsed goes to a dead letter queue after a few attempts, with an alert, so one bad PDF never blocks the line. Every chunk carries `embedding_model`. Changing the model means a second index built beside the first, checked against the golden set (a fixed list of test questions, each with the chunk that should answer it), then switched by alias (a movable name such as `chunks-current` that points at one index, so switching is one change). A new tenant with 100,000 documents is 1,000,000 chunks. At an assumed 200 chunks a second that is 5,000 seconds, 83 minutes.

## Query path in depth
1. Resolve tenant and groups from the session. Never read them from the question or the model.
2. Rewrite follow-ups into standalone questions with a small model. Skip when the question is already standalone ([query rewriting](/ai/docs/rag-search/query-rewriting)).
3. Embed the question, then run vector and keyword search in parallel, filtered by `tenant_id` and `acl_groups` inside the search ([hybrid search](/ai/docs/rag-search/semantic-and-hybrid-search), [metadata filters](/ai/docs/rag-search/metadata-filtering)).
4. Rerank 50 candidates down to 8 ([reranking](/ai/docs/rag-search/reranking)).
5. Build the prompt: rules, 8 chunks, short history, question.
6. Send the sources event, stream the model's tokens through, and log chunk ids with the answer.

Filtering after retrieval can leave nothing, because the top 10 may all be forbidden. Filtering after generation is too late, because the model already read the text.

## Latency budget
Target: first token at p95 in 2,000 ms. All stage times are assumptions.

| Stage | Budget (ms) |
| --- | --- |
| Auth and group lookup (groups cached for 60 seconds) | 15 |
| Rewrite with a small model | 300 |
| Embed the question | 50 |
| Vector and keyword search in parallel (the slower one) | 80 |
| Rerank 50 candidates | 200 |
| Build the prompt | 10 |
| Model time to first token | 900 |
| Total | 1,555 |

Sum check: 15 plus 300 is 315, plus 50 is 365, plus 80 is 445, plus 200 is 645, plus 10 is 655, plus 900 is 1,555. That leaves 445 ms for network and queueing. The remaining 8 seconds is streaming, which the user reads as it arrives.

## A worked example
Priya (tenant 17, group `hr`) asks about parental leave for contractors. The search filter is `tenant_id = 17 AND acl_groups overlaps [hr]`, so a chunk labelled `[managers]` is invisible to her. 50 candidates come back and 8 survive reranking, 2,400 tokens in all. With rules (500) and history plus question (1,100) the prompt is 4,000 tokens, costing $0.018. Sources arrive at about 650 ms and the first token near 1,555 ms.

## What goes wrong
Failure: a customer imports a large archive. Ingest and embed queues are shared, so 1,000,000 chunks sit ahead of everyone's edits. Symptom: support tickets saying "the answer is old", with the oldest message in the embed queue at 80 minutes against a 5-minute target. Confirm by plotting oldest-message age per tenant. Fix: one queue (or one weighted share) per tenant, a cap on concurrent embeds per tenant, and bulk imports at lower priority ([priority queues](/sd/docs/cloud-messaging/priority-and-ordering), [competing consumers](/sd/docs/cloud-messaging/competing-consumers)). Alert on queue age, not queue length.

Other failures, each with a planned response:
- Reranker down: use the order from the search itself, where the keyword and vector rankings are merged (fused). Quality drops, answers continue.
- Vector node down: a replica serves, and a [circuit breaker](/sd/docs/reliability/circuit-breakers) stops calls to the failed node.
- Poisoned document (a file with hidden instructions meant to hijack the model): scan at ingestion, mark retrieved text as quoted data in the prompt, give the model no tools, allow only your own domains in answers ([prompt injection](/ai/docs/rag-advanced/rag-prompt-injection)).
- Model provider outage: a breaker opens and requests move to a second provider. If that fails too, the user gets the ranked sources with a notice, since search works without the model.

## Evals and the feedback loop
Run the golden set on every change to chunking, the embedding model, the reranker or the prompt, and block a change that lowers recall at 5 (the share of questions whose right chunk is in the top 5 results). That gate is this lesson's own rule, built on the recall at k measured in [evaluating RAG](/ai/docs/rag-quality/rag-evaluation). Online, record thumbs, "no answer" rate and citation clicks next to chunk ids. Read 50 thumbs-down answers a week and turn failures into golden questions. Debug with the [runbook](/ai/docs/rag-quality/rag-debugging-runbook).

## Multi-tenancy
Start with one shared index and a tenant filter, plus [row-level security](/ai/docs/rag-search/multi-tenant-rag) (a database feature that hides rows unless a policy allows the user to see them) if the store is Postgres. Move a very large or regulated tenant to its own shard. Cache keys include the tenant, and per-tenant limits stop one tenant using the shared model quota. A CI test asks as tenant A for a phrase that exists only in tenant B and expects zero chunks. Deleting a tenant means chunks, cached answers, traces and logs ([privacy](/ai/docs/rag-advanced/pii-and-privacy-in-rag)).

## Scaling the design
Search scales by [sharding](/sd/docs/data/sharding) per tenant, adding replicas and quantising vectors. Model cost scales linearly with questions, so spend effort there: a [semantic cache](/ai/docs/rag-advanced/semantic-caching) per tenant (an assumed 20 percent hit rate gives 0.8 times $3,600, $2,880 a day, $86,400 a month) and [routing easy questions to a small model](/ai/docs/rag-advanced/request-routing-and-cascades).

## Alternatives considered
| Choice | For | Against |
| --- | --- | --- |
| Postgres with pgvector | One database to run, row-level security | Memory pressure past tens of millions of vectors |
| Dedicated vector database | Built for sharding and filters | Another system to operate and back up |
| Shared index with filter (chosen) | Cheapest, one pipeline | A missing filter leaks, so test it |
| Whole corpus in the prompt | No pipeline | Does not fit any context window (the most text a model reads in one call): 10,000 docs times 3,000 tokens is 30 million tokens; no per-user filter |

## Follow-up questions
1. What changes at 10 times the corpus? 500,000,000 chunks needs about 10 times the shards, or int8 plus more nodes. Shard by tenant so a query touches one shard, and re-measure recall after quantising.
2. The model provider is down for an hour. What do users see? The breaker opens and the fallback provider takes traffic. If both fail, users see ranked sources and a notice. Ingestion is unaffected.
3. A user is removed from a group. When does it apply? Within about a minute, when the cached group list expires, because groups are resolved per request and chunks hold group ids.
4. Cut the bill by a third. The model call is about $3,630 a day, almost all of it generation. Add a per-tenant semantic cache, route easy questions to a small model, and shorten the prompt. Measure quality on the golden set after each.
5. A tenant needs its data kept in one region. Run a separate stamp (index, queues, workers) there and route the tenant to it ([deployment stamps](/sd/docs/cloud-architecture/stamps-and-geodes)). The model call must use a regional endpoint too.

```card RAG Question Answering
Requirements | Streamed answers with citations from a tenant's own documents, per-user access, edits searchable in 5 minutes, graceful failure when the model is down.
Scale | About 12 questions a second at peak, 50 million chunks (307 GB at float32, 77 GB at int8), $0.018 and 1.6 seconds to first token per question.
Key decision | Two separate paths: queued, hash-based ingestion, and a query path that filters by tenant and group inside the search.
Main risk | A shared embed queue lets one big import make every tenant's index stale, and any filter bug leaks documents across users.
```

## Common mistake
Checking access after retrieval or after generation. The filter belongs inside the search, built from the session, and a test must prove it.

```resources
docs | Messages streaming | https://docs.anthropic.com/en/api/messages-streaming | Anthropic | Streams a model reply as server-sent events and reports cumulative token counts in message_delta.
docs | Prompt caching | https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching | Anthropic | Lowers the cost of a repeated prompt prefix such as the rules block.
repo | pgvector | https://github.com/pgvector/pgvector | pgvector | Vector search inside Postgres, the single-database option in the alternatives table.
docs | Row security policies | https://www.postgresql.org/docs/current/ddl-rowsecurity.html | PostgreSQL | The second lock behind the tenant filter.
article | Introducing Contextual Retrieval | https://www.anthropic.com/news/contextual-retrieval | Anthropic | A measured way to improve retrieval at ingestion time.
article | OWASP Top 10 for LLM applications | https://genai.owasp.org/llm-top-10/ | OWASP | Names prompt injection and data leakage as risks to design for.
```

```quiz
A user is removed from a group at 10:00. Chunks store group ids, and groups are looked up per request with a 60-second cache. When does the change apply? | After the next nightly re-index of every chunk ; Within about a minute, with no re-indexing ; After the document owner next edits the file | 1 | Group membership is resolved on each request and cached briefly, and chunks only hold group ids, so nothing needs re-embedding.
Peak load is 12 questions a second and each stream lasts 8 seconds. About how many streams are open at once? | About 96 streams open at the same time ; About 12 streams open at the same time ; About 1.5 streams open at the same time | 0 | Open streams equal arrival rate times duration: 12 times 8 is 96.
The model provider fails for ten minutes. What is the best experience for users? | Serve the last cached answer to a similar question ; An error message from the breaker with no content ; Ranked sources, or a second provider's answer | 2 | Search does not need the answer model, so the system can still show sources, and a second provider can take over.
```

```story
A customer imports a 100,000-document archive on a Monday morning. The embed queue is shared, so 1,000,000 chunks line up ahead of everyone else's edits. By noon, support hears that the assistant still quotes last week's price list. The on-call engineer sees the oldest queued message is 80 minutes old, and gives each tenant its own queue with a cap on concurrent embeds.
```

```interview
Walk me through the two paths of a RAG system. | The ingestion path is asynchronous. A change event goes into a queue, a worker parses and chunks the file, hashes each chunk, and only changed chunks go to the embedding call and then an upsert by chunk id. The query path is synchronous. It resolves the tenant and groups, rewrites the question, runs hybrid search with a filter inside the search, reranks to 8 chunks, builds the prompt and streams the answer with sources first. The two share only the vector store.
Why store group ids on chunks and not user ids? | With group ids, a membership change takes effect within about a minute, because I look up their groups on each request behind a short cache. No chunk needs re-embedding or even rewriting. With user ids, every membership change would mean updating many chunks, and the index would lag behind the permissions. The cost is one cached group lookup per request, about 15 ms in my budget.
Users say answers are out of date. What do you check? | I check the oldest message age in the embed queue per tenant, because the target is 5 minutes. If one tenant imported a large archive, a shared queue would put a million chunks ahead of everyone's edits, and in my estimate that reaches 80 minutes. I would confirm with each document's indexed_at against its source edit time. The fix is a queue or weighted share per tenant, a cap on concurrent embeds and lower priority for bulk imports.
```

# llm-gateway | Design an LLM Gateway with a Semantic Cache | 3 | 15
An LLM gateway is one service that every team's application calls instead of calling model providers directly. It owns keys, budgets, rate limits, routing between providers, caching, logging and cost accounting. This lesson designs it for an internal platform. For what a semantic cache is and how to pick its threshold, see [Semantic caching](/ai/docs/rag-advanced/semantic-caching) in the AI track.

## Use cases and constraints
In scope: 30 internal teams call chat completion APIs through the gateway. Each team gets a virtual key (a gateway-issued key with its own models, budget and limits, so real provider keys never leave the gateway). The gateway must add little latency, keep streams streaming, survive a provider outage, never serve one team's cached answer to another, and show each team what it spent. Out of scope: training and prompt authoring.

## Estimates
All numbers are assumptions.

1. Traffic: 2,000,000 requests a day. Average: 2,000,000 divided by 86,400 is 23.1 a second. Peak at 5 times average: 115.7, call it 116 a second.
2. Tokens: 2,000 input and 400 output per request. A day is 4,000,000,000 input and 800,000,000 output tokens.
3. Cost at $3 and $15 per million: input 4,000 million times $3 is $12,000. Output 800 million times $15 is $12,000. Total $24,000 a day, which is $0.012 a request (2,000 times 3 divided by a million is $0.006, plus 400 times 15 divided by a million is $0.006).
4. Open streams: a 400-token answer at about 35 tokens a second lasts about 12 seconds. 116 times 12 is 1,392 streams at peak.
5. Nodes: assume 500 streams per gateway node (they mostly wait). 1,392 divided by 500 is 2.8, so 3 nodes. Run 6, two in each of 3 zones, so losing a zone still leaves 4 nodes, more than 3.
6. State operations: about 4 Redis operations per request. 116 times 4 is 464 a second, light for one Redis primary with a replica.
7. Cache: assume 7 percent exact hits (140,000 requests) and 8 percent semantic hits (160,000), 15 percent together. 300,000 times $0.012 is $3,600 a day saved. Embedding about 100 tokens of the last message for 800,000 eligible requests is 80 million tokens, $8 a day at $0.10 per million. Net saving is about $3,590 a day.

## API and data model
The gateway copies the chat endpoint shape clients already use, so adoption is a base-URL change.

```
POST /v1/chat/completions   Authorization: Bearer <virtual key>
                            { model: "chat-large", messages, stream, max_tokens, temperature }
Response headers: x-request-id, x-cache: hit|miss, x-served-by: <provider/model>
```

`temperature` sets how random replies are (0 gives nearly the same reply to the same input), and `max_tokens` caps the length of the reply. `model` is an alias (a stable name such as `chat-large`). Config maps it to an ordered list of providers. Tables: `teams(id, monthly_budget_usd, tokens_per_minute_limit)`, `keys(hash, team_id, allowed_aliases)`, `aliases(name, routes[])`, `prices(model, input_per_m, output_per_m, version)` and `usage(request_id, team_id, provider, model, input_tokens, output_tokens, cached_tokens, cost_usd, cache, status, latency_ms)`. Nodes are stateless. Counters live in Redis, the cache index in a vector store partitioned by team, and config in a relational database.

## High level design
```mermaid A request passes auth, limits and cache before any provider call, and usage is written off the request path
flowchart TD
  C[Client app] --> G[Gateway node]
  G --> A[Auth and virtual key]
  A --> L[Rate limit and budget]
  L --> EC{Exact cache}
  EC -->|hit| R[Return cached reply]
  EC -->|miss| SC{Semantic cache}
  SC -->|hit| R
  SC -->|miss| RT[Router]
  RT --> BA[Breaker A]
  RT --> BB[Breaker B]
  BA --> PA[Provider A]
  BB --> PB[Provider B]
  G -.-> UQ[Usage queue]
  UQ --> UD[(Usage store)]
  class R good
  class EC focus
```

## Rate limits by tokens
A request limit treats a 50-token ping and a 100,000-token document the same. Anthropic's limits are in requests, input tokens and output tokens per minute, and a 429 usually carries a `retry-after` header when one is exceeded. The gateway applies the same idea per team as a token bucket (see [rate limiting](/sd/docs/reliability/rate-limiting)).

The output length is unknown at the start, so the gateway reserves first and settles after (replaces the reserve with the real usage). Reserve input tokens plus `max_tokens`, and refund the difference when the real usage arrives. That reservation is the gateway's own rule, not how the provider counts: Anthropic counts output tokens as they are generated, and `max_tokens` does not enter its output limit. Cached input tokens are not counted against Anthropic's input limit either, so a gateway that limits on raw input is stricter than the provider. Assume a team limit of 200,000 tokens a minute and a request with 2,000 input tokens and `max_tokens` of 1,000.

1. Reserve 2,000 plus 1,000, which is 3,000.
2. The reply uses 400 output tokens, so the real cost is 2,400.
3. Refund 3,000 minus 2,400, which is 600.

At the reserved size the team fits 200,000 divided by 3,000, about 66 requests a minute. At the real size it is 200,000 divided by 2,400, about 83. A careless `max_tokens` of 4,000 reserves 6,000 and cuts the burst to 33, so teams should set realistic values. Over the limit, return 429 with `retry-after` so clients back off ([timeouts and retries](/sd/docs/reliability/timeouts-and-retries)).

Budgets work at settlement. A $5,000 monthly budget is $166.67 a day, which at $0.012 a request is 13,889 requests. Alert at 80 percent and block at 100 percent. The overshoot is bounded by what is in flight.

## The cache
Two layers, cheapest first.

Exact cache: the key hashes team, model alias, normalised messages, sampling parameters and prompt version. It costs about 2 ms and has no wrong hits, but helps only when requests repeat exactly, so it applies to temperature 0 requests, where the same input gives the same reply, or to teams that opt in.

Semantic cache: for eligible requests, embed the last user message and search earlier ones. Each match has a similarity score (how close the two embeddings are, from 0 to 1). The search filters on team, alias, a hash of the system prompt and tool list, and the index version, so a hit is inside the same context. A hit needs a score above the threshold and replays the stored answer as a stream. A miss stores the new pair after the answer completes.

The threshold decides the wrong-hit risk, because similarity measures topic, not intent. Find the highest score among look-alike requests that need different answers, and set the threshold above it. Then measure. Assume 40 percent of requests are eligible (800,000), 20 percent of those hit (160,000, or 8 percent of all), and a wrong-hit rate of 0.5 percent. That is 800 wrong answers a day, so the semantic layer is opt-in per team, and a weekly sample of 50 hits is reviewed by hand ([choosing the threshold](/ai/docs/rag-advanced/semantic-caching)).

Isolation: never search across teams and filter afterwards, because the closest match (the nearest neighbour) is already chosen and may belong to another team. Partition the index by team. Never cache requests with user-specific data, tool calls or live facts, and give every entry a time to live (assume 24 hours; see [invalidation](/sd/docs/caching/cache-invalidation)).

## Routing, retries and breakers
An alias lists routes in order: provider A first, provider B second (a model of similar capability). A [circuit breaker](/sd/docs/reliability/circuit-breakers) per provider and model tracks results. Assume it opens when more than half of the last 20 calls in 30 seconds fail with a timeout, 5xx or 429, stays open 30 seconds, then lets one probe through.

Timeouts: a time-to-first-token limit of 10 seconds (assumed) and a total limit of 120 seconds. The first limit catches slow providers, which are more dangerous than failing ones.

Retries: on a failure before any token is sent, try the next route once, with jitter, honouring `retry-after`. After the first token reaches the client the gateway cannot switch, since the client holds half an answer. It ends the stream with an error event. Fallback needs a normalised request format, because providers differ in message and tool-call formats. Open source gateways such as LiteLLM offer the same features (virtual keys, budgets, cooldowns, fallbacks), which helps when judging build against buy.

## Streaming and logging
Forward each event as it arrives, and turn off response buffering (a proxy holding output until it has a full chunk) at every hop, or users see nothing until the end. Read token usage from the provider's final events (Anthropic reports cumulative counts in `message_delta`). If the client disconnects, close the upstream request so generation stops.

Usage events go to a queue after settlement and are written idempotently by request id ([delivery guarantees](/sd/docs/async/delivery-guarantees)), so a retry never double-counts spend. Prompt and reply bodies are off by default. A team can opt in, and emails, card numbers and keys are redacted before storage in a separate store with short retention (assume 14 days) ([privacy](/ai/docs/rag-advanced/pii-and-privacy-in-rag)).

## A worked example
Team Search sends 2,000 input tokens, `max_tokens` 1,000, temperature 0. Auth takes 2 ms, the budget check 1 ms, the rate limiter 2 ms (reserves 3,000 tokens), the exact cache 2 ms (miss), the embedding 20 ms, the vector lookup 8 ms (similarity 0.88 against a threshold of 0.90, a miss) and routing 1 ms. Sum: 2 plus 1 is 3, plus 2 is 5, plus 2 is 7, plus 20 is 27, plus 8 is 35, plus 1 is 36 ms before the provider call. A hit would have ended at 35 ms, replacing about 12 seconds of generation and $0.012. The request goes to provider A, 400 tokens return, 600 are refunded, a usage event is queued and the entry is cached.

## What goes wrong
Failure: provider A does not fail but slows, with 40 seconds to first token. The gateway holds each stream open. By Little's law, 116 arrivals a second times 40 seconds is 4,640 open streams, against 3,000 slots across 6 nodes. Slots run out and teams that use only provider B start failing too. Symptoms: open connections at the limit, rising p99 for every alias, no errors from provider A. Confirm with open streams broken down by provider. Fix: count time-to-first-token timeouts as failures in the breaker, so it opens and traffic moves to B. Cap each provider at a share of the slots (a [bulkhead](/sd/docs/cloud-architecture/bulkhead-throttling-health)), say 60 percent, so one slow provider cannot take all of them. With a 10-second limit, no request waits longer than 10 seconds for a first token, so at most 116 times 10, 1,160, are waiting. Those 1,160 plus the 1,392 streams already generating at normal load is about 2,550, still under the 3,000 slots.

## Scaling the design
Nodes are stateless, so 10 times the load is 60 nodes. Shard Redis counters by team, and keep a conservative in-memory limit on each node as a fallback if Redis is down. Give cache entries a TTL and a cap per team. Use connection draining (the load balancer stops sending new requests to a node but lets open streams finish) so deploys do not cut streams.

## Alternatives considered
| Option | For | Against |
| --- | --- | --- |
| Client library in every service | No extra hop | 30 copies of limits and keys, no shared cache |
| Central gateway (chosen) | One place for keys, budgets, cache and logs | A shared dependency that must be highly available |
| Hosted or open source gateway | Features on day one | Less control, still needs operating |
| Exact cache only | No wrong hits | Misses rephrased questions |
| Semantic cache, opt-in | Extra hits, lower cost | Wrong hits, so teams must accept the risk |

## Follow-up questions
1. What changes at 10 times the traffic? Add stateless nodes, shard counters by team, and expect provider quotas to become the limit. Ask for higher quotas and add a second provider route.
2. Redis goes down. What happens? Nodes use the conservative local limit, and budgets catch up from the usage store afterwards. A short window of over-spend is the cost of staying up.
3. Is the budget exact? No. Reservations settle after the reply, so the overshoot is bounded by what is in flight.
4. How do you halve the bill? Raise cache hits, route easy requests to a small model ([routing](/ai/docs/rag-advanced/request-routing-and-cascades)), cut `max_tokens` and use provider prompt caching, which reuses a repeated prompt prefix at a lower price. Measure quality after each.
5. A team's key leaks. Revoke it at the gateway, since teams never hold provider keys. Per-key limits and a spend-spike alert cap the damage until then.

```card LLM Gateway
Requirements | One endpoint for 30 teams with virtual keys, token-based limits and budgets, provider fallback, streaming, caching, redacted logs and cost reports.
Scale | About 116 requests a second at peak, 1,400 open streams, $24,000 a day in model spend, 15 percent of it cacheable.
Key decision | Reserve tokens before the call and settle after, with an exact cache first and an opt-in semantic cache partitioned by team.
Main risk | A slow provider fills every stream slot and takes down teams that never used it, and wrong semantic hits quietly serve bad answers.
```

## Common mistake
Rate limiting by request count. One request can be 50 tokens or 100,000, so the limit must count tokens.

```resources
docs | Rate limits | https://docs.anthropic.com/en/api/rate-limits | Anthropic | Limits in requests, input tokens and output tokens per minute, and 429 with retry-after.
docs | Messages streaming | https://docs.anthropic.com/en/api/messages-streaming | Anthropic | Server-sent events, with cumulative token counts in message_delta.
docs | LiteLLM proxy | https://docs.litellm.ai/docs/simple_proxy | LiteLLM | An open source gateway with virtual keys, budgets, rate limits and spend tracking.
docs | LiteLLM routing | https://docs.litellm.ai/docs/routing | LiteLLM | Cooldowns, fallbacks and retries across providers.
article | CircuitBreaker | https://martinfowler.com/bliki/CircuitBreaker.html | Martin Fowler | The closed, open and half-open breaker states used per provider.
docs | Server-sent events | https://html.spec.whatwg.org/multipage/server-sent-events.html | WHATWG | The streaming format the gateway passes through.
```

```quiz
A team has a 200,000 token a minute limit. A request has 2,000 input tokens and max_tokens of 1,000, and the reply uses 400. How many tokens are refunded after settling? | 2,400 tokens return to the team's bucket ; 1,000 tokens return to the team's bucket ; 600 tokens return to the team's bucket | 2 | Reserved 3,000, real use 2,400, so 600 are refunded.
Why must a semantic cache be partitioned by team inside the search rather than filtered after it? | Filtering later would be slower on a large index ; The nearest match could belong to another team already ; Teams would need separate embedding models to compare | 1 | If the nearest neighbour comes from another team, filtering afterwards either leaks it or returns nothing useful. Partition or filter inside the search.
A provider answers correctly but takes 40 seconds to first token. What protects the other teams? | A first-token timeout that opens the breaker, and a slot cap per provider ; Retry every slow request on the same provider and keep the 120 second deadline ; Cache the slow provider's replies for 24 hours so fewer calls reach it | 0 | Slow calls hold streams open, so a timeout and a bulkhead stop one provider from using every slot.
```

```story
A provider has a bad afternoon. It does not return errors. Replies just take 40 seconds to start. Every gateway node fills with waiting streams, and teams that only use the second provider begin to time out as well. The on-call engineer sees open connections pinned at the limit and no errors anywhere. The fix is a 10-second first-token timeout that counts as a failure, so the breaker opens and traffic moves over.
```

```interview
Why limit by tokens and not requests, and how do you handle unknown output length? | A request limit treats a 50-token ping and a 100,000-token document the same, while providers limit by tokens too. Output length is unknown at the start, so I reserve input tokens plus max_tokens and refund the difference once real usage arrives. With a reserve of 3,000 and real use of 2,400, 600 tokens go back to the bucket. I tell teams to set realistic max_tokens, because a careless 4,000 cuts their burst capacity in half.
What is the risk of a semantic cache and how do you control it? | The risk is a wrong hit, because similarity measures topic and not intent. I build a labelled set from real traffic, find the highest score among look-alikes that need different answers, and set the threshold above it. In the lesson's numbers 0.5 percent wrong hits on 160,000 hits is 800 wrong answers a day, so the layer is opt-in per team and I review a weekly sample of 50 hits. The index is partitioned by team so one team never gets another's answer.
Teams on provider B start failing, but provider A is the one that is slow. What do you check? | I would look at open streams by provider, because a slow provider holds streams and uses the node slots. At 116 requests a second and 40 seconds to first token, that is 4,640 open streams against 3,000 slots, so everyone starves with no errors showing. The fix is to count first-token timeouts as breaker failures and cap each provider at a share of slots, about 60 percent. With a 10-second limit at most 1,160 requests wait at once.
```
