@@ study | ai-llm
= Explain tokens, context and sampling to a colleague
= Predict where a model will be unreliable, and why
* video | Andrej Karpathy | Deep Dive into LLMs like ChatGPT | https://www.youtube.com/watch?v=7xTGNNLPyMI | About three and a half hours, for a general audience. The best single source on how these models are made
* book | AI Engineering, by Chip Huyen | Chapter 2, Understanding Foundation Models | https://github.com/chiphuyen/aie-book | The sampling section explains why answers vary
* book | Speech and Language Processing, by Jurafsky and Martin | Chapter 2, Words and Tokens, and Chapter 7, Transformers and Pretraining | https://web.stanford.edu/~jurafsky/slp3/ | Free draft, updated in August 2026. Chapter 7 is for readers who want the mathematics
* video | 3Blue1Brown | Neural networks, with the chapters on transformers | https://www.3blue1brown.com/topics/neural-networks | Attention, in pictures
? Why can a model state something false with such confidence?
! It was trained to continue text plausibly. Confident wording is part of the pattern, and says nothing about whether the content is true.
? Does the model learn from your conversation with it?
! Not while you chat: its weights stay as they are. It only sees the text in its context.
---
A model is made in stages. First it reads an enormous amount of text and learns to predict the next token. The result can continue any text, but it doesn't answer questions. Then it's trained on examples of good conversations, and on feedback about which answers are better. What you talk to is the result of all stages.

Karpathy offers a helpful picture: what the model knows from training is like something you read a month ago, and what's in the context is like the page in front of you. So for facts that matter, put the page in front of it. That one idea explains why search, tools and good context work.

@@ study | ai-api
= Make calls that handle failure, limits and cut-off answers
= Log what each call cost
* docs | Claude API documentation | Models overview, and Pricing | https://platform.claude.com/docs/en/models/overview | Names, limits and prices change, so check here and not in a tutorial
* book | AI Engineering, by Chip Huyen | Chapter 1, on planning AI applications and the AI engineering stack | https://github.com/chiphuyen/aie-book | What the work consists of, and how it differs from training models
* docs | MDN | Using server-sent events | https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events | The simple web technology behind streaming answers
? The tenth message in a chat costs more than the first. Why?
! The API remembers nothing. You send the whole conversation again each time, and pay for all of it.
? A 400 error and a 529 error: which one do you retry?
! Only the 529, which means overloaded. A 400 says that the request itself is wrong, so it fails again.
---
Treat the model like any other service on the network that you don't control: it can be slow, refuse, or be down. Everything from the reliability lesson applies.

Two things are different. The answer can be **technically fine and still useless**, so a success code isn't success. And the price depends on the content. Keep the call in one place in your code, with the model name, limits, logging and cost. When you change the model later, and you will, you'll touch one file. That module is the seed of the gateway project.

@@ study | ai-prompts
= Write a prompt as a specification
= Get output that code can check
* book | AI Engineering, by Chip Huyen | Chapter 5, Prompt Engineering | https://github.com/chiphuyen/aie-book | Also covers how to organise and version prompts
* docs | Claude API documentation | Prompt engineering overview | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview | It starts with success criteria and tests, before any technique
* paper | Liu and others, Lost in the Middle | The figures | https://arxiv.org/abs/2307.03172 | The models tested used facts in the middle of a long text less well. Newer ones do better, so test yours
? Your prompt has grown to 40 rules. What now?
! Remove them one at a time, and run your tests. Many repair a single case. A good example often replaces ten rules.
? Where do you put a long document, before or after the question?
! The Claude documentation recommends long material first and the question at the end. Test it for your case.
---
Most weak prompts aren't badly worded. They're **undecided**. You haven't settled what should happen with a message that fits two categories, so the model decides, differently each time.

Write down ten difficult cases, and decide them yourself. You then have a better prompt and a test set. Phrases that promise magic matter far less than this. It's the same work as writing good requirements for a person, and just as hard. Structured output then turns the answer into data that your ordinary code can check, which is where reliability comes from.

