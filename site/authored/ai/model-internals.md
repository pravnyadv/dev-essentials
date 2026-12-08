# train-from-scratch | Build a small GPT from scratch | 3 | 30
The best way to demystify a language model is to write a tiny one. The model file is about 300 lines of Python, and the training script is about 300 more.

## What you build
A character-level GPT. You load a text file, map each character to an integer, and train a transformer to predict the next character. You add pieces in this order: a bigram model (just counts), then self-attention, then multi-head attention, then feed-forward layers. Next come residual connections, which add a layer's input to its output so signals and gradients flow, and layer normalization, which rescales each layer's values to a steady size so training stays stable. Last is dropout, which randomly zeroes values during training to reduce overfitting. Each of the first six steps cuts loss, so you see why each piece exists. Dropout is the exception: it helps validation loss only once the model starts to overfit.

## Terms you will meet
Parameters: the learned numbers, which training adjusts. Batch: a group of examples processed together. Epoch: one pass through the data. Overfitting: memorizing training data and failing on new data, spotted when validation loss rises while training loss falls. Validation set: data held out to measure generalization.

## Do it
Follow the Karpathy video with the code open. Then change one thing at a time, such as the number of layers or the context length, and see what happens to loss. A GPU helps, but a laptop is enough for a smaller version.

## A worked example: the learning path in code
Step 1: count which character follows which (a bigram model). Loss about 2.5. Step 2: add one self-attention layer so a character can see earlier ones. Loss drops a little, to about 2.4. Step 3: add several heads, a feed-forward layer, more layers, residual connections and layer norm. Loss about 1.5 and output looks like verse. That last result uses the larger settings from the end of the video and a GPU. On a laptop, use a smaller model and expect a higher loss and rougher text. Each step is a few lines and each step visibly helps.

```mermaid Each step adds one piece, and the loss falls
flowchart TD
  A[Bigram counts, loss 2.5] --> B[Add self-attention, loss about 2.4]
  B --> C[Add heads, layers, residuals, loss 1.5]
```

## What to try after
Change the context length and see what happens. Train on your own text. Make the model bigger until it overfits (validation loss rises) and then add dropout. You are doing, at small scale, the same core loop the labs use to pretrain a model.

## How one training step works
Training repeats one loop thousands of times.
1. Cut a batch of short snippets from your text file.
2. At every position the model outputs a probability for each possible next character.
3. The loss at that position is minus the natural log of the probability it gave the true character.
4. Backpropagation works out how much each parameter contributed to the loss.
5. The optimizer moves every parameter a small step that lowers the loss.

```mermaid One training step is a loop: batch, predict, loss, blame, nudge, then the next batch
flowchart TD
  A[Cut a batch of snippets] --> B[Predict the next character]
  B --> C[Loss from the true character]
  C --> D[Backpropagation]
  D --> E[Optimizer moves parameters]
  E -.->|Repeat thousands of times| A
  class C focus
```

Trace one position. The text so far is "th" and the true next character is "e". If the model gave "e" a probability of 0.02, the loss is 3.91. After some steps it gives 0.10 and the loss is 2.30. The loss curve you watch is this number averaged over the batch.

## How to tell it is working
Before training, the model guesses almost evenly. If your text has 65 distinct characters, each gets a probability near 1/65, so the starting loss is about ln 65, which is 4.17. A first loss far from that points to a bug in the data or code, not to a weak model. After that, log training loss and validation loss together every few hundred steps. Both should fall. If both stay flat, suspect the learning rate or a bug before you suspect the model size.

## What goes wrong: it memorizes
The symptom is training loss that keeps falling while validation loss turns upward, and samples that repeat long stretches of the training file word for word. A small text file holds far fewer facts than a model of millions of parameters can store, so it copies. To confirm, print the loss on both sets and look for the gap opening. Fixes, in order of effort: more text, dropout, a smaller model, or stopping at the step with the lowest validation loss.

```mermaid Invented loss curves: training loss keeps falling while validation loss turns upward, the sign of memorizing
xychart-beta
  x-axis "training step" [0, 500, 1000, 1500, 2000, 2500]
  y-axis "loss" 0 --> 5
  line "training loss" [4.2, 2.4, 1.6, 1.0, 0.6, 0.3]
  line "validation loss" [4.2, 2.5, 1.9, 1.9, 2.2, 2.6]
```

## When this is the wrong tool
A model trained from scratch on one file only continues text in that file's style. It cannot answer questions or follow instructions. For real tasks you start from a pretrained model and adapt it, as the fine-tuning lesson shows.

## Common mistake
Copying the code without running it and changing things. Experiments teach the lesson.

## Before you start
This is easier if you have done the Building Blocks chapter just before it: vectors, softmax, gradients and attention. The code is short, and each piece maps to a lesson there.

```resources
video | Let's build GPT: from scratch, in code, spelled out | https://www.youtube.com/watch?v=kCc8FmEb1nY | Andrej Karpathy | The standard walkthrough, about two hours.
repo | nanoGPT | https://github.com/karpathy/nanoGPT | Andrej Karpathy | A minimal, readable GPT training codebase. Deprecated by its author in favour of nanochat, but still fine to read.
repo | LLMs-from-scratch | https://github.com/rasbt/LLMs-from-scratch | Sebastian Raschka | The code for the book Build a Large Language Model (From Scratch).
course | Neural Networks: Zero to Hero | https://karpathy.ai/zero-to-hero.html | Andrej Karpathy | The full series from micrograd to GPT and tokenizers.
```

```quiz
Validation loss rises while training loss falls. What is happening? | Underfitting, the model is too small to learn ; Overfitting, it memorizes the training set ; A bug that leaks validation data into training | 1 | Training loss falls because the model memorizes; validation loss rises because memorized text does not carry over. Underfitting would show both losses high, and a leak would make validation loss fall too.
What does a residual connection do? | Halves the batch size for each training step ; Deletes any layers that the network does not need ; Adds a layer's input back onto its output | 2 | The shortcut gives the gradient a direct path back through every layer, so early layers still get a useful signal in a deep network.
After one minute your tiny GPT prints random letters and the loss is still near 4. What should you do? | Wait and keep watching the loss fall ; Add dropout right away to stop memorizing ; Cut the training text to a few lines | 0 | Loss near ln of the vocabulary size means the model has barely learned yet. Add dropout only when validation loss rises.
```

```interview
What is a residual connection and why does a small GPT need one? | I would describe a residual connection as adding a layer's input back onto its output, so the signal has a direct path through the network. That gives the gradient a clear route back through every layer, so early layers still get a useful signal in a deep stack. In the build it comes after multi-head attention and the feed-forward layers, and it is one of the pieces added in the worked-example step where the loss falls from about 2.4 to about 1.5.
My tiny GPT memorizes the training file. Do I add more text, add dropout, shrink the model, or stop earlier? | I would go in order of effort, which is the order the lesson lists. First I add more text, because a small file holds far fewer facts than a model of millions of parameters can store. Then dropout, then a smaller model, and as a last resort I stop at the step with the lowest validation loss. The signal is always the same: training loss keeps falling while validation loss turns upward.
My first loss comes out near 4.0 and the samples are random letters. What do I check? | I would first work out what the starting loss should be. If the text has 65 distinct characters, each gets a probability near 1/65, so the loss should start near ln 65, about 4.17. A loss close to that just means the model has not learned yet. A first loss far from it points to a bug in the data or the code, not to a weak model.
```

```story
A hobbyist trains a tiny GPT on a folder of Shakespeare plays on a laptop, with a small model. At first it outputs random letters. After a few minutes it produces words, then lines that look like verse, nonsense but plausibly Shakespearean. Watching the loss number fall while gibberish becomes language does more for your understanding than any article.
```

# modern-llm-architecture | Inside a modern LLM | 3 | 20
Most current models are still transformers. The changes below make them cheaper to train and run, or a little better for the same size. A few newer models also replace parts of attention, which this lesson does not cover.

## Changes from the 2017 design
The transformer from 2017 is still the core of today's models. Newer models add a few tricks that make them cheaper, faster or able to read more. Here they are in plain words.

RMSNorm keeps the numbers inside the network at a steady size so training stays stable. It is a simpler and faster version of an older step called layer normalization.

RoPE, short for rotary position embeddings, tells the model where each token sits in the text. It does this by rotating the query and key vectors by an angle that depends on position. It copes better with long texts than older methods.

Grouped-query attention, or GQA, lets several attention heads share one set of keys and values. The model stores less in its KV cache, so it needs less memory for long inputs.

