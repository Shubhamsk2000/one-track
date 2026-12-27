@@ project | capstone | An AI product, end to end | 2400 | milestone | ai | ai-production
@@ summary
A product for a real person, with a Go gateway, a Python AI service, and evidence that it works.
@@ stack
Go, Python, PostgreSQL + pgvector, Claude API, Docker
@@ skills
Everything on this track, from the first interview to operations
@@ body
Everything comes together: Python for the AI, Go for the traffic, and system design for the shape. Plan about 40 hours. Choose a real problem of someone you know, because real users teach what no course can.

```flow
Web page > Go gateway > Queue and Python AI service > PostgreSQL + pgvector > Model API
```

## Ideas

- **Support assistant** for a small shop: answers from its policies, looks up orders, hands over to a person
- **Study partner:** turns your notes into questions, checks your answers, remembers your weak spots
- **Meeting assistant:** takes a transcript, finds decisions and tasks with sources, and creates the tasks only after you confirm
- **Code review helper:** comments on a change, and runs the tests before it claims anything

## Who does what

- **Go gateway:** login, rate limits per user in tokens, streaming to the browser, timeouts, request IDs, metrics
- **Python service:** search, prompts, tools, the agent loop, evals
- **PostgreSQL:** users, conversations, documents, vectors, usage

Why two services? They have different jobs and grow differently: the gateway holds many slow connections, and the AI service changes every day. The cost is one more thing to run, and an interface to maintain. For a small product, one service would be a good choice too. Here you do it to learn, and your design document should say so.
@@ milestones
## Milestone 1: problem and design
- [ ] Talk to one future user. Write down their problem in their words
- [ ] Write the design document: six steps, costs per request and per month, and what happens when each box fails
- [ ] Collect 40 test cases, including 10 attacks (instructions hidden in documents, questions about other people's data)
> Done when: your future user agrees that you've described their problem.

## Milestone 2: the thinnest path
- [ ] Build the thinnest complete path: page, gateway, service, model, answer
> Done when: one real question travels through every box and back.

## Milestone 3: knowledge and actions
- [ ] Add search over the documents, and measure recall@5
- [ ] Add two tools: one that reads, and one that acts and needs confirmation
- [ ] Run the evals automatically on every change
> Done when: evals run on each push, and an action never happens without a yes.

## Milestone 4: a gateway that holds
- [ ] Add login, limits, streaming and timeouts to the gateway
- [ ] Add logs with a request ID through both services, and a page that shows cost, errors and p99
- [ ] Turn off the model API, then the database, then the AI service. Improve what the user sees each time
> Done when: each part can fail, and the user always sees something helpful.

## Milestone 5: safe and online
- [ ] Run your 10 attacks. Fix them in code, not only in the prompt
- [ ] Put it online on a small server, with HTTPS, a budget limit and backups
> Done when: your ten attacks fail because of code, not because of a prompt.

## Milestone 6: real users
- [ ] Give it to three people for a week. Read every conversation they agreed to share
- [ ] Improve the biggest problem, and measure the difference
- [ ] Write it up: problem, design, numbers, failures, and what you'd do differently
> Done when: three people used it for a week, and you fixed what hurt most.
@@ stretch
- A second language, tested with native speakers
- A feedback button that adds cases to your test set
- Move part of the work to a smaller model without losing quality
@@ judge
## You are done when

- A stranger uses it without your help
- You can say what it costs per user, how often it's right, and how you know
- You can explain every box, and what it cost to add it

Put the write-up on GitHub next to the code. It shows that you can take an idea to a working product, and that is what people hire for.

## What next?

Go deeper where you enjoyed it most: distributed systems, model evaluation, or product. The best way to continue is to keep one real thing running for real people.
@@ resume
Shipped [product] for [N] real users: Go gateway, Python AI service and PostgreSQL/pgvector, running at $[cost] per user per month.
Built an evaluation suite of 40 cases, including 10 adversarial, run on every change; raised task success from [before]% to [after]%.
Designed for failure: tested model, database and service outages, and kept [what] working in each.
@@ linkedin
[N] people used something I built for a week. It taught me more than the months before.

The problem: [one sentence, in the user's words].

What I built: [one sentence].

{result}

What I got wrong at first: [be specific].

Demo: {demo}
Design, code and numbers: {repo}
@@ reddit
r/SideProject
I built [product] for [person], and three people used it for a week

The problem: [one sentence].

What worked and what didn't: {result}

The write-up has the design, the costs and the failures.

Demo: {demo}
Code: {repo}
