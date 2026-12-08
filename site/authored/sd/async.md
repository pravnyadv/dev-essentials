# message-queues | Message Queues and Task Queues | 2 | 10
A message queue holds work between the part of a system that creates it and the part that does it. The user gets a fast reply, and the slow work happens in the background at a pace the workers can sustain.

## The idea
Some work is too slow to do while a user waits: resizing a photo, sending an email, building a report. Instead of doing it inside the web request, the web server writes a small description of the job to a queue and replies right away, "we got it". Separate programs called workers take jobs off the queue and do them.

The program that adds messages is the producer. The program that takes them is the consumer. They never talk to each other directly. They only know the queue. The Primer's example is posting a tweet: it appears on your own timeline at once, while delivery to all your followers can take longer in the background. This is the asynchronism section of the [System Design Primer](https://github.com/donnemartin/system-design-primer#asynchronism), and it is one of the cheapest ways to make a slow system feel fast.

A message queue receives, holds and delivers messages. A task queue is the same idea with job features on top: each message names a function to run with its arguments, and the system can schedule jobs, retry them and return results. Celery for Python is a well-known task queue. It still needs a message broker underneath to hold the messages.

## What happens to one message
```mermaid One message: stored, hidden while worked on, deleted on ack
sequenceDiagram
  participant P as Producer
  participant B as Broker
  participant C as Consumer
  P->>B: send message
  C->>B: ask for work
  B-->>C: message, hidden from others
  Note over C: does the job
  C->>B: ack
  Note over B: message deleted
```

1. The producer sends the message. The broker (the server that runs the queue) stores it.
2. A consumer asks for work and receives the message. It stays in the queue but is hidden from other consumers.
3. The consumer does the job.
4. The consumer sends an acknowledgement, or ack, which tells the broker the job is done. The broker deletes the message.

Step 2 matters. If the consumer crashes before step 4, no ack ever arrives, so the message must not be lost. In Amazon SQS the ack is a delete call: the consumer deletes the message when the job is done, and the hiding time is called the visibility timeout. It defaults to 30 seconds. If the message is not deleted before it runs out, the message becomes visible again and another consumer gets it. RabbitMQ gets the same effect differently: it requeues a message when the consumer's connection closes without an ack. Either way, the queue prefers to deliver a job twice over losing it. That choice has consequences, covered in [delivery guarantees](/sd/docs/async/delivery-guarantees).

Many consumers can read one queue at once, which is how you add capacity. The [Competing Consumers and Queue-Based Load Leveling](/sd/docs/cloud-messaging/competing-consumers) lesson shows how workers share a queue, and how a queue evens out bursts in front of a slow service.

## Which broker
Redis can act as a simple broker, but the Primer warns that messages can be lost. RabbitMQ is popular and speaks the AMQP protocol, but you run the nodes yourself. Amazon SQS is hosted, so you run nothing, and it delivers at least once, so duplicates can happen. For a first project, use whatever your platform already has. A full design that leans on queues is in [scale to millions](/sd/docs/practice/scale-to-millions).

## A worked example: a burst of uploads
All numbers here are invented. Photos arrive at a steady 300 per minute. Each takes a worker 3 seconds to process, so one worker finishes 20 per minute. With 20 workers the capacity is 20 x 20 = 400 per minute, a comfortable margin.

Then a marketing email lands and uploads jump to 5,000 per minute for 2 minutes. Capacity stays at 400, so the backlog grows by 5,000 - 400 = 4,600 per minute. After 2 minutes the queue holds 9,200 photos.

Arrivals fall back to 300 per minute. The queue now drains at 400 - 300 = 100 per minute. Emptying 9,200 photos takes 9,200 / 100 = 92 minutes. The last uploader waits over an hour and a half.

Now add workers. With 60 workers capacity is 1,200 per minute, the net drain is 900 per minute, and the backlog clears in about 10 minutes. Without a queue, a web tier that could only process 400 per minute would have rejected or timed out about 4,600 uploads every minute of the burst. The queue turned a failure into a delay, and extra workers shorten the delay without touching the web servers.

```mermaid Photos still waiting after the burst ends: 60 workers clear the backlog in about 10 minutes, 20 workers need 92 (invented numbers from the example)
xychart-beta
  x-axis [Burst ends, 30 min later, 60 min later, 90 min later]
  y-axis "photos in the queue" 0 --> 10000
  bar "20 workers" [9200, 6200, 3200, 200]
  bar "60 workers" [9200, 0, 0, 0]
```

## What goes wrong: the job that runs twice
A report job takes 90 seconds, but the visibility timeout is 30 seconds. At second 30 the message reappears and a second worker starts the same report. At second 60 a third does. The symptom is customers receiving three copies of an email, or load that triples at random. Confirm it by comparing job durations with the timeout, and by looking for the same message id appearing in several workers' logs. The fix is a timeout longer than the slowest normal job, or a heartbeat that extends the timeout while the worker is still busy. SQS supports this with ChangeMessageVisibility. Make the job safe to repeat as well.

## When a queue is the wrong tool
If the user needs the result right now, such as a login check or a price quote, a queue only adds delay and moving parts. The Primer notes that cheap calculations and real-time flows are often better done synchronously. A queue also does not fix a database that is too slow. It moves the waiting somewhere you cannot see it, until the backlog grows.

## Common mistake
Assuming a queue makes work happen exactly once. It makes work survive crashes, and it does that by allowing repeats.

```resources
article | System Design Primer: Asynchronism | https://github.com/donnemartin/system-design-primer#asynchronism | Donne Martin | The short treatment of message queues, task queues and back pressure this lesson builds on.
docs | Amazon SQS visibility timeout | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html | AWS | Explains the 30 second default, redelivery after expiry, heartbeats and dead-letter queues.
docs | RabbitMQ consumer acknowledgements and publisher confirms | https://www.rabbitmq.com/docs/confirms | RabbitMQ | Shows how acks tell the broker a delivery was processed, and how unacked messages are requeued.
article | Avoiding insurmountable queue backlogs | https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs | AWS Builder Center, formerly the Amazon Builders Library | Describes how a backlog builds up and why recovering from it takes extra capacity for as long as the outage lasted.
```

```quiz
What does a worker do after finishing a job so the broker can delete the message? | Sends an acknowledgement ; Restarts the visibility timeout ; Publishes a new message | 0 | The ack tells the broker the delivery was processed, so it can remove the message.
Capacity is 400 jobs per minute and 300 arrive per minute after a burst leaves 9,200 queued. About how long to drain? | About 23 minutes ; About 92 minutes ; About 31 minutes | 1 | The queue drains at 400 minus 300, which is 100 per minute, and 9,200 divided by 100 is 92.
A job takes 90 seconds, the visibility timeout is 30, and three workers' logs show the same message id. Most likely cause? | The producer sent the message three times ; The broker lost the ack and deleted it ; The timeout is shorter than the job | 2 | The message became visible again at 30 seconds and again at 60, so other workers started the same job.
```

```interview
How does a message queue let a web app reply before the slow work is done? | I would take the slow work out of the request. The web server writes a small description of the job to the queue and replies right away, and separate workers take jobs off the queue and do them. The producer and the consumer never talk directly, they only know the queue. If a worker crashes before it acks, the message is not lost, it becomes visible again and another consumer gets it.
When would you use a queue instead of doing the work synchronously, and what does it cost? | I would use a queue for work that is too slow to hold a user, like resizing a photo, sending an email or building a report. If the user needs the result right now, such as a login check or a price quote, a queue only adds delay and moving parts. The cost is that the queue hides the waiting, so a queue does not fix a database that is too slow. In the lesson's example, a two minute burst left 9,200 photos and the last uploader waited over an hour and a half.
Uploads time out during a traffic spike and users retrying makes it worse. What do you check? | I would check whether the slow work runs inside the upload request. When traffic arrives about twelve times faster than the workers can process (5,000 per minute against 400), every upload waits behind the resizing and requests time out, and the retries add more load. With 20 workers and 3 seconds per photo the capacity was 400 per minute, while a burst brought 5,000 per minute. A queue would have let the app reply at once and drain the pile at the workers' pace, which turned a failure into a delay.
```

```story
A photo app runs thumbnail creation inside the upload request. On a quiet day it is fine. When a newsletter sends ten times the usual traffic, every upload waits behind the resizing, requests time out and users retry, which makes it worse. A queue would have let the app reply instantly and clear the pile at its own speed.
```

```adapted
The System Design Primer | https://github.com/donnemartin/system-design-primer | CC BY 4.0
```