SwiGLU is a small change to the feed-forward step, the part that processes each token's vector on its own after attention. It uses two projections side by side, and one of them acts as a gate that scales the other, followed by a third that projects back. It gives slightly better results than the older ReLU.

Mixture of experts, or MoE, replaces one big feed-forward block with many smaller "expert" blocks. A router picks only a few of them for each token. The model can hold a lot of knowledge but only uses a fraction of it per token.

```mermaid Where each trick sits inside one block of a modern model
flowchart TD
  X[Token vectors in] --> N1[RMSNorm]
  N1 --> A[Attention with RoPE and GQA]
  A --> R1[Add the input back]
  R1 --> N2[RMSNorm]
  N2 --> F[SwiGLU or MoE feed-forward]
  F --> R2[Add the input back]
  R2 --> Y[Vectors out]
  class A focus
  class F focus
```

## Why this matters to you
These choices decide price and speed. Fewer active parameters mean less compute per token, so tokens can be cheaper and faster, but memory still has to hold every parameter. A dense model, one that uses all its parameters for every token, has no such gap. A smaller KV cache means longer inputs fit in the same memory. When a model card says "671B total, 37B active", it means the model stores 671 billion parameters but only uses about 37 billion for each token.

## A worked example: reading a model card
Imagine the card says: "128K context, GQA with 8 KV heads, 64 experts with 2 active, RoPE." In plain words: it can read about 100,000 words at once. It shares key and value memory across groups of heads. It has 64 specialist blocks and uses 2 for each token. It encodes position by rotation. From this you can guess that it is large to store but fairly cheap to run.

## How grouped-query attention saves memory
The KV cache stores one key and one value vector per token, per layer, per key-value head. Use invented numbers for illustration: 32 layers, 128 numbers per head, 2 bytes per number. With 32 key-value heads each token costs 2 (a key and a value) × 32 layers × 32 key-value heads × 128 numbers × 2 bytes = 524,288 bytes, half a megabyte. An 8,000 token conversation then needs about 4.2 GB of cache. Let groups of heads share keys and values so only 8 are stored, and the same conversation needs about 1.0 GB. The quality drop is usually small, and the memory saving is exactly 32 divided by 8, a factor of four.

```mermaid Grouped-query attention lets several query heads read one shared set of keys and values
flowchart LR
  A[Query head 1] --> K1[Shared keys and values A]
  B[Query head 2] --> K1
  C[Query head 3] --> K2[Shared keys and values B]
  D[Query head 4] --> K2
  class K1 focus
  class K2 focus
```

```mermaid KV cache for an 8,000 token conversation shrinks in proportion to the key-value heads kept, using the lesson's invented model sizes
xychart-beta
  x-axis "key-value heads stored" [32, 16, 8, 4, 1]
  y-axis "gigabytes" 0 --> 5
  bar [4.19, 2.1, 1.05, 0.52, 0.13]
```

## How a router picks experts
Take four experts. For one token the router, a small layer that scores each expert, outputs 2.0, 1.0, 0.5 and -1.0. The model keeps the top two scores, 2.0 and 1.0, and turns them into weights with softmax: 0.73 and 0.27. The token's output is 0.73 times expert one's answer plus 0.27 times expert two's. The other two experts do no work for this token. A different token may score a different pair.

```mermaid The router scores all experts, but only the top two run and their outputs are blended
flowchart TD
  T[Token] --> R[Router scores 4 experts]
  R -->|0.73| E1[Expert 1]
  R -->|0.27| E2[Expert 2]
  R -.-> E3[Expert 3, skipped]
  R -.-> E4[Expert 4, skipped]
  E1 --> O[Weighted sum]
  E2 --> O
  class E3 warn
  class E4 warn
```

## What active parameters do not save
Every expert must still sit in memory, because the next token might need any of them. A model with 671 billion parameters stored in 16-bit form needs about 1,342 GB just to hold them, even though only 37 billion work per token. Active parameters cut the compute per token. They do not cut the storage, so a big mixture model still needs a large cluster or heavy quantization to run at all.

## Common mistake
Comparing models by total parameters alone. Compare active parameters, context length and measured quality on your own task.

```resources
article | Understanding and Coding the KV Cache in LLMs from Scratch | https://magazine.sebastianraschka.com/p/coding-the-kv-cache-in-llms | Sebastian Raschka | Why generation reuses past keys and values.
article | The Big LLM Architecture Comparison | https://magazine.sebastianraschka.com/p/the-big-llm-architecture-comparison | Sebastian Raschka | Compares DeepSeek, Llama, Qwen and others side by side.
paper | RoFormer: Enhanced Transformer with Rotary Position Embedding | https://arxiv.org/abs/2104.09864 | Su et al. | The RoPE paper.
paper | GLU Variants Improve Transformer | https://arxiv.org/abs/2002.05202 | Noam Shazeer | Introduces SwiGLU and its siblings.
```

```quiz
A card says "671B total, 37B active". What does that mean? | The model was trained on only 37B tokens ; About 37B parameters are used per token ; The model has exactly 37 layers in total | 1 | MoE routes each token to a few experts, so compute follows the active parameters.
What does grouped-query attention save? | Compute spent on the feed-forward step ; Space taken by the token vocabulary ; KV cache memory at long inputs | 2 | Sharing key and value heads shrinks the cache that grows with context length.
Two models have the same total size, but one is a mixture of experts with fewer active parameters. Which does less computation per token? | The dense one, because it stores fewer parameters ; Both, since total size is what sets the work ; Neither, since the tokenizer sets the work ; The expert one, as fewer parameters run | 3 | Compute per token follows active parameters, not total size. Both models store the same number of parameters.
```

```interview
What is grouped-query attention and why does it save memory? | I would explain grouped-query attention as letting several attention heads share one set of keys and values. The KV cache stores one key and one value vector per token, per layer, per key-value head, so fewer stored heads means a smaller cache. In the lesson's invented numbers a token costs 524,288 bytes with 32 key-value heads, and an 8,000 token conversation needs about 4.2 GB. Storing only 8 heads brings that to about 1.0 GB, a factor of four, and the quality drop is usually small.
A dense model or a mixture of experts, how do I choose? | I would compare active parameters, context length and measured quality on my own task, not total parameters. A mixture of experts routes each token to a few experts, so a card that says 671B total and 37B active means the work per token is about that of a 37B model. The catch is memory: every expert must still sit in memory, because the next token might need any of them. At 16-bit that is about 1,342 GB to hold, so a big mixture model still needs a large cluster or heavy quantization.
Long conversations run out of memory even though the model card says 128K context. What do I check? | I would work out the KV cache rather than trust the context number alone. The cache holds one key and one value vector per token, per layer, per key-value head, so it grows with every layer and every head I keep. In the lesson's numbers, 32 layers, 128 numbers per head and 2 bytes give 524,288 bytes per token, which is about 4.2 GB for 8,000 tokens. If the model card advertises GQA, I check how many key-value heads are actually stored, since 8 instead of 32 cuts that to about 1.0 GB.
```

```story
You read that a new model has "671 billion parameters" and assume it is slow and expensive to run. The model card says "37 billion active". Only a small group of expert sub-networks wake up for each token, so the work per token is about what a 37B model does. You still need enough memory to hold all 671 billion parameters. The headline number and the real cost differ because of one design choice.
```

# fine-tuning | Fine-tuning with LoRA and QLoRA | 3 | 20
Fine-tuning adjusts a pretrained model on your examples. Use it to change behavior and style, not to add facts.

## When to fine-tune
First try better prompts, examples in context and retrieval. Fine-tune when you need a consistent format or tone at scale, want a small cheap model to match a big one on a narrow task, or have prompt text that is too long to send every call. Do not fine-tune to teach new facts. It is unreliable for that and retrieval is easier to update.

## LoRA and QLoRA
Full fine-tuning updates every weight, which needs a lot of memory. LoRA (low-rank adaptation) freezes the original weights and, for each weight matrix you choose to adapt (often the attention matrices), learns two small matrices whose product is the update. The 8 in the shapes below is the rank, the size of the narrow middle. The worked example below puts numbers on how small that update is. QLoRA also stores the frozen base in 4-bit form so a large model fits on one GPU.

$$W' = W + B A, \qquad B \in \mathbb{R}^{4096 \times 8}, \; A \in \mathbb{R}^{8 \times 4096}$$

