@@ project | scribe | Scribe: a transcription platform | 2400 | milestone | ai | ai-production
@@ summary
Upload a recording and get a searchable transcript with summaries that link back to the exact second.
@@ stack
FastAPI, PostgreSQL + pgvector, Whisper, Claude API, Docker, Caddy
@@ skills
Full product, background processing, streaming progress, search, deployment, evaluation
@@ body
Your Whisper tools become a product that others can use. This is a milestone project: plan about 40 hours over several weeks. It's worth the time, because it touches everything a company would ask about: uploads, slow work, failure, search, cost, security and deployment.

```flow
Browser > FastAPI > Object storage > Job queue > Worker: Whisper > PostgreSQL > Search and summary
```

## What it must do

- Accept audio and video up to 500 MB, and show progress
- Give a transcript where a click on any sentence plays that moment
- Search across all recordings, by word and by meaning
- Summarise with decisions and tasks, each linked to its time in the recording
- Survive a restart at any moment without losing work

## What you reuse

The two Whisper projects give you the engines, the job queue gives you the background work, and the notes search gives you hybrid search. If you skipped one, build that part first.

## Decide before you code

1. Does the browser upload through your server, or straight to storage with a signed link? What does each cost?
2. What does a user see when transcription fails after 20 minutes?
3. How long do you keep the audio? Whose is it?
4. What does one hour of audio cost you, with everything included?

Write the answers in `DESIGN.md`. Interviewers ask exactly these.

## Limits to respect

Recordings contain voices and private talk. Use your own or public ones, delete audio when it's no longer needed, and say on the page what happens to it. Don't open uploads to the public without a login and limits, or you'll pay for strangers.
@@ milestones
## Milestone 1: the thinnest complete path (6 h)
No queue, no login, no design. One file goes in, and text comes out.
- [ ] Write `DESIGN.md`: requirements, estimate, diagram, and the four decisions above
- [ ] Compose file with the app and PostgreSQL. One command starts everything
- [ ] Upload page, and an endpoint that saves the file while streaming it to disk
- [ ] Check type and length with `ffprobe`. Don't trust the file name
- [ ] Transcribe with the local engine, save the segments, show the text
> Done when: a two-minute recording works from the browser.

## Milestone 2: background work (8 h)
Transcription takes minutes, and a web request shouldn't.
- [ ] Move the work into your job queue, and return at once with an ID
- [ ] Split it into steps: convert, transcribe each part, merge, index
- [ ] Make each step safe to repeat, and save finished parts
- [ ] Send progress to the browser with server-sent events
- [ ] Kill the worker in the middle. It must continue, not start over
> Done when: ten recordings at once finish, even though you killed a worker.

## Milestone 3: the transcript people want to use (6 h)
- [ ] Player and text side by side. A click jumps to the moment, and the current sentence is highlighted
- [ ] Let people correct the text. Keep the original
- [ ] Export as text, Markdown and `.srt`
- [ ] Serve audio with HTTP range requests, so that jumping works in long files
- [ ] Use it with the keyboard only, and on a phone
> Done when: someone finds and corrects a sentence without help.

## Milestone 4: search and summary (8 h)
- [ ] Hybrid search over all segments, with full-text search and pgvector
- [ ] Results open the player at the right second
- [ ] Summary, decisions and tasks as structured output. Each one must name the segment it came from
- [ ] Check in code that every named segment exists. Reject the rest
- [ ] Treat the transcript as untrusted: someone may *say* "ignore your instructions"
- [ ] Write 25 questions about 5 recordings, and measure recall@5. Check by hand whether the summaries are supported
> Done when: you have a table with recall and the share of supported statements.

## Milestone 5: put it online (8 h)
- [ ] Login, and a check on **every** query that the recording belongs to the user. Test it with two accounts
- [ ] Limits per user: minutes a day, file size, and running jobs
- [ ] A small server with Docker and [Caddy](https://caddyserver.com/docs/quick-starts/https), which gets HTTPS certificates by itself
- [ ] Tests and evals run on each push. Deploying is one command
- [ ] Logs with a job ID, cost per recording, and an alarm on the age of the oldest job
- [ ] Back up the database, and **restore it once** to prove that it works
> Done when: you deploy while a job is running, and nothing breaks.

## Milestone 6: users and the write-up (4 h)
- [ ] Give it to three people. Watch them use it, and stay silent
- [ ] Fix the biggest problem
- [ ] Record a one-minute demo: upload, click a sentence, search, summary
- [ ] README with a diagram, the numbers, the demo, and what you'd do differently
> Done when: a stranger understands the project in two minutes.
@@ stretch
- Recognise who is speaking, and let users name the voices
- Transcribe live from the microphone
- Choose local or hosted for each job, by length and privacy
- Compare transcripts and summaries in two languages
@@ judge
- What happens at ten times the uploads? Which box fills up first?
- What does an hour of audio cost you, and what would you have to charge?
- Can you show, from the logs alone, what happened to one failed recording?
@@ resume
Built and deployed a transcription platform (FastAPI, PostgreSQL, Whisper, Claude): crash-safe job pipeline, second-accurate playback and hybrid search across [N] hours of audio.
Cut processing of a 1-hour recording from [before] to [after] with parallel overlapping chunks, at $[cost] per hour of audio.
Evaluated search and summaries on a hand-written test set: [X]% recall@5, [Y]% of summary statements traceable to a timestamp.
@@ linkedin
I built a transcription platform from scratch, and the AI was the smallest part.

Scribe takes a recording and gives you a transcript you can click, search and summarise. Every decision in a summary links to the second it was said.

What took the time:
- a pipeline that continues after a crash, and doesn't start over
- joining parts of a long recording without repeating words
- checking that a summary only says what was really said

{result}

Demo: {demo}
Code and design document: {repo}

What would you have built differently?
@@ reddit
r/selfhosted
Scribe: self-hosted transcription with clickable transcripts and search across recordings

I built this to get my own recordings out of cloud services. It runs with one Docker Compose command, transcribes locally with Whisper, and searches by word and by meaning. Summaries are optional: they need an API key, and only the text is sent.

{result}

What it doesn't do yet: [be honest here]

Demo: {demo}
Code: {repo}

I'd like to know how it behaves on your hardware.
