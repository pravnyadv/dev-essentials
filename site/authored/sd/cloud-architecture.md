# gateways-and-bff | Gateway Routing, Gateway Offloading, Gateway Aggregation and Backends for Frontends | 2 | 12
Four patterns put a thin layer in front of your services so clients see one simple door. Routing picks the service, offloading takes shared chores, aggregation merges many calls into one, and Backends for Frontends gives each kind of client its own door.

## Gateway Routing
```card Gateway Routing
Problem | Clients that call many services must know every address, and break when a service is added, split or moved.
Solution | One gateway endpoint reads the path, header or version and forwards each call to the right service or service version.
Use when | Clients should not know your internal layout, or you want canary and blue-green releases.
Avoid when | You have one backend, where plain routing in the web server is enough.
```

The problem: a client that talks to many services must know every address, and it must change whenever a service is added, split or moved. A shop might have search, reviews, cart and checkout services, each with its own API.

Gateway Routing puts one endpoint in front of all of them. The client sends every request to the gateway, for example `api.shop.com`. The gateway reads the path, a header or the version and forwards the call.

1. `GET /search?q=shoes` goes to the search service.
2. `GET /reviews/42` goes to the reviews service.
3. 5 percent of `/cart` calls go to version 2 of the cart service, and the rest go to version 1.

```mermaid Routing: the gateway picks the service, and splits cart traffic between two versions
flowchart LR
  C[Client] --> G[Gateway]
  G -->|search path| S[Search service]
  G -->|reviews path| R[Reviews service]
  G -->|95 percent| V1[Cart v1]
  G -->|5 percent| V2[Cart v2]
```

The third rule is how teams run canary releases and blue-green deployments without telling the client. If you split the reviews service in two next month, only the gateway rules change. Use it when clients should not know your internal layout. The basics of the proxy itself are in [reverse proxies and gateways](/sd/docs/scaling/reverse-proxies-and-gateways).

## Gateway Offloading
```card Gateway Offloading
Problem | Every service repeats the same chores (TLS, token checks, rate limits, logging), in several languages, and the copies drift apart.
Solution | The gateway does these shared chores once, and services receive clean, already-checked requests.
Use when | A feature is needed by every request and does not depend on business data.
Avoid when | The chore needs business rules, which would make the gateway a release bottleneck.
```

The problem: every service needs the same chores. TLS, token checks, rate limits, logging and compression all appear in each service, in several languages, and they drift apart.

Gateway Offloading moves these shared chores into the gateway. Services receive clean, already-checked requests. A fix to the token check ships once. Typical offloaded jobs are TLS termination, authentication, [rate limiting](/sd/docs/reliability/rate-limiting), request logging, and response compression. Use it for features that every request needs and that do not depend on business data. Keep business rules out of it.

```mermaid Offloading: the chores happen once at the gateway, so the service sees a clean request
sequenceDiagram
  participant C as Client
  participant G as Gateway
  participant S as Service
  C->>G: request with token
  Note over G: TLS, token check, rate limit, log
  G->>S: clean request
  S-->>G: response
  G-->>C: compressed response
```

## Gateway Aggregation
```card Gateway Aggregation
Problem | One screen needs data from many services, and a phone that makes five calls pays the slow network round trip five times.
Solution | The client makes one call. The gateway fans out over the fast internal network and returns one combined response.
Use when | A client makes many chatty calls to separate services, especially over slow links.
Avoid when | The services are slow or flaky enough that the gateway would wait on the worst of them with no partial answer.
```

The problem: one screen needs data from many services. A phone that makes five separate calls over a slow mobile network pays the network round trip five times.

Gateway Aggregation lets the client make one call. The gateway fans out to the services over the fast internal network, waits for the replies and returns one combined response. Where calls do not depend on each other, the gateway runs them in parallel. Use it when a client makes many chatty calls to separate services. If aggregation grows heavy, run it as its own service behind the gateway so it does not slow routing and offloading.

```mermaid Aggregation: one call from the phone, and the list calls run in parallel inside
sequenceDiagram
  participant P as Phone
  participant G as Gateway
  participant U as Profile service
  participant O as Orders service
  participant F as Offers service
  P->>G: one call for the home screen
  G->>U: get profile
  U-->>G: profile id
  G->>O: get orders
  G->>F: get offers
  O-->>G: orders
  F-->>G: offers
  G-->>P: one combined response
```

## Backends for Frontends
```card Backends for Frontends
Problem | One general-purpose API must serve phone, web and partner clients that need different data, and every team's change lands in the same deployable.
Solution | Run one backend per user experience, owned by the team that owns that UI. Each may call the same downstream services.
Use when | Clients differ a lot in the data, calls or release speed they need.
Avoid when | One client type is enough, or an API gateway or GraphQL layer already serves all clients well.
```

The problem: a general-purpose API serves a phone app, a web app and a partner at once. Sam Newman, who wrote the pattern up (he credits Phil Calcado, an ex-SoundCloud engineer, with the name), points out that a phone experience often differs sharply from a desktop one: less screen space, so less data to show. He also notes that one general-purpose backend can become a bottleneck for releases, because the changes of many teams land in the same deployable.

Backends for Frontends (BFF) answers with one backend per user experience. The mobile app gets a mobile BFF, the web app a web BFF. Each is owned by the same team as its UI, so the API changes at the pace of the UI. The BFF may call the same downstream services, and it may aggregate. Use it when the clients differ a lot in the data, calls or release speed they need.

```mermaid BFF: each client type gets its own backend over the same services
flowchart LR
  M[Mobile app] --> MB[Mobile BFF]
  W[Web app] --> WB[Web BFF]
  MB --> O[Orders service]
  MB --> P[Profile service]
  WB --> O
  WB --> P
```

| Pattern | Question it answers | Who owns it |
| --- | --- | --- |
| Routing | Which service handles this? | Platform team |
| Offloading | Who does the shared chores? | Platform team |
| Aggregation | How do I save round trips? | Platform or UI team |
| BFF | Do all clients want the same API? | The UI team |

## A worked example: the home screen
Invented numbers. A phone is 100 ms round trip from the data center. The home screen needs the user profile first (20 ms server time), then four lists that depend on the profile id: orders, offers, messages and recommendations. The four lists take 20 ms each. Inside the data center a hop costs about 2 ms.

Without a gateway the phone calls the profile service (100 + 20 = 120 ms), then sends the four list calls in parallel (100 + 20 = 120 ms more): 240 ms, and five requests over the slow link. If it made them one after another it would be 5 x 120 = 600 ms. With aggregation the phone makes one call. The gateway spends 2 + 20 on the profile, then 2 + 20 on the four lists in parallel, so 44 ms inside. Total: 100 + 44 = 144 ms. Against the best the phone could do alone, that is 240 ms down to 144 ms, and five requests down to one. The slow link is crossed once instead of twice, and on a poor connection every extra request is another chance to fail.

```mermaid Time until the home screen is ready, in milliseconds: five calls in a row, five calls with the lists in parallel, and one aggregated call (invented numbers)
xychart-beta
  x-axis [Five calls in a row, Phone sends lists in parallel, One call to the gateway]
  y-axis "milliseconds" 0 --> 600
  bar [600, 240, 144]
```

## What goes wrong: the slowest upstream sets your speed
An aggregating gateway is only as fast as its slowest call. Suppose each of four services answers within 100 ms for 99 percent of calls. The chance that all four are fast is about $0.99^4 = 0.96$ (assuming the services are slow independently of each other), so about 4 percent of home screens are slow, though no single service looks broken. Worse, if the gateway waits forever for one stuck service, threads pile up and the whole gateway stalls (see [circuit breakers](/sd/docs/reliability/circuit-breakers)).

```mermaid Share of screens that wait on at least one slow call, when each service is slow 1 percent of the time
xychart-beta
  x-axis "services called in parallel" [1, 2, 4, 8]
  y-axis "percent of screens that are slow" 0 --> 8
  bar [1.0, 2.0, 3.9, 7.7]
```

The symptom is a p99 at the gateway that is higher than every service's p99. Confirm it with a trace that shows one span per upstream call. The fix is a short timeout per upstream call and a partial answer: return the screen without recommendations rather than no screen.

## When a gateway layer is the wrong tool
A single web app with one backend does not need four layers. Plain routing in your web server is enough. Do not offload business logic: the moment pricing rules live in the gateway, every team depends on its release train. Do not build a BFF per feature either, because many BFFs that copy the same logic all need fixing when it changes. Some duplication between BFFs is a fair price for keeping them independent. Sam Newman suggests extracting shared code, ideally into a service, around the third time you build the same thing.

A gateway is also one more hop, so it adds some latency. It can become a single point of failure and a bottleneck: run several instances, load test it, and size it for peak traffic, not average. Offloaded checks protect nothing if clients can reach a backend directly, so let the backends accept traffic only from the gateway. For BFFs, Microsoft's page adds that if you already use GraphQL with client-specific resolvers, or an API gateway that is enough for your clients, a BFF may add little.

## Common mistake
Using the gateway as a place for logic that "every client needs", until it is a bottleneck owned by nobody.

```resources
docs | Gateway Routing pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-routing | Azure Architecture Center | Describes routing requests to several services or instances through one endpoint, including version splits.
docs | Gateway Offloading pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-offloading | Azure Architecture Center | Moves shared chores such as TLS termination, authentication and throttling into a gateway.
docs | Gateway Aggregation pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-aggregation | Azure Architecture Center | One client request fans out through a gateway and comes back as one response, with advice on timeouts and partial results.
docs | Backends for Frontends pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends | Azure Architecture Center | Explains separate backends per client type and the costs of running several.
article | Pattern: Backends For Frontends | https://samnewman.io/patterns/architectural/bff/ | Sam Newman | Explains why one general-purpose API struggles with mobile and web, and proposes one backend per user experience owned by the UI team.
repo | Backend For Frontend (BFF) pattern | https://github.com/karanpratapsingh/system-design#backend-for-frontend-bff-pattern | Karan Pratap Singh | Short section crediting Sam Newman and saying GraphQL works well as a BFF.
```

```quiz
A phone needs 5 calls to build a screen, each 100 ms on the slow link plus 20 ms of server time. A gateway could make the same 5 calls inside the data center at 2 ms plus 20 ms each, in parallel, after one call from the phone. Which part of the saving is the biggest? | The services do far less work in total ; The phone crosses the slow link once, not five times ; The data center network is faster than a CPU | 1 | The server work is the same either way. What shrinks is the number of slow-link round trips.
Which pattern fits "the mobile and web clients need different data and ship on different schedules"? | Gateway Aggregation of the calls ; Gateway Offloading of the chores ; A BFF per client | 2 | A backend per client type, owned by the UI team, lets each change at its own pace.
An aggregating gateway has a p99 higher than any service behind it. What is the likely reason? | It waits on the slowest of many calls ; The upstream services are cached too heavily ; Each client sends every request twice | 0 | The chance that all parallel calls are fast is lower than for any one, so tail latency grows.
```