@@ study | ai-embeddings
= Explain what "near" means between two texts
= Know when plain word search is better
* book | Speech and Language Processing, by Jurafsky and Martin | Chapter 5, Embeddings | https://web.stanford.edu/~jurafsky/slp3/ | Free draft. How meaning can be learned from the neighbours of a word
* docs | FastEmbed | Getting started | https://qdrant.github.io/fastembed/ | The small library that your next project uses
* lecture | Stanford CS224N | The first lectures, on word vectors | https://web.stanford.edu/class/cs224n/ | For the theory. Slides and notes are free
? "The film was good" and "The film was not good" have very similar vectors. Why?
! They share topic and words. Embeddings capture what a text is about better than whether it's for or against.
? Can you compare vectors from two different models?
! No. Each model has its own space. If you change the model, embed everything again.
---
The idea is older than computers that could use it: a word is known by the company it keeps. Words that appear in similar surroundings get similar vectors. From this simple rule comes something that behaves surprisingly like meaning.

But similar isn't the same as **relevant**. The question "How do I cancel?" is close to other questions about cancelling, while the answer may be worded quite differently. Some models are trained for this and treat questions and passages differently. That's why fastembed has a `query_embed` method of its own. Read the notes of the model you choose.

@@ study | ai-rag
= Build search that finds the right passage, and prove it
= Tell a search error from a model error
* book | AI Engineering, by Chip Huyen | Chapter 6, RAG and Agents | https://github.com/chiphuyen/aie-book | The first half. It compares word search and vector search fairly
* docs | Anthropic | Introducing Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | A simple improvement with measurements. Test it in your project
* paper | Lewis and others, Retrieval-Augmented Generation | The introduction | https://arxiv.org/abs/2005.11401 | The paper from 2020 that gave the method its name
* book | Speech and Language Processing, by Jurafsky and Martin | Chapter 11, Information Retrieval and RAG | https://web.stanford.edu/~jurafsky/slp3/ | The classical foundations, such as BM25
? The answer is wrong. What do you look at first?
! The passages that were found. If the right one is missing, no prompt can help. If it's there, look at the prompt and the model.
? Why add the document's title to each chunk?
! A passage such as "It rises to 30 days after a year" means nothing alone, neither to the search nor to the model.
---
RAG is mostly a **search** problem. The model gets the attention, but the quality is decided earlier. So measure in two parts: is the right passage among the results, and does the answer follow from it? Without this split, you'll spend days on the wrong half.

It also shows in which order to improve. First look at the text itself: badly extracted tables spoil everything after them. Then the chunks, then combining word and vector search, then reranking. A larger model comes last. It's the most expensive step, and it can't find a passage that isn't there.

@@ study | ai-evals
= Turn failures into a test set
= Check whether your AI judge agrees with you
* docs | Hamel Husain | Your AI Product Needs Evals | https://hamel.dev/blog/posts/evals/ | A practical guide with a real product. Start here
* book | AI Engineering, by Chip Huyen | Chapter 3, Evaluation Methodology, and Chapter 4, Evaluate AI Systems | https://github.com/chiphuyen/aie-book | The most thorough treatment in a book. Read chapter 4 twice
? Version B gets 42 of 50 right, version A gets 40. Is B better?
! You can't tell. A difference of two cases can easily be chance. Look at which cases changed, and collect more.
? You use a model as a judge. What do you check first?
! Judge 50 answers yourself, and compare. If it doesn't agree with you, its numbers mean nothing.
---
The most valuable step is the least technical: **read the results**. Take 50 real answers, and write one sentence about what's wrong with each bad one. Then sort the notes into groups. Usually two or three groups explain most of the failures, and they're seldom the ones you expected.

Only then build measurements for these groups. General scores for "helpfulness" look tidy, but don't tell you what to do. A check such as "names a delivery date that isn't in the order" does. This way of working comes from the social sciences, and it's what experienced teams spend most of their time on.

@@ study | ai-tools
= Describe a tool so that a model uses it correctly
= Return errors that help the model to continue
* docs | Anthropic | Writing effective tools for agents | https://www.anthropic.com/engineering/writing-tools-for-agents | Design rules, and how to test tools with a model
* paper | Yao and others, ReAct | The figures and examples | https://arxiv.org/abs/2210.03629 | The idea behind the loop: think, act, look, repeat
* docs | MCP Python SDK | Build a server | https://py.sdk.modelcontextprotocol.io/v2/ | The open standard that you'll use in the next project
? Two tools do nearly the same. What happens?
! The model chooses wrongly now and then. Merge them, or write in each description when **not** to use it.
? A tool returns 5,000 lines. What's the problem?
! It fills the context, costs money and hides what matters. Limit it, and offer a way to ask for more.
---
You're designing an interface for a new kind of user. It reads your documentation every time, has no memory of yesterday, and takes every word literally. What's good for this user is mostly good for people too: clear names, few options, helpful errors.

