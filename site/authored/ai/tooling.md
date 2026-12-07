# tooling-map | The map of the AI tooling stack | 1 | 12
AI tools stack in layers. Knowing the layers tells you what a new tool replaces and what it does not.

## The layers
Models: the trained networks you call, from labs like Anthropic, OpenAI and Google, or open-weight families (models whose trained weights are published) that you host. Inference: the software that runs a model fast, such as vLLM for servers and llama.cpp or Ollama for local use. Data and retrieval: embedding models (they turn text into a list of numbers that captures meaning, see step 3 below), vector databases such as Chroma or pgvector, and search. Orchestration: libraries that decide which prompt, tool or model call happens next, such as LangGraph, Pydantic AI and the OpenAI and Claude agent SDKs. Protocols: MCP for tools, AGENTS.md for repo instructions, A2A for agent-to-agent calls. Evals and observability: promptfoo, Langfuse, Phoenix and Inspect. Applications: chat apps and coding agents like Claude Code, Codex and Cursor.

## How to use the map
When a tool shows up, find its layer. A new release is often one layer repackaged, for example another vector database or another agent framework. Learn the layer's job first, then pick the tool. Most projects need a model and a way to call it. Retrieval, tools and evals join when a problem calls for them. Everything else is optional until a problem shows up.

## A worked example: a stack for a support bot
Model: a mid-size API model. Inference: none, the API provider runs it for us. Data: documents embedded and stored in pgvector. Orchestration: a short script with one tool-calling loop. Protocol: none yet. Evals and observability: a test set in promptfoo and traces in Langfuse (a trace is a record of every step one request took). Application: a web chat page. Six of the seven layers are in play, each with a clear job. Nothing exotic. (pgvector is a Postgres extension, so a team already running Postgres adds no new system.)

## Reading a new tool
Which aisle is it in? Does it replace something I use, or add a layer I do not have? What problem of mine does it solve today? If you cannot answer the third question, bookmark it and move on.

## How the layers connect
Follow one question through the support bot.

```mermaid One question passes through the layers, and each hop has one job
sequenceDiagram
  participant V as Visitor
  participant P as Chat page
  participant S as Script
  participant D as Vector database
  participant E as Embedding model
  participant M as Model API
  V->>P: Question
  P->>S: Question
  S->>E: Question
  E-->>S: Numbers
  S->>D: Embedded question
  D-->>S: Similar chunks
  S->>M: Question and chunks
  M-->>S: Answer
  S-->>P: Answer
  Note over S: Logs the exchange
```

1. A visitor types into the chat page (application).
2. A short script (orchestration) receives it.
3. The script turns the question into an embedding, a list of numbers that captures meaning, and finds similar document chunks in the database (data and retrieval).
4. It sends the question and those chunks to a model API.
5. The model API provider runs the model on its own inference software and returns an answer.
6. The script logs the full exchange (observability), and a nightly test run checks quality (evals).

Each hop has one job. When something breaks, you ask which hop it was.

## A second example: a stack where privacy changes one choice
A clinic wants to search its own patient letters, and the letters may never leave its building. The decision here is the inference layer. An API provider would run the model on its servers, so the clinic picks an open-weight model and runs it on a single office machine with Ollama. That one layer now needs a person to own it: updates, memory limits, restarts. The other layers stay modest. Notes are searched by keyword in a local file, there is no framework, and the application is a command-line tool for two staff. Same seven layers, but one moved from "someone else's problem" to "ours", and that is the whole trade. Privacy bought control, and control costs upkeep.

## What goes wrong
One product covers two layers, so you cannot tell what it replaces. Symptom: a tool you cannot place on the map. Read its docs for the one job it does best.

You skip evals because everything seems to work. Later you change the prompt and cannot tell if answers improved. The symptom is arguments based on feelings. A small test set fixes it.

You pick a layer's tool before understanding the layer. Switching later can cost more than learning first, especially for data you have already embedded.

## Try it yourself
Take a project idea and draw the seven layers as boxes on paper. Mark each as "needed today", "later" or "never". Write one tool name under every "needed today" box. Most small projects end up with several layers marked "later". Those are the tools you should not install yet.

## Common mistake
Installing a vector database and an agent framework for a script that makes one model call. Ask what problem each layer solves today.

