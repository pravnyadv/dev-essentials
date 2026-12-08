# cap-and-pacelc | CAP and PACELC | 2 | 12
CAP says that when a network partition splits your replicas, you must choose between answering every request and giving linearizable answers. PACELC adds the part CAP leaves out: even with a healthy network, replication forces a trade between consistency and speed.

## What CAP says
Three words need exact meanings, because most confusion comes from loose ones.

Seth Gilbert and Nancy Lynch turned Eric Brewer's idea into a proof in 2002, so their definitions are the ones that count. Consistency in CAP means linearizability. Every read returns the latest completed write, as if there were one copy of the data. It is not the C in ACID, which is about keeping data rules true.

Availability in CAP means that every request sent to a working node gets a non-error answer. The answer may be stale. A system where some node answers, but another node returns errors, does not meet this definition.

Network partition tolerance means the network may delay or drop messages between nodes. You do not get to opt out of this. Cables fail, switches reboot and a cloud region can lose contact with another one.

The System Design Primer's CAP section says "you can only support two of the following guarantees" and then adds that networks are not reliable, so you must pick between consistency and availability. That second sentence is the useful one. The first is misleading, and Brewer himself wrote in 2012 that the "2 of 3" formulation was always misleading. A partition is an event, not a feature you buy. When there is no partition, a system can be both consistent and available. CAP only describes what you give up while the partition lasts.

## Choosing during a partition
Take two data centers, each holding a copy of the same data, and cut the link (a network partition) between them. A request arrives at one side. That node cannot ask the other side anything, so it has two choices.

```mermaid During a partition the node must refuse or answer from what it has
sequenceDiagram
  participant U as User
  participant N1 as Node 1
  participant N2 as Node 2
  Note over N1,N2: Link cut, a partition
  U->>N1: read or write
  N1--xN2: cannot reach
  alt CP choice
    N1-->>U: error or timeout
  else AP choice
    N1-->>U: answer from local copy
    Note over N1,N2: Copies may now differ, merge later
  end
```

A CP choice: refuse or delay the request until it can be sure its answer is the latest. Users on that side see errors or timeouts. Data stays correct.

An AP choice: answer from what it has. Users get a response, but it might be stale, and two sides may accept conflicting writes. When the link heals, the system must merge them.

The Primer puts it this way: CP suits needs for atomic reads and writes, AP suits needs that allow eventual consistency or must keep working through external errors.

## Why labels like "CP database" mislead
Martin Kleppmann argues in "Please stop calling databases CP or AP" that the labels fail for several reasons. CAP's model is a single read-write register. The only fault it considers is a partition, and it says nothing about latency, crashed nodes or multi-key transactions. One piece of software can have operations with different guarantees. And many real systems fit neither label. Take a database with one leader that copies its changes to followers a moment later. If a client is cut off from the leader it cannot write, so the database is not CAP-available. If that client reads from a follower that is a little behind, the read can be stale, so it is not CAP-consistent either. It fits neither label. Stores in the style of Amazon's Dynamo, such as Cassandra and Riak (see [consistency models](/sd/docs/distributed/consistency-models)), depend on settings. With 3 copies, a client that reads and writes just 1 copy always gets an answer, so it is CAP-available. A client that insists on 2 of 3 copies (a quorum) cannot get an answer when it is cut off from the other two, so it is not. Even quorums do not guarantee linearizable reads once features like sloppy quorums are on. ZooKeeper is often called CP, yet its default reads are not linearizable. Treat any "this database is CP" claim as a starting question, not an answer.

## PACELC: the other half
Daniel Abadi observed that CAP only matters while a partition lasts, and he calls partitions somewhat rare. Most of the time a replicated system faces a different trade. PACELC reads: if there is a Partition, trade Availability against Consistency. Else, trade Latency against Consistency.

The reason is replication. To keep the service running when a machine dies (ordinary uptime, not the strict CAP meaning), you must keep copies. To give strong answers, a write must reach other copies, or a read must ask them, before returning. Each wait costs a network round trip. Between data centers that is tens or hundreds of milliseconds. Abadi notes this trade is present all the time, so it may shape a design more than CAP does. In his 2012 paper, Dynamo, Cassandra and Riak (default settings) are PA/EL, and VoltDB and HBase are PC/EC. Those labels describe original designs, so check current docs.

A label reads in two halves. PA/EL means: during a partition choose availability, otherwise choose low latency. PC/EC means: during a partition choose consistency, otherwise choose consistency again and accept the slower answers.

```mermaid PACELC asks one of two questions depending on whether a partition is happening
flowchart LR
  S{Is there a partition} -->|yes| P[Trade availability against consistency]
  S -->|no| L[Trade latency against consistency]
  P --> PA[PA: answer anyway, stale or conflicting data]
  P --> PC[PC: refuse, errors but correct data]
  L --> EL[EL: answer from one copy, fast, may be stale]
  L --> EC[EC: ask other copies first, slower, up to date]
```

## A worked example: the last seat
An airline keeps one copy of its seat map in Frankfurt and one in Singapore. Seat 14C on flight 88 is free. All numbers here are invented.

1. The link between the two sites fails.
2. Ana, in Frankfurt, books 14C. Ben, in Singapore, books 14C a minute later.
3. AP design: each site answers "confirmed". Both customers have a ticket. When the link returns, the system sees two bookings for one seat. Someone must be moved or compensated.
4. CP design, where Frankfurt holds the primary copy for this flight: Singapore cannot reach it, so it refuses Ben's booking, or shows "try again". Ana's booking is safe. Ben is unhappy, but the plane never holds two people for one seat.
5. Now the link is healthy. A design that writes to both sites before confirming adds one round trip, say 180 ms. One that confirms locally and copies later answers in 5 ms, but for those few milliseconds Singapore still shows 14C as free, so a second booking could be confirmed there too. The fast design keeps its low latency by risking the same clash, only for a much shorter window. That is the PACELC choice.

```mermaid The last seat: the AP design confirms both bookings, the CP design refuses one
sequenceDiagram
  participant Ana
  participant F as Frankfurt
  participant S as Singapore
  participant Ben
  Note over F,S: Link fails
  Ana->>F: book 14C
  F-->>Ana: confirmed
  Ben->>S: book 14C
  alt AP design
    S-->>Ben: confirmed, conflict found later
  else CP design
    S-->>Ben: refused, try again
  end
```

## What goes wrong: a split-brain write
A team runs two database copies and lets both accept writes during a partition to stay available. After the link is repaired, they find two different shipping addresses for one order. The symptom is a customer who got a parcel at the old address, with no error in any log. To confirm, compare the copies' write logs for the partition window and look for the same key written on both sides. Without a merge rule, one write is silently lost.

