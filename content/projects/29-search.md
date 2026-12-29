@@ project | searchengine | Search engine for Wikipedia | 540 | mini | systems | sd-search
@@ summary
Index the whole Simple English Wikipedia and find any article in milliseconds, with suggestions while you type.
@@ stack
Python or Go, an inverted index, BM25, a small web page
@@ skills
Streaming large files, ranking, measuring quality and speed
@@ body
Your exercise in the search lesson worked with four documents. What changes with 200,000? Everything has to be a bit cleverer: reading, storing, ranking. And it's real data that you and everybody else can judge.

```diagram
= Building the index takes minutes and happens once. Asking takes milliseconds and happens all the time.
x: file | Wikipedia dump / XML | 0,0
p: worker | Clean and split | 1.2,0
i: db | Index on disk | 2.5,0
q: client | You type: black ho | 0,1.2
s: search | Search / BM25 | 1.2,1.2
r: ok | Black hole / 4 ms | 2.5,1.2+
x -> p
p -> i
q -> s
i -> s
s -> r
```

You get the data from [Wikimedia's download page](https://dumps.wikimedia.org/simplewiki/latest/): the file `simplewiki-latest-pages-articles.xml.bz2`. Look at its size before you download it. Read it as a **stream**, with `bz2.open` and `xml.etree.ElementTree.iterparse`. Clear each element after use, or your memory fills up.

## Ranking with BM25

For each word of the question, add up: rarity × a frequency that levels off.

```python run
import math

def bm25(tf, docs_with_word, docs, length, average, k=1.2, b=0.75):
    rarity = math.log(1 + (docs - docs_with_word + 0.5) / (docs_with_word + 0.5))
    return rarity * tf * (k + 1) / (tf + k * (1 - b + b * length / average))

for tf in (1, 2, 5, 20):
    print(tf, round(bm25(tf, 100, 200_000, 300, 300), 2))
```

Twenty mentions count hardly more than five. That's what stops pages that only repeat a word.
@@ milestones
## Index 1,000 articles
- [ ] Read the dump as a stream, and skip redirects and special pages
- [ ] Remove the wiki markup, roughly. Perfect isn't needed
- [ ] Build an inverted index in memory, with counts and document lengths
- [ ] Rank with BM25, and count a word in the title for more
> Done when: "black hole" finds the right article first.

## Index everything
- [ ] Watch the memory while indexing. Write partial indexes to disk and merge them if needed
- [ ] Store the index so that a search reads only the lists it needs
- [ ] Measure the time for 100 questions, as p50 and p99
> Done when: p99 is under 100 ms, and the program starts in under two seconds.

## Make it nice
- [ ] A page with one search field and results with a short extract, matches in bold
- [ ] Suggestions after each letter, from the titles
- [ ] Forgive one typing mistake
> Done when: someone else finds what they look for without an explanation.

## Is it good?
- [ ] Write down 30 questions with the article you'd expect
- [ ] Measure how often it's first, and how often among the first five
- [ ] Change one thing, such as the weight of titles, and measure again
> Done when: a table shows three variants and their scores.
@@ stretch
- Search for phrases in quotation marks, by storing positions
- Use links between articles as a sign of importance, the idea behind PageRank
- Compress the lists: store the gaps between numbers in place of the numbers
@@ judge
- Which questions does it answer badly, and why?
- How large is the index compared with the text? What takes up the space?