```interview
How would you explain the difference between gateway routing and gateway aggregation? | Routing puts one endpoint in front of all the services, and the gateway reads the path, a header or the version and forwards each call, so a client never learns the internal layout. Aggregation goes further: the client makes one call and the gateway fans out to several services over the fast internal network, runs independent calls in parallel and returns one combined response. In the worked example the home screen goes from 240 ms and five requests to 144 ms and one request. Offloading is the third one, where the gateway does the shared chores such as TLS, token checks and rate limits once.
When would you give each client type its own backend, and what does it cost? | I would use Backends for Frontends when clients differ a lot in the data, calls or release speed they need, as a phone app and a web app usually do. Each one is owned by the team that owns its UI, so the API changes at the pace of the UI, and a general purpose backend stops being a bottleneck for releases. The cost is duplication, because many backends that copy the same logic all need fixing when it changes, and some duplication is a fair price for keeping them independent. Sam Newman suggests extracting shared code, ideally into a service, around the third time you build the same thing.
Our mobile release was blocked because the web team changed a field in the shared API. How do you stop this from happening again? | That is the release coupling a general purpose backend creates: the changes of many teams land in the same deployable, so a field the web team needs can block the mobile app and rolling it back would break web. The fix is a backend per user experience, with a mobile BFF owned by the same team as that UI, so the API changes at the pace of the UI, while both BFFs call the same downstream services. The cost is duplication, because BFFs that copy the same logic all need fixing when it changes, and a BFF per feature is worse, so I would extract shared code, ideally into a service, around the third time I build the same thing. As a stopgap, gateway routing can send a share of calls, say 5 percent, to version 2 of a service while the rest stay on version 1.
```

```story
A retail app draws its home screen with seven calls to seven services, and shoppers on weak signal stare at a spinner. The team adds a mobile gateway that makes one call and does the fan-out inside the data center. The spinner time drops from seconds to under one. Then the web team asks for a different shape of data, and the shared gateway starts to creak.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```

# sidecar-and-ambassador | Sidecar and Ambassador | 2 | 10
A sidecar is a helper process that runs next to your application and shares its life, so common chores live outside the app code. An ambassador is a helper with one job, sending the application's network calls for it, and it is often deployed as a sidecar.

## The Sidecar pattern
```card Sidecar
Problem | Apps need logging, monitoring and networking help. Building it into each app means one version per language, and a shared remote service adds a network call.
Solution | Run a helper process or container next to each app instance, sharing its life cycle and talking over localhost or shared files.
Use when | Many services or languages need the same cross-cutting chore.
Avoid when | You have a few services in one language (a library is simpler), or every millisecond counts.
```

The problem: apps need logging, monitoring, configuration and networking help. If you build these into each app, you need a version for every language, and a bug in one library can crash the app. If you build them as one shared remote service, every call crosses the network.

The Sidecar pattern puts the helper in its own process or container on the same host, one helper per application instance. Like a motorcycle sidecar, it is attached to the main app and is created and retired with it. The app and sidecar talk over localhost or shared files, so the delay is tiny, and a Python app and a Go app can use the same sidecar.

1. The platform starts the app and its sidecar together, on one host. In Kubernetes the shared unit is called a pod: a small group of containers that always run on the same machine and start and stop together.
2. The app writes logs to a local file or port, and the sidecar ships them to the logging system.
3. If the sidecar crashes, the platform restarts it. The app's code does not crash with it, though calls that need the sidecar fail until it is back.
4. To upgrade the log shipper, you roll out a new sidecar image and leave the app alone.

```mermaid Sidecar: the app and its helper share one host and one life cycle
flowchart LR
  subgraph Host
    A[App] -->|localhost or files| S[Sidecar]
  end
  S --> L[Logging system]
```

Use it for cross-cutting chores that every service needs and that work the same in any language.

## The Ambassador pattern
```card Ambassador
Problem | Apps must call remote services with retries, timeouts, TLS and routing, and legacy apps may be impossible to change.
Solution | Place an out-of-process proxy next to the client. The app calls localhost, and the ambassador adds the networking behaviour.
Use when | You need to bolt resilience and security onto code you cannot or will not change.
Avoid when | The calls are not safe to repeat and you cannot turn retries off, or the extra hop costs too much.
```

The problem: apps must call remote services safely. That means retries, timeouts, [circuit breaking](/sd/docs/reliability/circuit-breakers), TLS and routing. Legacy apps may be hard or impossible to change.

An ambassador is an out-of-process proxy placed next to the client. The app calls `localhost:9000`. The ambassador adds TLS, retries, metrics and routing, and forwards the request to the real service. You can add resilience to an app without editing it. Use it to bolt modern networking onto code you cannot or will not change.

```mermaid Ambassador: the app calls localhost and the proxy handles the remote call
flowchart TD
  subgraph Host
    A[App] -->|localhost 9000| B[Ambassador]
  end
  B -->|TLS and retries| R[Remote service]
```

Its first cost is extra latency from one more hop. The second is risk: an ambassador that retries blindly can repeat a payment, so retries are safe only for idempotent calls (calls that give the same result when repeated). Let the app pass a header that turns retries off.

## Service mesh in one paragraph
A service mesh is the sidecar idea applied to every service at once. A small proxy sits next to each service instance, and all traffic in and out goes through it. A central control plane pushes rules to those proxies: who may call whom, how to retry, how to split traffic. Istio's architecture page describes exactly this split: a data plane of Envoy proxies deployed as sidecars, and a control plane that configures them. Istio also offers an ambient mode that does not put a proxy in every pod, so a mesh does not always mean sidecars. The mesh gives you encryption between services, retries and traffic metrics without changing code. It also gives you one more system to run, upgrade and debug.

```mermaid A mesh: a proxy beside every service carries the traffic, and a control plane pushes rules to the proxies
flowchart TD
  CP[Control plane] -.->|rules| PA[Proxy beside A]
  CP -.->|rules| PB[Proxy beside B]
  SA[Service A] --> PA
  PA -->|encrypted call| PB
  PB --> SB[Service B]
```

## A worked example: 40 services, 3 languages
Invented numbers. A company has 40 services in Java, Go and Python. Each needs mutual TLS, retries and request metrics. With client libraries, that is 3 libraries to build and 40 services to redeploy for every fix. Say the retry bug fix takes 2 hours of work per service: 40 x 2 = 80 hours.

With sidecars, there is one proxy image. The fix is one image rollout. The cost is memory: if each service runs 10 copies, that is 400 running instances. At 50 MB per proxy, 400 x 50 MB = 20,000 MB, about 20 GB of RAM across the fleet, plus a small added delay on each call. The sidecar wins when many services and languages share the chore. For three services in one language, a library costs less.

| | Client libraries | One sidecar proxy |
| --- | --- | --- |
| Things to build | 3 libraries, one per language | 1 proxy image |
| Work to ship a retry fix | 40 services, about 80 hours | 1 image rollout |
| Fleet memory cost | Inside each app, no extra process | 400 instances times 50 MB, about 20 GB |
| Extra delay per call | None | A local hop to the proxy |

## What goes wrong: the sidecar that starves its app
The sidecar shares the host's CPU and memory. A log shipper that buffers too much, or a proxy under a traffic spike, can take the resources the app needs. The symptom is an app that slows or gets killed for memory while its own code looks fine. Confirm it by comparing resource use per container, not per pod, and by checking restart reasons. Set explicit CPU and memory limits for the sidecar. Also watch startup order: if the app starts before its proxy is ready, its first calls fail. Kubernetes 1.33 and later have native sidecar containers that start before the main container and stop after it, which removes this race.

## When sidecars are the wrong tool
A tiny system with a few services does not need a mesh or per-instance helpers. A shared library is simpler, has no extra hop and integrates more deeply with the language. A sidecar also suits poorly where every millisecond counts and the extra process hop matters, or where a helper needs to be shared by many apps and needs its own scaling. In that case a separate service is the better shape.

## Common mistake
Putting heavy business logic into a sidecar, so a "helper" becomes a hidden second application that nobody owns.

```resources
docs | Sidecar pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar | Azure Architecture Center | Defines a helper deployed with the main app in a separate process, sharing its life cycle, with language independence as a main benefit.
docs | Ambassador pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/ambassador | Azure Architecture Center | Describes a proxy next to the client that handles retries, routing and TLS, and warns that retries are safe only for idempotent operations.
docs | Istio architecture | https://istio.io/latest/docs/ops/deployment/architecture/ | Istio | Explains the data plane of Envoy sidecar proxies and the control plane that configures them.
repo | Service mesh | https://github.com/karanpratapsingh/system-design#service-mesh | Karan Pratap Singh | Short overview of why a mesh helps as services multiply.
```

```quiz
What does a sidecar share with its main application? | Its programming language and runtime ; Its own private database copy ; Its life cycle | 2 | It is created and retired with the app, on the same host.
40 services each need a retry fix at 2 hours of work per service. A shared sidecar needs one rollout. About how many hours of per-service work does the sidecar avoid? | About 80 hours ; About 40 hours in total ; About 2 hours in all | 0 | 40 services x 2 hours = 80 hours of separate work.
An ambassador retries any failed call up to 3 times. Which of the app's calls is it unsafe for? | Fetching a product page ; Charging a card ; Reading a user's name | 1 | A non-idempotent call such as a card charge can be applied twice, while reads give the same result when repeated.
```

```interview
How would you explain a sidecar? | I run a helper process or container next to each app instance, on the same host, sharing its life cycle, and the two talk over localhost or shared files. Like a motorcycle sidecar, it is created and retired with the main app. A Python app and a Go app can then use the same helper, and upgrading the log shipper means rolling out a new sidecar image and leaving the app alone. Use it for cross cutting chores that every service needs and that work the same in any language.
When would you choose a sidecar over client libraries, and what does it cost? | I would choose a sidecar when many services and languages share the same chore. In the worked example 40 services in three languages would need three libraries and 40 redeploys for every fix, at 40 times 2 hours, about 80 hours, while a sidecar is one image rollout. The cost is memory: 400 running instances at 50 MB per proxy is about 20 GB across the fleet, plus a small delay on each call. For three services in one language a library costs less.
An app slows down or gets killed for memory while its own code looks fine. What do you check? | I would compare resource use per container rather than per pod, and check the restart reasons, because the sidecar shares the host's CPU and memory and a log shipper that buffers too much can take what the app needs. The fix is explicit CPU and memory limits for the sidecar. I would also watch startup order, since an app that starts before its proxy is ready fails its first calls, and Kubernetes 1.33 and later has native sidecar containers that start before the main container.
```

```story
A platform team must add encrypted service-to-service calls to forty services written in three languages, and the security audit is due in a month. Rewriting each service is impossible. They run a small proxy beside every instance, and traffic is encrypted without touching one line of application code. Then one proxy eats its pod's memory and the app next to it gets killed.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```

# domain-driven-design | Domain-Driven Design Basics | 2 | 12
Domain-driven design puts the business model at the centre and splits a large system into bounded contexts, each with its own language, model and database. Inside a context, aggregates set the consistency boundary, and domain events carry change to the other contexts.

## Ubiquitous language
A ubiquitous language is the shared vocabulary that developers and domain experts use in conversation, documents and code. Eric Evans made it a core practice of domain-driven design (DDD): inside one context, a concept has one name, and the code uses that name too.

Without it, the business says "cancelled order", the database says `status = 'X'`, and every conversation needs a translation. Bugs grow in those gaps. With it, a class, a table column and a sentence in a meeting all say the same thing.

The language is local, not global. Billing calls the party who pays the "customer", and cares about tax ID and credit limit. Shipping calls the party who receives the parcel the "customer", and cares about address and route. Both are right inside their own boundary. Trying to make one word serve both is where the confusion starts.

## Bounded context
A bounded context is the boundary inside which one model and one ubiquitous language apply. Evans' conclusion, quoted by Martin Fowler, is that "total unification of the domain model for a large system will not be feasible or cost-effective". A model has to be internally consistent to be useful, and a single model of a whole company cannot stay consistent.

So each context owns its model and its database. No other context reads its tables. If shipping needs to know that an order was paid, it listens for an event or calls an API; it does not join against billing's `customer` table. That rule is what makes the boundary real. A shared table with columns for both teams means every change is negotiated twice, and neither model can evolve alone.