## When CAP thinking is the wrong tool
CAP says nothing about speed, durability or transactions across keys, and it cannot rank two products whose behavior depends on settings. For day-to-day design, ask which consistency model each operation needs and what latency users accept. The next lesson gives the vocabulary.

## Common mistake
Saying "we chose CP" or "we chose AP" for a whole product, and treating the choice as permanent. The choice is made per operation, and only matters during a partition.

```resources
article | System Design Primer: CAP theorem | https://github.com/donnemartin/system-design-primer#cap-theorem | Donne Martin | A short, plain statement of C, A and P, and when to pick CP or AP, and the base this lesson adapts.
article | Please stop calling databases CP or AP | https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html | Martin Kleppmann | Shows that CAP's model is a single register with one kind of fault, and why real systems resist the CP or AP label.
article | CAP Twelve Years Later: How the Rules Have Changed | https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/ | Eric Brewer | CAP's author explains why "2 of 3" misleads, why the choice can differ per operation, and how to recover after a partition.
paper | Consistency Tradeoffs in Modern Distributed Database System Design | https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf | Daniel Abadi | Introduces PACELC and argues the latency versus consistency trade matters during normal operation.
repo | Distributed systems class notes | https://github.com/aphyr/distsys-class | Kyle Kingsbury | Course notes that put CAP in the wider context of availability and consistency models.
```

```quiz
In CAP, what does availability require? | A working node never answers with an error ; At least one node of the cluster stays up and responds quickly ; Every response carries the newest value written | 0 | CAP availability allows stale answers but not errors from a working node.
A booking site keeps accepting seat bookings on both sides of a cut link and sorts out clashes afterward. Which choice is that, and what does it risk? | CP, it risks timeouts for users ; AP, it risks losing every booking ; AP, it risks two people holding one seat | 2 | It answers every request, which is the availability-first choice, and the cost is conflicting writes to merge.
A replicated store has a healthy network, yet strong reads are slower than weak ones. Which idea explains it? | The CAP rule that you can only pick two of three ; The latency versus consistency trade in PACELC ; The partition tolerance clause that CAP defines | 1 | PACELC covers the cost of coordinating replicas when no partition exists.
```

```interview
Explain why calling a database CP or AP is misleading. | CAP's model is a single read-write register, and its only fault is a partition, so it says nothing about latency, crashed nodes or multi-key transactions. One piece of software can have operations with different guarantees, and many real systems fit neither label. A database with one leader fits neither: a client cut off from the leader cannot write, so it is not CAP-available, and a read from a follower that is a little behind can be stale, so it is not CAP-consistent. Even quorums do not guarantee linearizable reads, and ZooKeeper, often called CP, has default reads that are not linearizable.
When would you choose CP for one operation and AP for another in the same product? | The choice is made per operation and only matters during a partition, so I would not label the whole product. For a seat booking I would take CP, where the site that cannot reach the primary refuses the booking and one seat never holds two people. For a profile read or a view counter, AP can answer from a local copy and merge later, which keeps the service working. That mix is normal, and it is why a label like CP database is a starting question rather than an answer.
After a repaired partition, one order has two different shipping addresses. What do you check? | I would compare the copies' write logs for the partition window and look for the same key written on both sides. That confirms a split-brain write, where both sides accepted writes to stay available. The symptom can be a customer who got a parcel at the old address with no error in any log. Without a merge rule, one of the two writes is silently lost.
```

```story
Two sales agents, one in Frankfurt and one in Singapore, both sell the last seat on a flight while the line between offices is down. Each system said "confirmed" because that felt friendlier than an error. At the gate, the airline has one seat and two angry customers, and a rule about who gets bumped. CAP is the name for the choice that office software made without anyone noticing.
```

```adapted
The System Design Primer | https://github.com/donnemartin/system-design-primer | CC BY 4.0
```

# consistency-models | Consistency Models | 3 | 12
A consistency model is a promise about which values a read may return when data is copied across machines. Stronger promises are easier to program against and cost more latency and availability.

## The gentle start: weak, eventual, strong
The Primer groups consistency into three patterns. With weak consistency, a read after a write may or may not see it, and the system makes a best effort. The Primer cites memcached and real-time uses like voice calls. With eventual consistency, reads will see the write after a while, usually within milliseconds, because data is copied asynchronously. DNS and email are its examples. With strong consistency, a read after a write sees it, because data is copied synchronously. File systems and relational databases are its examples. These three words are a good first map. The sections below give names to the middle ground, using Jepsen's consistency pages as the reference.

## The models, one timeline each
Use one shared value, called a register, named x, starting at 0. Alice writes x = 1. The write starts at time 10 and is acknowledged at time 12.

```mermaid The same write and read: linearizable forces 1, weaker models allow 0
sequenceDiagram
  participant A as Alice
  participant R as Replicas
  participant B as Bob
  A->>R: write x = 1, time 10
  R-->>A: ack, time 12
  B->>R: read x, time 13
  alt Linearizable
    R-->>B: 1
  else Eventual or sequential
    R-->>B: 0 or 1
  end
```

Linearizable: each operation appears to take effect at one instant between its start and its end, and that order respects real time. Bob reads x at time 13, after Alice's write finished. He must see 1. Reads that overlap the write may see 0 or 1, but once any read has returned 1, reads that start after it may not see 0.

What a read by Bob at time 13 may return, for the write of x = 1 acknowledged at time 12:

| Model | Promise in one line | Bob's read at time 13 |
| --- | --- | --- |
| Linearizable | One order that respects real time | Must be 1 |
| Sequential | One shared order, but not tied to the clock | 0 or 1 |
| Causal | Cause always appears before effect | 0 or 1, since the read is not caused by the write |
| Read your writes | You see your own writes | 0 or 1, since only Alice is promised her write |
| Monotonic reads | Your reads never go back in time | 0 or 1, if Bob has not yet seen 1 |
| Eventual | Copies converge if writes stop | 0 or 1 |

Sequential: everyone sees the same single list of operations (a total order), and each person's own operations stay in their program order. The order need not match the clock. If Alice texts Bob "done", Bob's read at time 13 may still return 0, because the order can place his read before her write. Jepsen's page warns that sequential reads may be arbitrarily stale, and points to linearizability when you tell another process about an event outside the system, such as by text message.

Causal: operations linked by cause and effect appear in that order everywhere. Unrelated operations may appear in different orders to different readers. Example: Alice posts a question, Bob reads it and posts an answer. No reader may see the answer without the question. Two unrelated posts by Carol and Dan may appear in either order.

Read your writes: after Alice writes x = 1, her own later reads show 1 or newer. Bob promises nothing.

