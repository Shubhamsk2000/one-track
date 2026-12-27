@@ project | extract | Receipts to spreadsheet | 240 | mini | ai | ai-prompts
@@ summary
Turn photos of receipts into checked, structured rows, and know which ones a person should look at.
@@ stack
Python, Claude API with images, Pydantic, SQLite
@@ skills
Structured output, validation, measuring accuracy per field
@@ body
Getting data out of messy documents is one of the most common paid uses of language models. A demo takes ten minutes. A tool you can **trust** needs checks, a test set, and an honest "I'm not sure".

```flow
Photo > Model with a schema > Your checks > Save, or send to review
```

## The core

```python
import base64, anthropic
from datetime import date
from pydantic import BaseModel

class Item(BaseModel):
    name: str
    amount: float

class Receipt(BaseModel):
    shop: str | None
    day: date | None
    currency: str | None
    items: list[Item]
    total: float | None

client = anthropic.Anthropic()
image = base64.standard_b64encode(open("receipt.jpg", "rb").read()).decode()

response = client.messages.parse(
    model="claude-opus-5-6",
    max_tokens=16000,
    messages=[{"role": "user", "content": [
        {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": image}},
        {"type": "text", "text": "Extract this receipt. Use null for anything you can't read. Don't guess."},
    ]}],
    output_format=Receipt,
)
print(response.parsed_output)
```

The schema guarantees the **form**. Whether 18.50 is right is your problem, so add checks that don't need a model: do the items add up to the total? Is the date in the past?
@@ milestones
## Build the test set first
- [ ] Collect 25 receipts: clear, crumpled, long, and in another language if you can
- [ ] Type the correct values for each into a JSON file. It's dull, and it's what makes the rest meaningful
- [ ] Cover card digits and names before you upload anything
> Done when: 25 images each have a correct answer next to them.

## Extract and check
- [ ] Extract one receipt with the schema above
- [ ] Check: items sum to the total within 0.01, the date isn't in the future, the currency is known
- [ ] On a failed check, ask once more and say what was wrong
- [ ] If it still fails, mark it for review. Never save it silently
> Done when: a receipt with an unreadable total ends up in review.

## Measure
- [ ] Compare with your correct answers, field by field: shop, date, total, items
- [ ] Count the worst case separately: wrong, but passed all checks
- [ ] Try a smaller model, and compare accuracy and cost per receipt
- [ ] Fix the most common error and measure again
> Done when: you can finish the sentence "The total is right in … of 25, at a cost of … each".

## Make it useful
- [ ] Save to SQLite, and export as CSV
- [ ] Recognise the same receipt uploaded twice
- [ ] Add a small review screen or command: image, values, correct, accept
> Done when: you've used it for a month of your own receipts.
@@ stretch
- Connect it to your expense tracker from the Python stage
- Process a folder through the Batch API, which costs less if you can wait
- Handle PDFs with several pages
@@ judge
- Which error is worse here: a rejected good receipt, or an accepted wrong one?
- What would change if an accountant relied on it?
@@ resume
Built a receipt extraction pipeline with schema-constrained LLM output, arithmetic validation and human review; [X]% field accuracy on a hand-labelled test set at $[cost] per document.
@@ linkedin
A language model can read a receipt in seconds. The real question is: when is it wrong, and would you notice?

I labelled 25 receipts by hand and measured every field.

{result}

The most useful check needs no AI at all: do the items add up to the total?

Code: {repo}
@@ reddit
r/Python
Receipt extraction with an LLM, and the plain checks that catch its mistakes

It turns receipt photos into rows with a fixed schema. Then ordinary code checks the sums and dates, and sends doubtful ones to review.

{result}

It's for personal use, and the test set is small, so take the numbers as a hint. How do you decide when to trust an extraction?

{repo}
