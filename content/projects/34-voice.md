@@ project | voicepal | A voice assistant that stays at home | 420 | mini | ai | ai-api
@@ summary
Hold a key, speak, and hear an answer. Speech recognition, language model and voice all run on your own computer.
@@ stack
Python, faster-whisper, Ollama, Piper
@@ skills
Connecting models, streaming, measuring every millisecond
@@ body
Three models in a row, and you have your own assistant. Making it work takes an evening. Making it feel **quick** is the real project, because people find a pause of more than a second strange.

```diagram
= Three models in a chain. The trick is to start the next one before the last one has finished.
y: user | You speak | 0,0
w: ai | Whisper / speech to text | 1.2,0
l: ai | Small LLM / thinks | 2.4,0
p: ai | Piper / text to speech | 2.4,1.1
s: phone | You hear it | 1.2,1.1
y -> w
w -> l
l -> p: sentence by sentence
p -> s
```

## Where the time goes

If you wait for the whole answer, you wait for everything added together. But the model writes word by word. As soon as the **first sentence** is complete, give it to the voice, and while that plays, the next one is made:

```python run
import re

def sentences(pieces):
    text = ""
    for piece in pieces:
        text += piece
        while m := re.search(r"[.!?]\s", text):
            yield text[:m.end()].strip()
            text = text[m.end():]
    if text.strip():
        yield text.strip()

for s in sentences(["It's ", "sunny. Take", " a hat! And", " water"]):
    print("speak:", s)
```

The voice comes from [Piper](https://github.com/OHF-Voice/piper1-gpl), which is quick even without a GPU. You know Whisper from the transcription project, if you've done it.
@@ milestones
## The chain
- [ ] Record while a key is held, and turn it into text
- [ ] Send the text to a small local model, and print the answer
- [ ] Speak the answer
- [ ] Print the time of each step
> Done when: you've had a first, slow conversation.

## Make it quick
- [ ] Keep all models loaded between questions
- [ ] Stream the answer, and speak sentence by sentence
- [ ] Try smaller models, and note speed and quality in a table
- [ ] Measure from letting go of the key to the first sound
> Done when: the first sound comes in under two seconds, or you know exactly what prevents it.

## Make it useful
- [ ] Tell the model that it's being spoken: short sentences, no lists
- [ ] Interrupt it by pressing the key again
- [ ] Give it two tools, such as a timer and your notes
> Done when: you've used it for something real, three days in a row.
@@ stretch
- React to a word in place of a key, with openWakeWord
- Notice by itself when you've stopped speaking
- Run it on a small computer in the kitchen
@@ judge
- Which step costs most, and what did each improvement bring?
- What happens if it misunderstands you? How do you notice before it acts?