Monotonic reads: once a process has seen x = 1, its later reads never go back to 0. Jepsen says this can be totally available, while read your writes needs the client to stick to one server.

Eventual: if writes stop, all copies converge to the same value. Until then, reads can return anything old. It does not say how long this takes.

## Quorums
Many replicated stores keep N copies, send each write to W of them and read from R of them. If

$$ R + W > N $$

then every read set overlaps every write set in at least one copy. A read can then find the newest acknowledged write by picking the highest version among its replies, as long as the write really went to that fixed set of N copies.

For N = 3, whether a read set and a write set must share a copy:

| W (copies written) | R (copies read) | R + W | Overlap guaranteed |
| --- | --- | --- | --- |
| 1 | 1 | 2 | No |
| 2 | 1 | 3 | No |
| 1 | 3 | 4 | Yes |
| 2 | 2 | 4 | Yes |
| 3 | 1 | 4 | Yes |

The cost is availability. With N = 3 and W = 2, a write still works with one copy down, but with W = 3 any single failed copy blocks every write. Larger W and R give fresher reads and tolerate fewer failures.

## A worked example: N=3, W=2, R=2
Copies are A, B and C. All hold x = 0 at version 1. Try these numbers in the demo above.

1. A client writes x = 1 (version 2). It sends the write to A, B and C and waits for two acknowledgments. A and B reply. C is slow and still holds version 1.
2. The write is acknowledged. Now R + W = 4, which is more than 3.
3. A reader asks any two copies. The pairs are AB, AC or BC. Each pair includes A or B, so each includes version 2.
4. The reader sees version 2 beside possibly version 1, and returns the higher one. A good store also repairs C in the background (read repair).

```mermaid N=3, W=2, R=2: the write reaches A and B, and any read of two copies includes one of them
sequenceDiagram
  participant Cl as Client
  participant A
  participant B
  participant C
  Cl->>A: write x = 1, version 2
  Cl->>B: write x = 1, version 2
  Cl--xC: write delayed
  A-->>Cl: ack
  B-->>Cl: ack
  Note over Cl: 2 acks, write done
  Cl->>A: read
  Cl->>C: read
  A-->>Cl: version 2
  C-->>Cl: version 1
  Note over Cl: Return the higher version
```

With W = 1 and R = 1 instead, the write would be acknowledged once A alone stored it. A read that asks only B or C would return 0, since 1 + 1 is less than 3.

## Why quorums alone are not always linearizable
Overlap guarantees that a read sees an acknowledged write. It does not order things while a write is still running. Suppose a write of x = 1 has reached only A so far. Reader 1 asks A and C, sees version 2 and returns 1. Then Reader 2 starts after Reader 1 finished, asks B and C, and sees only version 1. The value went backward in real time, which linearizability forbids.

```mermaid A write still in progress can be seen by one reader and missed by the next, so the value goes backward
sequenceDiagram
  participant A
  participant B
  participant C
  participant R1 as Reader 1
  participant R2 as Reader 2
  Note over A,C: write x = 1 (version 2) has reached only A so far
  R1->>A: read
  R1->>C: read
  A-->>R1: version 2
  C-->>R1: version 1
  Note over R1: returns 1
  R2->>B: read, starts after Reader 1 finished
  R2->>C: read
  B-->>R2: version 1
  C-->>R2: version 1
  Note over R2: returns 0, which went backward
```

Other gaps exist too. With a sloppy quorum, a write goes to stand-in nodes outside the usual N, so a later read quorum may not overlap it. Two concurrent writes can reach copies in different orders, and a store that picks the winner by timestamp may drop one (see [clocks and ordering](/sd/docs/distributed/clocks-and-ordering)). Read repair often runs after the read has returned, so it does not reliably close the window above. Kleppmann warns that sloppy quorums and read repair combine into tricky edge cases, even deleted data coming back. His post also says people often claim quorum reads and writes guarantee linearizability, and it is unwise to rely on it. One known fix is for the reader to write the newest value it saw back to a quorum before it returns, which costs another round trip.

## What goes wrong: a stale read after a save
A user changes their display name. The write goes to the leader, and the next page load is served by a lagging follower, so the old name appears. The symptom is that users repeat the action. To confirm, log the replica that served each read and its replication lag. Read your writes fixes it: for a short time after a write, send that user's reads to the leader.

## When strong consistency is the wrong tool
Page-view counters, feeds and recommendations tolerate stale reads, and strong guarantees would add round trips for no benefit. Money transfers and unique usernames need strong guarantees. Pick per operation.

## Common mistake
Assuming R + W > N gives linearizability. It gives overlap, which is weaker.

```resources
article | System Design Primer: Consistency patterns | https://github.com/donnemartin/system-design-primer#consistency-patterns | Donne Martin | Plain definitions of weak, eventual and strong consistency, which this lesson adapts.
docs | Jepsen: Consistency models | https://jepsen.io/consistency/models | Jepsen | A clickable map of how the models imply each other, colored by which can stay available during a partition.
docs | Jepsen: Sequential consistency | https://jepsen.io/consistency/models/sequential | Jepsen | Defines sequential consistency, notes reads may be arbitrarily stale, and says when to use linearizability instead.
article | Please stop calling databases CP or AP | https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html | Martin Kleppmann | Explains why quorum stores are not cleanly CP or AP, and warns that sloppy quorums and read repair create tricky edge cases.
```

```quiz
Alice's write is acknowledged at time 12 and Bob reads at time 13. Which model forces Bob to see it? | Sequential consistency, which fixes one shared order ; Eventual consistency, which converges after a delay ; Linearizability | 2 | Only linearizability requires the order to respect real time.
With N=5 and W=3, what is the smallest R that guarantees overlap? | R = 1, since a single copy is enough for reads ; R = 3, since 3 + 3 = 6 is above 5 ; R = 2, since two copies make a pair | 1 | R + W must exceed N, so 3 + 3 = 6 works and 3 + 2 = 5 does not.
Reader 1 sees the new value, then Reader 2 starts later and sees the old one. What explains this? | A write still running had reached few replicas ; The quorum was too large for the read sets to overlap ; Monotonic reads had been switched on for both readers | 0 | A partly applied write can be seen by one read set and missed by another.
```

