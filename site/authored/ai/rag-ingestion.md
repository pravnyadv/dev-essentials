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

Tables and scans fail quietly. A ruled table flattened into one line leaves no chunk with a clean row, so a question about one cell has nothing to match. Repeat the column headers on every row before chunking, so a row like "2023, 4.2 million" keeps its meaning. A scanned page returns an empty string from a text parser until OCR reads the pixels, and OCR confuses 0 with O and 1 with l, so an amount or clause number can change without any error. Check totals and IDs against the page image. When layout matters more than text, retrieve the page image itself and let a vision model read it: [Multimodal and visual RAG](/ai/docs/rag-ingestion/multimodal-and-visual-rag) covers page-image retrieval and when it beats parsed text.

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
Your support bot answers "how do I return an item" with "Accept all cookies". What went wrong? | Boilerplate went into the index: the cookie banner sits at the top of the chunks on every page, and the navigation menu holds the word "Returns", so those chunks match the question and outrank the real policy. In the worked example 10 pages of 1,250 words hold 500 words of article and 750 of shared navigation and footer, which is 30 chunks raw and 10 after main-content extraction. I would run an extractor such as Readability or Trafilatura, then drop repeated blocks by comparing pages from the same site, and use a page-level content hash only to merge duplicate URLs. I would confirm by reading a stored chunk to see whether it starts with the banner text.
```

```story
A team indexes a support site and the bot starts answering "how do I return an item?" with "Accept all cookies". The top result was the site's cookie banner, repeated on every page and matching the word "return". One extraction step and a duplicate check would have kept the banner out of the index entirely.
```

# multimodal-and-visual-rag | Multimodal and visual document RAG | 3 | 13
Some documents are pages of charts, scans and slides. You can parse them into text, or search the page image itself, and that choice decides which questions your system can answer.

## Text first, or the page itself
Parsing turns a page into text and tables, then normal chunking and embedding follow. [Parsing PDFs and messy documents](/ai/docs/rag-ingestion/document-parsing) covers that path. It is cheap, searchable and easy to cite. It also drops what is not text: the shape of a chart, the arrow in a diagram, the column layout of a slide.

Page-image retrieval keeps the page as a picture. A model such as ColPali reads the rendered page, splits it into small square patches, and stores one vector per patch. At query time each question token is compared with the page patches and the best match per token is summed, the same MaxSim rule that [Late interaction and learned sparse search](/ai/docs/rag-search/late-interaction-and-learned-sparse) describes. The retrieved page image then goes to a vision-capable model with the question, and that model reads the value out of the chart.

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
Questions like "which region grew fastest" always fail. What do you look at? | First I check whether the answer exists only in a chart, because parsed text keeps sentences and tables and drops the shape of a bar. If so, I look at the page-image path and at the image quality: I open the image the model actually received and check that the axis labels are legible, that it was not downscaled or heavily compressed, and I crop to the chart if needed. I also check merged table cells, since a cell spanning three columns has no region label once flattened. Then I run 20 of my own questions through both paths and compare correct answers.
```

```story
A quarterly report arrives as a 200-page PDF, and half its meaning sits in charts: the revenue line, the share table, the map of regions. A text parser returns the sentences and a row of numbers with no labels. A vision model looking at the same page image sees the bar that doubled. Both read one file, and only one can say where the growth came from.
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
A key fact is split between two chunks and never retrieved. What do you do? | First I read the chunks around the failed question to confirm the fact really is cut at a boundary. Then I split on headings or sentence boundaries so the author's own units stay whole, and I try overlap only if the fact is shorter than the overlap, for example 50 tokens for a one or two sentence fact. Overlap has mixed evidence and stores about 25 percent more vectors at 20 percent overlap, so I compare recall at five with and without it on 15 known questions. I keep the change only if recall rises.
```

```story
A student uses a search tool on a 300-page textbook and asks "what causes inflation?" If the whole book is one embedding, the search is useless. If every sentence is its own embedding, results are fragments like "This is why prices rose." The right size, a paragraph or section, returns a complete idea.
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
How do you keep a RAG index fresh? | Freshness has three parts: detect what changed, update only that part, and switch safely. I store a content hash per document and per chunk and compare on each sync, so a typo re-embeds one chunk rather than all 40. I upsert by stable chunk id, delete the document's chunk ids that are not in the new set, and record the version and sync time in the same transaction. The job is safe to run twice because the upsert and the delete are both idempotent. For safety I invalidate cached answers that cite the document, and I rebuild in a parallel copy when the embedding model or chunking rules change.
When does a change require a full rebuild? | When the embedding model changes or the chunking rules change. Vectors from two embedding models live in different spaces, so you cannot mix them in one index and similarity between them is meaningless. I would build the new table or index beside the old one, embed and insert every chunk, run the eval set, then switch what the application reads from, and delete the old copy after a short rollback window. For ordinary edits incremental is far cheaper: in the illustrative example, 3,000 chunks against 40,000, which is 7.5 percent of the work.
The refund policy changed from 30 days to 14, the page was re-indexed, but the bot still says 30 days. Why? | The most likely cause is stale data, and I would find which kind before fixing anything. I would query the index by document id for chunks containing "30 days" and check their content hash and sync time. Stale chunks that survived mean the sync never deleted ids absent from the new set, which happens when chunk ids shift or a section shrinks. If the index is clean, I would check the semantic cache, since a cached answer outlives its document unless the entry carries the source ids or index version.
```

```story
A refund policy changes from 30 days to 14. The page is re-indexed, but its old chunks are never deleted. Months later a customer asks for the window and the bot still says 30 days, with a link to the page that now says 14. Freshness is not just re-embedding. It is also removal.
```