# event-streams | Pub/Sub and Event Streams | 2 | 12
A queue gives each job to one worker and then forgets it. Pub/sub and event streams let many independent readers each see every event, and a log like Kafka also keeps the events so they can be read again.

## Queue versus pub/sub
In a work queue, each message goes to exactly one consumer. Ten workers share the load, and once a message is acked it is gone. That is right for jobs.

```card Publisher-Subscriber
Problem | One service must tell many others about an event, but it should not know who they are or wait for them.
Solution | The publisher sends the event to a topic. A messaging layer gives every subscriber its own copy, and subscribers come and go without changing the publisher.
Use when | Several independent consumers need the same events, or you want to add new consumers later without touching the sender.
Avoid when | A single consumer needs each job done exactly once, which is a work queue, or the sender needs an immediate reply.
```

Pub/sub (publish and subscribe) is different. A publisher sends an event to a topic, and every subscriber gets its own copy. When an order is placed, the email service, the analytics service and the warehouse service might each need to hear about it. The order service publishes one "order placed" event and does not know or care who listens. This is called fan-out. New subscribers can be added without changing the publisher.

```mermaid Pub/sub: one event, a private copy for every subscriber
flowchart LR
  O[Order service] -->|order placed| T[Topic]
  T --> E[Email service]
  T --> A[Analytics service]
  T --> W[Warehouse service]
```

## The log
Apache Kafka takes a third approach, based on a very simple idea. Jay Kreps, who helped build Kafka at LinkedIn, describes a log as an append-only, totally ordered sequence of records. New records go at the end, and each gets a sequence number. Readers start at some position and move forward.

LinkedIn ran into the limits of its monolithic, centralized database and built Kafka as one central, multi-subscriber event log, so a new data system is wired to that single pipeline instead of to every consumer. That 2013 post reports over 60 billion unique message writes a day across several hundred event types.

```mermaid A log keeps events; each reader tracks its own offset
flowchart LR
  subgraph Log
    direction LR
    R0[0] --> R1[1] --> R2[2] --> R3[3] --> R4[4]
  end
  A[Email reader: offset 4] -.-> R4
  B[Analytics reader: offset 2] -.-> R2
```

A reader's position is its offset, the number of the next record it will read. The reader, not the log, remembers where it is. That one design choice explains most of Kafka. Reading does not remove anything, so many readers can read the same data at different speeds. The Kafka documentation says events are not deleted after consumption. They are kept for a time you set, called retention.

The three delivery models compared.

| | Work queue | Pub/sub topic | Log such as Kafka |
| --- | --- | --- | --- |
| Who gets a message | One consumer | Every subscriber, each with its own copy | Every consumer group, each tracking its own offset |
| After it is read | Deleted on ack | Each subscriber works on its own copy | Kept until retention ends |
| Replay | No | Not part of the idea | Yes, reset the offset |
| Best for | Jobs shared by workers | Telling several services about one event | Several readers, order per key, replay |

## Partitions, offsets and consumer groups
One log on one machine cannot grow forever. Kafka splits a topic into partitions, each its own log, spread over different servers. A producer picks a partition for each event, usually by hashing a key such as the customer id. Events with the same key land in the same partition, and Kafka guarantees a reader sees one partition's events in the order they were written. There is no ordering guarantee between partitions. Kreps notes that there is no global ordering between partitions.

A consumer group is a set of consumers that share a topic. Each partition is read by one consumer in the group, so more consumers means more parallelism, up to the number of partitions. A second group, say analytics, reads the same topic independently with its own offsets. So a consumer group acts like a work queue inside, and separate groups act like pub/sub.

Replay follows from all this. If a bug corrupts a downstream table, fix the code, reset the group's offset to an earlier point, and read the events again. A queue that deletes on ack cannot do that.

The [Event Sourcing and CQRS](/sd/docs/cloud-messaging/event-sourcing-and-cqrs) lesson goes further: it stores the log of events as the main record of what happened, and builds read models from it.

## A worked example: sizing partitions
Invented numbers. A topic receives 6,000 events per second. One consumer handles 1,000 per second. You need at least 6 consumers, so you need at least 6 partitions, because a partition feeds only one consumer in a group. You choose 12 for headroom. Events are keyed by customer id, so every event of customer 42 goes to one partition and is processed in order.

Then 12 consumers can run, double the minimum. Now the analytics group, with slower consumers at 500 per second each, needs 12 consumers too, and it can use the same 12 partitions. Adding a 13th consumer to either group would sit idle, since only 12 partitions exist. Retention is 7 days at 6,000 events per second of 1 KB each, which is 6,000 x 86,400 x 7 x 1 KB, about 3.6 TB before replication. Retention costs real disk, so choose it on purpose.

## What goes wrong: one hot key
```mermaid A hot key sends 40 percent of events to one partition
flowchart LR
  P[Producer] -->|key: big customer| P0[Partition 0, lag growing]
  P -->|other keys| P1[Partition 1]
  P -->|other keys| P2[Partition 2]
  P0 --> C0[Consumer 0]
  P1 --> C1[Consumer 1]
  P2 --> C2[Consumer 2]
  class P0 bad
  classDef bad fill:#fdd,stroke:#c33
```