## Data is the work
Quality beats quantity. A few hundred to a few thousand clean examples often suffice. Hold out an evaluation set, compare against the base model with prompting, and check that you did not make other abilities worse.

## A worked example: LoRA in numbers
A weight matrix of 4,096 by 4,096 holds 16.8 million numbers. Full fine-tuning would update all of them, for every layer. LoRA freezes them and learns two thin matrices, 4,096 by 8 and 8 by 4,096, about 32,800 numbers each, 65,500 in total, about 0.4 percent of the original matrix. The update is their product, added to the original. Far less memory, and the add-on file is small enough to share.

## How LoRA changes a layer
For an input vector x of 4,096 numbers, the layer computes the frozen output plus a small correction. The correction multiplies x by A, which squeezes it down to 8 numbers, then by B, which expands those 8 back to 4,096. Because 8 numbers carry the whole change, the update can only move the layer along 8 directions. That limit is called the rank. B starts as all zeros, so before training the correction is zero and the model behaves exactly like the original. After training, you can add B A into W once, so serving costs no extra time.

```mermaid The frozen weights and the small trained pair run side by side, and their outputs are added
flowchart TD
  X[Input x, 4096 numbers] --> W[Frozen weights]
  X --> A[A squeezes to 8 numbers]
  A --> B[B expands to 4096]
  W --> S[Add]
  B --> S
  S --> Y[Layer output]
  class A focus
  class B focus
```

The rank is the main size dial. The table counts the numbers in A and B for one 4,096 by 4,096 matrix of 16.8 million numbers.

| Rank | Numbers in A and B | Share of the original matrix |
|---|---|---|
| 1 | 8,192 | 0.05 percent |
| 4 | 32,768 | 0.2 percent |
| 8 | 65,536 | 0.4 percent |
| 16 | 131,072 | 0.8 percent |
| 64 | 524,288 | 3.1 percent |

## A second example: when not to fine-tune
A shop wants a bot that knows its return policy, which changes every month. Fine-tuning would mean building new training examples and retraining each time, and the model might still quote last month's rule. Putting the policy in a document that a retrieval step fetches means editing one file. Fine-tune for how the bot answers. Retrieve for what it knows.

## What goes wrong: gains that hide losses
After fine-tuning on a narrow set, the format may be perfect while the model gets worse at everything else. It may refuse normal requests, or answer unrelated questions in the style of your examples. To confirm, keep a fixed set of about 20 general prompts. Run them on the base model and on the tuned one, and read both sets of answers side by side. Also watch validation loss on held-out examples: if it rises while training loss falls, you are overfitting. Fewer epochs (passes over the training data) or a smaller rank usually helps.

## Common mistake
Fine-tuning before trying prompting, examples and retrieval.

```resources
paper | LoRA: Low-Rank Adaptation of Large Language Models | https://arxiv.org/abs/2106.09685 | Hu et al. | The LoRA paper.
paper | QLoRA: Efficient Finetuning of Quantized LLMs | https://arxiv.org/abs/2305.14314 | Dettmers et al. | Fine-tuning large models on a single GPU.
repo | Unsloth | https://github.com/unslothai/unsloth | Unsloth | Fast, memory-efficient fine-tuning with notebooks.
repo | LLaMA-Factory | https://github.com/hiyouga/LlamaFactory | hiyouga | A unified tool for fine-tuning many models.
course | smol course | https://github.com/huggingface/smol-course | Hugging Face | A practical course on aligning small models.
docs | PEFT | https://huggingface.co/docs/peft | Hugging Face | The standard library for LoRA and related methods.
```

```quiz
You have 800 clean examples and a prompt that works 90 percent of the time. What should you try first? | Tighten the prompt, then compare with tuning ; Train a smaller model from scratch instead ; Gather 100,000 messy examples and fine-tune | 0 | Prompting is cheaper to try. Fine-tune when it falls short on your tests.
A rank-8 LoRA on a 4096 by 4096 matrix stores about what share of its numbers? | About 5 percent ; About 25 percent ; Under 1 percent | 2 | Two 4096 by 8 matrices are 65,536 numbers in total, versus 16.8 million: about 0.4 percent.
Your return policy changes monthly and the bot must quote it. What do you change each month? | Retrain the model on new examples ; Edit the document the bot retrieves from ; Raise the LoRA rank of the adapter | 1 | Retrieval reads the current file, so editing one document updates the answers without retraining.
```

```interview
What is LoRA and why does it save so much memory? | LoRA freezes the original weights and learns two small matrices whose product is the update. A weight matrix of 4,096 by 4,096 holds 16.8 million numbers, and full fine-tuning would update all of them in every layer. LoRA learns two thin matrices of 4,096 by 8 and 8 by 4,096, about 32,800 numbers each, 65,500 in total, roughly 0.4 percent of the original. The rank is the size dial, and once training is done I can add the product into the weights, so serving costs no extra time.
When the bot must answer from a policy that changes monthly, do I fine-tune or retrieve? | I would retrieve for the policy and fine-tune only for how the bot answers. Fine-tuning on the policy means building new examples and retraining every month, and the model might still quote last month's rule. Putting the policy in a document that a retrieval step fetches means editing one file. The short version I use is fine-tune for how it answers, retrieve for what it knows.
My tuned model follows the house format, but it now refuses normal requests. What do I check? | I would assume the gains are hiding losses and test for them. I keep a fixed set of about 20 general prompts, run them on the base model and the tuned one, and read both sets of answers side by side. I also watch validation loss on held-out examples, since a rise there while training loss falls is overfitting. Fewer epochs or a smaller rank usually helps.
```

```story
A law firm wants every contract summary in exactly their house format: three headings, no more than 150 words, fixed phrases. A long prompt works 90 percent of the time. After fine-tuning a small model on 800 of their best summaries, it follows the format 99 percent of the time, faster and cheaper. Fine-tuning shines when you need the same behavior reliably, at scale.
```

# dataset-engineering | Dataset engineering for fine-tuning | 3 | 20
A fine-tuned model copies its training examples, mistakes included. Most of the work is deciding which examples go in, removing the ones that should not, and keeping a clean set of test cases that training never touched.

## What it is
Dataset engineering is everything between "we want the model to behave like this" and a file the training job accepts: sourcing examples, cleaning them, removing duplicates, splitting them and formatting them. It comes after the decision in [Fine-tuning with LoRA and QLoRA](/ai/docs/model-internals/fine-tuning) to tune at all. OpenAI's tuning guide says to set up evals before you tune. Google's says to keep a validation dataset and to check where the model makes mistakes before adding data (OpenAI and Google Cloud documentation, read December 2026).

## Where examples come from
Three sources, in the order most teams trust them. Logged production traffic gives realistic inputs, and a person or a rule marks which outputs were good. Expert-written examples cover cases where no good output exists yet. Synthetic examples are generated by another model. OpenAI's guide names "historical, expert, or logged data" and asks for examples that match the prompts and outputs you expect in your application. Google's guide adds a concrete case: if training prompts use labels such as "question:" and "context:", production prompts must use the same labels in the same order, or the model may not recognise the pattern.

## Quality beats quantity
The LIMA paper fine-tuned a 65B-parameter model on 1,000 carefully curated prompts and responses, with no reinforcement learning, and its answers were equal to or preferred over GPT-4's in 43 percent of cases in a human study. The authors conclude that most knowledge comes from pretraining and a small amount of tuning data is enough to set the response style. Official guides agree on starting small. As of December 2026, OpenAI states a minimum of 10 examples, suggests starting with 50 and notes improvements are often seen at 50 to 100. Google Cloud says to start with 100 examples. If 50 clean examples change nothing, OpenAI says to revisit the task or prompt before adding data.

## Cleaning and deduplication
Remove exact duplicates first (hash the normalised text), then near-duplicates (the same text with a changed name or date). Lee and colleagues studied web-scale pretraining sets, not tuning sets, but the numbers show the mechanism. One 61-word sentence appeared more than 60,000 times in the C4 dataset. Models trained on deduplicated data emitted memorised text about ten times less often, and over 4 percent of the validation sets of standard datasets overlapped with training data. In a tuning set, duplicates make the model repeat one phrasing and make your measured score look better than it is. Also drop examples with wrong labels, truncated outputs, leaked secrets or personal data, and outputs you would not want repeated.

## Synthetic data and its risks
A stronger model can write examples at low cost. Two risks follow. Errors in the generator's output become labels you train on, so check a sample by hand or with code (run the generated code, validate the JSON). And training on model output over many rounds loses rare cases: Shumailov and colleagues call this model collapse and report that tails of the original distribution disappear. Mix in real examples and keep your test set real. The terms of the model that wrote the data also matter: see [Distillation, and judging a tuned model](/ai/docs/model-internals/distillation-and-tuned-evals).