Fowler recalls an electricity utility where "meter" meant the physical device, the connection between grid and location, or the connection between grid and customer. Each meaning was clear to the people using it, and each would have broken the others' model. "Customer" and "product" cause the same trouble in most companies.

```mermaid One word, two contexts: each side keeps its own model and its own database
flowchart TD
  B[Billing] --> BC[Customer: tax ID, credit limit]
  BC --> BD[(Billing database)]
  S[Shipping] --> SC[Customer: address, route]
  SC --> SD[(Shipping database)]
  BD -.->|CustomerPaid| SD
```

## Entities and value objects
Two kinds of object live inside a context.

An entity has an identity and a life cycle. An order is the same order after its address changes, so it gets an ID and its attributes can change over time.

A value object has no identity of its own. It is compared by its values and replaced when it changes: an amount of money with a currency, a postcode, a delivery address. Two addresses are equal when every field matches, and there is no "address number 7" to look up. Value objects are usually immutable, which also makes them safe to share between threads.

## Aggregates and aggregate roots
An aggregate is a cluster of objects that changes as one unit, and the aggregate root is the one object outside code may hold. Fowler's example is an order with its line items: separate objects, treated as one.

The root is the only door. Calls to add a line, change a quantity or apply a discount go to the order, and the order checks its own rules before it changes. References from outside go by ID: an invoice stores the order ID, not a pointer into the order's line items. Loading and saving work on the whole aggregate, and one transaction changes one aggregate. Fowler puts it plainly: transactions should not cross aggregate boundaries.

The reason is the invariant, a rule that must hold after every change. For an order, the total must stay within the customer's credit limit. If any code could edit a line item directly, the total could drift past the limit with no single place to stop it. The root also decides what belongs inside. Keep the cluster small, because every load and save touches all of it.

Consistency between aggregates is eventual. Placing an order reserves stock in the inventory aggregate by sending an event, not by writing inventory rows in the same transaction. If the two writes must both succeed or both fail, that is a sign the boundary is wrong, or a job for a compensating transaction (see [compensating transactions](/sd/docs/cloud-messaging/compensating-transactions)).

```mermaid An order aggregate: outside code reaches the root by ID, and the root guards its lines
flowchart TD
  I[Invoice] -->|order ID| O[Order root]
  O --> L[Line items]
  O --> A[Delivery address]
  O --> P[Product, by ID]
  class O focus
```

## Domain events between contexts
A domain event is a record that something happened in the domain, named in the past tense: OrderPlaced, PaymentCaptured, ShipmentDispatched. The context that owns the aggregate publishes the event after its transaction commits.

Other contexts subscribe and update their own models. Billing hears OrderPlaced and opens an invoice; shipping hears PaymentCaptured and schedules a pickup. Neither reads the other's database, so each keeps its own meaning of "customer".

Delivery is usually at-least-once, so a handler may see the same event twice and must be idempotent (see [delivery guarantees](/sd/docs/async/delivery-guarantees)). Keep the event about the fact, not about your table shape. An event that mirrors internal columns couples every consumer to your next migration.

## Context map and anti-corruption layer
A context map is the drawing of the contexts and the relationships between them. Microsoft's guide lists the common relationships: customer-supplier, where an upstream context provides data and the two teams agree a contract; open host service with a published language, where the upstream publishes a stable API and format; anti-corruption layer; and separate ways, where two contexts do not integrate at all.

An anti-corruption layer (ACL) is the translation boundary. The downstream context speaks its own model, and the layer turns each call into the upstream form and each reply back. A legacy `CUST_STAT = 'X'` becomes `status: "closed"` before your code sees it. The [strangler fig lesson](/sd/docs/cloud-architecture/strangler-fig) covers how the layer works and what it costs, so this lesson only places it on the map.

## Bounded contexts and microservice boundaries
A bounded context is a model boundary. A microservice is a deployable unit. They often line up one to one, and that is the useful default, but they are not the same thing. A context can start as a module inside a monolith and become a service when its team or its load needs one. Two contexts can share a service for a while if the split is not worth the network calls yet.

The wrong method is to derive services from nouns or tables. One service per entity gives you services that cannot complete a single business operation without calling three others, which is the chatty design described in [microservices](/sd/docs/scaling/microservices). Derive the boundary from a context and a business capability, then decide how to deploy it. Microsoft adds the team angle: align ownership with the contexts, or a context that spans many teams will keep changing its model to satisfy all of them.

## Event storming to find the boundaries
Event storming, a workshop format from Alberto Brandolini, finds contexts before anyone writes code. The room holds domain experts and developers, and a long roll of paper becomes a timeline.

1. Everyone writes domain events in the past tense on orange notes and sticks them in time order: OrderPlaced, PaymentFailed, OrderShipped.
2. The group adds the commands that cause each event (blue), the people or systems that issue them (yellow), the policies that react to an event (purple) and the screens that read the result (green).
3. Disagreements and unknowns go on red notes as hotspots.
4. Clusters of events that share vocabulary, data and rules become candidate bounded contexts. The same word with two meanings in two clusters is a boundary signal, not a naming problem.

A session of two to four hours on one business flow is enough to draw a first map. The output is a shared picture and a list of questions, not a schema.

## A worked example: two writers, one credit limit
Invented numbers. Order O-4471 has a credit limit of 1,000, a current total of 900 and version 12, so it has 100 of headroom. Two requests arrive at the same moment, each adding a line item of 80. Both read the order before either writes.

1. Request A reads version 12, total 900. It adds 80, gets 980, checks 980 against the limit of 1,000 and passes.
2. Request B reads the same version 12 and the same total 900. It also computes 980 and passes.
3. Without a version check, both write. The stored lines now hold 900 + 80 + 80 = 1,060, which is 60 over the limit, and no request saw a violation.

With one transaction per aggregate and an optimistic version check, the write carries the version it read: `UPDATE orders SET total = 980, version = 13 WHERE id = 'O-4471' AND version = 12`.

| Step | Request A | Request B |
| --- | --- | --- |
| Read | version 12, total 900 | version 12, total 900 |
| Check | 900 + 80 = 980, under 1,000 | 900 + 80 = 980, under 1,000 |
| Write | 1 row changed, now version 13 | 0 rows changed, the version moved |
| Retry | none | re-reads version 13, total 980 |
| Result | line accepted | 980 + 80 = 1,060, so the line is rejected |

A wins, B re-checks against fresh data and fails by the same 60. The final total is 980 with 20 of headroom, and the invariant held. The version column is the same optimistic check used for a single row in [transactions and isolation](/sd/docs/data/transactions-and-isolation); the aggregate is what makes it cover the total and its lines together.

```mermaid Two writers, one aggregate: the version check lets one in and sends the other back to re-check
sequenceDiagram
  participant A as Request A
  participant B as Request B
  participant O as Order store
  A->>O: read O-4471, version 12, total 900
  B->>O: read O-4471, version 12, total 900
  A->>O: write total 980 where version 12
  O-->>A: 1 row, now version 13
  B->>O: write total 980 where version 12
  O-->>B: 0 rows, stale read
  B->>O: read again, version 13, total 980
  O-->>B: 980 plus 80 is 1,060
  Note over B: over the limit, reject the line
```

## What goes wrong: the aggregate that swallows the company
The common failure is an aggregate that grows until it covers everything a checkout touches: the order, the customer's credit balance, stock levels and the invoice. Every checkout now locks the same customer row, so unrelated orders queue behind each other. Under load the symptom is rising lock wait time and transaction timeouts, while CPU looks idle. Confirm it by looking at the rows and tables one transaction touches, and at lock waits on the hottest row.

The fix is to keep the invariant inside the aggregate that owns it, and to coordinate across aggregates with events and a compensating action. A distributed transaction across services does not fix this; it spreads the same lock over a network.

## When DDD is the wrong tool
DDD earns its cost where the rules are complex, they change often, and the people who know them talk a different language from the people who write the code. Insurance pricing, logistics routing and billing fit. A form over a table usually does not.

For simple create, read, update and delete screens, a plain CRUD service with a schema is cheaper to build and easier to read. Tactical DDD brings repositories, factories, events and a mapping layer, and none of it pays for itself when the only rule is "store this field". Microsoft calls these generic subdomains, problems the industry has already solved, such as user accounts or a call centre, and suggests using an existing product or standard solution rather than building one.

Start with the language and the boundaries. Add aggregates and events where a real invariant or a real integration needs them, not on every table.

## Common mistake
Using "bounded context" as another word for a microservice, a team or a database schema, and then building one canonical customer model that every context must reuse. That recreates the single big model the boundary was meant to remove.

```resources
docs | DDD Reference | https://www.domainlanguage.com/ddd/reference/ | Eric Evans | Evans' own short summary of every DDD pattern and definition, free under CC BY, including bounded context, entity, value object, aggregate and domain event.
article | Bounded Context | https://martinfowler.com/bliki/BoundedContext.html | Martin Fowler | Explains why a large domain needs several models, with the meter and customer examples, and introduces the context map.
article | DDD_Aggregate | https://martinfowler.com/bliki/DDD_Aggregate.html | Martin Fowler | Defines an aggregate as a cluster with one root, loaded and saved whole, with transactions that do not cross its boundary.
docs | Using domain analysis to model microservices | https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis | Azure Architecture Center | Walks from domain analysis to bounded contexts and a context map, with the drone delivery example and the relationship patterns.
article | Key Terms in Domain-Driven Design | https://bytebytego.com/guides/key-terms-in-domain-driven-design/ | ByteByteGo | A one-page summary of entity, value object, aggregate, repository, factory, domain service and domain event.
article | Event Storming | https://www.eventstorming.com/ | Alberto Brandolini | The origin site for the workshop, describing the timeline of domain events and how a group finds boundaries together.
```

```quiz
Billing and shipping both say "customer", but one means the party who pays and the other the party who receives the parcel. What does DDD say to do? | Build one shared customer model with every field both teams need ; Let each context keep its own customer model and database ; Rename the word in one team so only one meaning survives | 1 | Each bounded context keeps a model that is consistent inside its own language, and integrates through an API or events.
An order has total 900, version 12 and a credit limit of 1,000. Two requests each add a line of 80 and both read version 12 first. With one transaction per aggregate and a version check, what happens? | Both commit and the total becomes 1,060 ; One commits at 980 and the other re-reads and is rejected ; Both retry until the total settles at 980 | 1 | The second write matches no row, so it re-reads 980 and its 1,060 fails the limit; the limit holds.
A team plans one microservice for each database table. Why is that a poor source of boundaries? | Tables change less often than the services that read them ; A business operation then spans many services and their data ; Microservices are not allowed to own database tables | 1 | Boundaries come from a context and a business capability; splitting by table produces chatty services that cannot finish one operation alone.
```