There's a useful test. Give the tool descriptions to a colleague who doesn't know the system, and ask which tool they'd use for ten tasks. Where they hesitate, the model will too. And remember that the tool runs in **your** code. The model only suggests. Permissions, limits and checks belong there.

@@ study | ai-agents
= Choose the simplest design that solves the task
= Limit steps, cost and permissions of an agent
* docs | Anthropic | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | The patterns from this lesson, with drawings and advice on when to use each
* book | AI Engineering, by Chip Huyen | Chapter 6, RAG and Agents | https://github.com/chiphuyen/aie-book | The second half: planning, tools, and how agents fail
? Each step succeeds in 95% of cases. How often do 20 steps in a row succeed?
! In about 36%, because 0.95²⁰ is about 0.36. So shorten the chain, and check in between.
? When is an agent the right choice?
! When you can't write down the steps in advance, you can check the result, and a mistake can be undone.
---
The errors of an agent multiply. This is why programming became the first field where agents work well: tests give **feedback** after every step, and version control makes every step reversible.

Look for these two properties in your own task. Can the agent find out by itself whether it was right? Can you undo what it did? If both are missing, build a fixed sequence with a person at the critical point. That's not a lesser solution. Many products that call themselves agents are exactly this inside, and they're more reliable for it.

@@ study | ai-security
= Find the dangerous combination in a design
= Tell a real boundary from a polite request
* docs | Simon Willison | The lethal trifecta for AI agents | https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ | The source of the three-part test in this lesson
* docs | Simon Willison | Series on prompt injection | https://simonwillison.net/series/prompt-injection/ | Real cases since 2022. Read three of them
* book | AI Engineering, by Chip Huyen | Chapter 5, the part on defensive prompt engineering | https://github.com/chiphuyen/aie-book | Kinds of attacks, and layers of defence
? A filter stops 99% of attacks. Is that good enough?
! Not for something serious. An attacker keeps trying until one gets through. Accidents are random, attackers aren't.
? The model must never show another customer's data. Where do you enforce it?
! In the database query, with the ID from the login. Data that the model never receives can't leak.
---
With SQL injection there's a clean solution: parameters keep commands and data apart. Language models have no such separation. Everything is text in one stream, so a sentence in a document can act like an instruction.

This leaves design. Take away one of the three parts: private data, untrusted text, or a way out. An assistant that reads the web but knows nothing private can be fooled, but it has nothing to give away. If you need all three, put a person or a strict rule in front of the exit. Think about it like a bank that assumes every employee might one day be deceived.

@@ study | ai-production
= Calculate cost, and reduce it without losing quality
= Watch quality as well as errors
* book | AI Engineering, by Chip Huyen | Chapter 9, Inference Optimization, and Chapter 10, AI Engineering Architecture and User Feedback | https://github.com/chiphuyen/aie-book | Chapter 10 builds an architecture one part at a time. Good preparation for the last projects
* docs | Claude API documentation | Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | How to pay less for text that you send again and again
* video | Andrej Karpathy | Let's build GPT, from scratch, in code | https://www.youtube.com/watch?v=kCc8FmEb1nY | Optional, about two hours. Build a small model once, and the magic becomes engineering
? Your costs double, with the same number of users. Where do you look?
! At tokens per request: longer histories, more search results, repeated attempts, or an agent that runs in circles.
? No errors in the log, but users leave. What's missing?
! A measure of quality. Collect feedback, take samples of real answers, and run your evals on them.
---
Generating text has two phases. First the model reads your prompt, and this can be done in parallel, so it's fast for each token. Then it writes one token after another, and each has to wait for the one before. So long prompts delay the **start**, and long answers take up the **time**. Now you know which one to shorten for which problem.

Services run many requests together in a batch to use their hardware well. That's why a shared service is often cheaper than your own graphics card, unless yours is busy all day. It's the same calculation that you do in the transcription project.