```resources
repo | Awesome LLM Apps | https://github.com/Shubhamsaboo/awesome-llm-apps | Shubham Saboo | Runnable examples across agents, RAG and multi-agent apps.
repo | Awesome Agentic Engineering Resources | https://github.com/EthicalML/awesome-agentic-engineering-resources | EthicalML | Curated reading list of articles, books, courses, papers and talks for agentic engineering (tools live in a sister list), with monthly additions.
repo | Start AI Engineering in 2026 | https://github.com/louisfb01/start-ai-engineering | Louis-François Bouchard | A broad guide organized by learning style.
tool | roadmap.sh AI Engineer | https://roadmap.sh/ai-engineer | roadmap.sh | A community roadmap with a clickable map of skills.
```

```quiz
A new tool claims to replace everything. What do you do first? | Compare its benchmark scores with your tool ; Find which stack layer it replaces ; Check how many GitHub stars it has | 1 | Placing it in a layer shows what job it does and what it leaves to others.
A script summarises one text file each morning. Which layers does it need? | A model, a vector database and an orchestration framework ; A model, an evals suite and a protocol server ; A model and one call to it | 2 | Every layer beyond the model and the call is added only when a concrete problem needs it.
A release is called an agent platform with built-in retrieval, tracing and a chat UI. What does the map tell you? | It covers several layers, so list which and compare each to what you use ; It is one new layer, so adopt it in place of your whole stack ; It is an application, so ignore the layers under it | 0 | Mapping a bundle to layers shows which of your tools it overlaps.
```

```interview
What are the layers of the AI tooling stack, and why does the map help? | I think of the stack in seven layers: models, inference, data and retrieval, orchestration, protocols, evals and observability, and applications. Each layer has one job, so when a new tool appears I first ask which layer it replaces and what it leaves to others. That stops me from adopting a bundle to solve one problem. If I cannot say what problem of mine a tool solves today, I bookmark it and move on.
Should I call an API provider or run an open-weight model myself, and how do I choose? | I choose by what the work allows, not by model quality alone. In the clinic example the patient letters could never leave the building, so the inference layer moved to an open-weight model run locally with Ollama. That bought privacy and control, and the cost was upkeep, because updates, memory limits and restarts now need a person to own them. When the text can leave my machine I keep the API and skip that work.
My support bot gave a wrong answer and I cannot tell which part is at fault. What do I check? | I follow one question through the hops: the chat page, the script, the embedding call, the vector database, the model API and the logs. Each hop has one job, so I find the first hop where the output goes wrong and fix that one. I also check whether we skipped evals, because without a small test set I cannot tell whether a prompt change made answers better or worse.
```

```story
A hardware store is organized by aisle: fasteners, paint, plumbing. A new gadget does not confuse you because you know which aisle it belongs in. Some products, like a big-box store, sell from several aisles at once. You still ask which aisle each item came from. The AI tooling market is overwhelming until you learn the aisles: models, inference, data and retrieval, orchestration, protocols, evals and observability, and applications.
```

# provider-landscape | Model providers and API styles | 1 | 12
Several labs and clouds sell access to models. Learn the shapes so you can switch.

## Labs
Anthropic (Claude), OpenAI (GPT and o-series reasoning models), Google (Gemini, and the open Gemma), Meta (Llama, and now the Muse models), Mistral, Cohere (enterprise and retrieval focus), DeepSeek, Alibaba (Qwen), xAI (Grok) and others. Each releases families in sizes from small and cheap to large and strong. See the model atlas for current names.

## Where to call them
Direct from the lab's API, through a cloud such as AWS Bedrock, Google's Gemini platform (formerly Vertex AI) or Azure, or through a router such as OpenRouter that offers one API for many models. Clouds add enterprise controls and billing. Routers add flexibility and fallback.

Go direct to the lab for the newest features. Go through a cloud provider when your company already uses it and needs its controls. Go through a router when you want to try many models quickly. Prices, limits and features change often, so check the vendor pages.

## API shapes
Most offer chat-style message APIs, tool calling, structured output, streaming, vision input and batch discounts. Many accept the OpenAI-compatible format, so one client library works across them with a different base URL. The base URL is the web address your client sends requests to, for example the lab's address or a router's address. Changing it points the same code at a different provider. Local runners such as Ollama and LM Studio also expose that format.