```interview
How would you explain a bounded context and why a company needs several? | A bounded context is the boundary inside which one model and one ubiquitous language apply, and it owns its model and its database. A large company cannot keep one model consistent, because words like customer, product and meter mean different things to different teams, and Evans says total unification of the model is not feasible or cost effective. So billing keeps a customer with a tax ID and a credit limit, shipping keeps a customer with an address and a route, and they integrate through an API or domain events instead of a shared table. The test is the language: when the meaning of a core word changes, the model should change with it.
What is an aggregate, and why should one transaction change only one? | An aggregate is a cluster of objects treated as one unit, with one aggregate root as the only door from outside, and outside references go by ID. The root enforces the invariant, for example that an order total stays within the credit limit, so if any code could edit a line item directly the total could drift past the limit. Loading and saving work on the whole aggregate, and Fowler says transactions should not cross aggregate boundaries, because a transaction over several aggregates locks rows other teams and requests need. Consistency between aggregates is eventual, through domain events or a compensating transaction.
Two checkout requests read the same order at version 12, total 900, and each adds 80 against a limit of 1,000. How do you keep the limit? | I would make the order the aggregate root and write with the version I read: update the total to 980 and the version to 13 where the version is still 12. The first request changes one row, so it wins. The second changes zero rows, which tells it the data moved, so it re-reads version 13 at 980 and computes 1,060. That is over the limit, so it rejects the line instead of committing. Without the version check both writes pass their own check against 900, and the stored total reaches 1,060, 60 over the limit.
```

```story
A shop's billing team and shipping team each build a "customer". The shared table grows to sixty columns, half of them null for either team, and a two-week release waits on the other team's approval. They split the table, give each side its own model and database, and let a paid event cross the gap. The release train separates, and the arguments about what "customer" means stop being arguments.
```

```adapted
DDD Reference (Eric Evans) | https://www.domainlanguage.com/ddd/reference/ | CC BY 4.0
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis | CC BY 4.0
```

# strangler-fig | Strangler Fig, Anti-Corruption Layer and Messaging Bridge | 2 | 14
The Strangler Fig pattern replaces an old system a slice at a time instead of all at once. The Anti-Corruption Layer keeps the old design from leaking into the new one, and the Messaging Bridge joins old and new messaging systems while both run.

## Strangler Fig
```card Strangler Fig
Problem | A big old system is risky to rewrite in one go, and patching it forever is worse.
Solution | Put a facade in front of the old system and move one slice of behaviour at a time to the new system by changing facade rules. Switch the old system off when it gets no traffic.
Use when | You can intercept requests, and the system is large enough that a one-night cutover is too risky.
Avoid when | The system is small, or you cannot intercept or change the legacy system at all.
```

Martin Fowler named the idea after the strangler figs he saw in the rain forests of Queensland on a holiday in 2001. His first post, a couple of years later, was titled Strangler Application. He later renamed it Strangler Fig Application, because the word strangler has connotations of violence, and the new title stresses the botanical origin of the metaphor. The vine grows on a host tree, slowly takes over, and in the end the tree may die and leave the fig in its shape. He compares it with how he and his colleagues modernize legacy software: gradually, with small additions built on top of the old system. The plan to rebuild everything, he says, goes down in flames most of the time, since replacing a serious system takes long, users cannot wait for new features, and it is hard to work out the details of what the old system really does.

The problem: a big old system is risky to rewrite, but patching it forever is worse.

1. Put a facade, such as a proxy or gateway, in front of the legacy system. All clients now go through it. At first it forwards everything to the old system.
2. Pick one small piece of behavior, for example "order history", and build it in the new system.
3. Change a facade rule so that order-history requests go to the new system. The rest still go to the old one.
4. Repeat, slice by slice. Roll back a slice by flipping its rule, as long as the old system still has the data that slice wrote. If the new system owns the data, keep a copy flowing back to the old one until you trust the slice.
5. When the old system receives no traffic, switch it off. Then remove the facade, or keep it as an adapter for old clients.

```mermaid Strangler Fig: the facade sends one slice to the new system and the rest to the old one
flowchart LR
  C[Clients] --> F[Facade]
  F -->|order history| N[New system]
  F -->|everything else| L[Legacy system]
  class N good
```

The facade is the same routing idea as [gateway routing](/sd/docs/cloud-architecture/gateways-and-bff). The difference is that its rules change over months as ownership moves. The facade must keep up with the migration, and like any gateway it must not become a single point of failure or a bottleneck.

## Data is the hard part
Moving code is easy compared with moving data. During the migration, both systems may need the same records. Choose one owner for each slice of data. Common ways to keep the other side current are to read through the owner's API, to copy changes with events, or to run a one-time copy before the cutover. Both systems writing the same table at once is the path to subtle corruption. Pick slices along seams in the business, such as "invoices" or "search", so that each takes its data with it.

## Anti-Corruption Layer
```card Anti-Corruption Layer
Problem | The new system must call an old or foreign one with a confusing model, and the new design slowly picks up the same problems.
Solution | A translation layer maps each call into the legacy form and each reply back, so the new code only ever speaks its own model.
Use when | You integrate with a legacy system, vendor API or partner that you do not control or that may change.
Avoid when | Both sides already share the same meaning of things, so the layer is just extra latency and upkeep.
```

The problem: the new system must call the old one, and the old one has a confusing schema and odd rules. If your new code speaks the old language, its design slowly picks up the same problems.

An Anti-Corruption Layer (ACL) is a translation layer between two subsystems that do not share the same meaning of things. The new system always speaks its own model. The ACL turns each call into the legacy form, and turns each reply back. Eric Evans first described the idea in domain-driven design. For example, the old system returns `CUST_STAT = 'X'`, and the ACL maps it to `status: "closed"` before the new code sees it.

```mermaid Anti-Corruption Layer: translation happens in one place between the two models
flowchart TD
  N[New service] -->|own model| T[Translation layer]
  T -->|legacy form| L[Legacy system]
  L -->|CUST_STAT X| T
  T -->|status closed| N
```

Use an ACL when you integrate with a system you do not control or do not trust to stay stable: a legacy system, a vendor's API, a partner. The layer adds a service to run and some latency, and it needs its own tests, since a translation bug looks like a data bug everywhere else.

## Messaging Bridge
```card Messaging Bridge
Problem | Systems that talk through different messaging products (say RabbitMQ and Amazon SQS) cannot exchange messages, and rewriting them to use HTTP means changing and retesting both sides.
Solution | A bridge component connects to both messaging systems, pulls messages from one and pushes them to the other without changing the payload.
Use when | You must join legacy and new systems with little change, or migrate endpoints between messaging products one at a time.
Avoid when | The call is synchronous and needs an immediate reply, or one side relies on a feature the other lacks.
```

This is the messaging side of living with two systems during a migration. After a merger or a move to the cloud, a company often runs two messaging products. The old estate might use RabbitMQ and the new one Amazon SQS. Making each app call the other over HTTP means editing and retesting both, hosting secure endpoints, and writing retry code for flaky networks.

A Messaging Bridge avoids that. It is a small component that connects to both systems at once.

1. The old app keeps sending to a designated queue on its own messaging system.
2. The bridge reads each message and writes it, payload unchanged, to a queue on the other system.
3. The new app reads from its own queue as usual. Ideally neither app knows the other, or the bridge, exists. The only setup is that the old app sends to a designated queue.

```mermaid Messaging Bridge: messages cross between two messaging systems and the apps never change
flowchart TD
  A[Old app] --> Q1[Queue on RabbitMQ]
  Q1 --> B[Bridge]
  B --> Q2[Queue on SQS]
  Q2 --> C[New app]
```

Because each app keeps its own transport, you can move endpoints one at a time, on your own schedule. The price is that the bridged route gets only the features both systems share, and it must respect the tighter limit of the two. Microsoft's page gives an example: a 4 MB limit in MSMQ against 64 KB in Azure Storage queues. Look up the limits of your own two products, since they differ. If one side relies on distributed transactions (a transaction that spans two systems and either commits in both or in neither) to avoid processing a message twice, the bridge must drop duplicates itself. A bridge can resend a message after a failure, so delivery is at-least-once (see [delivery guarantees](/sd/docs/async/delivery-guarantees)). The bridge is also one more thing that must stay up, so scale it out with [Competing Consumers](/sd/docs/cloud-messaging/competing-consumers) where the load needs it.

Mind the in-flight messages. Messages already waiting on the old system, including those in an error queue waiting for a retry, must still reach their endpoint after it moves. Keep the bridge until those are delivered, and not only until the last endpoint has moved.

## A worked example: 10 slices, 20 months
Invented numbers. A billing monolith has 10 features. The team estimates 2 months to move each. A full rewrite would show nothing for 20 months and then switch over in one night. With a strangler approach, slice 1 (invoice PDFs) goes live in month 2 for 5 percent of traffic, then 100 percent.

Say a bug appears in slice 4, found when 10 percent of its traffic is on the new code. One rule change sends its requests back to the old system within minutes, and only 10 percent of one feature saw the bug (any records the new code wrote in that time have to be copied back or repaired). In the rewrite plan, the same bug would hit 100 percent of all features on the night of the switch. To keep the numbers simple, assume the strangler plan also takes 20 months. In real projects it often takes a bit longer, because of the facade and the temporary code, but each month ships value and carries a small slice of the risk.

```mermaid Share of the billing features running on the new system by month, for a strangler plan against a rewrite (invented numbers)
xychart-beta
  x-axis "month" [0, 4, 8, 12, 16, 20]
  y-axis "percent of features on the new system" 0 --> 100
  line "strangler, 2 months per slice" [0, 20, 40, 60, 80, 100]
  line "rewrite, one switch at the end" [0, 0, 0, 0, 0, 100]
```

## What goes wrong: the migration that never ends
The common failure is stopping at 70 percent. The easy slices move, the hard, tangled ones wait, and the team now runs two systems plus a facade forever. Costs rise because everything must be maintained twice. The symptom is that the legacy traffic share stops falling for several months. Confirm it by graphing the share of requests handled by each system. Set a date for switching the old system off, and tackle one hard slice early so risk is known.

## When Strangler Fig is the wrong tool
If the system is small, a clean rewrite may be faster than building a facade and sync paths. If requests cannot be intercepted, or you cannot change the legacy system at all (no source code and no other integration point such as its database), you cannot redirect or disable migrated features, and a different approach is needed. If the old system is being switched off for good because the business is ending, nothing needs migrating at all.

## Common mistake
Letting the new system adopt the old data model "for now", so the legacy design is copied into the replacement. The same goes for messages: the bridge moves bytes and does not translate them. If the old payload shape is confusing, do not let the new consumers learn it. Put an Anti-Corruption Layer in front of the new consumer (or a separate translating step after the bridge) so the bridge stays a plain relay.

```resources
article | Strangler Fig | https://martinfowler.com/bliki/StranglerFigApplication.html | Martin Fowler | Tells the origin of the name and argues for gradual modernization over a one-shot replacement.
docs | Strangler Fig pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig | Azure Architecture Center | Walks through the facade, the gradual shift of requests and the final removal of the legacy system.
docs | Anti-Corruption Layer pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer | Azure Architecture Center | Describes a translation layer between subsystems with different semantics and its latency and upkeep costs.
docs | Messaging Bridge pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/messaging-bridge | Azure Architecture Center | Describes a component that relays messages between two messaging systems without changing the payload, and warns about lost features, size limits and in-flight messages.
```

```quiz
A bridge joins a queue with a 4 MB message limit to one with a 64 KB limit. What is the safe maximum size on the bridged route? | 4 MB, the larger of the two ; 64 KB, the smaller of the two ; Any size, since the bridge splits messages | 1 | A message must fit both systems, so the tighter limit applies.
A rewrite takes 20 months and the team ships nothing until then. What does the strangler approach change? | Ships slices as they finish ; Skips testing the data ; Shortens the total to 10 months | 0 | Total time is about the same in this example; the difference is that value and risk arrive slice by slice.
The new billing service must read customer status from a legacy table where 'X' means closed. Where should the mapping from 'X' to 'closed' live? | In every new service that reads the table ; In one translation layer between the two systems ; In the legacy table, by renaming the value | 1 | One layer keeps the legacy meaning out of the new code; renaming the legacy value would need changes to a system you may not control.
Both the old and new systems now write the invoices table during a migration. What is the usual fix? | Let both write and reconcile the table nightly ; Lock the table for the whole migration period ; Pick one owner per slice of data and copy from it | 2 | Two writers cause subtle corruption, so each slice of data gets one owner and the other side reads or copies.
```