```interview
Explain causal consistency and read your writes. | Causal means operations linked by cause and effect appear in that order everywhere, while unrelated operations may appear in different orders to different readers. If Alice posts a question and Bob answers it, no reader may see the answer without the question, but two unrelated posts may appear either way round. Read your writes means that after Alice writes x = 1 her own later reads show 1 or newer, and Bob is promised nothing. That second promise is small, but it fixes the common case of a user who cannot see their own save.
When do larger quorum sizes hurt you, and how do you pick them? | R plus W greater than N guarantees that every read set overlaps every write set, so a read can find the newest acknowledged write. The cost is availability: with N = 3 and W = 2 a write still works with one copy down, but with W = 3 any single failed copy blocks every write. So larger W and R give fresher reads and tolerate fewer failures. I pick them per operation, since page views and feeds tolerate stale reads while money transfers and unique usernames need the strong end.
A user saves a display name and the next page load shows the old one. What do you check? | I would log the replica that served each read and its replication lag. The write went to the leader and the next page load was served by a lagging follower, so the old name appeared and the user repeats the action. The model that fixes it is read your writes: for a short time after a write, send that user's reads to the leader. I would apply it per operation rather than making every read strong.
```

```story
A shopper edits their delivery address, hits save, and the page reloads showing the old one. They save again, and again, then email support. The database was fine. The reload was served by a replica that had not yet received the change, and nothing promised the user they would see their own write.
```

```adapted
The System Design Primer | https://github.com/donnemartin/system-design-primer | CC BY 4.0
```

# consensus | Consensus and Leader Election | 3 | 15
Consensus is how a group of machines agrees on one value or one ordered log, even when some of them crash. Raft is a widely used algorithm for it, and it powers tools like etcd and Consul.

## Why agreement is hard
Machines talk over a network that can delay or lose messages, and a silent machine might be dead or only slow. You cannot tell which. A classic result by Fischer, Lynch and Paterson (1985), called FLP, covers a fully asynchronous system: no bound on message delay, no clocks and no way to detect a crash. Even if the network never loses a message, no deterministic algorithm can guarantee it always reaches agreement when one machine may crash. Real algorithms live with this. They never break safety, meaning two machines never decide different values. They guarantee progress only when the network behaves well enough for a while.

## Raft in steps
Raft, by Diego Ongaro and John Ousterhout, was designed to be easier to understand than Paxos, the older standard. Its paper says it produces a result equivalent to Multi-Paxos and is as efficient. Every server is a follower, candidate or leader. Time is divided into terms, numbered upward, and each term has at most one leader.

```mermaid The three roles of a Raft server and what moves it between them
stateDiagram-v2
  [*] --> Follower
  Follower --> Candidate: election timeout
  Candidate --> Leader: votes from a majority
  Candidate --> Candidate: split vote, new term
  Candidate --> Follower: hears a leader or a higher term
  Leader --> Follower: sees a higher term
```

1. Servers start as followers. The leader sends regular heartbeats.
2. A follower that hears nothing for the election timeout starts an election. It adds one to its term, votes for itself and asks the others for votes.
3. Each server votes for at most one candidate per term, so at most one candidate can collect a majority.
4. Timeouts are random inside a range, the paper suggests 150 to 300 ms. Usually one server times out first and wins before others start. If votes split, the term ends with no leader and a new random timeout starts another round.
5. A server will not vote for a candidate whose log is less up to date than its own. Logs compare by the term of their last entry, then by length. This keeps committed entries from being lost.
6. Clients send commands to the leader. It appends the command to its log and sends it to followers.
7. Once an entry from the leader's current term is on a majority of servers, it is committed, along with every entry before it. The leader applies it and replies to the client. Followers learn the commit point from later messages.

```mermaid An election: a silent leader, a timeout, a majority of votes
sequenceDiagram
  participant S1 as S1 old leader
  participant S2 as S2
  participant S3 as S3
  Note over S1: Crashes, heartbeats stop
  Note over S2: Election timeout, term 4
  S2->>S1: vote for me
  S2->>S3: vote for me
  S3-->>S2: vote granted
  Note over S2: 2 of 3 is a majority, leader of term 4
  S2->>S3: heartbeat
```

```mermaid Log replication: an entry is committed once a majority stores it
sequenceDiagram
  participant Cl as Client
  participant L as Leader
  participant F1 as Follower 1
  participant F2 as Follower 2
  Cl->>L: set a = 7
  L->>F1: append entry
  L->>F2: append entry
  F1-->>L: stored
  Note over L: Leader plus 1 follower is a majority, committed
  L-->>Cl: done
  F2-->>L: stored later
```

One subtle rule: a leader never commits an entry from an older term by counting copies. The paper's Figure 8 shows such an entry, stored on a majority, being overwritten by a later leader. The paper has each new leader commit a blank entry from its own term at the start, which also commits everything before it.

## The majority math
A majority of n servers is

$$ \lfloor n/2 \rfloor + 1 $$

The cluster survives as many failures as leave a majority:

$$ f = \lfloor (n - 1)/2 \rfloor $$

With 5 servers, a majority is 3, so 2 can fail. With 4 servers, a majority is 3 and only 1 can fail, so an even size adds cost and no tolerance. Consul's docs list this table and recommend 3 or 5 servers for production. Any two majorities share at least one server. With 5 servers, any 3 and any other 3 must share at least one, because 3 + 3 = 6 is more than 5. So the 3 servers holding a committed entry and the 3 voting for a new leader always overlap. A committed entry sits on a majority, a winner needs votes from a majority, and the voting rule in step 5 means the winner's log is at least as up to date as every voter's. That is why a new leader always holds every committed entry.

```mermaid Servers that may fail while the cluster still commits writes: even sizes add cost and no tolerance
xychart-beta
  x-axis "servers in the cluster" [1, 2, 3, 4, 5, 6, 7]
  y-axis "failures tolerated" 0 --> 3
  bar [0, 0, 1, 1, 2, 2, 3]
```

## A worked example: a leader dies after a commit
Five servers, S1 to S5. S1 is leader in term 3. Invented timings.

1. A client sends "set a=7". S1 appends it at log index 8 and sends it out. S2 and S3 store it. S4 and S5 are slow.
2. S1, S2 and S3 hold index 8, which is 3 of 5. It is committed and the client gets an answer.
3. S1 crashes. S4 times out first, becomes candidate in term 4 and asks for votes.
4. S2 and S3 refuse, because S4's log lacks index 8 and so is less up to date than theirs. S4 gets only S5 and itself, 2 of 5.
5. S2 times out, starts term 5 (it saw term 4 earlier), and wins with S3, S4 and S5, since their logs are no more up to date than its own.
6. S2 appends a blank entry for term 5 at index 9 and copies its log to the others, so S4 and S5 receive index 8 too. When index 9 is on a majority, S2 knows index 8 is committed as well. The value was never lost.

State after each step, for the five servers:

| After step | Leader | Log index 8 stored on | What happened |
| --- | --- | --- | --- |
| 2 | S1, term 3 | S1, S2, S3 | Committed with 3 of 5 |
| 3 | none, S1 is down | S1 (down), S2, S3 | S4 becomes candidate in term 4 |
| 4 | none | S1 (down), S2, S3 | S4 gets 2 of 5 votes and loses |
| 5 | S2, term 5 | S1 (down), S2, S3 | S2 wins with 4 of 5 votes |
| 6 | S2, term 5 | S1 (down), S2, S3, S4, S5 | Index 8 reaches everyone, index 9 is S2's blank entry |

## Split brain and fencing tokens
Split brain means two nodes both believe they lead. Raft prevents two leaders in one term, but an old leader cut off in a minority may not know it was replaced. It cannot commit anything, since it cannot reach a majority, and a higher term number makes everyone reject it once it reconnects. It could still serve stale reads if it answered them alone, so the Raft paper has a leader exchange heartbeats with a majority before it answers a read. The danger comes from outside Raft. Say a client holds a lock with a time limit (a lease), then freezes for a while. A garbage collection pause (the runtime stops your program to free memory) can do this for seconds, and so can a busy machine or a slow disk. The lease expires and another client takes the lock. When the first wakes up, it still believes it holds the lock.

Kleppmann's fix is a fencing token, a number that grows with each lock grant. Client 1 gets 33, client 2 gets 34. The storage service remembers the highest token it saw and rejects any write below it. The storage service must take part in the check. A lock service alone cannot stop the stale write.

```mermaid Fencing tokens: the storage service rejects the write that carries the older token
sequenceDiagram
  participant C1 as Client 1
  participant L as Lock service
  participant C2 as Client 2
  participant S as Storage
  C1->>L: acquire lock
  L-->>C1: granted, token 33
  Note over C1: long garbage collection pause
  Note over L: lease expires
  C2->>L: acquire lock
  L-->>C2: granted, token 34
  C2->>S: write with token 34
  S-->>C2: accepted
  C1->>S: write with token 33
  S-->>C1: rejected, 33 is below 34
```

## Leader Election
```card Leader Election
Problem | A group of identical nodes must agree on one that coordinates the work, and a crashed or cut-off leader must be replaced without two nodes both acting as leader.
Solution | Nodes vote, and the candidate that gets a majority becomes leader for a numbered term. Higher terms override older ones, so a stale leader is rejected. Consensus tools such as etcd, Consul and ZooKeeper offer this as locks and elections.
Use when | One node must make decisions that all others follow, such as who accepts writes or runs a scheduled job.
Avoid when | The work can be split safely among all nodes, or a single managed instance with a restart is enough. Do not write your own election code.
```

Raft's election in the steps above is the standard example. Applications usually do not run it themselves. They ask a store such as etcd for a lock or a lease and treat the holder as leader, adding a fencing token (next section) so a paused old leader cannot do harm.

## Where it is used
Etcd stores Kubernetes cluster state and says it uses Raft within one replication group. Consul uses Raft among its servers. ZooKeeper offers locks and elections, built on its own atomic broadcast protocol with majority quorums. All are small, strongly consistent stores for configuration, membership and locks, not for big data. Etcd's own docs say it lacks sharding.

## What goes wrong: losing the majority
A team runs 3 servers in one rack. A switch fails and 2 are cut off from the third. The pair keeps a majority and works. The lone server cannot commit, so writes to it hang. If 2 servers die, the cluster stops writing entirely. Symptoms are write timeouts and logs full of election attempts with rising terms. Confirm by checking each node's term and leader, and count reachable servers against the majority.

## When consensus is the wrong tool
Do not write your own. Raft's paper is readable, yet bugs hide in snapshots, membership changes and disk handling. Use etcd, Consul or ZooKeeper, or a database that has it built in. Also skip it for bulk data. Every write needs a majority round trip, so throughput is limited by one leader. For large data, shard and run a small consensus group per shard, or use [replication](/sd/docs/data/replication) with a failover tool.

## Common mistake
Choosing 4 servers for "more safety". It tolerates the same single failure as 3 and needs a bigger majority.

```resources
paper | In Search of an Understandable Consensus Algorithm | https://raft.github.io/raft.pdf | Diego Ongaro and John Ousterhout | The Raft paper, with terms, elections, log replication and the commit rules used here.
article | Raft consensus algorithm | https://raft.github.io/ | Raft authors | The home page, with RaftScope, an in-browser view of five servers and their logs, plus talks and implementations.
article | How to do distributed locking | https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html | Martin Kleppmann | Walks through the paused-client failure and fencing tokens.
docs | Consul: Consensus protocol | https://developer.hashicorp.com/consul/docs/architecture/consensus | HashiCorp | States the quorum formula and a table of cluster sizes against failure tolerance.
docs | etcd: Why etcd | https://etcd.io/docs/v3.5/learning/why/ | etcd authors | Says etcd keeps all data in one replication group without sharding, for systems that would rather lose availability than allow split brain.
```

```quiz
A Raft cluster has 7 servers. How many can fail while it still commits writes? | Four, since four is a majority of seven ; Two, since five is a majority of seven ; Three, since four servers remain | 2 | A majority of 7 is 4, so 3 failures leave exactly 4.
Why does S4 lose the election in the worked example? | Its log lacked entry 8 ; Its term number was lower than S2's own term ; It had already voted for another server in that term | 0 | Servers refuse candidates with less up-to-date logs, which protects committed entries.
What does a fencing token let a storage service do? | Extend a lock lease without asking the service again ; Reject writes from a client that holds an old lock ; Pick the next leader without running a vote | 1 | Higher tokens win, so a paused client's old token is refused.
```

```interview
Explain why agreement is hard and what real algorithms promise. | A network can delay or lose messages, and a silent machine might be dead or only slow, so you cannot tell which. FLP covers a fully asynchronous system, where even with no lost messages no deterministic algorithm can guarantee agreement when one machine may crash. Real algorithms such as Raft never break safety, so two machines never decide different values. They guarantee progress only when the network behaves well enough for a while.
When would you use etcd for an election instead of writing your own, and what does it cost? | I would never write my own election code, since bugs hide in snapshots, membership changes and disk handling. I would ask etcd, Consul or ZooKeeper for a lock or a lease, treat the holder as leader, and add a fencing token so a paused old leader cannot do harm. The cost is a majority round trip for every write, so throughput is limited by one leader. For bulk data I would shard and run a small consensus group per shard, or use replication with a failover tool.
A cluster of 3 servers in one rack lost a switch, and writes to one node hang. What do you check? | I would check each node's term and leader, and count the reachable servers against the majority. If 2 of the 3 are cut off, the pair keeps a majority and works, while the lone server cannot commit and writes to it hang, and the logs fill with election attempts with rising terms. If 2 servers die, the cluster stops writing entirely, which is the majority rule at work.
```