## Splits and contamination
Hold out examples before training. OpenAI says the holdout should have roughly the same variety of inputs and responses as the training data. Contamination means test items leaked into training data. For fine-tuning it usually comes from near-duplicates across the split, such as the same customer thread cut into two examples, so split by thread or customer, not by row. For public benchmarks it comes from pretraining: Deng and colleagues found some commercial models could guess masked answer options on several test sets, which suggests those items were seen in training.

```mermaid The dataset pipeline: remove duplicates and bad rows, split by group, then check the test set against training data
flowchart TD
  S[Logs, expert and synthetic examples] --> C[Clean and deduplicate]
  C --> G[Split by thread or customer]
  G --> TR[Train]
  G --> VA[Validation]
  G --> TE[Test]
  TE --> K[Near-match check against train]
  class K focus
```

## Data formats
Supervised tuning takes chat-shaped JSONL, one JSON object per line. OpenAI's format is a `messages` array with a user message and the ideal assistant reply. Google's is `contents` with `role` and `parts`, plus optional `systemInstruction` and `tools`. Hugging Face TRL accepts plain text, `messages`, or `prompt` plus `completion`. With prompt-completion data it computes loss on the completion only by default, so the model is not trained to write the user's side. For conversations, `assistant_only_loss=True` does the same.

## A worked example
Example numbers. You export 5,000 support tickets with a good agent reply. Exact duplicates: 600, leaving 4,400. Near-duplicates (same text, different order number): 400, leaving 4,000. Splitting by customer gives 3,200 train, 400 validation and 400 test. A near-match check of the 400 test items against train finds 12 matches. Drop those 12 from test: 388 remain. Start the first run with 100 of the 3,200, score it on the 388, then add data only if the score moves.

## What goes wrong
The test score is high and production is not. Confirm by sampling 30 test items and searching train for each. If more than a few have a near-match, the score measured memory. A second symptom is validation loss rising while training loss falls, which signals overfitting.

## Common mistake
Splitting by row. Two rows from the same thread land on both sides, and the test set stops being a test.

```story
A team exports 20,000 support replies and tunes on all of them. Offline scores look great. In production the model keeps opening with the same greeting and apologising for orders nobody mentioned. The export held 3,000 copies of one template reply. A hundred cleaner examples, deduplicated and split by customer, would have measured the real behaviour.
```

```interview
You have 50,000 logged chats. How do you turn them into a tuning set? | I would not use all of them. I would remove exact and near duplicates, drop wrong or truncated outputs and anything with personal data, then split by thread or customer so no thread sits on both sides. Quality beats quantity: LIMA used 1,000 curated examples. OpenAI suggests starting with 50 and Google with 100, so I would run a small first job, score it on the held-out set, and add data only if the score moves.
Is synthetic data fine for tuning? | It is a useful tool with two risks. The generator's mistakes become the labels I train on, so I check a sample by hand or with code. And repeated training on model output loses rare cases, which the model collapse paper describes. So I mix in real examples, keep the test set real, and check the generating model's terms of use.
Test score is 95 percent but production is poor. What do I check? | I suspect contamination first. I sample about 30 test items and search the training set for near-matches. If more than a few match, the score measured memory, so I remove those items and re-split by thread or customer. I also compare training loss with validation loss, since validation loss rising while training loss falls means overfitting.
```

```resources
docs | Supervised fine-tuning (OpenAI) | https://developers.openai.com/api/docs/guides/supervised-fine-tuning | OpenAI | Minimum and recommended example counts, JSONL format, holdout and eval advice.
docs | Prepare supervised tuning data (Google Cloud) | https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning-prepare | Google Cloud | Start-with-100 advice, JSONL fields and the match-production rule.
paper | LIMA: Less Is More for Alignment | https://arxiv.org/abs/2305.11206 | Zhou et al. | 1,000 curated examples were enough to set response style.
paper | Deduplicating Training Data Makes Language Models Better | https://arxiv.org/abs/2107.06499 | Lee et al. | How much duplication and train-test overlap there is in web datasets.
```

```quiz
You split 4,000 support tickets by row, and one customer has 30 tickets. What is the risk? | Rows from one customer land on both sides, so the test measures memory ; The validation set becomes too small to compute loss ; The model trains on the assistant side of every chat | 0 | Related rows across the split leak training content into the test set. Split by customer or thread.
OpenAI says 50 well-crafted examples changed nothing. What do its docs say to do before adding data? | Add 10 times more examples at once ; Revisit the task or the prompt ; Raise the number of epochs sharply | 1 | If 50 examples have no effect, the docs say to revisit the task or prompt before adding data.
Which defect in a tuning set is most likely to make the test score look better than reality? | Examples that are somewhat long ; Examples in a multi-turn format ; Near-duplicates shared by train and test | 2 | Near-matches across the split mean the model has seen the test answers.
```

# sft-vs-preference-tuning | Supervised tuning or preference tuning | 3 | 20
Supervised tuning shows a model the answer to copy. Preference tuning shows it two answers and which one is better. Pick by what you can supply: ideal outputs, or only a judgement between outputs.

## What it is
Supervised fine-tuning (SFT) trains on pairs of input and ideal output. The loss is the negative log-likelihood of the target tokens given the input, as Hugging Face's TRL documents it. Preference tuning trains on a prompt plus a preferred and a dispreferred completion. Both change the weights, so [Fine-tuning with LoRA and QLoRA](/ai/docs/model-internals/fine-tuning) applies to either, and [Preparing the data](/ai/docs/model-internals/dataset-engineering) comes first.

## The classic pipeline: RLHF
The InstructGPT paper describes three stages. Fine-tune on labeler-written demonstrations (SFT). Have labelers rank model outputs. Fine-tune further with reinforcement learning against those rankings, which in practice means a reward model (a network trained to score outputs the way labelers did) and an RL algorithm such as PPO, covered in [Reinforcement learning for reasoning](/ai/docs/model-internals/rl-for-llms). In human evaluations, outputs from the 1.3B InstructGPT model were preferred to those of the 175B GPT-3.

## DPO in plain words
Direct preference optimization removes the separate reward model and the sampling loop. The DPO paper shows the same objective can be solved with a simple classification loss on preference pairs. It reports matching or beating PPO-based RLHF on sentiment control, summarization and single-turn dialogue.

$$\mathcal{L} = -\log \sigma\Big(\beta \log\tfrac{\pi_\theta(y_w \mid x)}{\pi_{\mathrm{ref}}(y_w \mid x)} - \beta \log\tfrac{\pi_\theta(y_l \mid x)}{\pi_{\mathrm{ref}}(y_l \mid x)}\Big)$$

Here x is the prompt, y_w the preferred completion and y_l the rejected one. π_θ is the model being trained and π_ref is a frozen copy, usually the SFT model. σ is the logistic function, which squashes any number into the range 0 to 1. Each log ratio says how much more likely the new model finds a completion than the reference did. The loss falls when the preferred completion gains probability relative to the reference by more than the rejected one does. β sets how strongly the model is held near the reference. TRL notes that in practice this mostly works by pushing down the rejected completion.

```mermaid RLHF trains a reward model and then runs reinforcement learning, while DPO trains directly on the preference pairs
flowchart TD
  P[Preference pairs] --> RM[Reward model]
  RM --> RL[RL such as PPO]
  P --> D[DPO loss]
  RL --> M[Tuned model]
  D --> M
  class D good
```

## A worked example
Example numbers, with β = 0.1. For one pair, the total log-probability of each completion under the frozen reference model is -42.0 for the preferred and -40.0 for the rejected. After some training, the model gives -40.0 and -43.0.

Preferred log ratio: -40.0 minus -42.0 = +2.0. Rejected log ratio: -43.0 minus -40.0 = -3.0. Margin: 0.1 x (2.0 - (-3.0)) = 0.5. σ(0.5) = 1 / (1 + e^-0.5) = 0.6225. Loss: -ln(0.6225) = 0.474. At the start both log ratios are 0, the margin is 0, σ(0) = 0.5 and the loss is ln 2 = 0.693. If the margin grew to 2.0 the loss would be 0.127. Training pushes the margin up.

## What to pick
| You have | Use |
|---|---|
| Ideal outputs for each input | SFT |
| Two outputs per prompt and a judgement of which is better | DPO, after SFT |
| A check you can compute, such as tests passing | Reinforcement learning |

