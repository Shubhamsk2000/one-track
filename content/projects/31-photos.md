@@ project | photosearch | Search your photos in plain words | 300 | mini | ai | ai-embeddings
@@ summary
Type "dog on a beach at sunset" and find the picture among thousands. No tags, and nothing leaves your computer.
@@ stack
Python, CLIP, NumPy, a small web page
@@ skills
Embeddings for pictures and text, batch processing, caching
@@ body
CLIP is a model that learned from pictures and their descriptions. It turns **both** into vectors in the same space. A photo of a beach lands near the words "a beach". So searching pictures becomes the same thing you did with text.

```diagram
= Pictures are processed once. A question is only one small calculation.
f: file | Your photos | 0,0
m: ai | CLIP / picture side | 1.3,0
v: db | Vectors / one file | 2.6,0
q: client | dog on a beach | 0,1.2
n: ai | CLIP / text side | 1.3,1.2
r: ok | Best matches | 2.6,1.2+
f -> m: once
m -> v
q -> n
n -> r: compare
v -> r
```

The library `sentence-transformers` loads [such a model](https://huggingface.co/sentence-transformers/clip-ViT-B-32) in one line, and it runs without a GPU:

```python
from PIL import Image
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("clip-ViT-B-32")
photo = model.encode(Image.open("beach.jpg"), normalize_embeddings=True)
text = model.encode("a sunny beach", normalize_embeddings=True)
print(photo @ text)
```

The first start downloads the model, several hundred megabytes. Don't be surprised by low numbers: a good match may be only 0.3. What counts is the order.
@@ milestones
## Ten pictures
- [ ] Embed ten very different photos and a few sentences
- [ ] Print a table of all similarities. Where is it wrong?
> Done when: each sentence finds its photo.

## All of them
- [ ] Walk through your photo folder and embed in batches, with a progress display
- [ ] Save the vectors, and on the next run process only new or changed photos
- [ ] Skip broken files without stopping
- [ ] Measure photos per second with different batch sizes
> Done when: the second run takes seconds.

## A page to enjoy
- [ ] A search field, and a grid of results with small preview pictures
- [ ] Click a photo to find **similar** ones. It's nearly free: you have the vector already
- [ ] Open the original
> Done when: you've found a photo you had forgotten.
@@ stretch
- Combine words and dates: "birthday" only from 2024
- Find near duplicates, and suggest which to delete
- Subtract: "beach" minus "people"
@@ judge
- What does it find badly: text in pictures, counting, names? Test it on purpose
- How would you tell whether a larger model is worth its time?