```story
A team guards a nightly payout job with a lock. One run pauses for 40 seconds during a garbage collection, the lock lapses and a second run starts. The first wakes up, still believing it owns the lock, and both pay the same invoices. A fencing token on the payout table would have rejected the stale run.
```

# clocks-and-ordering | Clocks and Ordering | 3 | 12
Machines cannot agree on what time it is, so wall clock timestamps are a weak way to say which event came first. Logical clocks order events by cause and effect instead, and a few systems buy better physical clocks.

## Two kinds of clock
A wall clock tells the date and time. Computers set it from NTP, a protocol that adjusts it using servers over the network. Two machines never agree exactly. Their clocks drift (run slightly fast or slow) and differ by some skew (the offset between them). NTP may also move a clock backward to correct it: the classic ntpd steps the clock when the error is over 128 ms, and other clients have their own thresholds. Aphyr's course notes list hardware clocks that ran fast, hypervisors that lied about time and a leap second that made time go backward.

A monotonic clock only moves forward and counts elapsed time from some arbitrary start. Use it to measure durations and timeouts. It is useless across machines, since each has its own starting point. It has quirks too. On Linux, CLOCK_MONOTONIC stops counting while the machine is suspended (CLOCK_BOOTTIME keeps counting), and some platforms have had bugs where monotonic time went backward.

| | Wall clock | Monotonic clock |
| --- | --- | --- |
| Answers | What date and time is it | How much time has passed since some start |
| Set by | NTP, which may step it backward | Counts forward only |
| Comparable across machines | Roughly, within the skew | No, each machine has its own start |
| Use it for | Timestamps a person reads | Durations and timeouts |

A real case: Cloudflare's DNS software measured how fast its upstream resolvers answered by subtracting two wall clock reads. At midnight UTC on 1 January 2017 a leap second made the clock step back, so some timings came out negative. A negative value reached Go's rand.Int63n function, which panics on a negative argument. At peak, about 0.2 percent of DNS queries to Cloudflare were affected, and the fix was out everywhere by 06:45 UTC.

## Last write wins loses data
Last write wins (LWW) resolves conflicting writes by keeping the one with the larger timestamp. With skewed clocks, "last" is wrong.

## A worked example: skewed timestamps
Server A's clock runs 5 seconds fast. Server B's is correct. Invented numbers.

1. At true time 12:00:00, Alice saves the title "Draft" on server A. A stamps it 12:00:05.
2. At true time 12:00:03, Bob reads it and saves "Final" on server B. B stamps it 12:00:03.
3. Both servers exchange writes. LWW compares 12:00:05 and 12:00:03 and keeps "Draft".
4. Bob's later edit is dropped. No error, no log line.

```mermaid A fast clock gives Alice's older write the larger stamp, so last write wins keeps it
sequenceDiagram
  participant A as Server A, 5 s fast
  participant B as Server B
  Note over A: True 12:00:00
  A->>B: title Draft, stamp 12:00:05
  Note over B: True 12:00:03
  B->>A: title Final, stamp 12:00:03
  Note over A,B: LWW compares stamps and keeps Draft
```

The fix is not a better clock alone. Logical clocks order Bob's edit after Alice's, because he read her version first, and keep both writes only when two edits never saw each other. Another option is a store where one node orders writes.

## Lamport clocks
Leslie Lamport's 1978 paper "Time, Clocks, and the Ordering of Events in a Distributed System" starts from the "happened before" relation: event a happened before b if they are on one process with a first, or a is a send and b is its receive, or through a chain of these. Events with no chain are concurrent. So some pairs of events can be ranked and some cannot. That is what a partial order means. A total order ranks every pair. Lamport's clock gives each event a number so that if a happened before b then the number for a is smaller. His rules: increment the counter between any two events, put the counter on each message, and on receive set the counter at least as high as its own value and higher than the message's. The usual way to write the receive rule is max(own, message) + 1.

Worked example, all counters start at 0.

1. P1 does event a. Counter 1.
2. P1 sends message m (event b). Counter 2, message carries 2.
3. P2 does local event c. Counter 1.
4. P2 receives m (event d). It sets max(1, 2) + 1 = 3.
5. P2 sends m2 (event e). Counter 4.
6. P3 receives m2 (event f). It had 0, so it sets max(0, 4) + 1 = 5.

```mermaid Lamport stamps: each receive jumps to max of own and message, plus one
sequenceDiagram
  participant P1
  participant P2
  participant P3
  Note over P1: a = 1
  P1->>P2: m stamped 2
  Note over P2: c = 1, then receive m = 3
  P2->>P3: m2 stamped 4
  Note over P3: receive m2 = 5
```

Now a happened before f, and 1 is less than 5. But look at c and b. c has 1 and b has 2, yet no message links them, so they are concurrent. The smaller number does not mean c came first or caused b, and in general a smaller number does not prove one event caused another. Ties break with a process id, giving a total order that all agree on, though it may not be intuitive.

## Vector clocks, briefly
A vector clock keeps one counter per process. Now suppose Alice and Bob both edit without having seen each other's version. Alice's replica writes with [1,0], Bob's with [0,1]. Neither is less than or equal to the other in every slot, so they are concurrent, and the store keeps both for the application to merge. If one vector is at least the other everywhere, that write is the newer. If Bob had read Alice's version first, his write would be [1,1], which is at least [1,0] in every slot, so his is the newer and the store keeps only it. The cost is space that grows with the number of processes.

Comparing two vector clocks slot by slot:

| Clock 1 | Clock 2 | Result |
| --- | --- | --- |
| [1,0] | [0,1] | Concurrent, since each is larger in one slot, so keep both |
| [1,0] | [2,0] | Clock 1 is older, so keep clock 2 |
| [2,1] | [1,1] | Clock 2 is older, so keep clock 1 |

## Hybrid clocks and TrueTime
Hybrid logical clocks (Kulkarni and colleagues, 2014) pair a physical time with a small counter. The time part is the largest wall clock reading the node has seen, from itself or from messages. The counter breaks ties. If event e happened before f, e gets the smaller stamp, as with Lamport clocks, and the stamp stays close to the real clock, within the sync error. The paper notes it fits in a 64-bit NTP timestamp.

Google Spanner takes the hardware route. Its TrueTime API returns an interval that is guaranteed to contain the true time, built from GPS and atomic clocks in each data center. The paper reports an error bound that rises from about 1 to 7 ms between clock syncs, so about 4 ms most of the time. Before anyone can see a transaction's data, Spanner waits until its commit timestamp is surely in the past. This is commit wait. The paper puts the expected wait at no less than twice the error bound, about 8 ms at 4 ms, and it usually overlaps with the replication messages. Spanner pays that latency to keep timestamp order matching real time.

