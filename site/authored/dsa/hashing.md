# data-structures/hash-table | before Code
The `hash` function in the code adds up the character codes of the key and takes the remainder by the table size. This trace inserts five keys into a table with 5 buckets, as if you wrote `new HashTable(5)` (the code's default is 32 buckets). `melon` and `lemon` use the same letters, so the sum of their codes is identical and they must share a bucket. `apple` and `mango` are not anagrams: their sums just happen to both be 530, which is a plain collision by coincidence.

| Key | Sum of character codes | Index calculation | Bucket | Collision? |
| --- | --- | --- | --- | --- |
| `melon` | 539 | 539 mod 5 = 4 | 4 | No |
| `apple` | 530 | 530 mod 5 = 0 | 0 | No |
| `lemon` | 539 | 539 mod 5 = 4 | 4 | Yes, bucket already holds melon |
| `grape` | 527 | 527 mod 5 = 2 | 2 | No |
| `mango` | 530 | 530 mod 5 = 0 | 0 | Yes, bucket already holds apple |

Buckets after all five inserts. A collision just means a bucket holds a short chain.

| Bucket | Chain of keys |
| --- | --- |
| 0 | `apple`, `mango` |
| 1 | empty |
| 2 | `grape` |
| 3 | empty |
| 4 | `melon`, `lemon` |

Looking up `lemon` hashes to bucket 4, then compares keys along that chain: `melon` does not match, then `lemon` matches. Only that short chain is searched, not the whole table.

# data-structures/hash-table | after Code
Average cost: `set`, `get` and `delete` hash the key (a fixed amount of work for short keys) and then walk one chain, so they take O(1) on average when chains are short. If you put many more keys than buckets into this table, chains grow and lookups drift toward O(n). Real hash tables avoid this by resizing and re-hashing when they fill up. The code on this page never resizes, which is why the hashing demo lets you shrink the bucket count and watch the chains grow.

# data-structures/lru-cache | after The problem statement
The `int` types come from LeetCode's version of the problem. The JavaScript code below accepts any key and value, and `get` returns `undefined` for a missing key (LeetCode returns -1).


A trace for capacity 2, using the ordered Map version: the first key is the least recently used. Every `get` or `set` moves that key to the most recent end, and a `set` past capacity evicts from the other end. Note that `get(a)` saves `a`, so `b` is evicted when `c` arrives. A `get` of a missing key changes nothing, and setting an existing key only refreshes it.

| Call | Returns | Eviction | Keys, least to most recently used |
| --- | --- | --- | --- |
| set(a, 1) | - | - | `a` |
| set(b, 2) | - | - | `a b` |
| get(a) | 1 | - | `b a` |
| set(c, 3) | - | Evict `b` | `a c` |
| get(b) | undefined | - | `a c` |
| set(a, 10) | - | - | `c a` |
| get(c) | 3 | - | `a c` |

# data-structures/lru-cache | after Implementation
One limit of Version 1: it stores nodes in a plain `{}`, so a key such as `constructor` or `toString` is mistaken for an existing node and the code throws. Version 2 (`Map`) has no such problem. If you copy Version 1, create the object with `Object.create(null)` or use a `Map`.

# data-structures/hash-table | learn
```quiz
What is a hash collision? | Two keys with the same value ; Two keys hashing to the same bucket ; A key that is missing from the table ; A bucket that is never used | 1 | An imperfect hash can give the same index for different keys, so they share a bucket.
Why compare keys after hashing during a lookup? | To sort the chain ; To update the running count ; Because more than one key can share a bucket ; Because the hash is reversible | 2 | A bucket can hold a chain, so the stored key must be checked for a real match.
When does lookup drift toward O(n)? | When many more keys than buckets make the chains long ; When the keys are strings instead of numbers ; When the table is read in sorted order ; When the table is created with a prime size | 0 | A long chain means walking many keys, which is the linear case.
```
```interview
How does a hash table find a value in constant time on average, and when does that fail? | The key is hashed to a bucket index, and the value is stored there, or in a short chain when several keys share it. A lookup hashes the key and compares the keys in that bucket. With short chains that is constant work on average. It fails when the table holds many more keys than buckets, because the chains grow and lookups drift toward O(n).
Why do real hash tables resize and rehash while this one does not? | Resizing keeps the load factor low, which keeps the chains short. The price is memory and an occasional expensive rehash that moves every key. This implementation skips both so the chains stay visible in the demo. In production I let the library handle the resize and I watch memory instead.
Your session cache slows down as it fills. What do you check? | I check the number of keys against the number of buckets, since the load factor decides the chain length. I also check the hash quality, because a bad hash can put many keys in one bucket. Then I check whether keys are ever deleted, since a cache that only grows eventually has far more keys than buckets. The fix is usually a resize or a bounded cache.
```
```resources
video | Hash table hash function | https://www.youtube.com/watch?v=2E54GqF0H4s | WilliamFiset | How hash functions map keys to buckets
article | Hash Table | https://www.programiz.com/dsa/hash-table | Programiz | Hashing, collisions and code
tool | VisuAlgo: Hash Table | https://visualgo.net/en/hashtable | VisuAlgo | Animated insert, search and collision handling
tool | Open Hashing visualization | https://www.cs.usfca.edu/~galles/visualization/OpenHash.html | David Galles | Interactive separate chaining table
```

# data-structures/lru-cache | learn
```quiz
What does a get do to the recency order in an LRU cache? | Moves the key to the most recent end ; Leaves the order unchanged ; Removes the key from the cache ; Moves the key to the oldest end | 0 | A read counts as use, so the key is promoted and stops being the eviction candidate.
Why does the ordered Map version work as an LRU cache? | Map sorts keys by value ; Insertion order is kept, and re-adding moves a key last ; Map exposes its internal linked list to callers ; Map evicts old keys automatically | 1 | Deleting and setting the key again puts it at the end, and the first key is the oldest.
The list version throws for a key named constructor. Why? | The key is too long for the hash ; The doubly linked list rejects reserved words ; The capacity check runs before the lookup ; The node map is a plain object that already has that key | 3 | Object prototype names look like existing entries, so the code reads a value that is not a node.
```
```interview
How do you get O(1) get and set on an LRU cache? | I combine a hash map with a doubly linked list. The map takes a key to its node, so I find the node directly. The list keeps the recency order, with the most recent at one end, so moving a node or dropping the oldest is a few pointer changes. Lookup and move then cost O(1), and eviction is O(1).
Why keep a doubly linked list when an ordered Map needs less code? | The ordered Map is shorter because it already stores insertion order and can delete and re-add a key. The list version shows why the operations are constant time, which is what an interviewer wants to hear. The list also transfers to languages without an ordered map. I write the Map version in production unless I need to explain the mechanism.
Your LRU cache evicts entries that were just read. What do you check? | I check that get promotes the key to the most recent end. If it only reads the value, the key keeps its old position and looks stale. I also check the eviction end, because evicting the most recent end is the same bug in reverse. Then I trace a short sequence of get and set calls by hand.
```
```resources
video | LRU Cache - Twitch Interview Question - Leetcode 146 | https://www.youtube.com/watch?v=7ABFKPK2hD4 | NeetCode | Hash map plus doubly linked list solution
article | Introduction to LRU Cache | https://www.geeksforgeeks.org/lru-cache-implementation/ | GeeksforGeeks | What an LRU cache is and how it is implemented
```