## Staying portable
Keep model names and prompts in config, wrap calls in one function, and run your eval set on any candidate. Provider-specific features such as caching (reusing a long repeated prompt at lower cost) and extended thinking (the model reasons at length before answering) differ, so isolate them in one place.

## A worked example: one function
callModel(prompt, options) is the only place in the code that talks to a provider. It reads the model name from config, logs usage and handles retries. Switching providers means changing config and running the test set, not hunting through the code.

```mermaid Only one function talks to providers, and the model name comes from config
flowchart TD
  X[Rest of your code] --> W[callModel function]
  G[Config: model name] --> W
  W --> L[Lab API]
  W --> CL[Cloud provider]
  W --> RT[Router]
  class W focus
```

## What actually differs between providers
Many things look the same: messages in, a message out. The differences are in the details. The way tool calls are written, how the system prompt is passed, the names of usage fields, the error codes, the rate limits and the rules for caching all vary. An OpenAI-compatible endpoint covers the common core. Features beyond it, such as caching or extended thinking, usually need provider-specific code.

## A second example: a switch that breaks
You change the base URL and model name, and your app runs. But your prompt asked for JSON and the new model sometimes adds a sentence before it, so your parser fails. Invented numbers for illustration: your test set passed 94 of 100 before and passes 81 of 100 now. Without that test, you would find out from angry users. With it, you adjust the prompt, rerun and decide whether the new model is worth it.

## Trade-offs of each route
The three ways to reach a model, compared on what each gives and what to watch.

| Route | Choose it when | What you gain | What to watch |
| --- | --- | --- | --- |
| Lab directly | You want the newest features | The fewest middlemen | Special features you use everywhere are hard to swap |
| A cloud such as Bedrock or the Gemini platform (formerly Vertex AI) | Your company already uses it | Company controls and billing | A model may arrive later and some features may differ |
| A router such as OpenRouter | You want to try many models quickly | One API for many models, with fallback | Another company in the path, one more point of failure |

## What goes wrong
A model name in your code is retired, and calls start to fail with a not-found error. Keep names in config and read the provider's deprecation notices.

Costs differ for the same text, because each provider splits text into tokens its own way and charges its own price per token. Compare the logged token counts and the price per token, not your guess.

A feature you relied on does not exist on the second provider. Isolate such features in one place.

## Try it yourself
Take the 20-line script from the calling lesson. Change only the base URL, the key and the model name, and point it at a second provider that accepts the same format. Send five prompts to both. Expect the answers to differ in wording and the token counts to differ for identical input.

## Common mistake
Using one provider's special features everywhere. Isolate them so they are easy to swap.

```resources
tool | OpenRouter | https://openrouter.ai/ | OpenRouter | One API and model comparison across providers.
docs | Amazon Bedrock | https://aws.amazon.com/bedrock/ | AWS | Managed access to several providers' models.
docs | Gemini platform, formerly Vertex AI (Google Cloud) | https://cloud.google.com/vertex-ai | Google Cloud | Google's platform for Gemini, Claude and open models through Model Garden.
repo | LiteLLM | https://github.com/BerriAI/litellm | BerriAI | A library that calls many providers through one interface.
docs | Gemini API | https://ai.google.dev/gemini-api/docs | Google | Models, quickstarts and pricing for Gemini.
docs | Claude Messages API | https://platform.claude.com/docs/en/api/messages | Anthropic | The reference for Anthropic's chat API.
tool | Mistral AI | https://mistral.ai | Mistral | Open and hosted models from a European lab.
```

```quiz
Why wrap model calls in one function? | It makes each single call run faster ; It makes switching providers and models easy ; It removes the need for an API key | 1 | Portability is a single point of change.
What does an OpenAI-compatible endpoint let you do? | Get free tokens from every lab ; Skip authentication on every request ; Reuse one client across providers | 2 | The request format is shared.
Your only provider has an outage. What would have made recovery easy? | A tested backup behind one wrapper ; A longer timeout on every request ; A bigger model from the same provider | 0 | Keeping a tested fallback behind one function turns an outage into a config change.
```