The DPO paper says the reference model is usually the SFT model, so SFT usually comes first. Use preference data for qualities that are easier to judge than to write: tone, focus of a summary, which of two answers is more helpful. OpenAI's DPO guide lists summarising with focus on the right things and chat messages with the right tone and style.

## What hosted tuning APIs offer, as of December 2026
OpenAI documents supervised, vision and DPO fine-tuning, with `gpt-4.1` and `gpt-4.1-mini` listed for SFT and DPO. It also says the fine-tuning platform is being wound down: new users cannot access it, and eligible existing customers can create jobs until December 15, 2026. Google Cloud documents supervised tuning and a separate preference tuning for Gemini on Vertex AI. For both it recommends at least 100 to 500 examples. For preference tuning it gives a beta range of 0.01 to 0.5 and says a beta of 0 stops learning. OpenAI states no size guidance for DPO. Check each provider's current page before you plan, since the lists change.

## What goes wrong
Noisy preferences. If labelers disagree, the pairs teach nothing consistent. To confirm, have two people label 50 pairs and compute how often they agree. Length bias is a second case: if the preferred answers are mostly longer, the model learns to be wordy. Compare the average length of preferred and rejected answers.

## Common mistake
Running DPO on a base model that has never seen your format. The reference model decides what counts as a small change, so tune with SFT first.

```story
A support team has 2,000 good replies, and SFT gets the format right. Reviewers still prefer the warmer of two valid replies, but cannot write a perfect one from scratch. They label 800 pairs with the warmer reply as preferred, then run DPO on top of the SFT model.
```

```interview
What is the difference between SFT and preference tuning? | SFT trains on an input and one ideal output and minimises the negative log-likelihood of the target tokens. Preference tuning trains on a prompt plus a preferred and a rejected completion. I use SFT when I can write the ideal answer, and preference tuning when I can only judge which of two answers is better. The DPO paper says the reference model is usually the SFT model, so SFT usually comes first.
How does DPO differ from RLHF with PPO? | RLHF trains a reward model on rankings and then runs reinforcement learning against it. DPO skips the reward model and the sampling loop, and trains with a classification loss on preference pairs. The loss rewards raising the preferred completion's probability relative to a frozen reference, by more than the rejected one's. The paper reports it matches or beats PPO-based RLHF on sentiment control, summarization and single-turn dialogue.
My DPO loss starts at 0.693. Is that a bug? | No, that is expected. At the start the model equals the reference, both log ratios are 0, the margin is 0, the sigmoid gives 0.5 and the loss is ln 2, which is 0.693. With beta of 0.1 and log ratios of +2.0 and -3.0 the margin is 0.5 and the loss is about 0.474. If it stays at 0.693, I would check that the preference data is consistent.
```

```resources
paper | Direct Preference Optimization | https://arxiv.org/abs/2305.18290 | Rafailov et al. | The DPO loss, the reference model and the comparison with PPO-based RLHF.
paper | Training language models to follow instructions with human feedback | https://arxiv.org/abs/2203.02155 | Ouyang et al. | The InstructGPT pipeline of SFT, ranking data and RL.
docs | TRL DPO Trainer | https://huggingface.co/docs/trl/dpo_trainer | Hugging Face | Preference data format, the loss, beta and reference model handling.
docs | Direct preference optimization (OpenAI) | https://developers.openai.com/api/docs/guides/direct-preference-optimization | OpenAI | What the hosted DPO method is for and which models it lists.
```

```quiz
In DPO, what are the two log ratios compared against? | The same completion scored by a larger model ; A frozen reference model, usually the SFT model ; The average score of a trained reward model | 1 | Each log ratio is the trained model's log-probability of a completion minus the reference model's.
With beta 0.1, the preferred log ratio is +2.0 and the rejected is -3.0. What is the margin? | 0.5 ; 0.1 ; 5.0 | 0 | 0.1 multiplied by (2.0 minus -3.0) is 0.5.
You can compute a pass or fail check for each output but cannot write ideal answers. Which method fits? | SFT on the failing outputs only ; DPO with human-written ideal replies ; Reinforcement learning with that check as the reward | 2 | A computable check is a reward function, which is the setting for reinforcement learning.
```

# distillation-and-tuned-evals | Distillation, and judging a tuned model | 3 | 20
Distillation trains a small model on a large model's outputs. Whether the result is worth shipping depends on one comparison: the tuned small model against the large model, or a well-prompted small one, on data neither trained on.

## What it is
Hinton and colleagues introduced distillation as a way to compress the knowledge of an ensemble of models into a single model that is easier to deploy. In current LLM practice it usually means building a training set from a large model's outputs and tuning a smaller model on it. OpenAI's distillation guide lists the steps: tune a prompt on a large model until it meets your eval criteria, store its outputs, turn the good ones into a dataset, fine-tune a smaller model, and compare against evals using held-out data. The smaller model then replaces the larger one on that task, with lower cost and latency per request. Data preparation follows [Dataset engineering for fine-tuning](/ai/docs/model-internals/dataset-engineering).

```mermaid Distillation: a tuned large-model prompt makes the training data, and the small model must beat the baseline on held-out data
flowchart TD
  T[Large model plus tuned prompt] --> O[Stored outputs]
  O --> F[Filter good outputs]
  F --> S[Tune small model]
  S --> E[Held-out eval]
  B[Small model with a good prompt] --> E
  class E focus
```

## Caveats you can check
Quality is capped by the teacher. The student learns the teacher's outputs, mistakes included (this follows from how the data is made). Filter by your eval, not by whether the teacher produced it.

Licensing is a separate check. As of December 2026, OpenAI's terms (effective January 1, 2026) list "Use Output to develop models that compete with OpenAI" among things you cannot do. Anthropic's Commercial Terms (effective June 17, 2025) prohibit accessing the services "to build a competing product or service, including to train competing AI models." Whether a given use is covered is a legal question, so read the current terms for your provider and ask counsel.

Lifecycle is a third check. OpenAI states that fine-tuned models stop working when their base model shuts down, and lists `gpt-4.1-nano-2025-04-14` shutting down on October 23, 2026 and the `gpt-4.1` and `gpt-4.1-mini` snapshots on January 14, 2027. A tuned model is not a permanent asset on a hosted platform.

Repeated rounds of training on model output lose rare cases. The model collapse paper describes this, so use real examples where you can.

## Proving a tuned model is better
Evals come first. OpenAI's guide says to invest in fine-tuning only after setting up evals. Five checks, all on the same eval set and held out from training:
1. The baseline is a well-prompted model, not a lazy prompt. Give it the same effort you gave the training data.
2. Score both on the same held-out cases, and run the unchanged baseline twice to see its own spread, as in [Why evals come first](/ai/docs/evals/why-evals).
3. Measure cost and latency per request.
4. Run a fixed general-ability set to catch regressions.
5. Apply a written decision rule.

## A worked example
Example numbers. The baseline is a small model with a 1,800-token prompt (instructions and examples). The tuned small model needs 300 tokens because the behaviour is in the weights. Both produce about 150 output tokens.

Quality, on 200 held-out cases: baseline 150 pass (75 percent), tuned 170 pass (85 percent). The standard error of a pass rate is the square root of p(1 - p) / n. Baseline: sqrt(0.75 x 0.25 / 200) = 3.1 points. Tuned: sqrt(0.85 x 0.15 / 200) = 2.5 points. The difference of 10 points has a standard error of sqrt(3.1 squared + 2.5 squared) = 4.0 points. A rough 95 percent interval is 10 minus 1.96 x 4.0 = 2.2, up to 17.8. The lower end is above zero. (The cases are paired, which tightens this a little, so the figure is conservative.)

Cost: tokens per request fall from 1,950 to 450, 77 percent fewer, and the price per token is whatever your provider charges. Latency at the median: 2.4 s against 1.1 s.

Regression: 40 general prompts. Baseline 36 pass, tuned 35. One case is 2.5 points.

Decision rule, written before the run: ship if the lower end of the quality interval is above zero, the tuned model loses at most 2 of the 40 general prompts, and cost and latency are no worse. All three hold, so ship. If the first fails, collect more cases instead of arguing about 10 points.

## What goes wrong
A strong gain on your own test data and a poor one in production means the test did not resemble production, or leaked. Confirm by scoring 50 fresh production samples that were never in either set. A second case: the tuned model scores well but fails general prompts, answering everything in the training format. The general set finds this.