## What goes wrong: a timeout that never fires
A service computes a deadline from the wall clock. An NTP step moves the clock back 60 seconds, so a lock expires a minute late and a retry loop sleeps a minute longer than planned. A step back of an hour would stall it for an hour. The symptom is a job stuck for an odd amount of time that matches a clock correction. Confirm by comparing the system log of clock adjustments to the incident time. Use monotonic clocks for timeouts.

## When logical clocks are the wrong tool
For one node or for logs a human reads, wall clock time is fine. If a single leader orders all writes, as in [consensus](/sd/docs/distributed/consensus), a counter from that leader is simpler than vector clocks. And if you need real-time order across data centers, only bounded-error clocks like TrueTime or a coordinator give it.

## Common mistake
Using timestamps from different machines to decide which write is newer.

```resources
paper | Time, Clocks, and the Ordering of Events in a Distributed System | https://lamport.azurewebsites.net/pubs/time-clocks.pdf | Leslie Lamport | The 1978 paper that defines happened-before and the logical clock rules used here.
paper | Spanner: Google's Globally-Distributed Database | https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf | Google | Describes the TrueTime interval API, its GPS and atomic clock sources, and commit wait.
article | How and why the leap second affected Cloudflare DNS | https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/ | Cloudflare | A real outage caused by treating a wall clock as if it never moves backward.
repo | Distributed systems class notes | https://github.com/aphyr/distsys-class | Kyle Kingsbury | Lists many ways wall clocks fail and covers Lamport and vector clocks in short form.
paper | Logical Physical Clocks and Consistent Snapshots in Globally Distributed Databases | https://cse.buffalo.edu/tech-reports/2014-04.pdf | Sandeep Kulkarni, Murat Demirbas and others | The 2014 paper that defines hybrid logical clocks and proves they keep causal order while staying close to physical time.
```

```quiz
P2 has counter 6 and receives a message stamped 9. What is its counter after the receive? | 7, its own counter plus one ; 10, larger value plus one ; 9, the number copied from the message | 1 | The rule is max(own, message) + 1, so max(6, 9) + 1 = 10.
Server A's clock is 2 s slow. Alice writes on A at true 12:00:00, so A stamps 11:59:58. Bob writes on correct server B at true 11:59:59 with stamp 11:59:59. LWW keeps which? | Alice's, since she wrote later in real time ; Both, since the two stamps are one second apart ; Bob's, since his stamp is the larger one | 2 | LWW compares stamps only, and Alice's slow clock gave her later write the smaller stamp.
Lamport counter for event x is smaller than for event y. What can you conclude? | y cannot have happened before x ; x happened before y, with certainty ; x and y are concurrent for sure | 0 | A happened-before chain forces a smaller number, so a smaller number rules out y happening before x.
```

```interview
Explain the difference between a wall clock and a monotonic clock. | A wall clock tells the date and time and is set from NTP, and two machines never agree exactly because clocks drift and differ by some skew. NTP may also move a wall clock backward to correct it, and ntpd does that when the error is over 128 ms. A monotonic clock only moves forward from an arbitrary start, so I use it to measure durations and timeouts. It is useless across machines, since each has its own starting point.
When does last write wins throw away an edit, and what do you use instead? | Last write wins keeps the write with the larger timestamp, so with skewed clocks the word last is wrong. In the example, server A ran 5 seconds fast, so Alice's older Draft got 12:00:05 while Bob's later Final got 12:00:03, and LWW kept Draft with no error and no log line. A better clock alone does not fix it. Logical clocks order Bob's edit after Alice's because he read her version first, and a store where one node orders writes is the other option.
A job got stuck for 60 seconds longer than planned. What do you check? | I would compare the system log of clock adjustments with the incident time. If the code computes a deadline from the wall clock and NTP steps the clock back, a lock expires a minute late and a retry loop sleeps a minute longer than planned, and a step back of an hour would stall it for an hour. In the Cloudflare case a leap second made the clock step back, so some timings came out negative. I would use monotonic clocks for timeouts.
```

```story
Two teammates edit the same record. One laptop's clock is a few seconds ahead, so its older edit carries the newer timestamp, and the merge keeps it. The better edit disappears and nobody sees an error. The only trace is a teammate asking why their change vanished.
```

# distributed-transactions | Distributed Transactions: Two-Phase Commit vs Sagas | 3 | 14
A transaction that spans two databases or services cannot rely on one database's commit. Two-phase commit makes all participants commit or none do, at the cost of locks and a stuck state if the coordinator dies. A saga gives up that guarantee and uses undo steps instead. Many service architectures choose sagas.

## Two-phase commit
In two-phase commit (2PC) one process, the coordinator, runs the commit across several participants. Each participant is a database or resource manager that can hold a transaction open.

1. Prepare. The coordinator asks every participant, "can you commit?" Each one makes its work durable, keeps its locks, and answers yes or no.
2. Commit. If every answer is yes, the coordinator tells all to commit. If any answer is no, it tells all to roll back.

A yes is a promise. PostgreSQL's `PREPARE TRANSACTION` stores the transaction's state on disk, so it can still commit after a crash. The manual notes the transaction keeps holding its locks, and it warns that leaving prepared transactions for long is unwise. It also says the feature is meant for an external transaction manager, and that without one it is best disabled.

```mermaid If the coordinator dies after the yes votes, both participants wait while holding locks
sequenceDiagram
  participant C as Coordinator
  participant A as Inventory DB
  participant B as Payment DB
  C->>A: Prepare
  C->>B: Prepare
  A-->>C: Yes
  B-->>C: Yes
  Note over C: Coordinator crashes
  Note over A,B: In doubt, locks held, cannot commit or abort alone
```

## Why 2PC blocks
Suppose the coordinator crashes after both participants voted yes and before it sent the decision. A participant is now in doubt: it cannot commit alone, because the other might have voted no. It cannot abort alone, because the coordinator may have decided commit and told someone else. It waits, with its locks, until the coordinator returns, unless another participant knows the decision. Rows stay locked and other transactions queue behind them.

## When 2PC is acceptable
- All participants come from one vendor stack or speak XA, the standard interface that lets a transaction manager run two-phase commit across databases and queues from different vendors.
- Transactions are short and the participants are in one network or datacenter.
- Spanner is a published example of keeping 2PC available. It stores data in Paxos groups: small sets of replicas that agree on every write using Paxos, a consensus protocol related to Raft (see the consensus lesson). A transaction touching more than one group runs two-phase commit between the group leaders, and each transaction manager's state is stored in its group, so it is replicated. The paper says running two-phase commit over Paxos mitigates the availability problems. That works because each participant is a replicated group, not a single machine.