```interview
What are the routes to a model provider, and why does the route matter? | I can go direct to the lab's API, through a cloud such as Bedrock or the Gemini platform, or through a router such as OpenRouter. The route matters because each gives different things, since the cloud brings company controls and billing and a router gives one API for many models with fallback. Each also brings something to watch, like features that arrive later or one more company in the path. I pick by what my team already runs and how quickly I need the newest features.
Should I build on one provider's special features or keep the code portable? | I keep the portable core, because portability is cheap insurance. Model names and prompts go in config and every call goes through one function such as callModel, so a switch means changing config and rerunning the test set. Provider-specific features like caching and extended thinking I isolate in one place, because they rarely exist on a second provider. Staying on one provider is less work, and a router adds another company in the path, so I pay for portability only where a switch is likely.
I changed the base URL and the model name, the app runs, but answers got worse. What do I check? | I check the format first, because a prompt that asks for JSON can come back with a sentence in front of it and then my parser fails. In the lesson's invented example the test set passed 94 of 100 before the switch and 81 of 100 after, so I rerun the test set to see the size of the drop. Then I adjust the prompt, rerun, and compare logged token counts and price per token instead of guessing at cost. I also check whether a feature I relied on exists on the new provider.
```

```story
A small startup builds on one model provider. When that provider has a bad day, so does the startup. Another startup wrapped model calls in one function and keeps a second provider ready. A test run with the other provider takes ten minutes. Portability is cheap insurance.
```

# hugging-face | Hugging Face: the hub for open AI | 2 | 12
Hugging Face is where open models, datasets and demos live, plus the libraries to use them.

## What is there
Hugging Face is the place where open AI is shared. It has four main parts.

The Hub hosts well over a million models and many datasets. Each one is a git repository with a model card, a README the author writes. A good card says how the model was trained, what it is bad at and what license it has. Some cards are thin, so treat a missing limits section as "unknown", not "none".

Spaces host small demo apps, so you can try a model in your browser before downloading it.

Libraries do the work. Transformers loads and runs thousands of models in a few lines of code. PEFT (parameter-efficient fine-tuning) adapts a model cheaply with methods like LoRA. TRL (Transformer Reinforcement Learning) post-trains models, including with reward signals. Transformers.js runs models inside a web browser.

Inference Providers and Inference Endpoints run models for you if you do not want to host them. Providers are shared hosted services you call per request. Endpoints are a dedicated server for your model.

## How to use it
Filter the Hub by task (text generation, embeddings, speech recognition), by size and by license. Read the model card. Try the model in its Space. Then either download it and run it locally, or call it through a provider.

## A worked example: reading a model card
You find a speech-to-text model. The card says: task, speech recognition. Size, 1.5 GB. Languages, 12. License, check whether commercial use is allowed. Known limits, weaker with heavy accents. Example code, ten lines. Five minutes with the card tells you whether it fits your project and saves you from expensive surprises.

## Free learning
Hugging Face runs free hands-on courses on LLMs, agents, MCP, deep reinforcement learning and diffusion models. They use Hugging Face's own libraries, such as Transformers and diffusers.

## How a model gets from the Hub to your laptop
A model repository holds weight files, a config file describing the architecture and the tokenizer files. When you load it, the library downloads these into a local cache folder (a saved copy on disk), builds the model from the config and fills it with the weights. The first run is slow. Later runs reuse the cache.

```mermaid The first load downloads into a local cache, and later loads reuse it
flowchart TD
  L[Load model by name] --> Q{In cache?}
  Q -->|no, first run| H[Download from the Hub]
  H --> C[(Local cache folder)]
  Q -->|yes| C
  C --> B[Build model from config]
  B --> W[Fill with weights]
  W --> R[Model ready]
  class C focus
```

## Will it fit? A memory check
Weights take memory equal to parameters times bytes per parameter. Invented 7 billion parameter model at 16 bits (2 bytes each): 7 billion x 2 = 14 billion bytes, about 14 GB. Quantized to 4 bits (half a byte each), it is about 3.5 GB. On a 16 GB laptop the 14 GB version leaves about 2 GB for everything else, which is too tight, while the 3.5 GB version fits easily. Check the memory your model will actually run in (GPU memory if you have a GPU, otherwise system memory). Real use needs extra memory beyond the weights, so leave headroom.

```mermaid Memory for the weights alone in gigabytes: only the two 7 billion parameter bars fit under 16 GB, and the 14 GB one leaves almost no headroom
xychart-beta
  x-axis [7B at 16 bit, 7B at 4 bit, 70B at 16 bit, 70B at 4 bit]
  y-axis "gigabytes for weights" 0 --> 150
  bar [14, 3.5, 140, 35]
```