## Common mistake
Comparing the tuned model with the base model on a bare prompt. That shows tuning beats nothing. The question is whether it beats the best prompt you could write.

```story
A team tunes a small model on 3,000 outputs from a large one and sees 85 percent on their own test split. A teammate points out the baseline used a one-line prompt. With a proper prompt and four examples the small model reaches 83 percent. The 2-point gap is inside the noise, so they keep the prompt and skip the tuned model.
```

```interview
What is distillation and what are its limits? | Distillation trains a small model on a large model's outputs. In practice I tune a prompt on the large model until it meets my evals, store its outputs, keep the good ones, and tune the small model on them. The limits are that the student inherits the teacher's mistakes, that some provider terms restrict using outputs to train competing models, and that a hosted fine-tune stops working when its base model shuts down.
How do you show a tuned model beats a prompted baseline? | I use one held-out eval set and a well-prompted baseline given real effort. I compare pass rates with a standard error, so a gap has to clear the noise, and I measure cost and latency per request. I also run a fixed general-ability set to catch regressions. I write the decision rule first so I do not argue about the number afterwards.
In your example the gain is 10 points on 200 cases. Do you ship? | Only if the rule holds. The difference has a standard error of about 4 points, so the rough interval starts at 2.2 points, above zero. Tokens per request fall 77 percent and latency from 2.4 to 1.1 seconds. The tuned model loses one of 40 general prompts, within my limit of two. All three hold, so I would ship, and keep monitoring.
```

```resources
docs | Model distillation (OpenAI) | https://developers.openai.com/api/docs/guides/distillation | OpenAI | The workflow from stored outputs to a tuned small model, and the eval advice.
paper | Distilling the Knowledge in a Neural Network | https://arxiv.org/abs/1503.02531 | Hinton et al. | The original idea of compressing an ensemble into one model.
docs | Anthropic Commercial Terms | https://www.anthropic.com/legal/commercial-terms | Anthropic | The use restriction on training competing models.
paper | The Curse of Recursion | https://arxiv.org/abs/2305.17493 | Shumailov et al. | What happens when models train on model output.
```

```quiz
A tuned small model scores 85 percent and the base model with a one-line prompt scores 75. What is missing? | A test of the tuned model on training data ; A baseline with a well-written prompt ; A larger number of training epochs | 1 | The fair question is whether tuning beats the best prompt you could write.
Which statement about a hosted fine-tune does OpenAI's distillation guide support? | It keeps working after its base model shuts down ; It needs no evals if the data came from a large model ; It stops working when its base model shuts down | 2 | The guide says fine-tuned models stop working when the base model shuts down.
For 200 cases the gain is 10 points with a standard error of 4. What does the rough interval say? | It runs from 2.2 to 17.8, above zero ; It runs from minus 4 to 24, so no gain ; It runs from 6 to 14, equal to one error | 0 | 10 minus 1.96 times 4 is 2.2, and 10 plus 7.8 is 17.8.
```

# rl-for-llms | Reinforcement learning for reasoning | 3 | 20
Models learn to reason by trying answers, getting a reward when the answer checks out, and reinforcing what worked.

## The idea
Start with a policy: the model itself, which picks tokens. For a math problem, sample several answers. A reward function gives 1 if the final answer is correct and 0 if not. Raise the probability of the sampled reasoning that earned reward and lower it for the rest. Over many problems the model discovers longer, more careful chains of thought.

## Algorithms in plain terms
Policy gradient (REINFORCE) nudges up the probability of actions in proportion to the reward. The problem is high variance, so training is noisy. An advantage compares an answer to a reference score such as the average reward: how much better than average was this one? PPO computes advantages with a second model, the value model, whose job is to guess how good a situation is. That doubles the memory and work. PPO also limits how far each update can move the policy. It looks at the importance ratio, which is the new probability divided by the old one, and clips it to a range like 0.8 to 1.2. GRPO, used by DeepSeek, drops the value model: sample a group of answers per prompt and use the group's own average as the reference. Each answer's advantage is its reward minus the group's mean, divided by the group's standard deviation (a measure of how spread out the rewards are). Some later variants drop the division.

$$A_i = \frac{r_i - \mathrm{mean}(r)}{\mathrm{std}(r)}$$

Here the standard deviation divides by the number of answers (4), the simplest version. Code libraries may divide by one less, which shifts the numbers slightly but not the idea.

## Limits
It needs a reward you can compute, so it works best on math, code and tasks with tests. Rewards can be gamed: a model may find shortcuts that satisfy the check without doing the task.

## A worked example: one training step
Prompt: "What is 17 × 24?" The model samples four attempts with answers 408, 398, 408, 418. Rewards: 1, 0, 1, 0. Mean 0.5, standard deviation 0.5. Advantages: +1, -1, +1, -1. The two reasoning chains that reached 408 are made more likely, the others less likely. Repeat over many thousands of problems.

```mermaid One reinforcement learning step: sample attempts, check them, compare with the average, then update
flowchart TD
  P[Prompt] --> S[Model samples 4 attempts]
  S --> R[Reward 1 or 0 per answer]
  R --> A[Advantage against the average]
  A --> U[Raise good attempts, lower the rest]
  U -.->|Next problem| P
  class R focus
```

## What can go wrong
Reward hacking: if the reward only checks the final number, the model may learn tricks that get the number without good reasoning. Hacking is reduced by rewards that are hard to fool: tests the model has never seen, a separate check on output format, and caps on length. Rewards that come from a learned model of step quality can be hacked too, which is why DeepSeek-R1 used only rule-based checks.

## A second example: a rare success
Rewards for four attempts are 1, 0, 0, 0. The mean is 0.25 and the standard deviation is 0.43. The one correct attempt gets advantage (1 - 0.25) / 0.43 = +1.73. Each wrong one gets -0.58. The total push up equals the total push down (1.73 against 3 x 0.58), but it is concentrated on the single answer that worked, so the model clearly learns what that one did differently. This is how it learns from problems it usually gets wrong.

## When there is nothing to learn
If all four attempts are correct, every reward is 1, the mean is 1, the standard deviation is 0 and every advantage is 0. The same happens when all four fail. The update is empty. This is why training sets are chosen so problems are neither too easy nor too hard. If reward stays flat, check how many prompts in a batch have mixed results.

The table puts the group examples side by side, using the spread of the four rewards.

| Rewards for 4 attempts | Mean | Standard deviation | Advantages |
|---|---|---|---|
| 1, 0, 1, 0 | 0.5 | 0.5 | +1, -1, +1, -1 |
| 1, 0, 0, 0 | 0.25 | 0.43 | +1.73, -0.58, -0.58, -0.58 |
| 1, 1, 1, 0 | 0.75 | 0.43 | +0.58, +0.58, +0.58, -1.73 |
| 1, 1, 1, 1 | 1 | 0 | 0, 0, 0, 0 |
| 0, 0, 0, 0 | 0 | 0 | 0, 0, 0, 0 |

## How clipping limits a step
Say the old model gave a reasoning step probability 0.20 and the updated one gives 0.30. The ratio is 1.5. With clipping at 1.2, a positive-advantage sample stops counting beyond 0.24, so one lucky sample cannot drag the model far from where it was.

```mermaid For a positive-advantage sample the clipped objective stops rising once the new probability is 1.2 times the old
xychart-beta
  x-axis "new probability divided by old" [0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8]
  y-axis "objective per unit of advantage" 0 --> 2
  line "without clipping" [0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8]
  line "with clipping at 1.2" [0.6, 0.8, 1.0, 1.2, 1.2, 1.2, 1.2]
```

## What goes wrong: hacking you can measure
Suppose the reward is the share of unit tests that pass. A model may learn to write code that detects the test inputs and returns the expected outputs. The symptom is training reward near 100 percent while code fails on new inputs. To confirm, score the model on held-out tests it never trained against, and read some outputs.

## Common mistake
Trying it on a task like writing a good cover letter. There is no function that returns 1 or 0, so people reach for a model that gives a score, and the policy soon learns to please that scorer instead of writing well.

```resources
paper | DeepSeekMath | https://arxiv.org/abs/2402.03300 | Shao et al. | Introduces GRPO.
paper | DeepSeek-R1 | https://arxiv.org/abs/2501.12948 | DeepSeek | Reasoning emerging from reinforcement learning with verifiable rewards.
paper | Proximal Policy Optimization Algorithms | https://arxiv.org/abs/1707.06347 | Schulman et al. | The PPO paper.
course | Hugging Face Deep RL Course | https://huggingface.co/learn/deep-rl-course | Hugging Face | Free course from basics to policy gradient methods.
```

