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