```interview
How would you explain the strangler fig pattern? | I put a facade, such as a proxy or gateway, in front of the legacy system and forward everything to it at first. Then I pick one small piece of behavior, build it in the new system, and change a facade rule so those requests go to the new code while the rest still go to the old one. I repeat slice by slice, and when the old system receives no traffic I switch it off and remove the facade or keep it as an adapter for old clients. Fowler named it after the vine that grows on a host tree and in the end leaves the fig in its shape.
When would you add an anti-corruption layer during a migration, and what does it cost? | I would add one whenever the new system must call an old or foreign system with a confusing model, because if the new code speaks the old language its design slowly picks up the same problems. The layer turns each call into the legacy form and each reply back, so for example CUST_STAT of X becomes status closed before the new code sees it. It costs a service to run, some latency, and its own tests, since a translation bug looks like a data bug everywhere else.
The share of traffic on the legacy system has stopped falling for several months. What do you check? | I would graph the share of requests handled by each system, because the common failure is stopping at 70 percent when only the hard, tangled slices are left, and the team then runs two systems plus a facade forever. I would also list every dependency that crosses the boundary and check that each slice of data has one owner, since both systems writing the same table is the path to subtle corruption. Then I would set a date for switching the old system off and tackle one hard slice early so the risk is known.
```

```story
A bank's 15-year-old core system cannot be switched off, but each change takes months. The team puts a proxy in front, builds the statement page as a new service, and sends 5 percent of customers to it. When complaints stay flat, they send 100 percent. Four years later most of the old system is silent.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```

# bulkhead-throttling-health | Bulkhead, Throttling and Health Endpoint Monitoring | 2 | 12
Three habits keep one problem from taking down everything. Bulkheads wall off resources, throttling limits how much any one caller can use, and health endpoints tell the platform when an instance is sick or not ready.

## Bulkhead
```card Bulkhead
Problem | Services share threads, connections and memory, so one slow dependency or noisy consumer drains the shared pool and unrelated work fails.
Solution | Split resources into isolated pools, queues or instance groups with hard caps, one per dependency, tenant or priority class.
Use when | A critical flow such as checkout must survive trouble in a less critical one, or one big tenant must not starve the rest.
Avoid when | A small app has one dependency, since a half-empty pool cannot lend capacity to a busy one.
```

The problem: services share threads, connections and memory. One slow dependency or one noisy consumer drains the shared pool, and unrelated work fails.

The Bulkhead pattern splits resources into isolated pools, like the sealed sections of a ship, so a leak floods one section only. [Circuit breakers](/sd/docs/reliability/circuit-breakers) introduced the idea with thread pools per dependency. The same idea works at larger scales.

1. Pick the units that can fail separately: a dependency, a tenant, a priority class.
2. Give each unit its own pool, queue or instance group with a hard cap.
3. When a pool is full, requests to that unit wait briefly or fail fast. Other units keep their own pools. Only what you actually split is isolated: threads in one process still share CPU and memory, so use separate containers or instances when you need stronger walls.

```mermaid Bulkhead: the slow search backend can only exhaust its own pool
flowchart LR
  R[Requests] --> A[Search pool 80]
  R --> B[Checkout pool 20]
  A --> S[Slow search backend]
  B --> K[Checkout backend]
  class S bad
  class A warn
```

Use bulkheads to protect critical flows (checkout) from less critical ones (recommendations), and to keep one big tenant from starving the rest. The price is unused capacity: a pool that sits half empty cannot lend its threads to a busy one.

## Throttling
```card Throttling
Problem | Demand spikes can exceed what you can serve, and one client can use more than its fair share.
Solution | Limit how much of a resource a user, tenant or the whole app may consume, and decide what happens at the limit: reject, delay, degrade or add capacity.
Use when | You must stay up under load and protect shared capacity from one heavy caller.
Avoid when | Clients cannot handle a rejection, since an instant retry turns a limit into a flood.
```

The problem: demand spikes can exceed what you can serve, and a single client can use more than its share.

The Throttling pattern controls how much of a resource a user, tenant or the whole app may consume, so the system stays up under load. When a limit is reached, you choose how to react:

1. Reject excess requests with a clear error such as HTTP 429.
2. Slow or delay low-priority work, for example by queueing it (see [Queue-Based Load Leveling](/sd/docs/cloud-messaging/competing-consumers)).
3. Degrade: serve a cheaper answer.
4. Add capacity with autoscaling, which takes time and costs money, so throttling covers the gap while new capacity arrives.

```mermaid Throttling: the limit is checked first, then you choose how to react
flowchart TD
  R[Request] --> D{Over the limit}
  D -->|no| S[Serve it]
  D -->|yes| X{Choose a reaction}
  X --> A[Reject with 429]
  X --> B[Queue for later]
  X --> C[Serve a cheaper answer]
  class A warn
```

The mechanics of limits, such as the token bucket, are in [rate limiting](/sd/docs/reliability/rate-limiting). Throttling is the policy: who is limited, by how much, and what happens at the limit. Pairing it with bulkheads means each tenant hits its own cap before it can reach the shared one. Decide on throttling early, since retrofitting it is costly, and set the limit on whatever saturates first (concurrent requests, queue depth, CPU or a downstream limit), which is often not requests per second.

## Health Endpoint Monitoring
```card Health Endpoint Monitoring
Problem | A process can be running and still broken, and a platform that only checks that it is alive keeps sending it traffic.
Solution | Expose an endpoint such as /health that an outside tool calls on a schedule. A failing liveness check restarts the instance, and a failing readiness check only stops traffic.
Use when | A load balancer or orchestrator must pull sick or not-ready instances out of rotation (the set of instances that get traffic).
Avoid when | The probe would run a deep test of the whole system every few seconds, which becomes a load of its own.
```

The problem: a process can be running and still broken. A load balancer, or an orchestrator (the platform that runs your containers and restarts them when they fail, such as Kubernetes), that only checks "is the process alive" keeps sending traffic to it.

The Health Endpoint Monitoring pattern exposes an endpoint, such as `/health`, that an outside tool calls on a schedule. It returns a status code, and sometimes details. Kubernetes names three kinds of probe. A startup probe holds off the other two until a slow application has started. The two that matter most afterwards are liveness and readiness.

```mermaid Health probes: not ready means no traffic, and the instance keeps running
sequenceDiagram
  participant P as Platform
  participant I as Instance
  participant L as Load balancer
  P->>I: liveness probe
  I-->>P: ok
  P->>I: readiness probe
  I-->>P: not ready
  P->>L: remove from rotation
  Note over I: Stays running, no restart
```

| Check | Question | If it fails |
| --- | --- | --- |
| Liveness | Is this process stuck beyond recovery? | The platform kills the container and restarts it (if the restart policy allows) |
| Readiness | Can it serve traffic right now? | The platform stops sending it traffic and leaves it running |

The Kubernetes documentation says a pod (one running group of containers) that fails its readiness probe gets no traffic through its Services, and that readiness probes run for the container's whole life. That suits an app that is loading data or waiting on a dependency, where a restart would not help. The Kubernetes concepts page on probes warns that badly designed liveness probes can cause cascading failures. Keep liveness checks shallow, such as "can the event loop respond", so a down database does not make every instance restart at once. Readiness may check dependencies, but should be cheap, cached for some seconds, and protected from outside callers. Be careful here. If every instance checks the same database, a database slowdown makes all of them report not ready together, and the load balancer then has no instance to send traffic to. Use short timeouts for dependency checks, and report a degraded status for a dependency the app can live without, so the instance stays in rotation.

## A worked example: pools and probes
Invented numbers. A service has 100 worker threads. Search takes 70 threads at peak, and checkout needs 10 at most. Without bulkheads, a slow search backend can take all 100. With a pool of 80 for search and 20 for checkout, search can fail, and checkout still has 20 threads for its 10 needed.

| Situation | Search can use | Checkout can use | Checkout needs | Result |
| --- | --- | --- | --- | --- |
| One shared pool of 100, search backend hangs | all 100 | 0 | 10 | Checkout fails too |
| Bulkheads of 80 and 20, search backend hangs | 80 | 20 | 10 | Checkout keeps working |

Now health. Readiness is checked every 5 seconds, and an instance is removed after 3 failures in a row, so 15 seconds. After an instance breaks, up to 15 seconds of traffic still reaches it. If your 10 instances receive 1,000 requests per second, one broken instance gets about 100 per second, or 1,500 requests in that window. Shorter intervals reduce that and raise probe load. That tradeoff is yours to set.

```mermaid Requests that still reach one broken instance receiving 100 per second, by probe interval (three failures in a row remove it)
xychart-beta
  x-axis "probe interval in seconds" [1, 2, 5, 10]
  y-axis "requests sent to the broken instance" 0 --> 3000
  bar [300, 600, 1500, 3000]
```

## What goes wrong: the probe that kills the fleet
A team makes the liveness check call the database. The database slows for a minute. Every liveness probe times out, the platform restarts all instances together, and the restart load (cold caches, new connections) keeps the database down longer. The symptom is a restart count that jumps across all instances at the same moment. Confirm it from orchestrator events and by checking what the probe code touches. The fix is a shallow liveness check and a readiness check that reports not ready, without a restart.

## When these patterns are the wrong tool
Bulkheads cost capacity, so a small app with one dependency gains little. Throttling needs a client that can handle a rejection, and a client that retries instantly turns a limit into a flood. Health endpoints that run a full test of the system every few seconds become a load of their own. Use real traffic metrics and [observability](/sd/docs/reliability/observability) for deep checks, and keep probes cheap.

## Common mistake
Making the liveness probe check dependencies, so a downstream outage restarts healthy processes.

```resources
docs | Bulkhead pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead | Azure Architecture Center | Explains isolating resources into pools so a failure in one does not cascade.
docs | Throttling pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/throttling | Azure Architecture Center | Describes limiting resource use by users or the app, with rejecting, delaying and degrading as responses.
docs | Health Endpoint Monitoring pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/health-endpoint-monitoring | Azure Architecture Center | Covers exposing health endpoints that external tools check on a schedule.
docs | Configure liveness, readiness and startup probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/ | Kubernetes | States that a not-ready pod gets no Service traffic and that liveness failures lead to a restart.
docs | Liveness, readiness and startup probes (concepts) | https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/ | Kubernetes | Warns that incorrect liveness probes can lead to cascading failures.
```

```quiz
What should happen when a readiness check fails? | The whole process restarts at once ; The database is marked as unhealthy ; Traffic stops but it stays up | 2 | Not ready means keep it alive and stop routing requests to it.
Pools: 80 threads for search and 20 for checkout. Search hangs. How many threads can checkout still use? | 20 threads ; 100 threads ; 80 threads | 0 | Checkout has its own pool of 20, and search cannot borrow from it, so a hanging search backend can only tie up search's 80.
Why can a liveness probe that queries the database be harmful? | It makes probes run too rarely ; A slow database may restart every instance ; It stops the platform from running readiness checks | 1 | One shared failure then triggers a fleet-wide restart that adds more load.
```