```quiz
What is the GRPO advantage of a correct answer when rewards are 1, 0, 0, 1? | +0.5, since reward minus the group mean is 0.5 ; +1, since 0.5 divided by the std of 0.5 ; 0, since the correct answers cancel each other | 1 | Reward minus the group mean is 0.5, and dividing by the standard deviation (0.5) gives +1.
Why does reinforcement learning for reasoning work best on math and code? | They have the largest training sets online ; These subjects use shorter reasoning chains ; Their answers can be checked automatically | 2 | A computable reward is the requirement.
A coding model's training reward is 98 percent, but on tests it never saw it passes 40 percent. The most likely cause? | Reward hacking: it satisfied the training checks without solving the task ; The group size is too large for the problem set ; The clipping range is too tight for each step | 0 | A big gap between the reward it trains on and held-out results means the check is being gamed.
```

```interview
What is an advantage and why does GRPO need only a group of answers? | I would define the advantage as how much better an answer was than a reference, so the model raises the probability of the sampled reasoning that earned it. Policy gradient is noisy, so a reference score steadies it. PPO gets that reference from a value model, which must guess how good a situation is, and that doubles the memory and work. GRPO drops the value model and uses the group's own average instead, so each answer's advantage is its reward minus the group mean, divided by the group's standard deviation.
PPO or GRPO, how do I choose? | I would start from the memory and compute I can afford. PPO needs a second model, the value model, which doubles both, so I reach for it only when I want its stability and have the budget. GRPO samples a group of answers per prompt and normalizes against that group, so it needs no value model. In the lesson's worked example, four answers with rewards 1, 0, 1, 0 give a mean of 0.5 and a standard deviation of 0.5, so the advantages are +1, -1, +1, -1.
Training reward stays flat at 0.5 for a whole batch. What do I check? | I would check how many prompts in the batch had mixed results. If all four attempts are correct, every reward is 1, the mean is 1, the standard deviation is 0 and every advantage is 0. The same happens when all four fail, so the update is empty and nothing is learned. That is why training sets are chosen so problems are neither too easy nor too hard.
```

```story
A student solves math problems and is told only "right" or "wrong" at the end. At first they guess. They notice that writing out the steps leads to more rights, so they write more steps. Reinforcement learning on math does this to a model: reward correct final answers and the model discovers that careful, longer reasoning pays off.
```

# quantization-serving | Quantization and serving | 3 | 15
Running a model is a memory and speed problem. Quantization and smart batching make it cheap enough to use.

## Memory math
A model with N parameters stored in 16-bit format needs about 2N bytes. A 70 billion parameter model needs about 140 GB for weights, more than one GPU holds. In 8-bit it needs 70 GB, in 4-bit about 35 GB (a little more once the scales are stored, see below). Add memory for the KV cache, which grows with context length and the number of simultaneous users. Memory bandwidth, used below, is how many gigabytes per second the card can read from its memory.

$$\text{memory} \approx N \times \text{bytes per parameter}$$

```mermaid Weight memory for a 70 billion parameter model halves with each step down in precision
xychart-beta
  x-axis [16-bit, 8-bit, 4-bit]
  y-axis "gigabytes" 0 --> 150
  bar [140, 70, 35]
```

## Quantization
It stores weights with fewer bits, mapping ranges of values to a small set of levels. Quality loss at 8-bit is usually negligible and at 4-bit is small for large models, larger for small ones. GGUF is a file format for running quantized models locally with llama.cpp. AWQ and GPTQ are two quantization methods aimed at GPU serving.

## Serving
Generation has two phases: prefill reads the whole prompt in parallel, then decode produces one token at a time. Decode is limited by memory bandwidth, because it must read all the weights from memory for every token, so memory speed, not raw compute, sets the pace. Servers batch many users together to share that reading cost.

Servers such as vLLM add three tricks to raise throughput:
1. Continuous batching lets a new request join a batch that is already running instead of waiting for the whole batch to finish.
2. Paged attention stores the KV cache in small fixed blocks, so memory is not wasted on gaps.
3. Speculative decoding has a small, fast model guess the next few tokens, and the large model checks all of them in one pass, keeping the ones it agrees with.

```mermaid Prefill runs once, then decode repeats one token at a time
flowchart TD
  P[Prefill reads whole prompt] --> D[Decode one token]
  D --> C{Done?}
  C -->|No| D
  C -->|Yes| E[Answer complete]
  class D focus
```

## How the squeezing works, step by step
Take weights between -1 and 1 and 4 bits, which give 16 levels. The levels are spaced 2 / 15 = 0.133 apart: -1, -0.867, and so on. To store 0.37:
1. Shift and scale it: (0.37 + 1) / 0.133 = 10.3.
2. Round to the nearest whole level, 10.
3. Store the integer 10 plus the shared scale.
4. When running, convert back: -1 + 10 × 0.133 = 0.333.

```mermaid A weight becomes a small integer plus a shared scale, then is converted back when used
flowchart TD
  W[Weight 0.37] --> S[Shift and scale to 10.3]
  S --> R[Round to level 10]
  R --> T[Store 10 and the shared scale]
  T --> B[Convert back to 0.333]
  class R focus
```

No weight is ever off by more than half a step, 0.067. Each weight is off by a small random-looking amount, and a layer's output is a sum of many weights, so the small errors partly cancel. Large models tolerate this well and small ones lose more. A few big weights break the cancelling, as the next section shows.

## What goes wrong: one outlier
Suppose one weight in a row is 8 and the rest are near 0.3. The range is now -8 to 8, so the step grows to 1.07. The nearest levels to 0.3 are -0.53 and 0.53, so every small weight snaps to 0.53 and the layer breaks. The symptom is a model that works at 8-bit and produces garbage at 4-bit. Practical methods give each small group of weights its own scale, so one outlier damages only its group. To confirm, compare perplexity or your own test answers before and after. Perplexity is a score for how surprised the model is by real text. Lower is better, so a jump up after quantizing means damage.

The table shows the same row of weights stored with and without the outlier.

| Row of weights | Range | Step between levels | 0.3 is stored as |
|---|---|---|---|
| All between -1 and 1 | -1 to 1 | 0.133 | 0.333 |
| One weight at 8 | -8 to 8 | 1.067 | 0.533 |

## What a serving budget looks like
Memory holds weights plus the KV cache. Invented numbers for a 70B model with grouped-query attention: 80 layers, 8 key-value heads, 128 numbers per head, 2 bytes each, and both a key and a value per token. That is 80 x 8 x 128 x 2 x 2 = 327,680 bytes per token, so one 8,000 token conversation takes 2.6 GB. Ten users at once need 26 GB on top of 35 GB of 4-bit weights.

## Why batching pays
Say reading the 35 GB of weights takes 35 ms on a card that moves 1,000 GB per second. One user then gets about 29 tokens a second. Eight users in one batch share that same read, so the step still takes about 35 ms but produces 8 tokens: about 229 tokens a second in total. This ignores the cache reads, which grow with the batch.

```mermaid Total tokens per second grow with the batch because one read of the weights serves every user, using the lesson's invented 35 ms step
xychart-beta
  x-axis "users in the batch" [1, 2, 4, 8]
  y-axis "tokens per second in total" 0 --> 250
  bar [28.6, 57.1, 114.3, 228.6]
```

## Common mistake
Quantizing a small model to 2 bits and being surprised it got worse.

```resources
repo | vLLM | https://github.com/vllm-project/vllm | vLLM project | Throughput-focused serving with paged attention.
repo | llama.cpp | https://github.com/ggml-org/llama.cpp | ggml | Local inference and the GGUF format.
article | Transformer Inference Arithmetic | https://kipp.ly/transformer-inference-arithmetic/ | Kipply | The memory and compute math of serving.
paper | Efficient Memory Management for LLM Serving with PagedAttention | https://arxiv.org/abs/2309.06180 | Kwon et al. | The vLLM paper.
```

```quiz
How much memory do the weights of a 70B model need at 4-bit? | About 140 GB ; About 35 GB ; About 70 GB | 1 | 70 billion parameters at half a byte each is about 35 GB.
Which generation phase is limited by memory bandwidth? | Sampling the next token with temperature ; Prefill, which reads the whole prompt at once ; Decode, which writes one token at a time | 2 | Producing one token at a time rereads all the weights, and the growing KV cache, on every step.
A layer has 15 weights near 0.3 and one weight at 8. Stored in 4 bits with one scale for the whole row, what happens to the small weights? | They are stored almost exactly ; They all snap to about 0.53 ; They all become exactly 0 | 1 | The outlier stretches the range to -8..8, so the step is 1.07 and the nearest levels to 0.3 are -0.53 and 0.53.
```

