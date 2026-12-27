@@ project | whisper-api | Transcription through an inference service | 300 | mini | ai | ai-api
@@ summary
Call a hosted Whisper model, split long files, and compare it with your local one on cost, speed and errors.
@@ stack
Python, Groq API, Hugging Face Inference Providers, ffmpeg
@@ skills
Inference APIs, chunking with overlap, retries, build-or-buy decisions
@@ body
Your local model is private and free, but slow. An **inference service** runs the same model on fast hardware and bills by usage. You'll build one interface with two engines behind it, so that switching is one option, and the choice rests on numbers.

```flow
Long recording > Split with overlap > 4 requests at a time > Stitch together > One transcript
```

## Setup

Groq runs Whisper and offers a free tier. Create a key in its console and keep it in the environment, never in the code.

```bash
pip install groq httpx jiwer
```

```python
from groq import Groq

client = Groq()                       # reads GROQ_API_KEY
with open("part-000.flac", "rb") as f:
    result = client.audio.transcriptions.create(
        file=f,
        model="whisper-large-v3-turbo",
        response_format="verbose_json",
        timestamp_granularities=["segment", "word"],
        language="en",                # optional, but better and faster if you know it
        temperature=0.0,
    )
print(result.text)
```

Checked in December 2026: files up to **25 MB** on the free tier, at least **10 seconds** billed for each request, and $0.04 an hour of audio for the turbo model. Look these up again in the [Groq documentation](https://console.groq.com/docs/speech-to-text), because they change.

[Hugging Face Inference Providers](https://huggingface.co/docs/inference-providers/tasks/automatic-speech-recognition) is a second route: one token, several companies behind it.

## Why overlap?

If you cut exactly at 10 minutes, you may cut a word in half. Let each part start 5 seconds before the last one ended, then drop the words that appear twice, using their times. This makes the parts:

```bash
ffmpeg -ss 0 -t 605 -i talk.mp3 -ar 16000 -ac 1 -c:a flac part-000.flac
```

> Audio of other people is personal data. Use your own recordings or public ones while you learn, and ask before you upload anyone else's voice.
@@ milestones
## Two engines, one interface
- [ ] Define what a transcript is: a dataclass with segments, words, language and duration
- [ ] Wrap your local model and the Groq call in two classes with the same `transcribe(path)` method
- [ ] Choose with `--engine local` or `--engine groq`
- [ ] Write a fake engine for tests, so they cost nothing
> Done when: the rest of your program can't tell which engine ran.

## Long files
- [ ] Convert to 16 kHz mono FLAC before uploading, and note how much smaller it gets
- [ ] Split an hour of audio into 10-minute parts with 5 seconds of overlap
- [ ] Send at most 4 at a time
- [ ] Add each part's start to its times, then remove the doubled words. Test this with made-up words, without audio
> Done when: reading across a cut, you can't find it.

## Handle failure
- [ ] Retry on 429 and 5xx with growing pauses. Respect `Retry-After`
- [ ] Don't retry a wrong key or a broken file
- [ ] Save each finished part, so that a second run only does what's missing
> Done when: you can stop it halfway, start it again, and pay for nothing twice.

## Decide with numbers
- [ ] Run 30 minutes of audio through both engines
- [ ] Compare WER, total time, and cost per hour of audio
- [ ] Calculate from how many hours a month a rented server would be cheaper than the service
- [ ] Write half a page: when local, when hosted, and why
> Done when: a colleague could decide from your page without asking you.
@@ stretch
- Add a third engine through Hugging Face, and fall back to it when the first one fails
- Record from the microphone and transcribe every few seconds
- Cut at silence in place of fixed lengths, and compare the errors
@@ judge
- What leaves your computer with each engine, and who could read it?
- If the service disappeared tomorrow, how many lines would you change?
@@ resume
Built a transcription client with interchangeable local and hosted Whisper back ends, overlap-aware chunking and resumable uploads; transcribed 1 hour of audio in [time] for $[cost] at [WER]% word error rate.
@@ linkedin
Run the model yourself, or pay someone to? I measured both.

Same Whisper family, same recordings: once on my laptop, once through an inference API.

{result}

My conclusion: [your recommendation, in one sentence].

The hardest part wasn't the AI. It was joining the pieces of a long recording without losing or repeating words.

Code: {repo}
@@ reddit
r/LocalLLaMA
Local faster-whisper on CPU against a hosted Whisper API: WER, time and cost on the same audio

I built one tool with both back ends and ran the same 30 minutes through each.

{result}

The method, audio sources and scripts are in the repo. Note that the model sizes differ, so this compares practical options and not the hardware alone.

{repo}
