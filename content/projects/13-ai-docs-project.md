@@ project | ai-docs-project | Ask your documents | 720 | milestone | ai | ai-evals
@@ summary
A question-answering app that shows its sources, admits what it doesn't know, and has numbers to prove it works.
@@ stack
FastAPI, SQLite FTS5, fastembed, Claude API
@@ skills
Retrieval, evaluation, citations, streaming
@@ body
Build an app that answers questions about documents **you** care about: your notes, a manual, laws, your college material. Choose something where you can tell whether an answer is right.

```flow
Web page > FastAPI service > Hybrid search > Model > Answer with links to the sources
```

## What it must do

- Load a folder of text, Markdown or PDF files, and notice changed and deleted ones
- Answer with sources that open the exact passage
- Say "I couldn't find that" when the documents don't contain the answer
- Show the answer as it is being written

## Before you code

Write 30 questions with their right answers and where they stand. Five of them should have **no** answer in the documents. This is your test set, and writing it first will change what you build.

Use [FastAPI](https://fastapi.tiangolo.com/tutorial/) for the service. Build the search yourself first with SQLite and the exercises above. Add a framework only when you know what it saves you.
@@ milestones
## Milestone 1: the test set
- [ ] Write the 30 questions with answers and sources
- [ ] Load and split the documents. Read 20 chunks yourself: do they make sense alone?
> Done when: 30 questions with answers exist before any search code.

## Milestone 2: search
- [ ] Embed them with a local model, and store text, vector, title and position
- [ ] Vector search, and measure recall@5 on your questions
- [ ] Add word search (SQLite has it built in as FTS5), fuse, and measure again
> Done when: you have recall@5 for each kind of search.

## Milestone 3: answers
- [ ] Add the model with a prompt that demands sources, and check the citations in code
- [ ] Test the five questions without an answer. Does it admit that it doesn't know?
> Done when: it admits what it doesn't know, for all five questions.

## Milestone 4: a real app
- [ ] Build the FastAPI service with streaming, and a simple page
- [ ] Log for each question: chunks, tokens, cost, time
> Done when: a friend uses it in the browser.

## Milestone 5: improve with numbers
- [ ] Run your evals, read every failure, and fix the most common cause. Repeat three times
- [ ] Write a README with your results before and after each change
> Done when: your README has a row for each change, with its effect.
@@ stretch
- Rerank the best 20 results, and measure whether it pays
- Contextual chunks: add a sentence about the document to each
- Tables and scanned PDFs
@@ judge
- Can you say in numbers what each part contributed?
- What does one question cost, and what would 10,000 a day cost?
- Give it to a friend without explaining it. What do they ask that you didn't expect?
@@ resume
Built a document question-answering app (FastAPI, hybrid retrieval, Claude) with verified citations; raised recall@5 from [before]% to [after]% over [N] measured iterations.
Created a 30-question evaluation set including unanswerable questions; [X]% correct answers, [Y]% correct refusals at $[cost] per question.
@@ linkedin
Most document chatbots can't tell you how often they're wrong. I wanted mine to.

I wrote 30 questions with answers before the first line of code, including five that the documents can't answer. Then I measured every change.

{result}

The change that helped the most: [which one].

Demo: {demo}
Code and results: {repo}
@@ reddit
r/Rag
What each step added: vector search, then hybrid, then better chunks, on 30 hand-written questions

{result}

Included are five questions without an answer in the documents, to see whether it admits that.

The set is small, and it's one kind of document, so I wouldn't generalise. Code, questions and results: {repo}