```interview
What is quantization and why does 4-bit help a model fit? | I would describe quantization as storing the weights with fewer bits, mapping ranges of values to a small set of levels. A model with N parameters in 16-bit form needs about 2N bytes, so a 70 billion parameter model needs about 140 GB, more than one GPU holds. In 8-bit that is 70 GB, and in 4-bit about 35 GB, a little more once the scales are stored. A layer's output is a sum of many weights, so the small rounding errors partly cancel, which is why large models tolerate 4-bit well.
Do I use 8-bit or 4-bit? | It depends on how much room I need and on the model size. Quality loss at 8-bit is usually negligible, so I keep it when the weights fit. At 4-bit the loss is small for large models and larger for small ones, so I would not push a small model down to 2 bits and expect it to hold. Either way I confirm with perplexity or my own test answers before and after, since a jump up means damage.
The model works at 8-bit but produces garbage at 4-bit. What do I check? | I would look for an outlier weight. If one weight in a row is 8 and the rest are near 0.3, the range becomes -8 to 8, so the step grows to about 1.07. The nearest levels to 0.3 are then -0.53 and 0.53, so every small weight snaps to 0.53 and the layer breaks. Practical methods give each small group of weights its own scale, so one outlier damages only its group.
```

```story
A model that needs 140 GB of memory will not fit on any single consumer card. Squeeze every number from 16 bits to 4 and it needs 35 GB. Squeeze further or shrink the model and it fits on a laptop. Quantization is the trade of a little accuracy for a lot of room, like saving a photo as a smaller JPEG.
```

# local-models | Running models on your own machine | 2 | 12
A laptop can run a capable small model. It is the fastest way to learn what models need and to keep data private.

## Getting started
Install Ollama or LM Studio, then pull a model with one command. Choose a size your memory can hold. As a rule, a 4-bit model needs about half a gigabyte per billion parameters plus some overhead. So 8 GB of memory fits a 3 to 4 billion parameter model comfortably, and an 8B one only if you close other apps. 16 GB is the comfortable start for 7 to 8B. Unified memory on Apple Silicon lets the GPU use system memory, which is why laptops handle larger models than a typical PC graphics card.

## What to use them for
Classification, extraction, summaries and drafting where the data should not leave your machine. Local models are also a cheap test bed for prompts and tool use. Expect weaker results than the frontier on hard reasoning and coding. Most local runners expose an API shaped like the common cloud APIs, so switching is usually a new base URL and model name. Check that the features you use, such as tool calling, work with the local model.

## A worked example: what fits
A 7 to 8 billion parameter model at 4-bit is about 4 GB of weights, comfortable on a laptop with 16 GB of memory. A 14B model is about 7 GB, tighter. A 70B model at 4-bit is about 35 GB, needing a workstation. Add 1 to 2 GB for the context cache to each. Start with the small one and see if it is good enough for your task.

## A memory budget in practice
The rule of half a gigabyte per billion parameters ignores everything else on the machine. On a 16 GB laptop, the system and open apps often take 4 to 5 GB. Check yours in the memory monitor (Activity Monitor on a Mac, Task Manager on Windows) with your usual apps open. That leaves about 11 GB. A 14B model at 4-bit needs about 7 GB, and the context cache adds one or two more, so it fits. The context cache is extra memory the model uses to remember the text so far, so it grows as your prompt and conversation get longer. A 32B model needs 32 × 0.5 = 16 GB and does not.

On the 16 GB laptop with about 11 GB free, the half-gigabyte rule sorts the model sizes like this.

| Model size | Weights at 4-bit | Fits in about 11 GB free? |
|---|---|---|
| 8B | 4 GB | Yes, with room for the cache |
| 14B | 7 GB | Yes, with 1 to 2 GB for the cache |
| 32B | 16 GB | No |
| 70B | 35 GB | No, it needs a workstation |

## What goes wrong: it slows to a crawl
If the model plus its cache is larger than free memory, the system pushes part of it to disk (this is called swap, disk space used as overflow memory, and it is far slower than RAM). The symptom is words arriving every few seconds and a laptop that gets hot and stuck. To confirm, open the memory monitor while it generates and look for heavy swap use or memory pressure in the red. Choose a smaller model or a more compressed version.

```mermaid A model that does not fit in free memory spills to disk and slows to a crawl
flowchart TD
  M[Model plus cache] --> D{Fits in free memory?}
  D -->|Yes| F[Runs at normal speed]
  D -->|No| S[Spills to disk and crawls]
  S --> C[Choose a smaller model]
  class F good
  class S bad
```
Another symptom is a model that ignores the start of a long document. Many runners start with a short context window by default, so early text is silently dropped. Paste a document with a fact in the first line, ask about it, and raise the context setting if the answer misses.

## Try it yourself: is it good enough
Write 20 real prompts from your task and run them on the local model and a cloud model. Mark each answer acceptable or not. If the local model passes 18 of 20 and the cloud one 19, that is probably good enough for a draft-and-review task. For work where a wrong answer is costly, set a higher bar first. Also note speed. Around 5 to 8 tokens a second is close to reading speed, so slower than that feels sluggish.

## When the cloud wins
One laptop serves one request at a time well. If a hundred people need answers together, or the task needs hard multi-step reasoning, a hosted model fits better.

## Common mistake
Expecting a laptop model to match the largest cloud models.

```resources
repo | Ollama | https://github.com/ollama/ollama | Ollama | The simplest way to run models locally.
tool | LM Studio | https://lmstudio.ai/ | LM Studio | A desktop app for downloading and chatting with local models.
repo | llama.cpp | https://github.com/ggml-org/llama.cpp | ggml | The engine behind many local tools.
tool | r/LocalLLaMA | https://www.reddit.com/r/LocalLLaMA/ | Community | The main community for local model news and tips.
```

```quiz
Roughly how much memory does a 4-bit 8B model need? | About 16 GB ; About 4 to 5 GB ; About 1 to 2 GB | 1 | Half a byte per parameter is 4 GB for 8 billion parameters, and the runtime adds a little more, so 4 to 5 GB.
You must summarize 300 confidential contracts and a cloud service is not allowed. Which reason best supports a local model? | It beats a frontier model on legal reasoning ; The documents never leave your own machine ; It serves many users faster than a host | 1 | Local models give privacy, but they are weaker than frontier models on hard reasoning and serve one request at a time well.
Your laptop has 8 GB of memory. Which model size is realistic at 4-bit? | About 3 to 4 billion parameters ; About 14 billion parameters ; About 70 billion parameters | 0 | Weights take about half a gigabyte per billion parameters, and the system and apps already use 4 to 5 GB of the 8, so only about 3 to 4 GB is free.
```

```interview
What memory does a local model need, and why does the rule of thumb stop at the weights? | As a rule, a 4-bit model needs about half a gigabyte per billion parameters, plus some overhead. So a 7 to 8 billion parameter model is about 4 GB of weights and a 14B one about 7 GB. But that number ignores everything else on the machine: on a 16 GB laptop the system and open apps often take 4 to 5 GB, which leaves about 11 GB. I also add 1 to 2 GB for the context cache, which grows as the prompt and conversation get longer.
Should I run a model locally or use the cloud? | I start from the data and the workload. If the documents must not leave my machine, local wins even when the answers are weaker, which is the case for confidential contracts. Local models are also a cheap test bed for prompts and tool use. If a hundred people need answers together, or the task needs hard multi-step reasoning, a hosted model fits better, because one laptop serves one request at a time well.
Words arrive every few seconds and the laptop is hot and stuck. What do I check? | I would open the memory monitor while it generates and look for heavy swap use or memory pressure in the red. If the model plus its cache is larger than free memory, the system pushes part of it to disk, and swap is far slower than RAM. To confirm the fit, I compare the model size with free memory: 32B at half a gigabyte per billion needs 16 GB, which does not fit in about 11 GB free. Then I choose a smaller model or a more compressed version.
```

```story
A journalist working on a sensitive story cannot paste documents into an online service. They run a model on their laptop with no internet. It is not the smartest model, but it can summarize documents, pull out names and dates, and nothing leaves the machine. For some jobs, "private and good enough" beats "smarter but online".
```

