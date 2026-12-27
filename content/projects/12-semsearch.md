@@ project | semsearch | Search your notes by meaning | 240 | mini | ai | ai-embeddings
@@ summary
A fast local search over your notes or bookmarks that finds "cheap flights" when you wrote "low-cost tickets".
@@ stack
Python, fastembed, SQLite with FTS5, NumPy
@@ skills
Embeddings, hybrid search, measuring search quality
@@ body
You'll embed your own notes with a small model on your own computer. No account, no cost, and your notes stay with you.

```flow
Notes folder > Split at headings > Embed > SQLite > Search by meaning and by word > Merge
```

## Setup

```bash
pip install fastembed numpy
```

```python
import numpy as np
from fastembed import TextEmbedding

model = TextEmbedding("BAAI/bge-small-en-v1.5")        # downloads once
texts = ["low-cost air tickets", "how to feed a cat"]
vectors = np.array(list(model.embed(texts)))           # 384 numbers for each text
query = next(iter(model.query_embed("cheap flights")))

for score, text in sorted(zip(vectors @ query, texts), reverse=True):
    print(f"{score:.2f}  {text}")
```

The vectors have length 1, so `@` (the dot product) is the cosine similarity. The unrelated text still scores well above zero. That's normal: only the **order** means something, not the number.

For 10,000 notes, comparing with all of them in NumPy takes milliseconds. You don't need a vector database yet.
@@ milestones
## Index
- [ ] Read a folder of Markdown or text files, and split them at headings
- [ ] Save text, file, heading and vector in SQLite. `vector.astype("float32").tobytes()` fits in a BLOB
- [ ] On a second run, embed only what changed. Compare a hash of the text
- [ ] Remove entries whose file is gone
> Done when: the second run on unchanged notes takes under a second, apart from loading the model.

## Search
- [ ] Search by meaning, and show file, heading and a snippet
- [ ] Add word search with SQLite's FTS5
- [ ] Merge both lists by rank with reciprocal rank fusion, from the RAG lesson
- [ ] Try an exact error code and a vague idea. Which search wins each time?
> Done when: both kinds of question find the right note.

## Measure
- [ ] Write 20 searches with the note that should come back
- [ ] Compute recall@5 for words, meaning, and both
- [ ] Change one thing, such as chunk size, and measure again
> Done when: your README shows three numbers, and which one you ship.

## Make it pleasant
- [ ] Keep the model loaded in a small local service, so that a search feels instant
- [ ] Add a page with one search box, results as you type, and a link that opens the file
> Done when: you use it in place of `grep`.
@@ stretch
- Index your browser bookmarks with the text of each page
- Show related notes next to the one you're reading
- Compare a multilingual model, if your notes aren't all in English
@@ judge
- Can someone rebuild your notes from the vectors? Treat the database as private either way
- At what size would the simple comparison become too slow? Measure it, don't guess
@@ resume
Built a local hybrid search engine (embeddings plus full-text, rank fusion) over [N] personal notes; improved recall@5 from [keyword]% to [hybrid]% with [ms] ms query latency on CPU.
@@ linkedin
I kept losing notes because I searched for the wrong word.

So I built a search that works by meaning, runs on my own laptop and costs nothing. Then I tested whether it was really better.

{result}

Meaning alone wasn't the winner. For error codes and names, plain word search is hard to beat, so the tool uses both.

Code: {repo}
@@ reddit
r/ObsidianMD
Local search by meaning for a folder of Markdown notes

It embeds notes on the CPU and merges the results with full-text search. Nothing leaves your computer.

I tested it on 20 of my own searches: {result}

It reads your files and never writes to them. I'd like to hear which searches fail for you.

{repo}
