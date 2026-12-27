@@ project | pulse | GitHub pulse in your terminal | 240 | mini | python | py-async
@@ summary
Fetch any GitHub user's repositories concurrently and print a clear summary of what they work on.
@@ stack
Python, asyncio, httpx, GitHub REST API
@@ skills
HTTP, concurrency with limits, pagination, caching, testing without a network
@@ body
A first program that talks to a real service. Real services are slow, limited and sometimes broken, and your code has to cope with all three.

```flow
Username > List repositories, page by page > Languages for each, 5 at a time > Summary
```

GitHub's API works without an account, but allows only **60 requests an hour** per address. With 40 repositories you can use most of that in one run. So caching isn't decoration here: without it, you can't even develop.

## Setup

```bash
python3 -m venv .venv && . .venv/bin/activate && pip install httpx pytest
```

```python
import asyncio, httpx

async def main():
    async with httpx.AsyncClient(base_url="https://api.github.com", timeout=10) as client:
        r = await client.get("/users/octocat/repos", params={"per_page": 100})
        r.raise_for_status()
        print(r.headers["x-ratelimit-remaining"], "requests left")
        print([repo["name"] for repo in r.json()])

asyncio.run(main())
```

The full list of fields is in the [GitHub REST documentation](https://docs.github.com/en/rest/repos/repos).
@@ milestones
## One request that behaves
- [ ] Fetch the repositories of one user, with a timeout
- [ ] Give a clear message for: unknown user (404), limit reached (403 or 429), no network
- [ ] Follow pagination until there are no more pages. `r.links` in httpx reads the `Link` header for you
> Done when: a made-up username gives one helpful line, not a traceback.

## Many requests, politely
- [ ] Fetch the languages for every repository with `asyncio.gather`
- [ ] Limit it to five at once with a semaphore
- [ ] Measure one-at-a-time against concurrent, and write both numbers down
- [ ] Cache responses on disk for an hour, and add `--refresh`
> Done when: a second run finishes at once and uses no requests.

## Summary and tests
- [ ] Print the top languages by bytes, the most starred repositories and the last activity
- [ ] Keep fetching and summarising in separate modules, so that the summary is a pure function
- [ ] Test the summary with saved JSON, and the client with `httpx.MockTransport`
- [ ] Write the README, with a screenshot of your own profile
> Done when: the tests pass with the network switched off.
@@ stretch
- Compare two users side by side
- Read a token from the environment for the higher limit. Never put it in the code
- Run it daily with GitHub Actions and commit the result to your profile README
@@ judge
- What does your tool show if one request out of forty fails?
- Could you swap GitHub for GitLab by changing one module?
@@ resume
Built an asynchronous Python CLI for the GitHub API with bounded concurrency, pagination and disk caching; reduced run time from [sequential] s to [concurrent] s.
@@ linkedin
Small project, useful lesson: the fastest request is the one you don't make.

I built a terminal tool that summarises any GitHub profile. Fetching concurrently helped. Caching helped more, because GitHub allows 60 requests an hour without a token.

{result}

Code: {repo}
@@ reddit
r/learnpython
I built a GitHub profile summary CLI to learn asyncio

It fetches repositories and languages concurrently with a semaphore, follows pagination and caches to disk. The tests use httpx's mock transport, so they run offline.

{result}

I'm unsure about my error handling when one of many requests fails. How would you do it?

{repo}