```interview
How would you explain the bulkhead pattern? | I split shared resources into isolated pools, queues or instance groups with hard caps, one per dependency, tenant or priority class, so a leak floods one section only. Threads in one process still share CPU and memory, so I use separate containers or instances when I need stronger walls. In the worked example search takes 70 threads at peak and checkout needs 10 at most, so a pool of 80 for search and 20 for checkout lets checkout keep working when search hangs. The price is unused capacity, because a pool that sits half empty cannot lend its threads to a busy one.
When would you throttle instead of adding capacity, and what does it cost? | I would throttle when demand spikes can exceed what I can serve and one client can use more than its fair share, because throttling covers the gap while new capacity arrives. At the limit I choose a reaction: reject with HTTP 429, queue low priority work, serve a cheaper answer, or add capacity, and I set the limit on whatever saturates first, which is often not requests per second. The cost is that clients must handle a rejection, since an instant retry turns a limit into a flood. I would decide on throttling early, because retrofitting it is costly.
A database slowdown marked every instance not ready at once, so the load balancer had nowhere to send traffic. What went wrong, and how should readiness and liveness differ? | That is the trap the lesson warns about: if every instance checks the same database, a slowdown makes all of them report not ready together, and the load balancer then has no instance left to send traffic to. Readiness answers whether the instance can serve traffic right now, so a failing check should only stop the traffic and leave the process running. Liveness asks whether the process is stuck beyond recovery, and a failure there restarts the container, which is why I keep it shallow, such as whether the event loop can respond. I would keep readiness cheap and cached for a few seconds, use short timeouts for dependency checks, and report a degraded status for a dependency the app can live without, so the instance stays in rotation.
```

```story
A store's recommendation service starts to hang on a Friday evening. Without walls, its calls drain every worker thread and checkout stops too. With a separate pool for recommendations, the box on the page goes blank, and customers keep paying. The load balancer also quietly pulls two unready instances out of rotation.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```

# stamps-and-geodes | Deployment Stamps and Geodes | 3 | 12
Deployment Stamps copy a whole self-contained copy of your system for a group of customers. Geodes spread identical copies around the world so any one can serve any user. Both limit the blast radius (how much breaks when something fails), but of different failures. Stamps contain a bad release or a noisy customer to one group of tenants. Geodes contain the loss of a region, but because they replicate data, a bad write can still reach every geode.

## Deployment Stamps
```card Deployment Stamps
Problem | One big deployment hits service limits, and one bad release or noisy customer affects everybody.
Solution | Deploy several independent copies of the full application and its data, each serving a fixed set of tenants. Add stamps to grow, and map tenants to stamps with a thin global layer.
Use when | You hit scale limits, need tenant isolation, or want to roll out releases to a small slice first.
Avoid when | You are below the scale where one deployment hits a limit, or you cannot create a stamp with one command.
```

The problem: one big deployment hits limits. A service may cap connections or hostnames, one database stops scaling smoothly, and one bad release or one noisy customer affects everybody. Large customers may want isolation or a particular region.

The Deployment Stamps pattern deploys several independent copies of the full application, including its data stores. Each copy is a stamp (also called a scale unit, service unit or cell). Each stamp serves a fixed set of tenants. To grow, you add stamps instead of making one bigger.

1. Define a stamp as a template: web tier, workers, database, queues, all of it.
2. A thin global layer, often DNS or a routing service, maps each tenant to its stamp.
3. New tenants go into a stamp that has room. When it is nearly full, deploy another stamp from the same template.
4. Roll out releases stamp by stamp, starting with a small one.

```mermaid Deployment Stamps: a global router maps each tenant to one self-contained stamp
flowchart TD
  U[Users] --> G[Global router]
  G -->|tenants 1 to 500| S1[Stamp 1]
  G -->|tenants 501 to 1000| S2[Stamp 2]
  G --> S3[Stamp 3]
  S1 --> D1[(Database 1)]
  S2 --> D2[(Database 2)]
  S3 --> D3[(Database 3)]
```

A stamp should not call into another stamp's data. The shared global piece stays small, since it is the one thing that can still hurt everyone. Microsoft's page lists "cell" as another name for a stamp, so cell-based designs are the same idea.

## Blast radius and shuffle sharding
With $N$ equal stamps and one failure confined to a stamp, about $1/N$ of customers are affected. Amazon's Builders' Library describes the same logic for ordinary sharding: splitting a fleet into four shards of workers limits the impact of a bad customer to one quarter. It then describes shuffle sharding, where each customer gets a small virtual shard, such as two of eight workers. A problem affecting one customer hits only that pair of workers. With 8 workers there are 28 possible pairs. If each customer has its own pair, any other customer shares at most one worker with the affected pair, so it still has a healthy worker. The bad customer's impact is about 1/28 of the service, against 1/4 with four ordinary shards. This is useful when you cannot afford one stamp per customer.

```mermaid Share of customers hit by a bad release caught in one stamp, by the number of equal stamps
xychart-beta
  x-axis "number of stamps" [1, 2, 5, 10, 20]
  y-axis "percent of customers affected" 0 --> 100
  bar [100, 50, 20, 10, 5]
```

```mermaid Shuffle sharding: each customer gets its own pair of workers, so a bad customer A shares at most one worker with B or C (example assignment)
flowchart LR
  A[Customer A, bad] --> W1[Worker 1]
  A --> W5[Worker 5]
  B[Customer B] --> W1
  B --> W3[Worker 3]
  C[Customer C] --> W2[Worker 2]
  C --> W6[Worker 6]
  class A bad
```

## Geodes
```card Geode
Problem | Users are spread across the world, distance adds latency, and one region can be overwhelmed or fail.
Solution | Deploy identical, self-contained copies to many regions. Each geode can serve any request, behind a global entry point and a data replication layer.
Use when | You need low latency worldwide and want regions to survive each other's failure.
Avoid when | Your users are in one country and a primary with a standby meets your recovery goals.
```

The problem: users are spread around the world. Distance adds latency, and a single region can be overwhelmed or fail.

The Geodes pattern, whose name comes from geographical nodes, deploys the service to many regions. Each geode can serve any request from any client, which makes the design active-active (all regions take live traffic, with no idle standby). Geodes have three traits.

1. Each is self-contained and depends on nothing outside itself to run.
2. They are tied together by a global entry point that routes users to a nearby healthy geode, and by a replication layer for data.
3. There are always several of them. The pattern's page says a geode never exists alone.

```mermaid Geodes: any region can serve any user, and data replicates between them
flowchart TD
  U[Users] --> E[Global entry point]
  E --> G1[Geode Europe]
  E --> G2[Geode US]
  E --> G3[Geode Asia]
  G1 -.->|replicate| G2
  G2 -.->|replicate| G3
  G3 -.->|replicate| G1
```

The hard part is data. For any user to be served anywhere, writes in one region must reach the others. That means a [replicated](/sd/docs/data/replication) store that accepts writes in many places, with the conflict and [consistency](/sd/docs/distributed/consistency-models) questions that come with it, as in [CAP and PACELC](/sd/docs/distributed/cap-and-pacelc).

| | Stamps | Geodes |
| --- | --- | --- |
| Each copy serves | A fixed group of tenants | Any user, in any region |
| Main goal | Scale limits, isolation | Latency and regional survival |
| Data | Stays inside the stamp | Replicated across geodes |
| Failure of one | Its tenants are hit | Traffic shifts to the others (a bad write can still spread) |

## A worked example: 20 stamps and a bad release
Invented numbers. A SaaS product has 10,000 customers in 20 stamps of 500. A release has a bug that corrupts invoices.

With one big deployment, all 10,000 customers get the bug at once. With stamps, the team deploys to stamp 1 (500 customers, 5 percent). Alerts fire in 20 minutes. They halt the rollout: 500 customers affected, 9,500 untouched. The blast radius is 1/20, or 5 percent.

