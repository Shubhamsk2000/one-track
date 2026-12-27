@@ project | localllm | Benchmark local language models | 240 | mini | ai | ai-production
@@ summary
Run open models on your own machine, and find out which one is good enough for a real task.
@@ stack
Python, Ollama, httpx
@@ skills
Inference metrics, quantisation, fair benchmarks
@@ body
"Which model should we use?" is a question you'll hear in every AI job. Here you learn to answer it with measurements on **your** task and **your** hardware.

```flow
20 test cases > Model A, B, C > Quality, speed and memory > Recommendation
```

## Three numbers that matter

- **Time to first token:** how long until something appears. People feel this one
- **Tokens per second:** how fast it writes after that
- **Quality on your task:** right answers out of 20

Ollama reports the counts and the times in nanoseconds with its last message:

```python
import httpx

r = httpx.post("http://localhost:11434/api/chat", timeout=300, json={
    "model": "MODEL-NAME",
    "messages": [{"role": "user", "content": "Explain DNS in two sentences."}],
    "stream": False,
}).json()

print(r["message"]["content"])
print("tokens per second:", r["eval_count"] / r["eval_duration"] * 1e9)
```

Install [Ollama](https://ollama.com/download), choose small models from its [library](https://ollama.com/library), and start with sizes around 1 to 4 billion parameters if you have no graphics card. New ones appear every month, so this page doesn't name favourites.

Rough memory need: parameters times bytes for each. A model with 3 billion parameters needs about 1.5 GB at 4 bits and 6 GB at 16 bits, plus room for the context.
@@ milestones
## Get it running
- [ ] Install Ollama, and run one small model
- [ ] Call it from Python with streaming, and measure the time to the first token
- [ ] Note your hardware: processor, memory, operating system
> Done when: a script prints both speed numbers.

## A fair test
- [ ] Choose one task with checkable answers, such as sorting 20 messages into categories
- [ ] Write the correct answers first
- [ ] Do one warm-up run, then measure each three times and take the median
- [ ] Use the same prompt, temperature 0, and close other programs
> Done when: two runs of the benchmark give nearly the same numbers.

## Compare
- [ ] Test three models of different size, and one model at two levels of quantisation
- [ ] Add a hosted model as a reference for quality and cost
- [ ] Record quality, both speeds and memory
- [ ] Send 4 requests at the same time. What happens to each of them?
> Done when: you have a chart of quality against speed.

## Recommend
- [ ] Write one page: the task, the table, the recommendation, and when it would change
- [ ] Publish the script, so that others can add their machine
> Done when: you'd defend the recommendation in a meeting.
@@ stretch
- Try `llama.cpp` directly, and compare it with Ollama
- Rent a graphics card for an hour, run vLLM, and see what batching does to throughput
- Test how quality falls as the context gets longer
@@ judge
- Which part of your result would be different on a machine with a graphics card?
- When is a slower local model still the better choice?
@@ resume
Benchmarked [N] open LLMs on a labelled task across quality, time to first token, throughput and memory; recommended a [size] model at [X]% accuracy and [N] tokens/s on commodity CPU.
@@ linkedin
"Just use the biggest model" isn't an answer if you pay for it or run it yourself.

I tested [N] open models on the same 20 tasks, on a normal laptop.

{result}

The table and the script are here, if you want to try your own machine: {repo}
@@ reddit
r/LocalLLaMA
[N] small models on a CPU-only laptop: quality on one task, time to first token, tokens/s

Hardware: [processor, memory]. Median of three runs after a warm-up, temperature 0.

{result}

One task and 20 cases, so it says nothing about general ability. The script takes any Ollama model, and I'd be glad to add your results.

{repo}