Suppose one customer produces 40 percent of all events. Their key hashes to a single partition, so one consumer gets 40 percent of the traffic while the others idle. The symptom is one partition with growing consumer lag (how far the consumer's offset is behind the end of the log) while the rest sit near zero. Confirm it by listing lag per partition. Fixes include adding a random suffix to the key for that customer, which gives up ordering for them, or splitting the topic.

```mermaid One key with 40 percent of 6,000 events per second overloads its partition while the other eleven sit well below one consumer's limit (12 partitions, invented numbers)
xychart-beta
  x-axis [P0, P1, P2, P3, P4, P5, P6, P7, P8, P9, P10, P11]
  y-axis "events per second" 0 --> 2500
  bar "Events" [2400, 327, 327, 327, 327, 327, 327, 327, 327, 327, 327, 327]
  line "One consumer can handle" [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000]
```

## When a log is the wrong tool
For plain background jobs with retries and per-job delays, a task queue is simpler to run. A log forces you to think about partitions, offsets and rebalancing (the pause while Kafka reassigns partitions among consumers when one joins or leaves a group). Kafka also adds an extra system for a small team to operate. If you have one producer, one consumer and modest volume, a managed queue is likely enough. Choose a log when several consumers need the same events, when order per key matters, or when replay is valuable.

## Common mistake
Expecting ordering across a whole topic. Order exists only inside one partition, so put events that must stay ordered under the same key.

```resources
paper | The Log: What every software engineer should know about real-time data's unifying abstraction | https://web.archive.org/web/2023/https://engineering.linkedin.com/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying | Jay Kreps | Defines the log, its ordering by position, and the lack of global order across partitions.
docs | Apache Kafka introduction | https://kafka.apache.org/intro/ | Apache Kafka | Defines events, topics, partitions, key-based ordering, retention and why events are not deleted after reading.
article | System Design 101: The ultimate Kafka 101 | https://bytebytego.com/guides/the-ultimate-kafka-101-you-cannot-miss | ByteByteGo | A short picture-led overview of Kafka messages, topics and partitions.
paper | The Log: What every software engineer should know about real-time data's unifying abstraction | https://web.archive.org/web/2023/https://engineering.linkedin.com/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying | Jay Kreps, LinkedIn | Describes building Kafka as LinkedIn's central multi-subscriber event log, its partitions and retention.
```

```quiz
Why can a Kafka topic with 12 partitions not use 13 consumers in one group? | Each partition goes to one consumer in a group ; Kafka caps every group at twelve members ; Consumers need an even partition count | 0 | A partition is read by one consumer per group, so a 13th consumer has nothing to read.
A topic gets 9,000 events per second and a consumer handles 1,500. What is the minimum partition count? | Three partitions ; Nine partitions ; Six partitions | 2 | 9,000 divided by 1,500 is 6 consumers, and each needs its own partition.
Where does Kafka guarantee the order of events? | Across the whole topic ; Within one partition ; Across all consumer groups | 1 | Order holds only inside a partition, which is why related events share a key.
```

```interview
Explain how a log like Kafka differs from a work queue. | In a work queue each message goes to one consumer and is deleted when it is acked. In a log, records are appended and each reader keeps its own offset, so reading removes nothing and many readers can read the same data at different speeds. Events stay for the retention time you set rather than being deleted after consumption. That is why a log can replay an old stretch of events and a queue cannot.
When would you choose a log over a managed queue, and what does it cost? | I would choose a log when several consumers need the same events, when order per key matters, or when replay is valuable. For plain background jobs with retries and per-job delays, a task queue is simpler to run. The cost is that a log makes you think about partitions, offsets and rebalancing, and Kafka is another system for a small team to operate. Retention costs real disk too: 7 days at 6,000 events per second of 1 KB each is about 3.6 TB before replication.
One partition has growing consumer lag while the other eleven sit near zero. What do you check? | I would list lag per partition rather than trust the topic total. If one customer produces 40 percent of all events, their key hashes to a single partition, so one consumer gets 40 percent of the traffic while the others idle. That is the hot key case, and the lag confirms it. The fixes are a random suffix on that customer's key, which gives up ordering for them, or splitting the topic.
```

```story
An online shop publishes "order placed" to a stream. Email, analytics and fraud checks each read it at their own speed. Later the analytics team finds a bug in their revenue table. They fix the code, rewind their offset to last Monday and rebuild the table, and nobody else is affected.
```

# delivery-guarantees | Delivery Guarantees and Idempotency | 3 | 12
Networks lose messages and acknowledgements, so a system must choose between losing work and repeating it. Safe systems choose to repeat, and then make repeating harmless.

## The three guarantees
At-most-once means a message is delivered zero or one times. The sender fires it and never retries. Nothing is duplicated, but a lost message stays lost. This is fine for a metrics ping and bad for a payment.

At-least-once means the sender retries until it gets an acknowledgement. Nothing is lost, but duplicates happen. Many brokers work this way by default, and the SQS documentation says SQS has an at-least-once delivery model.

Exactly-once means each message has its effect once, with no loss and no repeats. A network cannot deliver a message exactly once. The sender cannot tell "the message never arrived" from "it arrived and the ack was lost". So the phrase really means effectively-once: the message may be delivered several times, but its effect happens once. Systems get there in two ways. Inside one system the broker can help. Kafka's idempotent producer (since version 0.11) stops a resend from writing a duplicate record, and its transactions let a program that reads from Kafka and writes back to Kafka commit its output and its consumer offset together, so readers set to read only committed data see each result once. Kafka's own documentation says this does not reach outside systems: exactly-once delivery to another destination needs that system's cooperation. Across systems, the consumer is made idempotent.

The three guarantees on the same questions.

| Guarantee | Can a message be lost? | Can it repeat? | How it works | Fits |
| --- | --- | --- | --- | --- |
| At-most-once | Yes | Never | Send once, never retry | A metrics ping |
| At-least-once | Not while retries continue | Yes | Retry until acked | Most brokers by default, with safe-to-repeat work |
| Effectively-once | No | Delivered more than once, effect happens once | At-least-once plus an idempotency key | Payments |

## Where duplicates come from
```mermaid A lost ack causes a redelivery, and the effect happens twice
sequenceDiagram
  participant B as Broker
  participant C as Consumer
  participant S as Store
  B->>C: message 981
  C->>S: charge card
  Note over C: crashes before ack
  B->>C: message 981 again
  C->>S: charge card again
```

1. The consumer finishes the job but crashes or times out before the ack, so the broker redelivers.
2. The visibility timeout expires while a slow job is still running.
3. The producer sends, loses the broker's confirmation, and sends again.
4. A relay process publishes a message and crashes before recording that it did.

Stripe's engineering blog describes the same root problem for APIs: the call can succeed while the connection breaks before the server can tell the client. The client cannot know whether to retry.

## Idempotency
```card Idempotent Consumer
Problem | A message can arrive more than once, and handling it twice causes a double charge or a doubled record.
Solution | Give every message a unique id. The consumer records the id with its work in one transaction, and skips any message whose id is already recorded.
Use when | The broker delivers at least once and the work is not naturally safe to repeat.
Avoid when | The operation is naturally idempotent, such as setting a value, or an occasional duplicate does not matter.
```

An operation is idempotent if doing it many times has the same effect as doing it once. "Set the status to shipped" is idempotent. "Add 10 dollars to the balance" is not. For the second kind, attach an idempotency key: a unique id made by the producer for one logical operation. The consumer keeps a table of keys it has handled, with a unique constraint. It runs the work and records the key in the same database transaction. A repeat violates the constraint, so the work is skipped and the stored result is returned. Stripe's API works this way, with an Idempotency-Key header on mutating requests.

## The outbox pattern
A service often must update its database and also publish an event. Doing both is risky. Publish first and the database write may fail. Commit first and the service may crash before publishing. A distributed transaction across both is often unavailable or unwanted. The transactional outbox pattern, described by Chris Richardson, stores the event in an outbox table in the same transaction as the business change. A separate relay reads the table and publishes. The event is saved if and only if the transaction commits, and the relay then publishes it at least once. The relay can crash after publishing, so it may publish twice, which is why consumers must be idempotent anyway.

## A worked example: charged twice
A payment consumer reads "charge order 981 for 40 dollars" from a queue. It calls the card processor, which charges the card. Then the consumer crashes, before it acks.

1. The visibility timeout expires and the message reappears.
2. Another consumer receives it and calls the processor again.
3. The customer is charged 80 dollars.

The fix has two layers. The consumer sends the order id "981-charge" as the processor's idempotency key. The second call returns the first result and charges nothing. The consumer also keeps its own table with a unique key on message id. That stops the same message from being recorded twice in our database, but it cannot undo a charge the processor already made, so the processor's key is the layer that protects the card. These are two different keys: the processor key identifies the charge for the card processor, and the message id identifies the delivery in our own table.

```python
def handle(msg):  # pseudocode
    try:
        charge_id = processor.charge(order=msg.order, amount=msg.amount,
                                     idempotency_key=msg.order + "-charge")
        with db.transaction():
            db.insert("processed", key=msg.id)   # unique constraint
            db.insert("payments", order=msg.order, charge=charge_id)
    except UniqueViolation:
        pass                                      # duplicate, already done
    ack(msg)
```

Note the order: the charge goes out with its own key, then the local record and the message key commit together, and the ack comes last, also for a duplicate, so the broker stops redelivering it. A crash after commit but before the ack only causes a harmless repeat.

The same message 981 delivered twice, step by step.

| Step | What happens | processed table | payments table |
| --- | --- | --- | --- |
| 1 | Message 981 arrives, a transaction starts | empty | empty |
| 2 | Key 981 and the 40 dollar payment are inserted and committed | 981 | order 981, 40 dollars |
| 3 | The consumer crashes before the ack | 981 | order 981, 40 dollars |
| 4 | The broker redelivers 981, the key insert hits the unique constraint | 981 | order 981, 40 dollars |
| 5 | The consumer treats it as a duplicate and acks | 981 | order 981, 40 dollars |

## What goes wrong: the check that races
A consumer first reads "have I seen this id?" and then does the work. Two copies of the message arrive at once, both read "no", both charge. The symptom is rare double charges that show up only under load or after an outage. Confirm it by querying for duplicate order ids in the payments table. A unique constraint fixes it, because the database lets only one insert win.

## When idempotency keys are the wrong tool
Idempotency keys cost a table and a cleanup job, so skip them for naturally idempotent writes such as "set the name to X". Skip dedupe for metrics, where an occasional duplicate or loss is invisible. If a key must be kept for a long time, the dedupe table can grow large, so expire keys after your longest retry window.

## Common mistake
Trusting a broker's "exactly-once" label for the whole flow. For Kafka it covers reading, processing and writing between Kafka topics. A call to an outside system, like a card processor, still needs its own idempotency key.

```resources
article | Designing robust and predictable APIs with idempotency | https://stripe.com/blog/idempotency | Brandur Leach, Stripe | Explains ambiguous failures, idempotency keys, and retries with backoff and jitter.
article | Pattern: Transactional outbox | https://microservices.io/patterns/data/transactional-outbox.html | Chris Richardson | Defines the outbox table and relay, and says the relay may publish twice so consumers must be idempotent.
docs | Amazon SQS visibility timeout | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html | AWS | States SQS uses at-least-once delivery and cannot promise a message is never delivered twice.
article | System Design 101: Top 6 cases to apply idempotency | https://bytebytego.com/guides/top-6-cases-to-apply-idempotency | ByteByteGo | A short list of places where retries make idempotency necessary, including payments and messaging.
```

```quiz
A consumer charges a card, then crashes before acking. What happens next with at-least-once delivery? | The message is redelivered and may charge again ; The broker detects the charge and skips it ; The message is dropped because it failed | 0 | Without an ack the broker redelivers, so the charge repeats unless the work is idempotent.
Which operation is naturally idempotent? | Add 10 dollars to a balance ; Send a welcome email ; Set an order status to shipped | 2 | Setting a value gives the same result however many times you repeat it.
Why store the processed key in the same transaction as the work? | It makes the broker deliver faster ; A crash cannot leave work done without its key ; It lets the consumer skip acknowledging | 1 | If both commit together, a repeat sees the key and a crash leaves neither.
Two copies of message 981 arrive at the same moment. Both read "seen 981?", get no, and charge twice. What fixes it? | Raise the visibility timeout a lot ; Move the id check earlier in the function ; Insert the key under a unique constraint | 2 | The database lets only one insert of a unique key succeed, so the other copy fails and skips the work.
```

```interview
Explain at-least-once delivery and what effectively-once adds. | At-least-once means the sender retries until it gets an acknowledgement, so nothing is lost but duplicates happen. A network cannot deliver a message exactly once, because the sender cannot tell a message that never arrived from one whose ack was lost. Effectively-once means the message may be delivered several times but its effect happens once. I get there with at-least-once delivery plus an idempotency key on the consumer side.
When do you need an idempotency key, and what does it cost? | I need one when the broker delivers at least once and the work is not naturally safe to repeat, like adding 10 dollars to a balance or charging a card. Setting a value such as the order status to shipped is naturally idempotent, so I skip the key there. The cost is a table of keys plus a cleanup job, and if keys are kept too long the table grows large, so I expire them after the longest retry window. I skip dedupe for metrics, where an occasional duplicate is invisible.
A relay crashed after publishing and the same event reached consumers twice. What do you check? | I would check for a transactional outbox. It stores the event in an outbox table in the same transaction as the business change, and a separate relay reads the table and publishes, so the event is saved if and only if the transaction commits. The relay can still crash after publishing, so it may publish the event twice. That is exactly why consumers must be idempotent anyway.
```

```story
A subscription app retries failed charges. One night the card processor is slow, a timeout fires, and the retry goes through too. Four hundred customers are charged twice before anyone notices. A single idempotency key on each charge request would have turned every retry into a no-op.
```

# back-pressure | Back Pressure | 2 | 10
A queue that grows without limit only hides an overload until it becomes an outage. Back pressure means pushing the problem back toward the sender, so that waiting stays short and overload is visible.

## What back pressure is
If work arrives faster than workers finish it, the queue grows. The System Design Primer notes that once a queue outgrows memory, it causes cache misses and disk reads, and performance drops. Back pressure is the fix: you bound the queue, so a full queue makes the sender slow down or stop. Over HTTP the usual form is refusal: a web service returns HTTP 503 (server busy) or 429 (too many requests), and clients retry later, ideally with exponential backoff (waiting longer after each failure). Use 503 when the whole service is overloaded and 429 when one client is sending too much, and add a Retry-After header saying how long to wait.

The alternative is buffering forever. That feels kind, since nothing is rejected, but it means users wait hours for work that may no longer matter. Amazon's Builders' Library article on queue backlogs says many of its systems start rejecting work in the producer when a backlog gets unreasonable. It also says some systems, like order processing, prefer to keep accepting orders and prioritize behind the scenes. Both are valid. Decide which per workload.

```mermaid A bounded queue refuses new work at the limit, so the wait for accepted work stays flat
flowchart LR
  P[Producers] -->|accepted| Q[Bounded queue]
  P -.->|queue full: 503| X[Rejected]
  Q --> W[Workers]
  class X bad
  class Q warn
```

## Sizing with Little's law
How many workers do you need, and how long will a job wait? [Little's law](/sd/docs/foundations/latency-and-throughput) answers both, and that lesson has the full explanation. Applied here, the number of jobs in progress equals the arrival rate times the time one job takes. If 80 jobs arrive per second and each takes 0.5 seconds, 40 are in progress at any moment, so you need at least 40 workers, and more for bursts.

The same relation gives the wait. A backed-up queue empties at the service rate, so a queue of $Q$ jobs served at $\mu$ jobs per second makes a new job wait about $Q / \mu$ seconds: 1,000 jobs at 100 per second is 10 seconds. This is why a bound on queue length is also a bound on latency.

Little's law applied to workers, for jobs that take 0.5 seconds.

| Arrivals per second | Jobs in progress | Workers needed at least |
| --- | --- | --- |
| 40 | 40 x 0.5 = 20 | 20 |
| 80 | 80 x 0.5 = 40 | 40 |
| 120 | 120 x 0.5 = 60 | 60 |
| 200 | 200 x 0.5 = 100 | 100 |

The longest wait for an accepted job, with workers serving 100 jobs per second.

| Queue bound | Longest wait |
| --- | --- |
| 500 jobs | 5 seconds |
| 1,000 jobs | 10 seconds |
| 2,000 jobs | 20 seconds |
| 12,000 jobs (the unbounded case after 10 minutes) | 120 seconds |

## Your options when arrivals exceed service
When the arrival rate stays above the service rate, only a few things can happen. Pick on purpose.

1. Reject at the edge. Bound the queue and return 503 (or 429 for one noisy client). Latency for accepted work stays flat.
2. Shed the least useful work. Drop old, low-priority or duplicate items first, and keep the rest.
3. Add capacity. More workers raise the service rate. This helps only if the bottleneck is the workers, not a shared database behind them.
4. Make the producer wait. Let consumers pull work at their own pace, or make producers wait for a free slot. Streams and pull-based queues do this naturally. Options 1 and 4 are both forms of back pressure.

## A worked example: when arrivals exceed service
Invented numbers. 50 workers each finish a job in 0.5 seconds, so the system serves 100 jobs per second. Arrivals rise to 120 per second. Try these numbers in the demo above.

The queue grows by 120 - 100 = 20 jobs per second. After 10 minutes (600 seconds) that is 12,000 jobs. A job arriving then waits 12,000 / 100 = 120 seconds before it starts, and the wait keeps growing. Nothing has crashed, yet users already see the system as down.

Now bound the queue at 1,000 jobs. A new job waits at most 1,000 / 100 = 10 seconds. The 20 jobs per second that do not fit are rejected with 503, and clients retry later. Latency for accepted work stays flat. The cost is that 1 in 6 requests is refused, which is visible but honest.

```mermaid The same overload, unbounded versus bounded: only the bounded queue keeps waits short
sequenceDiagram
  participant C as Client
  participant Q as Queue
  participant W as Workers
  C->>Q: job, queue holds 12,000
  Note over Q,W: wait is 120 s and growing
  C->>Q: job, queue holds 1,000
  Q-->>C: 503 server busy
  Note over C: waits, retries with backoff
  Q->>W: accepted job, wait at most 10 s
```

## What goes wrong: the backlog nobody saw
A downstream API is slow for an hour. Workers time out and retry, and the queue fills. The dashboard shows workers busy and no errors, so no one is paged. By morning the queue holds a day of work. The symptom is complaints about stale results while every health check is green. Confirm it by checking queue depth and the age of the oldest message. Age is the better alarm, because depth alone cannot say whether a backlog is 10,000 small jobs or one hour old. Amazon's article also notes that after a one-hour outage you need double your normal capacity for another hour to catch up, though elastic services with spare capacity can recover faster.

## When back pressure is the wrong tool
If dropping work is unacceptable and the queue is durable, such as orders, bound by priority instead of refusing everything. If the load is a short, known burst, a deeper queue and extra workers can be cheaper than rejecting users. Back pressure also needs well-behaved clients. A client that retries instantly with no backoff turns your 503 into more load.

## Common mistake
Alarming on queue depth only. Alarm on the age of the oldest message too, since age is what users feel.

```resources
article | System Design Primer: Back pressure | https://github.com/donnemartin/system-design-primer#back-pressure | Donne Martin | Explains bounding queue size and returning 503 so clients retry later with backoff.
article | Applying back pressure when overloaded | https://mechanical-sympathy.blogspot.com/2012/05/apply-back-pressure-when-overloaded.html | Martin Thompson | Argues unbounded queues grow until latency is unacceptable and memory runs out, so reject overflow instead (the Primer's own source).
article | Avoiding insurmountable queue backlogs | https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/ | Amazon Builders Library | Covers backlog recovery time, sending back pressure upstream, and alarming on dead-letter queues.
docs | Little's law | https://en.wikipedia.org/wiki/Little%27s_law | Wikipedia | States L equals arrival rate times average time in the system, for a stationary system, whatever the arrival distribution.
```

```quiz
Jobs arrive at 60 per second and each takes 0.5 seconds. How many are in progress on average? | 120 jobs ; 30 jobs ; 60 jobs | 1 | Little's law gives 60 times 0.5, which is 30 jobs in progress.
Arrivals are 90 per second and service is 75 per second. How fast does the queue grow? | 75 jobs per second ; 90 jobs per second ; 15 jobs per second | 2 | The queue grows by arrivals minus service, which is 15 per second.
A queue is bounded at 600 jobs and served at 50 per second. What is the longest wait for an accepted job? | About 12 seconds ; About 50 seconds ; About 600 seconds | 0 | The wait is queue length divided by service rate, 600 divided by 50, which is 12 seconds.
A queue holds 8,000 jobs but all health checks are green. Which single number best tells you if users wait too long? | The number of workers running ; The age of the oldest message ; The CPU use of the queue server | 1 | Depth alone cannot say whether the backlog is 8,000 tiny jobs or one hour old, but the age of the oldest message is what a user feels.
```

```interview
Explain back pressure in one design answer. | I bound the queue, so a full queue makes the sender slow down or stop. Over HTTP that means returning 503 when the whole service is overloaded, and 429 when one client is sending too much, with a Retry-After header saying how long to wait. The point is that the wait for accepted work stays short. Buffering forever feels kind, but it makes users wait hours for work that may no longer matter.
When would you bound the queue at the edge, and when would you rather buffer? | I would bound it when dropping work is acceptable and latency for accepted work matters. If the load is a short, known burst, a deeper queue and extra workers can be cheaper than rejecting users. Some systems, like order processing, prefer to keep accepting orders and prioritize behind the scenes. The cost of bounding is visible refusal, which was 1 in 6 requests in the worked example.
The product team complains that 1 in 6 requests is now refused. How do you answer them? | I would explain that the bound turned an endless wait into an honest refusal. Arrivals were 120 per second against a service rate of 100, so the queue grew by 20 per second, and a bound of 1,000 jobs kept the longest wait at 10 seconds. The other option was a wait of 120 seconds that kept growing while nothing had crashed. If dropping work is unacceptable, I would bound by priority instead of refusing everything, or add capacity if the workers are the bottleneck.
```

```story
A nightly import queue is fine until a partner API slows down. Workers keep retrying, nothing errors, and the dashboard stays green. Two days later sales asks why last week's leads never showed up. An alarm on the age of the oldest message would have fired in the first hour.
```

```adapted
The System Design Primer | https://github.com/donnemartin/system-design-primer | CC BY 4.0
```

# background-jobs | Background Jobs | 2 | 10
A background job runs outside the request that asked for it, so the user does not wait. You decide what starts it, how failures are retried, how to make repeats harmless, and how the caller learns the result.

## What starts a job
Something has to start a job, and the Azure Architecture Center groups the options into two kinds.

Event-driven triggers start a job because something happened. The web app puts a message on a queue and a worker reads it. Or a row changes in storage and a watcher notices. Or a call to an HTTP endpoint hands the job its input. This suits image resizing, sending email, calling remote services and provisioning a new user. If requests come in bursts, the queue also smooths them, which is [Queue-Based Load Leveling](/sd/docs/cloud-messaging/competing-consumers).

Schedule-driven triggers start a job because a timer fired. Examples are a nightly report, an index rebuild, data retention cleanup and consistency checks. A timer can live inside the app, in the operating system (cron), or in a separate scheduler service that calls an endpoint.

```mermaid Two ways to start the same worker: an event on a queue, or a timer
flowchart LR
  A[Web app] -->|message| Q[Queue]
  T[Scheduler] -->|tick| J[Job runner]
  Q --> J
  J --> S[(Storage)]
```

Two traps follow for timers. If you run the scheduler on every server, each one starts its own copy. And if a run takes longer than the gap between ticks, the next run starts while the last is still going. Run the schedule in one place, or take a lock so only one copy runs.

## Failures: retries and dead letters
Jobs fail for temporary reasons, such as a flaky network, and permanent ones, such as bad input. Retry the first kind with exponential backoff plus jitter, so a thousand failed jobs do not all return at the same second. [Timeouts, retries and backoff](/sd/docs/reliability/timeouts-and-retries) covers the delay formula and the retry code. Cap the number of attempts, because a retry loop with no end is a load generator.

After the last attempt, a message goes to a dead-letter queue (DLQ), a separate queue holding jobs that could not be processed. A job that always fails would otherwise cycle forever and waste capacity. A person or a repair job can look at the DLQ later and replay the fixed messages. Amazon's Builders' Library says it is a good idea to alarm on DLQ volumes, though not to rely on that alone, since it can detect a problem too late.

```mermaid A job is retried a few times, then parked in the dead-letter queue
sequenceDiagram
  participant Q as Queue
  participant W as Worker
  participant D as Dead-letter queue
  Q->>W: job, attempt 1
  W-->>Q: failed
  Q->>W: job, attempt 2 after backoff
  W-->>Q: failed
  Q->>W: job, attempt 3 after backoff
  W-->>Q: failed
  Q->>W: job, attempt 4 after backoff
  W-->>Q: failed
  Q->>D: move job, limit reached
```

## Jobs must be safe to repeat
Queues deliver at least once, and schedulers and retries add repeats of their own. So a job should give the same result when run twice. Write "set the status to shipped" instead of "add one to the counter", or record an idempotency key with the work in one transaction. The full treatment is in [delivery guarantees and idempotency](/sd/docs/async/delivery-guarantees). A job that can also be stopped halfway and restarted cleanly, for example by writing progress checkpoints, survives crashes and redeploys.

## Returning results
Ideally a job is fire and forget. If the caller does need the outcome, you have three options. First, a status record: the caller gets a job ID, polls a status URL, and later fetches the result. The server answers the first request with HTTP 202 Accepted and a Location header that holds the status URL. A later poll returns the result, or redirects to it. Second, a callback: the caller gives a webhook URL and the job calls it when done. Third, a reply queue: the job posts a message the caller listens for. Polling is simple and a callback is prompt but fails if the receiver is down, so keep the status record as the source of truth. The details of the first option are in [Asynchronous Request-Reply](/sd/docs/cloud-messaging/claim-check-and-async-reply).

## A worked example: the poison job
Invented numbers. A poison job is one that always fails, such as a job with bad input. A queue gets 10,000 jobs an hour, and 2 percent are poison jobs. That is 200. Each failure wastes 5 seconds of a worker, and there are 20 workers.

With no attempt limit, every poison job comes back again and again. One pass over them costs 200 x 5 = 1,000 worker-seconds. The 20 workers supply 20 worker-seconds each second, so one pass takes 1,000 / 20 = 50 seconds, and a new pass starts straight away. The workers spend all their time on jobs that cannot succeed, and healthy jobs starve.

Now allow 4 attempts, then move the job to the DLQ. Total waste is 200 x 4 x 5 = 4,000 worker-seconds, which is 4,000 / 20 = 200 seconds of the whole pool, once. After that the 200 messages sit in the DLQ, the queue is clean, and an alarm tells a person.

```mermaid Pool time spent on the 200 poison jobs: with no limit it never stops climbing, with 4 attempts it stops at 200 seconds (20 workers, 5 seconds per failure)
xychart-beta
  x-axis "passes over the poison jobs" [1, 2, 3, 4, 5, 6, 7, 8]
  y-axis "seconds of the whole pool" 0 --> 450
  line "No attempt limit" [50, 100, 150, 200, 250, 300, 350, 400]
  line "Limit of 4 attempts" [50, 100, 150, 200, 200, 200, 200, 200]
```

## What goes wrong: the job that ran three times
A nightly cleanup is configured with cron on each of three web servers. At 02:00 all three start it. The symptom is a database CPU spike at 02:00 each night, doubled emails, or deletes that fail on rows another copy already removed. Confirm it by looking for three start lines in the logs at the same minute, one per host. The fix is to run the schedule from one place, or take a lock at the start of the job so a copy that cannot get the lock exits quietly.

## When a background job is the wrong tool
If the user needs the answer in the same response, such as a login check, a job only adds delay. If a task has many steps that depend on each other and need compensation when one fails, a single job with retries is too weak, and a [saga](/sd/docs/cloud-messaging/compensating-transactions) or a workflow engine fits better. Tiny work that takes a few milliseconds is cheaper to do inline than to queue.

## Common mistake
Retrying every failure the same way. Temporary errors deserve a few retries with backoff, and permanent ones should go to the DLQ at once.

```resources
article | Best practices for background jobs | https://learn.microsoft.com/en-us/azure/architecture/best-practices/background-jobs | Microsoft Azure Architecture Center | Covers event-driven and schedule-driven triggers, overlapping scheduler runs, and ways to return results such as status endpoints, reply queues and webhooks.
docs | Amazon SQS dead-letter queues | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html | AWS | Describes DLQs as the place source queues send messages that could not be processed, for later inspection.
article | Timeouts, retries and backoff with jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | Amazon Builders Library | Says retries are selfish and that jitter spreads retry bursts over time.
article | Avoiding insurmountable queue backlogs | https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/ | Amazon Builders Library | Says to alarm on dead-letter queue volumes, but that DLQ counts alone arrive too late to detect problems.
article | Asynchronous Request-Reply pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply | Microsoft Azure Architecture Center | Shows the 202 Accepted, status endpoint and 303 redirect flow for returning a job's result.
```

```quiz
A queue has 200 poison jobs, 5 seconds wasted per attempt and 20 workers. With 4 attempts each, how long do the workers spend on them? | About 50 seconds ; About 200 seconds ; About 800 seconds | 1 | 200 jobs x 4 attempts x 5 seconds is 4,000 worker-seconds, and 20 workers clear that in 200 seconds.
A nightly job is scheduled by cron on each of three servers, with no lock. What happens at 02:00? | Three copies start at once ; The first server blocks the others ; The job runs once at random | 0 | Each server's timer fires on its own, so without a lock all three run.
What does a service return when it accepts a long job and the caller must poll? | 200 with the full result ; 202 with a status location ; 204 with an empty body | 1 | HTTP 202 Accepted with a Location header points the caller at a status endpoint.
```

```interview
Explain the two ways a background job gets started. | Something has to start the job, and there are two kinds. Event-driven triggers fire because something happened, such as a message on a queue, a row changing in storage or a call to an HTTP endpoint, which suits image resizing, sending email and provisioning a user. Schedule-driven triggers fire because a timer went off, such as a nightly report, an index rebuild or a retention cleanup, and the timer can live in the app, in cron or in a scheduler service. The traps with timers are running the schedule on every server and starting a new run while the last is still going.
When do you retry a failed job, and when do you move it to a dead-letter queue? | I retry temporary failures, such as a flaky network, with exponential backoff plus jitter and a cap on attempts, because a retry loop with no end is a load generator. Permanent failures, such as bad input, should go to the dead-letter queue at once. The DLQ is a separate queue holding jobs that could not be processed, so a person or a repair job can replay the fixed messages. I would alarm on DLQ volume, though Amazon warns that alone can detect a problem too late.
A job finished, but the caller never learned the result because their webhook was down. How do you design for that? | I would keep a status record as the source of truth and treat the callback as a prompt hint. The caller gets a job id, the server answers the first request with 202 Accepted and a Location header holding the status URL, and a later poll returns the result or redirects to it. A callback is prompt but fails if the receiver is down, and a reply queue has the same weakness. The status record is what makes the result reliable.
```

```story
A shop sends a receipt email from a background job. A bad batch of sign-ups has addresses with a stray space, so a few hundred jobs fail every time. With no attempt limit they cycle all day and take the workers, so by afternoon receipts for everyone else are an hour late. Sending each one to a dead-letter queue after a bad-address error, or after four attempts, would have parked them and paged someone.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```

# batch-and-stream | Batch and Stream Processing | 3 | 14
Batch processing runs a job over a bounded pile of data and produces a result when it finishes. Stream processing runs continuously over events as they arrive. The hard part is that events arrive late and out of order, so the system must decide when a result is complete.

## Batch: the MapReduce idea
The MapReduce paper (Google, 2004) describes two user-supplied functions. A map function processes a key/value pair to produce intermediate key/value pairs. A reduce function merges all intermediate values with the same key.

Batch is simple because the input is fixed. When the map and reduce functions are deterministic (the same input always gives the same output), the paper says the distributed run produces the same output as a sequential run without faults. A crashed task is run again. Replayability is the main reason to prefer batch when you can wait.

## A worked example: word count by hand
Two input lines (assume), one per map task.
- Task 1: "to be or not to be"
- Task 2: "to do or not to do"

Map emits (word, 1) for each word.
1. Task 1: (to,1) (be,1) (or,1) (not,1) (to,1) (be,1). That is 6 records.
2. Task 2: (to,1) (do,1) (or,1) (not,1) (to,1) (do,1). That is 6 records.

Shuffle sends all values for a key to one reducer, which sums them.
- to: [1,1,1,1] gives 4
- be: [1,1] gives 2
- or: [1,1] gives 2
- not: [1,1] gives 2
- do: [1,1] gives 2

Check: 4 + 2 + 2 + 2 + 2 = 12 words.

The paper adds an optional combiner, which merges counts on each map machine before the shuffle. Task 1 then sends (to,2) (be,2) (or,1) (not,1) and task 2 sends (to,2) (do,2) (or,1) (not,1): 4 + 4 = 8 records, not 12, and the answer stays the same. That works because the total does not depend on the order or grouping of the additions: (2 + 2) + 4 equals 2 + (2 + 4).

## Stream processing
A stream job reads an unbounded sequence of events, for example from a log such as [Kafka](/sd/docs/async/event-streams), and updates results as events arrive. The examples here use Apache Flink, a widely used stream processing engine: you write the job as a chain of steps (operators), such as filter, count or window, and Flink runs them on many machines.

## Event time and processing time
Flink defines two clocks. Processing time is the system time of the machine running the operator. Event time is when the event happened on its producing device. A phone may record a tap at 10:00:55 and upload it at 10:01:15 because the network was slow. Processing time puts the tap in the wrong minute. Event time puts it in the right one, and gives the same result on a replay.

## Windows
An unbounded stream has no end, so you aggregate over windows.
- Tumbling window: fixed size, no overlap. Each event is in exactly one window.
- Sliding window: fixed size that starts every slide interval. They overlap if the slide is smaller than the size, so one event can fall in several. With 10-minute windows starting every 5 minutes, an event at 10:07 falls in both 10:00 to 10:10 and 10:05 to 10:15.
- Session window: closes when no event arrives for a set gap. With a 5-minute gap, taps at 10:00, 10:02 and 10:03 form one session that closes at 10:08, and a tap at 10:20 starts a new one.

## Watermarks and late data
When can the system close the window for 10:00 to 10:01? Events for that minute may still be on the way. In Flink, a watermark of time t declares that event time has reached t in the stream, and the window operator computes the windows that end before it. The Dataflow paper notes a watermark is often a heuristic lower bound: a best guess, not a promise, that no older events are still coming.

An event that arrives after its window has fired is late. By default Flink drops it, unless allowed lateness keeps the window state a while longer, so the window can fire again with an updated result. Dropped late events can go to a side output (a separate stream for them).

## A worked example: a tumbling count with one late event
One-minute tumbling windows by event time. Assume the watermark is the largest event time seen minus 10 seconds, and allowed lateness is 30 seconds. Events in arrival order:

| Arrival | Event time | Largest seen | Watermark | What happens |
| --- | --- | --- | --- | --- |
| 1 | 10:00:10 | 10:00:10 | 10:00:00 | Added to window 10:00 |
| 2 | 10:00:50 | 10:00:50 | 10:00:40 | Added to window 10:00 |
| 3 | 10:01:05 | 10:01:05 | 10:00:55 | Added to window 10:01 |
| 4 | 10:01:20 | 10:01:20 | 10:01:10 | Watermark passes 10:01:00. Window 10:00 fires: count 2 |
| 5 | 10:00:55 | 10:01:20 | 10:01:10 | Late for window 10:00, but inside lateness (ends 10:01:00 plus 30 s is 10:01:30). Window re-fires: count 3 |
| 6 | 10:02:20 | 10:02:20 | 10:02:10 | Passes 10:01:30, so window 10:00 state is dropped. Passes 10:02:00, so window 10:01 fires: count 2 (events 3 and 4) |

Final: window 10:00 has 3 (events 1, 2 and 5), window 10:01 has 2 (events 3 and 4), and window 10:02 holds event 6 and has not fired. Check: 3 + 2 + 1 = 6 events.

With allowed lateness 0, event 5 is dropped and window 10:00 stays at 2 while the true count is 3. Longer lateness is more accurate but costs memory.

```mermaid A late event is added to its window if the window state is still kept, and dropped after that
flowchart TD
  E[Event 10:00:55 arrives with watermark 10:01:10] --> Q{Watermark past window end + 30 s?}
  Q -->|No, 10:01:30 not passed| U[Add to window and fire again]
  Q -->|Yes| D[Drop or send to side output]
  class U good
  class D warn
```

## Exactly-once in practice
Exactly-once has limits that are easy to miss. A checkpoint is a saved copy of the job's state plus the position it had reached in the input. A source is where the job reads from (a Kafka topic, say) and a sink is where it writes results (a database or a topic). After a failure Flink goes back to the last checkpoint and reads the input again from that position, so each event affects Flink's state once. It does not mean every event is processed once: events after the checkpoint run twice. So Flink says sources must be replayable and sinks must be transactional (apply a write once) or idempotent (a repeat gives the same result). Kafka's own transactions cover reading from Kafka and writing back to Kafka. For an external system, Kafka says it needs that system's cooperation, for example storing the consumer's offset with the output. So in practice: checkpoints plus idempotent or transactional sinks. See [delivery guarantees](/sd/docs/async/delivery-guarantees).

## Lambda and kappa
The Lambda architecture runs the same data through a batch system and a stream system. Jay Kreps argued the weakness is that keeping code in two different systems in sync is very hard, and he calls reprocessing a key and often ignored challenge of streaming. His alternative (the name kappa architecture came later) is one stream pipeline over a retained log. When code changes, start a second instance of the job from the beginning of the retained data, send its output to a new table, and switch the application to the new table once it has caught up.

## Choosing
| Need | Pick |
| --- | --- |
| Answer can wait hours, input is a bounded dump | Batch |
| Results needed in seconds, events keep arriving | Stream |
| Recomputing history after a bug fix | Batch, or replay the retained log |
| Late or out-of-order events matter | Stream with event time and watermarks |

## What goes wrong: the watermark that never moves
A Kafka source partition goes quiet. Flink's [watermark generation docs](https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/event-time/generating_watermarks/) call this an idle source: the watermark is the minimum over all parallel inputs, so the quiet one holds it back, and no window fires while other partitions still carry events. Watch watermark lag per partition, and mark idle inputs as idle so they stop blocking.

## When streaming is the wrong tool
If nobody needs the answer before tomorrow, a nightly batch job is easier to test and re-run.

## Common mistake
Counting by processing time. A delay or restart moves events into the wrong window, and a replay gives different numbers.

```resources
paper | MapReduce: Simplified Data Processing on Large Clusters | https://static.googleusercontent.com/media/research.google.com/en//archive/mapreduce-osdi04.pdf | Jeffrey Dean, Sanjay Ghemawat | The map and reduce functions, re-execution after failure, the combiner and deterministic semantics.
paper | The Dataflow Model | https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf | Tyler Akidau et al. | Event time, windowing, watermarks as heuristic lower bounds, and why Lambda loses on simplicity.
docs | Flink: Timely stream processing | https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/ | Apache Flink | Defines event time, processing time and watermarks.
docs | Flink: Generating watermarks | https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/event-time/generating_watermarks/ | Apache Flink | Idle sources hold back the watermark, and a strategy can mark an input idle.
docs | Flink: Windows | https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/ | Apache Flink | Tumbling, sliding and session windows, allowed lateness and side outputs.
docs | Flink: Fault tolerance | https://nightlies.apache.org/flink/flink-docs-stable/docs/learn-flink/fault_tolerance/ | Apache Flink | Exactly-once state, and the need for replayable sources and transactional or idempotent sinks.
docs | Kafka design: exactly once | https://kafka.apache.org/41/design/design/ | Apache Kafka | Idempotent producer, transactions, and the limit when writing to an external system.
article | Questioning the Lambda Architecture | https://www.oreilly.com/radar/questioning-the-lambda-architecture/ | Jay Kreps | The two-code-path problem and reprocessing by replaying the log.
```

```quiz
Why does a combiner help in word count? | It merges counts per map machine, so the shuffle carries fewer records ; It replaces the reduce step with a faster local pass ; It sorts records by word before the map step | 0 | The 12 map records become 8 before the shuffle, and the totals do not change.
A tumbling window has fired, then an event for it arrives with allowed lateness 0. What happens by default? | It joins the window and fires it again ; It is dropped by default ; It is counted in the next open window | 1 | By default late elements are dropped once the watermark has passed the window end.
What makes a stream job's output effectively exactly-once? | A broker that promises to deliver each message once ; Frequent checkpoints, with any kind of sink ; Checkpoints, replayable sources and repeat-safe sinks | 2 | After a failure the job replays from the checkpoint, so the sink must tolerate repeats or commit atomically. Checkpoints alone are not enough.
```

```story
A team counts logins per minute from processing time and sees a spike every time the ingest service restarts, because a backlog arrives in one minute. They switch to event time with a 10 second watermark delay. The spike disappears, and a handful of events that arrive after the 30 second allowed lateness go to a side output. A weekly batch job reconciles those against the full log.
```

```interview
What is the difference between event time and processing time? | Event time is when the event happened at its source, and processing time is the clock of the machine doing the work. Late or out-of-order arrival changes processing time but not event time. So counting by event time gives the same result on a replay, and counting by processing time does not. I use event time for "what happened in this minute".
How do watermarks and late data trade accuracy against latency? | A watermark says event time has reached some point, so windows ending before it can fire. A longer delay or allowed lateness catches more late events and gives a more accurate count. The cost is memory for window state and a later final result. By default late events are dropped, and I can route them to a side output instead.
A dashboard from a stream job stopped updating though data is flowing. What do you check? | I would check watermark lag, because windows only fire when the watermark passes them. One idle partition can hold the watermark back, since it is the minimum across inputs. I would look at the per-partition watermark to find the quiet one, and mark idle inputs so they stop blocking. Then the windows fire again.
```

# change-data-capture | Change Data Capture and Schema Evolution | 3 | 14
Change data capture (CDC) reads the change log a database already writes and turns each insert, update and delete into an event. Those events outlive the code that produced them, so the schema describing them has to change without breaking the readers already running.

## What change data capture is
A database keeps its own history. Before a change is applied, it is appended to a log: the write-ahead log (WAL) in PostgreSQL, the binary log in MySQL. The log lets the database recover after a crash, and lets replicas follow the primary.

CDC reads that log instead of querying tables. PostgreSQL exposes its contents through logical decoding, which turns WAL records into a stream of row changes a client can read. In MySQL the binary log plays the same part. A connector such as Debezium publishes one event per change: table, operation, row key, and the values before and after.

No application code writes these events. The database is the source of truth, and the log is a byproduct it already keeps.

```mermaid The database writes its log; a connector turns log entries into events, and the registry holds the schemas those events use
flowchart TD
  D[(Database)] --> L[Change log in WAL or binlog]
  L --> C[CDC connector]
  C --> B[Broker topic]
  R[Schema registry] -.-> C
  R -.-> B
  B --> S[Search index]
  B --> W[Data warehouse]
  B --> V[Cache and read models]
```

## Why polling and dual writes fall short
The usual alternative is a poll: a job runs `SELECT * FROM orders WHERE updated_at > ?` every minute and sends the rows it finds. Four things go wrong.
- A hard delete leaves no row to find, so the target keeps a record of something that no longer exists.
- Two updates to one row between polls become one. Only the final value survives.
- Every poll queries the production database, and a slow poll can overlap the next one, so events arrive out of order.
- The target is always one interval behind, set by the job rather than by how fast readers want data.

The other alternative is a dual write: the service saves the row and publishes the event in separate calls. One can succeed while the other fails, and the two stores disagree. The [transactional outbox](/sd/docs/async/delivery-guarantees) fixes that by saving the event in the same transaction as the row. CDC can read the outbox table as well, which removes the relay process: the log reader becomes the publisher.

## Snapshot first, then follow the log
The log is not kept forever, so a new consumer cannot start from the beginning of time. Debezium handles this with an initial snapshot: read the whole table in one consistent transaction, emit one event per row, then continue from the log position where that transaction started. Netflix's DBLog takes a different route so that a dump never stalls the log: it reads the table in chunks and interleaves each chunk with log events, using marker writes (watermarks) in the log to drop rows a later change has already replaced, so the log keeps moving and no table lock is taken.

PostgreSQL tracks that position in a replication slot, a bookmark the server honours: it will not discard log the slot has not read. That is the feature and the hazard.

Ordering is per key. The connector uses the primary key as the message key, and a [log](/sd/docs/async/event-streams) keeps order inside a partition, so two changes to one row arrive in order. Changes to different rows can interleave.

Delivery is at least once (Debezium's wording for crash recovery). PostgreSQL saves the slot position only at checkpoints, so after a crash the connector can republish recent events. The PostgreSQL docs say clients must avoid ill effects from handling the same message twice, so consumers need the same [idempotency](/sd/docs/async/delivery-guarantees) as any other at-least-once pipeline.

## A worked example: 60-second polling against the log
Invented numbers. A table gets 250 updates per second and 40 deletes per minute. A poll runs every 60 seconds.

Updates per window: 250 x 60 = 15,000. Suppose 4 percent land on a row already updated in the same window. That is 15,000 x 0.04 = 600 changes that never reach the reader, because the poll returns only the last value. The reader receives 15,000 - 600 = 14,400 rows.

Deletes: 40 per minute is 40 x 60 x 24 = 57,600 rows a day the poll cannot see. The search index keeps 57,600 dead documents unless a second job removes them.

Bytes: 14,400 rows x 1.5 KB = 21.6 MB per poll. At 1,440 polls a day that is 21.6 x 1,440 = 31,104 MB, about 30 GB read from the table each day.

CDC sends 250 events per second at about 1.5 KB each, or 375 KB per second, which is 22.5 MB a minute. Similar bytes. What differs is the delay (under a second instead of up to 60), the 600 intermediate changes and 40 deletes per minute that now arrive, and the shape of the load: a steady stream instead of one burst a minute.

## What change events feed
- Search index: the document for a row updates seconds after the row does.
- Cache: an entry is dropped as soon as its row changes, then read again on the next request. [Cache invalidation](/sd/docs/caching/cache-invalidation) covers the timing problem.
- Warehouse: it applies the same events instead of loading a nightly dump, which is the streaming half of [batch and stream processing](/sd/docs/async/batch-and-stream).
- Read models: a [CQRS](/sd/docs/cloud-messaging/event-sourcing-and-cqrs) projection is built by applying events, and rebuilt by replaying them.

One connector can feed several topics, and each consumer group reads at its own pace.

## A worked example: adding a phone number
Schema v1 has two fields, id and email. Version 2 adds phone, an optional field whose default is null.

Avro stores the data with the writer's schema, and the reader resolves it against its own. In Confluent's wire format each message starts with a magic byte and a 4-byte schema id, and the consumer fetches the writer schema for that id. The [Avro specification](https://avro.apache.org/docs/1.12.0/specification/) resolves the differences by name:
- A writer field the reader does not have is ignored.
- A reader field the writer does not have takes the reader's default, or is an error if it has none.
- An int can widen to long, float or double. Other type changes are errors.

Now walk the v2 change field by field.
1. A v2 consumer reads a v1 event. The writer has no phone, so the reader uses the default null. It works.
2. A v1 consumer reads a v2 event. The reader has no phone field, so the value is ignored. It works.

That change is safe in both directions, which Confluent calls full compatibility. Now rename email to email_address with no default.
3. A v2 consumer reads a v1 event. The writer has no email_address and the reader has no default, so it fails.
4. A v1 consumer reads a v2 event. The same failure runs the other way.

| Change | Backward: new reader, old data | Forward: old reader, new data | Full |
| --- | --- | --- | --- |
| Add phone, default null | Works | Works | Works |
| Remove an optional field | Works | Works | Works |
| Rename email to email_address | Fails | Fails | Fails |
| Change email from string to int | Fails | Fails | Fails |

The registry checks each new schema against the configured mode when it is registered, and rejects a version that breaks it. Backward means a new reader can read old data, forward means an old reader can read new data, and full means both. Deployment order follows: consumers first for backward, producers first for forward, either order for full. Protobuf works on field numbers rather than names, so a rename is safe there while reusing a number is not.

## What goes wrong: the slot that filled the disk
Invented numbers. A connector host is offline from Friday to Monday. The replication slot never confirms a new position, so PostgreSQL keeps every log segment written in between. At 12 GB a day the database holds 12 x 3 = 36 GB it cannot delete. On Monday the disk fills during peak traffic and the primary stops accepting writes.

The symptom is a database outage while the application dashboard stays green. Confirm it by comparing the slot's confirmed position with the current log position: the gap is the retained bytes. The fix is an alarm on retained log and slot lag, plus a written decision that a lost connector gets a fresh snapshot from a dropped slot, rather than being paid for with the primary's disk. Debezium's docs make the same point about monitoring slots.

## When CDC is the wrong tool
- One small table, one consumer and a few minutes of staleness accepted: a query and a cron job are less to run.
- The target needs a fact the tables do not hold, such as "the order shipped" across three services. Events carry row changes, so a service that derives that fact has to sit in between.
- The table has no primary key or usable replica identity, so PostgreSQL cannot say which row an update or delete touched. A snapshot can still work, and the stream after it cannot.
- The need is historical rather than live: a nightly batch over a dump is simpler to test, as [batch and stream processing](/sd/docs/async/batch-and-stream) explains.

## Common mistake
Treating the stream as a copy of the table. It is a list of changes from the moment the snapshot ended. A new consumer starts empty and needs the snapshot or a full rebuild, a delete event carries only the key, and "what is in this table now" is state the consumer has to build rather than read.

```resources
docs | PostgreSQL: Logical Decoding Concepts | https://www.postgresql.org/docs/current/logicaldecoding-explanation.html | PostgreSQL Global Development Group | How WAL records become row changes, what a replication slot promises, and that clients must cope with a repeated message.
docs | Debezium connector for PostgreSQL | https://debezium.io/documentation/reference/stable/connectors/postgresql.html | Debezium | The initial snapshot then streaming, at-least-once delivery during recovery, and monitoring replication slots for disk growth.
docs | Schema Registry: schema evolution and compatibility | https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html | Confluent | Backward, forward and full compatibility, the allowed-changes table, and the order to upgrade producers and consumers.
docs | Apache Avro specification | https://avro.apache.org/docs/1.12.0/specification/ | Apache Software Foundation | Writer and reader schemas, defaults for missing fields, ignored extra fields and type promotion.
paper | DBLog: A Watermark Based Change-Data-Capture Framework | https://arxiv.org/abs/2010.12597 | Netflix (Andreas Andreakis, Ioannis Papapanagiotou) | Interleaves chunked table reads with log events so a snapshot neither stalls the log nor locks tables.
article | Change Data Capture: Key to Leverage Real-time Data | https://bytebytego.com/guides/change-data-capture-key-to-leverage-real-time-data | ByteByteGo | Their overview of CDC and what it feeds, for a second view.
```

```quiz
What does a 60-second poll still miss when it runs on time? | Two updates to one row in a window ; A row whose price changed after the poll ; A row inserted after the poll returned | 0 | The poll returns only the final value, so an intermediate state never reaches the reader.
A v2 reader with a new optional field reads data from a v1 producer. What fills the missing value? | The registry copies it from the topic config ; The reader uses the field's default ; The producer patches the old record | 1 | Schema resolution uses the reader's default when the writer has no such field.
A slot's confirmed position has not moved for three days on a busy table. What happens first? | The slot drops its oldest changes at once ; The connector starts a fresh snapshot ; Disk fills with retained log | 2 | The server will not discard log the slot has not read, so the retained bytes grow until the disk is full.
```

```interview
What does change data capture read, and why not just poll the table? | It reads the log the database already writes, the WAL in PostgreSQL or the binary log in MySQL, and publishes one event per insert, update and delete. Polling with updated_at misses hard deletes, collapses two updates into one, and reads the production database on every run. It also sets the lag from the job's interval rather than from the reader's need. The log gives every change, in order per key, without a query against the tables.
How do you add a field to an event without breaking consumers? | I add the field as optional, with a default, and check the change against the compatibility mode the registry enforces. A new reader then fills the default when it reads old data, and an old reader ignores the field when it reads new data, which is full compatibility. A rename or a type change fails both directions, so I would do it as a new field with a migration instead. The deployment order depends on the mode: consumers first for backward, producers first for forward.
A connector has been down for a day. What is the risk and what do you check? | The replication slot keeps holding log that the database cannot delete, so the risk is a full disk on the primary, which turns a connector problem into a database outage. I would check the slot's confirmed position against the current log position to see how many bytes are retained, and alarm on that number. Then I would decide whether to let it catch up or drop the slot and take a fresh snapshot.
```

```story
Picture this: a support team adds a search box for customer records. The index is fed by a nightly dump, so after a customer fixes their address, the old one still shows until the next morning. A CDC connector reading the database log updates the index a second later, and agents stop asking customers to repeat themselves.
```