For geodes, say 3 equal geodes serve users worldwide. A user far from a single region sees about 100 ms of latency; routed to a nearby geode, the same user sees about 20 ms (invented numbers). Now the failure case. If one geode fails, the other two must carry 50 percent more load each (3 units of load over 2 geodes, 1.5x), so each must have enough spare capacity to take on half again its normal load. Running 3 geodes at 60 percent utilization is a safe design for one failure, since 60 x 1.5 = 90 percent. At 80 percent, losing one geode would ask the others for 120 percent of their capacity, and the overload could take them down too. Keeping this spare room in advance, instead of launching new capacity after a failure, is called static stability (see the Builders' Library article below).

```mermaid Load on each of the two remaining geodes after one of three fails, by how busy each was before
xychart-beta
  x-axis "utilization before the failure in percent" [40, 60, 80]
  y-axis "utilization after, in percent" 0 --> 130
  bar [60, 90, 120]
```

## What goes wrong: the shared piece that was not shared-nothing
A team deploys 6 stamps but keeps one global configuration database and one shared message queue. A bad config push, or a queue outage, takes all six stamps down together. The symptom is simultaneous failures across stamps that were meant to be independent. Confirm it by listing every dependency that crosses a stamp boundary and checking which have a single instance. Anything shared must be tiny, well tested and highly available, or must be copied per stamp.

## When stamps and geodes are the wrong tool
Below the scale where a single deployment hits a limit, stamps multiply your work: each needs deploys, monitoring and upgrades. Your tooling must make creating a stamp one command. Geodes with multi-region writes are costly and need conflict handling. If your users are in one country and a standby in a second region meets your recovery goals, a simple primary and standby is cheaper and easier (see [availability and redundancy](/sd/docs/reliability/availability-and-redundancy)).

## Common mistake
Building many stamps while sharing one database or queue between them, so the blast radius is still everything.

```resources
docs | Deployment Stamps pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/deployment-stamp | Azure Architecture Center | Describes independent copies of the application and data, called stamps, scale units or cells, each serving a set of tenants.
docs | Geode pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/geodes | Azure Architecture Center | Describes active-active regional deployments where each geode can serve any request and there is always more than one.
article | Workload isolation using shuffle sharding | https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/ | Amazon Builders' Library | Explains how sharding and then shuffle sharding limit the number of customers hit by a bad request or attack.
article | Static stability using Availability Zones | https://aws.amazon.com/builders-library/static-stability-using-availability-zones/ | Amazon Builders' Library | Defines static stability, where a system keeps working when a dependency is impaired, and applies it to Availability Zones.
```

```quiz
20 equal stamps hold the customers, and a bug is caught in the first stamp. What share of customers is affected? | About 5 percent ; About 20 percent ; About 50 percent | 0 | One stamp of 20 is 1/20, or 5 percent.
3 geodes share load equally and one fails. How much more load does each remaining geode carry? | Exactly double the old load ; Half as much again ; No change in load at all | 1 | Three units spread over two is 1.5 times, so 50 percent more.
What is the key difference between a stamp and a geode? | Geodes keep all of their data in a single place ; Stamps must always sit together in one region ; A stamp owns tenants, a geode serves anyone | 2 | A geode is one of many equal copies that each can serve any user, and a stamp serves its own set of tenants.
A team runs 6 stamps but all of them use one shared message queue. The queue goes down. What happens? | Only one stamp is affected by it ; All 6 stamps fail together, since the queue is shared ; Nothing, since each stamp has its own database | 1 | The stamps share the queue, so it is a single point of failure that undoes the isolation.
```

```interview
How would you explain deployment stamps? | I deploy several independent copies of the full application, including its data stores, and each copy serves a fixed set of tenants. To grow I add stamps instead of making one bigger, and a thin global layer, often DNS or a routing service, maps each tenant to its stamp. A stamp should not call into another stamp's data, and the shared global piece stays small because it is the one thing that can still hurt everyone. The point is that a bad release or a noisy customer is contained to one group of tenants.
When would you choose geodes over a primary with a standby, and what does it cost? | I would deploy geodes when users are spread around the world and I need low latency plus regions that survive each other's failure, since each geode can serve any request and the design is active-active. In the worked example a user far from a single region sees about 100 ms, against about 20 ms routed to a nearby geode. The cost is data: writes in one region must reach the others, which needs a replicated store and the conflict and consistency questions that come with it. If users are in one country and a standby meets the recovery goals, a primary and standby is cheaper and easier.
Six stamps failed together. What do you check? | I would list every dependency that crosses a stamp boundary and check which of them has a single instance, because one shared configuration database or one shared message queue undoes all the isolation a stamp buys. The symptom to match is simultaneous failures across stamps that were meant to be independent, rather than one stamp going bad on its own. Anything shared must be copied per stamp, or kept tiny, well tested and highly available, since that shared global piece is the one thing that can still hurt everyone. I would also confirm each stamp really is a self contained copy with its own data stores, because a stamp should not call into another stamp's data.
```

```story
A SaaS company grows to ten thousand customers on one database, and each release is a coin toss that could hurt everyone. They split into twenty stamps of five hundred customers and roll out one stamp at a time. A bad invoice bug reaches 500 customers instead of ten thousand. Later, the largest customers ask for a copy in their own continent. A new stamp is cut from the same template in that region, and moving their data over takes planned work because each stamp keeps its own database.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```

# config-and-consolidation | External Configuration Store and Compute Resource Consolidation | 2 | 10
An External Configuration Store moves settings out of the deployed package into one shared place you can change without redeploying. Compute Resource Consolidation is a separate idea about hosting: it packs several small tasks into one unit so you stop paying for idle machines.

## External Configuration Store
```card External Configuration Store
Problem | Settings ship inside the app, so a change needs a redeploy, shared values live in many places, and instances can run with different settings.
Solution | Keep settings in a central store that apps read at startup, cache locally and refresh on a timer or on change events.
Use when | Many instances share settings or feature flags that should change without a redeploy.
Avoid when | A value never changes or is needed before the store is reachable, or you would read it on every request.
```

The problem: configuration files ship with the application. Changing a setting needs a redeploy, which can mean downtime. Each app has its own copy, so shared values such as a queue address or a feature flag live in many places. During a rolling update, instances can run with different settings, and config schemas change with the code.

The External Configuration Store keeps settings in a central store with an interface to read and update them. The store can be a database, a key-value service such as etcd or Consul, a cloud config service, or even files in object storage. Consul and etcd are mentioned in [microservices](/sd/docs/scaling/microservices) as service registries that include a key-value store.

1. At startup, an app reads its settings from the store and caches them in memory.
2. Optionally it checks the store on a timer, or listens for change events, to pick up new values.
3. An operator changes a value once. All instances see it, either at their next refresh or after a restart.

```mermaid External Configuration Store: apps read and cache values, and pick up changes by polling
sequenceDiagram
  participant O as Operator
  participant S as Config store
  participant A as App instance
  A->>S: read settings at start
  S-->>A: values
  Note over A: cache in memory
  O->>S: change one value
  A->>S: poll on a timer
  S-->>A: new value
```

Design points: the store must be highly available and backed up, since apps may fail to start without it. Cache values locally and keep a last known good copy so a store outage does not stop running apps. Control who may write, because a changed value is a production change. Keep secrets in a secrets manager rather than plain config, with audit logs. Version values so you can roll back a bad change.

## Compute Resource Consolidation
```card Compute Resource Consolidation
Problem | Many small components each run on their own server or plan, and each costs money while idle.
Solution | Group several tasks with similar scaling and lifetime, and demands that do not collide, into one computational unit.
Use when | Units sit mostly idle, tasks talk to each other a lot, or management overhead is the main cost.
Avoid when | Tasks need different security boundaries, scaling or release timing, or one is critical and another experimental.
```

The problem: a system is built from many small components, each deployed on its own server, container group or app plan. Each costs money when idle. A job that runs 5 minutes an hour still holds a whole machine.

The pattern groups several tasks into one computational unit. Good candidates have similar scaling needs and lifetime, and demands on resources that do not collide, such as tasks that peak at different times or one that needs CPU beside one that needs memory. Two heavy tasks of the same kind should not share a unit. Bad candidates differ in scaling: one task polls an almost empty queue, and another handles large bursts of traffic. Scaling them together wastes resources, since the quiet task would scale too. There are also hidden risks, since tasks in one unit share CPU, memory and failures.

```mermaid Compute Resource Consolidation: several quiet tasks share one unit instead of one each
flowchart LR
  subgraph Before
    T1[Task 1] --> M1[Instance 1]
    T2[Task 2] --> M2[Instance 2]
    T3[Task 3] --> M3[Instance 3]
  end
  subgraph After
    U1[Task 1] --> H[One shared unit]
    U2[Task 2] --> H
    U3[Task 3] --> H
  end
```

Use it when units sit mostly idle, when tasks talk to each other a lot, or when management overhead is the main cost. It is the opposite pull from splitting everything into [microservices](/sd/docs/scaling/microservices). Both are tools, and the right amount of splitting depends on load and team size.

## A worked example: five tasks, one box
Invented numbers. Five background tasks each run on their own small instance at $40 per month, which is $200 per month. Each uses about 10 percent CPU on average. They peak at different hours, so the combined peak is about 60 percent of one small instance. Moving all five to two medium instances at $70 each costs $140 per month and also gives failover. The saving is $60 per month, 30 percent. The price is lost isolation and some coordination in releases.

For configuration, say 50 instances read one feature flag. Polling the store every 30 seconds is 50 / 30, about 1.7 reads per second. That is trivial. At this size, change events or a longer interval would not reduce the load in any way that matters, but the interval still sets how fast a change reaches every instance. At 5,000 instances the same polling is about 167 per second, and a cache layer or push model starts to make sense.

| Instances, each polling every 30 seconds | Reads per second on the store |
| --- | --- |
| 50 | about 1.7 |
| 500 | about 17 |
| 5,000 | about 167 |

## What goes wrong: a config change that hits everyone at once
An operator edits `max_connections` from 50 to 5 in the shared store, meaning to test it on one service. All 200 instances of 12 apps pick up the value within 30 seconds and start to fail. The symptom is errors that begin on every app at the same moment, right after a config write. Confirm it by comparing the store's audit log with the error graph. Prevent it by scoping values per environment and per app, rolling changes out to a few instances first, keeping version history, and allowing a fast revert.

A consolidation failure looks different. One memory leak in a task takes down the other four, and the symptom is unrelated tasks failing together. Check per-task resource use and give each task its own limits.

## When these patterns are the wrong tool
Do not use a remote store for values that never change or that must exist before the store is reachable, such as the store's own address and credentials. Do not read configuration on every request, because that makes the store a hot path. Do not consolidate tasks that need different security boundaries, different scaling or independent release timing. Do not consolidate when one task is critical and another is experimental, since a crash in the second hurts the first.

## Common mistake
Autoscaling launches new servers during a short outage of the config service, and each one crashes on boot with a timeout. Old servers look healthy, so the fleet cannot grow exactly when traffic is high. Fix it by baking a recent snapshot into the image and falling back to it when the first fetch fails.

```resources
docs | External Configuration Store pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/external-configuration-store | Azure Architecture Center | Describes moving settings out of the deployment package into central storage, with caching and access control considerations.
docs | Compute Resource Consolidation pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/compute-resource-consolidation | Azure Architecture Center | Explains grouping tasks into one computational unit and which tasks should not be grouped.
```

```quiz
Four tasks cost $30 each per month on their own instances. Two shared instances at $50 host them all. What is the monthly saving? | $20 ; $70 ; $120 | 0 | Separate cost is 4 x $30 = $120, shared cost is 2 x $50 = $100, so the saving is $20.
Why keep a cached copy of config values in memory? | So the store never needs backups ; So running apps keep working in a store outage ; So changes in the store reach apps instantly | 1 | A memory cache covers a short outage while the app is running. It is empty on a fresh start, so starting during an outage also needs a last known good copy saved to disk or shipped with the deploy.
Which pair of tasks suits being placed together? | A queue poller with a bursty web handler ; A critical service with an experiment ; Two quiet jobs with similar load | 2 | Two quiet jobs with similar scaling and lifetime cost little to share and are unlikely to starve each other. Mixing a queue poller with a bursty handler forces both to scale together, and a critical service should not share fate with an experiment.
```

```interview
How would you explain an external configuration store? | I keep settings in a central store, which can be a database, a key-value service such as etcd or Consul, a cloud config service, or files in object storage, and apps read them at startup and cache them in memory. An operator changes a value once, and all instances see it at their next refresh or after a restart. The store must be highly available and backed up, since apps may fail to start without it, and I keep a last known good copy so an outage does not stop running apps. I control who may write, because a changed value is a production change.
When would you consolidate several tasks onto one unit, and what does it cost? | I would consolidate tasks that have similar scaling needs and lifetime, and demands that do not collide, such as tasks that peak at different hours. In the worked example five tasks at 40 dollars a month each cost 200 dollars, while two medium instances at 70 dollars cost 140 dollars, a 30 percent saving that also gives failover. The cost is lost isolation and some coordination in releases, since tasks in one unit share CPU, memory and failures. Two heavy tasks of the same kind should not share a unit, and a critical task should not share with an experimental one.
Errors begin on every app at the same moment, right after a config write. What do you check? | I would compare the store's audit log with the error graph, because one value in the shared store reaches every instance within the refresh interval. In the example an operator changed max_connections from 50 to 5 meaning to test it on one service, and 200 instances of 12 apps picked it up within 30 seconds. I would prevent it by scoping values per environment and per app, rolling changes out to a few instances first, keeping version history, and allowing a fast revert.
```

```story
A team of six runs eleven small background jobs, each on its own server that sits idle most of the day. They move the quiet ones onto two shared hosts and cut the monthly bill by a third. The same week, they move shared settings to a central store, so changing a feature flag takes seconds, not a deploy. Then someone edits the wrong key.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```

# security-patterns | Federated Identity, Gatekeeper, Valet Key and Quarantine | 2 | 13
Four patterns reduce what an attacker can reach. Federated Identity hands sign-in to a trusted provider, the Gatekeeper puts a hardened checkpoint before your real service, the Valet Key gives a client narrow, short-lived access to one resource, and Quarantine checks outside software before you use it.

## Federated Identity
```card Federated Identity
Problem | If every app keeps its own passwords, users juggle many logins, admins must disable accounts in each system, and each app must store credentials safely.
Solution | Delegate sign-in to a trusted identity provider. The app receives a signed token with claims and never sees the password.
Use when | Several apps share users, or you want single sign-on and central account control.
Avoid when | You must work offline, or users have no account with any provider you can trust.
```

The problem: if every app keeps its own passwords, users juggle many logins, admins must disable an account in every system when someone leaves, and each app must store credentials safely.

Federated Identity delegates sign-in to an external identity provider (IdP), such as a company directory or a social login. Your app trusts the IdP and never sees the password. The flow in plain words:

1. The user opens your app. It sends them to the IdP's sign-in page.
2. The user proves who they are to the IdP, maybe with a second factor.
3. The IdP sends back a signed token with claims, which are facts about the user such as an id and an email.
4. Your app checks the signature, reads the claims and decides what the user may do.

```mermaid Federated Identity: the app trusts a signed token from the identity provider
sequenceDiagram
  participant U as User
  participant A as App
  participant P as Identity provider
  U->>A: open the app
  A-->>U: redirect to sign-in
  U->>P: prove who you are
  P-->>U: signed token with claims
  U->>A: present the token
  Note over A: Check signature, read claims
```

Two standards cover most cases. OpenID Connect (OIDC) is, in its own spec's words, a simple identity layer on top of OAuth 2.0. It adds an ID Token, a signed JSON Web Token (JWT) with claims about who signed in. SAML is an older, XML-based standard common in company single sign-on. Both let one login unlock many apps, which is single sign-on (SSO). Authentication means proving who you are. Authorization means deciding what you may do, and your app still owns that part. See [security basics](/sd/docs/reliability/security-basics) for the wider picture.

## Gatekeeper
```card Gatekeeper
Problem | The code that handles internet requests is the most exposed, and if it also holds credentials, one attack hands over everything.
Solution | A small front component validates and sanitizes requests and holds no secrets. Only it may call the trusted service, over a locked-down channel.
Use when | The attack surface is large or the data is sensitive.
Avoid when | The back-end service already meets your security needs with built-in platform controls, or you cannot afford one more hop.
```

The problem: the code that handles internet requests is the most exposed. If one service validates input, checks identity and also holds database credentials and storage keys, one successful attack hands over everything.

The Gatekeeper is a dedicated front component that validates and sanitizes requests, then passes clean ones to the trusted service. The two are separate, so the front holds no secrets and has limited rights. If an attacker breaks the gatekeeper, they find no keys, and the trusted side only accepts calls from the gatekeeper over a locked-down channel.

Validating means rejecting what is malformed, such as a 5 MB name field or a missing id. Sanitizing means cleaning what is left, such as stripping script tags. The gatekeeper holds no database password or storage key. It holds only the right to call the trusted service's private address, and that address accepts nobody else.

```mermaid Gatekeeper: the exposed front holds no keys, and the trusted side accepts only its calls
flowchart TD
  I[Internet] --> G[Gatekeeper]
  G -->|clean requests only| T[Trusted service]
  T --> D[(Database)]
  class G warn
```

It looks like an API gateway, but the emphasis is security isolation. A gateway may do many jobs. A gatekeeper is small on purpose, easy to review, and has low privilege. Use it where the attack surface is large or the data is sensitive. It adds a hop and a component that must be highly available.

## Valet Key
```card Valet Key
Problem | Streaming every upload and download through the app burns bandwidth, memory and CPU, but handing clients your storage credentials gives away everything.
Solution | After checking the user, mint a token for one object, one action and a short time. The client then talks to storage directly.
Use when | Large files move between clients and storage and the app need not inspect the bytes.
Avoid when | You must inspect or transform data before it is stored, or it must never touch the client.
```

The problem: users upload and download large files. If the app streams every byte, it burns bandwidth, memory and CPU. The storage service could handle the transfer directly, but giving the client your storage credentials would give away everything.

A valet key is a token that grants limited access to one resource. Like a car key that opens the car but not the trunk, and works only for the valet. The app checks that the user may do this, then issues a token for one object, one action and a short time. The client then talks to storage directly.

```mermaid Valet Key: the app issues a small signed URL and the bytes go straight to storage
sequenceDiagram
  participant C as Client
  participant A as App
  participant S as Storage
  C->>A: I want to upload a video
  Note over A: check the user, sign a URL for one object
  A-->>C: presigned URL
  C->>S: PUT file using the URL
  S-->>C: ok
```

The common form is a presigned URL. Amazon's S3 docs describe it: it carries an HTTP method (GET to download, PUT to upload), the object, and an expiry time, and it is signed with the credentials of whoever created it. Anyone holding the URL can use it until it expires, so keep the time short. It also cannot outlive the credentials that signed it: with temporary credentials such as a role session, the URL stops working when they expire. The maximum expiry is 7 days with SDKs or the CLI and an IAM user, or 12 hours from the S3 console. S3 checks expiry when the request starts, so a download already running is not cut off.

How long a presigned URL may live, by what signed it:

| Signed with | Longest life |
| --- | --- |
| IAM user, through an SDK or the CLI | 7 days |
| S3 console | 12 hours |
| Temporary credentials such as a role session | Until those credentials expire, if sooner |

## Quarantine
```card Quarantine
Problem | Software you did not write, such as open-source packages and public container images, may be untrusted, vulnerable or unsuitable, and it flows straight into your build.
Solution | A separate process fetches each artifact into a quarantine store, runs checks, and only then publishes it to a trusted store. Consumers are blocked until it passes.
Use when | Your workload uses artifacts from outside the team, and the risk of a bad one is worth the cost of the checks.
Avoid when | You built the artifact yourself or it comes from a trusted partner team, or checking costs more than the risk.
```

The problem: every outside artifact is untrusted by default. The source may be unreliable, or the artifact may carry a vulnerability. The Quarantine pattern puts a gate between the outside world and your pipeline.

1. A consumer asks to use an artifact and is blocked from using it until the process finishes.
2. The quarantine process checks who asked, then fetches the artifact into a separate, untrusted store.
3. It runs checks suited to the type, such as vulnerability scans and malware detection.
4. If every check passes, the artifact is published to the trusted store, often with a report of the checks. If not, it stays unavailable.
5. An event tells consumers the result, and they may now use it.

```mermaid Quarantine: an artifact reaches the trusted store only after the checks pass
flowchart TD
  E[External artifact] --> Q[Quarantine store]
  Q --> V{Checks pass}
  V -->|yes| T[Trusted store]
  V -->|no| X[Stays unavailable]
  T --> C[Consumers]
  class X bad
  class T good
```

Keep the trusted and untrusted stores apart with identity and network controls, and automate the whole path, since checks can take time. Passing quarantine is only a first check. Keep scanning later, because an artifact that was clean today may have a vulnerability found next month. Microsoft's page also says you can outsource the work to a specialist and should compare that cost with building your own.

## A worked example: uploads through the app or direct
Invented numbers. Users upload 50 MB videos, 200 per minute. Through the app that is $200 \times 50 = 10{,}000$ MB per minute, about 167 MB per second. If one server handles 20 MB per second of uploads, you need 167 / 20, about 9 servers just to move bytes.

With a valet key, the app handles 200 small requests per minute to issue URLs. The 10,000 MB per minute goes straight to storage, which is built for that. You need one or two app servers. The new risks are that anyone with a URL can upload within its life, and that you do not control content until it arrives. Check what your store lets you restrict: a plain signed PUT URL generally does not cap the upload size, while some stores offer signed upload policies with size conditions. Scan the file after upload.

```mermaid App servers needed just to move 200 uploads of 50 MB a minute, at 20 MB per second each
xychart-beta
  x-axis [Bytes through the app, Valet key]
  y-axis "app servers" 0 --> 10
  bar [9, 2]
```

## What goes wrong: the URL that lived too long
A team issues presigned download URLs valid for 7 days (the maximum when signed with an IAM user's keys) and puts them in emails. A user forwards the email, and the link ends up on a public forum. For a week, anyone can download the private file, and logs show valid signatures, so nothing looks wrong. The symptom is traffic from unknown addresses on files that should be private. Confirm it from storage access logs, grouped by IP and object. Issue URLs for minutes, not days, tie each to one object, and generate a fresh one on each click instead of storing it. To kill a leaked URL before it expires, delete or deactivate the credential that signed it. That also breaks every other URL it signed, which is one more reason to keep lifetimes short.

## When these patterns are the wrong tool
Federated login is a poor fit when you must work offline or when users have no account with any provider you can trust. A gatekeeper adds little when the service's own platform controls already validate and limit requests well enough. An existing gateway only counts if it is also small, holds no secrets and is the only way to reach the trusted side. A valet key is wrong when you must inspect or transform data before it is stored, or when the data must never touch the client. Choose proxying through the app in those cases.

## Common mistake
Treating a signed URL as if it were checked per user. It is not: whoever has the link can use it until it expires, so never put one in an email, log line or public page unless you are happy for anyone to have the file.

```resources
docs | Federated Identity pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/federated-identity | Azure Architecture Center | Explains delegating authentication to a trusted identity provider that returns tokens with claims, and single sign-on.
docs | Gatekeeper pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/gatekeeper | Azure Architecture Center | Describes a dedicated broker that validates and sanitizes requests to limit the attack surface.
docs | Valet Key pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/valet-key | Azure Architecture Center | Describes giving clients restricted direct access to a resource to offload data transfer from the application.
docs | Download and upload objects with presigned URLs (AWS) | https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html | AWS | States what a presigned URL contains and that it works for anyone holding it until it expires.
docs | Quarantine pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/quarantine | Azure Architecture Center | Describes verifying third-party artifacts in a separate store before marking them trusted, and keeping up checks after they pass.
```

```quiz
An image passes quarantine and moves to the trusted store. What should happen next? | It is trusted for good and never rescanned ; It keeps getting scanned for new issues ; It is rescanned only if a consumer reports a problem | 1 | Passing is a first check, and new vulnerabilities can be found later.
200 uploads of 50 MB arrive each minute. How much data per minute would pass through your app without a valet key? | About 10,000 MB ; About 250 MB total ; About 1,000 MB total | 0 | 200 x 50 MB is 10,000 MB per minute.
A link to a private report is pasted in a public chat. It was signed with a role session that has 2 hours left, and the URL says 7 days. How long can strangers download it? | For 7 days ; For about 2 hours ; For one download only | 1 | The URL stops working when the credentials that signed it expire, whichever comes first.
Your app gets a signed token from the identity provider. What does your app still decide? | Which provider signed them in ; Whether the password is right ; What the user may do | 2 | The provider proves who the user is. The app still owns authorization.
```

```interview
How would you explain federated identity? | I delegate sign-in to an external identity provider such as a company directory or a social login, and my app never sees the password. The user proves who they are to the provider, the provider sends back a signed token with claims such as an id and an email, and my app checks the signature and reads the claims. Authentication means proving who you are, and authorization, deciding what you may do, still belongs to my app. OpenID Connect adds an ID Token as a signed JSON Web Token, and SAML is the older XML based standard common in company single sign-on.
When would you issue a valet key instead of streaming files through your app, and what does it cost? | I would issue a valet key when large files move between clients and storage and my app does not need to inspect the bytes, because streaming every byte through the app burns bandwidth, memory and CPU while storage is built for that. The app still checks that the user may do this and mints a token for one object, one action and a short time, then the client talks to storage directly and never sees my storage credentials. The costs are that anyone holding the URL can use it until it expires, and that I do not control the content until it arrives; a plain signed PUT URL generally does not cap the upload size, so I would look for a store that offers signed policies with size conditions and scan the file after upload. Lifetimes are also bounded by what signed the URL: 7 days with an IAM user through an SDK or the CLI, 12 hours from the S3 console, and no longer than the temporary credentials themselves.
Our internet facing service checks input and also holds the database password and storage keys. How would you restructure it? | I would put a small gatekeeper in front: a dedicated component that validates and sanitizes requests and holds no secrets, while the trusted service behind it keeps the database credentials and storage keys. The gatekeeper rejects what is malformed, such as a 5 MB name field or a missing id, strips things like script tags, and holds only the right to call the trusted service's private address, which accepts nobody else. That way an attacker who breaks the exposed front finds no keys, and one successful attack no longer hands over everything. The price is one more hop and a component that must be highly available, so I would keep it small on purpose, easy to review and low privilege, and make sure no other caller can reach the trusted side directly.
```

```story
A video app lets users upload 50 MB clips, and its servers melt at every launch event because each byte flows through them. The team switches to short-lived upload links that go straight to storage, and the servers only hand out the links. Then a download link ends up in a public chat, and the team learns why links should last minutes, not weeks.
```

```adapted
Azure Architecture Center (Microsoft) | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | CC BY 4.0
```