Most teams cannot copy that. Their participants are one database per service plus a message broker, and many brokers, Kafka among them, are not part of a two-phase commit.

## Sagas
A saga, from a 1987 paper by Garcia-Molina and Salem, splits a long transaction into a sequence of local transactions (each an ordinary commit inside one service's own database). Each commits and releases its locks. If a later step fails, compensating transactions undo the earlier ones. The [sagas lesson](/sd/docs/cloud-messaging/compensating-transactions) covers orchestration, choreography, compensations and isolation in depth. The points that matter here:

- A saga has no isolation. Other transactions can see intermediate states, so mark an order as pending until the saga ends.
- Each saga keeps a state record of the step it reached, and a timeout on its age. A saga that sits too long runs its compensations.
- Each step and its compensation must be idempotent, because messages are redelivered.

The transactional outbox keeps a step and its next event together. The service writes the event to a table in the same local transaction as the change, and a relay reads the table and publishes it, so no 2PC is needed. The relay can publish twice, so consumers must be idempotent. See [delivery guarantees](/sd/docs/async/delivery-guarantees).

## A worked example: an order fails at step 3
An order buys 2 units for 50.00 (assume). The saga runs three local transactions in order.

1. Inventory: reserve 2 units. Commits.
2. Payment: charge 50.00. Commits.
3. Shipping: book a carrier. Fails, no carrier is available.

Step 3 never committed, so it has nothing to undo. The orchestrator runs the compensations for the completed steps in reverse order.

1. Payment: refund 50.00.
2. Inventory: release 2 units.

```mermaid The failed shipping step triggers compensations for the completed steps, last first
flowchart LR
  A[Reserve stock] --> B[Charge payment] --> C[Book shipping]
  C -->|fails| D[Refund payment]
  D --> E[Release stock]
  class C bad
  class D warn
  class E warn
```

Between the charge and the refund, the customer's card shows a charge and the stock count is lower. That window is the missing isolation. A refund is also a new transaction, not an erase: the bank statement shows both lines.

## Choosing
| Situation | Pick |
| --- | --- |
| Two tables in one database | A local transaction |
| Several databases from one vendor, short transactions, an XA transaction manager | 2PC is acceptable |
| Services each own a database, steps may take seconds or hours | A saga |
| A step has no safe undo, like an email sent | Reorder the steps so it runs last, or ask a person |
| Money moves and you need a final consistent state | A saga with compensations plus reconciliation |

## What goes wrong: a prepared transaction left behind
A coordinator process is killed during a deploy, and a prepared transaction stays on a database. The PostgreSQL manual says prepared transactions keep their locks and block cleanup of old row versions (PostgreSQL's VACUUM). Left long enough, the database can shut itself down to avoid running out of transaction ids. The symptom is rows that stay locked and a growing list in the `pg_prepared_xacts` view. Confirm by checking that view for old entries. Resolve each by hand with `COMMIT PREPARED` or `ROLLBACK PREPARED`, after finding out what the coordinator decided.

## When a saga is the wrong tool
When a business rule needs two records to be consistent at every instant, such as a unique constraint across services, a saga cannot enforce it. Move both records into one database, or merge the services. For a two-step process on one database, a saga adds more code than it saves.

## Common mistake
Writing compensations that only work once. A refund that runs twice refunds twice. Give each compensation an idempotency key and make it safe to retry.

```resources
paper | Sagas | https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf | Hector Garcia-Molina, Kenneth Salem | The 1987 paper: a long transaction as a sequence of transactions, with compensating transactions for a partial run.
paper | Spanner: Google's Globally Distributed Database | https://www.usenix.org/system/files/conference/osdi12/osdi12-final-16.pdf | Corbett et al. | Two-phase commit between Paxos group leaders, with the transaction manager's state replicated.
docs | PostgreSQL: PREPARE TRANSACTION | https://www.postgresql.org/docs/current/sql-prepare-transaction.html | PostgreSQL Global Development Group | Prepared transactions are durable, keep locks, and are meant for an external transaction manager.
article | Pattern: Saga | https://microservices.io/patterns/data/saga.html | Chris Richardson | Orchestration, choreography, compensations and the lack of isolation.
article | Pattern: Transactional outbox | https://microservices.io/patterns/data/transactional-outbox.html | Chris Richardson | Store the message in the same transaction, relay it, and make consumers idempotent.
```

```quiz
A coordinator crashes after all participants voted yes in 2PC. What happens to the participants? | They commit after a timeout, since all voted yes ; They stay in doubt and keep their locks ; They abort and release their locks to stay available | 1 | A participant cannot know the decision, so it keeps its promise and its locks until it hears from the coordinator.
In the order saga, shipping fails at step 3. What runs? | Refund the payment, then release the inventory ; Release the inventory, then refund the payment ; Cancel the order record and leave the payment alone | 0 | Compensations run in reverse order for completed steps only. Shipping never committed.
Why must saga steps and compensations be idempotent? | Messages and retries can deliver them more than once ; A step that fails halfway must restart from the first line ; The orchestrator skips a step that ran before | 0 | Relays and brokers can redeliver, so a repeated step must have the same effect as one run.
```

```story
A checkout service reserves stock, charges the card, then books shipping. Last week the shipping call timed out after the card was charged, and nobody noticed for two days. The team makes it a saga: the order stays pending, a failed booking triggers a refund and a stock release, and a timeout alarm catches stuck orders. Customers see pending for a few seconds. A charge for an order that fails is refunded within the saga's timeout instead of sitting there for two days.
```

```interview
What is two-phase commit and what is its main weakness? | In the first phase the coordinator asks each participant to prepare and vote, and each one stores its work and keeps its locks. In the second phase it tells everyone to commit if all voted yes, or roll back otherwise. The weakness is blocking. If the coordinator dies after the votes, participants cannot decide alone, so they wait while holding locks.
Why do microservices usually use sagas instead of 2PC? | Each service owns its own database, and many brokers, Kafka among them, are not part of a two-phase commit. A saga makes each step a local transaction that commits and releases its locks, with a compensating transaction to undo it if a later step fails. The trade-off is no isolation, so other readers can see intermediate states, and the compensations have to be written and made idempotent.
An order saga is stuck, with the payment taken and shipping not booked. What do you check? | First I would look at the saga's state record and its age, since each saga keeps one and has a timeout. Then I would check whether the shipping call failed or the event was lost, using the outbox table. If it is stuck, the timeout path should run the compensation, which here is the refund. Retries must be idempotent so the refund runs once in effect.
```
