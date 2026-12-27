@@ project | whisper-local | Transcribe audio on your own computer | 180 | mini | ai | ai-llm
@@ summary
Run the open Whisper model locally and turn any recording into text and subtitles, for free.
@@ stack
Python, faster-whisper, ffmpeg
@@ skills
Running an open model, speed against accuracy, measuring word error rate
@@ body
Whisper is a speech recognition model that OpenAI released openly in 2022. You can run it without an account or a graphics card. This is your first model that runs on **your** machine, and the base for two later projects.

```flow
Audio file > ffmpeg: 16 kHz mono > Whisper > Segments with times > Text and .srt subtitles
```

## Setup

```bash
python3 -m venv .venv && . .venv/bin/activate && pip install faster-whisper "av<19" jiwer
```

The `av<19` matters: version 1.2.1 of faster-whisper stops with `unexpected keyword argument 'metadata_errors'` on newer releases of that library. If a later faster-whisper fixes it, you can drop the pin.

```python
from faster_whisper import WhisperModel

model = WhisperModel("base", device="cpu", compute_type="int8")   # downloads on first use
segments, info = model.transcribe("talk.mp3", vad_filter=True)

print(info.language, f"{info.duration:.0f} s")
for s in segments:                                 # a generator: the work happens here
    print(f"[{s.start:7.2f} -> {s.end:7.2f}] {s.text.strip()}")
```

- `int8` stores the model's numbers in 8 bits. It's smaller and faster on a normal processor
- `vad_filter` skips silence. Whisper sometimes invents sentences when nobody speaks, and this prevents most of it
- `segments` is a generator, as in the Python stage. If you measure time, include the loop

Need a recording? Record yourself reading a page for two minutes. You then know the correct text. Or take one from [LibriSpeech](https://www.openslr.org/12), which comes with transcripts.
@@ milestones
## First transcript
- [ ] Transcribe a two-minute recording with the `base` model
- [ ] Write the text to a `.txt` file next to the audio
- [ ] Try a video file and a noisy recording. What goes wrong?
> Done when: one command turns `talk.mp3` into `talk.txt`.

## Subtitles
- [ ] Write a function that turns 3661.5 seconds into `01:01:01,500`, with tests
- [ ] Write an `.srt` file, and open it with a video in VLC
- [ ] Ask for `word_timestamps=True`, and split long segments at 42 characters
> Done when: the subtitles match the speech in a player.

## Measure, then choose
Word error rate (WER) counts wrong, missing and extra words, divided by the words in the correct text. Lower case and remove punctuation first, or you'll measure commas.
- [ ] Write the correct text for three short recordings
- [ ] Compute WER with `jiwer.wer(correct, transcript)`
- [ ] Compare `tiny`, `base` and `small`: WER, seconds, and audio length divided by time
- [ ] Put the table in the README and state which one you'd use, and for what
> Done when: your recommendation follows from the table.
@@ stretch
- Watch a folder, and transcribe everything that lands there
- Pass names and technical terms as `initial_prompt`, and measure whether it helps
- Transcribe a language you speak that isn't English, and compare the error rate
@@ judge
- Which mistakes would matter in a medical note, and does WER show them?
- How long would 100 hours of audio take on your machine?
@@ resume
Built an offline transcription CLI on Whisper (faster-whisper, int8 CPU inference) with SRT output; benchmarked three model sizes on word error rate and speed, reaching [WER]% at [N]x real time.
@@ linkedin
Transcription without a cloud account, on a laptop with no graphics card.

I built a small tool around the open Whisper model. The interesting part was measuring: which model size is worth the wait?

{result}

Code and table: {repo}
@@ reddit
r/selfhosted
Offline transcription and subtitles on a CPU: my numbers for tiny, base and small

I wrote a small command-line tool around faster-whisper. Nothing leaves the machine.

{result}

Test audio and commands are in the README, so you can check it on your hardware. What do you get?

{repo}