## A second example: a model that does not fit
A 70 billion parameter model needs about 140 GB at 16 bits and about 35 GB at 4 bits. A typical 16 GB laptop cannot hold either. Your options are a smaller model, an inference provider that hosts it, or a machine with more memory.

## What goes wrong
An out-of-memory error: the model is larger than your memory. Compare file size on the Hub with your free memory.

A repository asks you to allow custom code when loading. Read it first and trust only authors you can check. Two different things can run code. Old pickle-based weight files can run code when loaded, so prefer safetensors, which stores numbers only. Separately, some repositories ship their own Python code and ask you to pass `trust_remote_code=True`. That code runs on your machine even when the weights are safetensors.

The model works but answers poorly in your language or task. The model card lists its training languages and limits. Test on your own examples.

The license forbids your use. Read it before you build on the model.

## Try it yourself
Search the Hub for a small sentiment model. Read its card and write down task, size, license and one stated limit. Try it in its Space with three sentences, one sarcastic. Expect the plain ones to work and the sarcastic one to be the likeliest mistake.

## Common mistake
Downloading a model without reading its license.

```resources
tool | Hugging Face Hub | https://huggingface.co/models | Hugging Face | Models, datasets and Spaces.
course | LLM Course | https://huggingface.co/learn/llm-course | Hugging Face | Tokenizers, fine-tuning and the Transformers library.
repo | Transformers | https://github.com/huggingface/transformers | Hugging Face | The core library for open models.
repo | Transformers.js | https://github.com/huggingface/transformers.js | Hugging Face | Run models in the browser.
docs | Hugging Face Hub docs | https://huggingface.co/docs/hub/en/index | Hugging Face | Repositories, model cards and the Hub API.
docs | Transformers.js | https://huggingface.co/docs/transformers.js/en/index | Hugging Face | Run models in a browser or Node.
docs | Inference client | https://huggingface.co/docs/huggingface_hub/en/package_reference/inference_client | Hugging Face | Calling hosted models from Python.
```

```quiz
What does a model card tell you? | Its current price per million tokens ; What the author says about training, limits and license ; How many people downloaded it today | 1 | A card is the author's description of the model: how it was trained, where it fails and which license applies. Price and download counts are shown elsewhere on the page.
What does Transformers.js do? | Trains models on a GPU cluster ; Hosts demo apps for other people ; Runs models in the browser | 2 | It brings inference to JavaScript environments.
You find a promising model but its license is unclear. What should you do? | Check the license before commercial use ; Use it anyway, since the weights are public ; Ask in the discussion tab and assume it is fine to use meanwhile | 0 | Licenses vary and some forbid commercial use.
```

```interview
What is Hugging Face, and why do I read a model card first? | It is where open AI is shared: a Hub with well over a million models and many datasets, Spaces for demos, libraries such as Transformers, and hosted providers and endpoints. The model card is the author's description, so it should say how the model was trained, what it is bad at and what license it carries. If the limits section is missing I treat that as unknown, not as none. Then I try the model in its Space and check the license before I build on it.
Should I load a model at 16 bits or at 4 bits, and how do I choose? | I choose by the memory I have and the headroom I need. A 7 billion parameter model takes about 14 GB at 16 bits and about 3.5 GB at 4 bits, because each parameter costs 2 bytes or half a byte. On a 16 GB laptop the 14 GB version leaves about 2 GB for everything else, which is too tight, while the 3.5 GB version fits easily. So I quantize when memory is the limit, and I leave room beyond the weights.
I try to load a model and get an out-of-memory error. What do I check? | I compare the file size on the Hub with my free memory, because the error means the model is larger than what I have. I check the memory the model will actually run in, GPU memory if there is a GPU and system memory otherwise. A 70 billion parameter model needs about 140 GB at 16 bits and about 35 GB at 4 bits, so on a 16 GB laptop neither fits and I need a smaller model or a provider that hosts it.
```

```story
A student wants to try a speech-to-text model. They search the Hub, filter by task and size, read the model card (languages, license, limits), click the demo, upload a recording and see a transcript in a minute. Then they download the model and run it on their laptop. No signup with a lab needed.
```
