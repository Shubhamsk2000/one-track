@@ phase | python | Python | python
Start here. Python is the language you will use for system design exercises and for AI apps, so it comes first. Already know some? Open a lesson, go straight to **Your turn**, and move on if your code passes.
@@ lesson | py-values | Values, names and printing | 35
A program is a list of instructions that Python runs from top to bottom. Most instructions make a **value**, give it a **name**, or do something with it.

Press Run on the example. Then change something and run it again. Every example on this site works this way, and changing them is how you learn fastest.

```python run
price = 250
quantity = 3
total = price * quantity
print("Total:", total)
```

`price = 250` does not mean "price equals 250" as in maths. It means: *make the value 250, and let the name `price` point to it*. Names can be pointed at something new later.

## The four values you use most

| Type | Example | Used for |
|---|---|---|
| `int` | `42` | whole numbers |
| `float` | `3.14` | numbers with a decimal point |
| `str` | `"hello"` | text, always in quotes |
| `bool` | `True` | yes or no |

The type decides what an operation means. `+` adds numbers but joins strings:

```python run
print(2 + 3)
print("2" + "3")
print(int("2") + 3)     # turn text into a number first
print(type("2"), type(2))
```

Data from users, files and the web arrives as text, so converting with `int()`, `float()` and `str()` is something you will do constantly.

## Division has three forms

```python run
print(7 / 2)    # normal division, always a float
print(7 // 2)   # how many whole times 2 fits
print(7 % 2)    # what is left over
```

`%` looks odd but is everywhere: "is this even?" is `n % 2 == 0`, and later you will use it to pick a server for a user.

## Building text

Put an `f` before the quotes and you can place values inside braces. After a colon you can say how to format them.

```python run
name = "Asha"
score = 91.456
print(f"{name} scored {score:.1f}")
print(f"{1234567:,}")
```

> When a program surprises you, print the value and its type. `print(repr(x), type(x))` answers most beginner bugs, because `repr` shows quotes and hidden spaces.
@@ exercise
Write `bill_line(item, price, quantity)`. It returns one line of text for a bill, in exactly this form: `Tea x3 = 45.00`. The total always has two decimals.

A function hands its answer back with `return`. The next lessons cover functions properly; for now, replace the last line.
@@ starter
def bill_line(item, price, quantity):
    total = 0  # fix this
    return "write me"


print(bill_line("Tea", 15, 3))
@@ tests
check("Tea x3 at 15", lambda: bill_line("Tea", 15, 3), "Tea x3 = 45.00")
check("prices with paise", lambda: bill_line("Pen", 9.5, 2), "Pen x2 = 19.00")
check("rounds to two decimals", lambda: bill_line("Rice", 33.333, 1), "Rice x1 = 33.33")
@@ solution
def bill_line(item, price, quantity):
    total = price * quantity
    return f"{item} x{quantity} = {total:.2f}"


print(bill_line("Tea", 15, 3))
@@ hint
Work out `price * quantity`, then build the text with an f-string. `{total:.2f}` prints two decimals.
@@ quiz
? What does `"4" + "4"` give?
- 8
+ "44"
- An error
> Both are strings, and `+` joins strings.
? What is `17 % 5`?
- 3
+ 2
- 3.4
> 5 fits into 17 three times (15), and 2 is left over.
? A form gives you the text `"30"`. How do you add 1 to it as a number?
- `"30" + 1`
+ `int("30") + 1`
- `str("30") + 1`
> `int()` turns the text into a number. Adding a string and an int directly raises a TypeError.
@@ lesson | py-flow | Decisions and loops | 40
Programs become useful when they can choose and repeat.

## Choosing with if

```python run
temperature = 31
if temperature > 35:
    print("Very hot")
elif temperature > 25:
    print("Warm")
else:
    print("Cool")
```

Python checks each condition in order and runs the **first** block that is true, then skips the rest. The indentation (four spaces) is not decoration. It is how Python knows which lines belong to the block.

Compare with `==`, `!=`, `<`, `<=`, `>`, `>=`. Combine with `and`, `or`, `not`. Remember that `=` names a value and `==` asks a question.

Empty things count as false: `0`, `""`, an empty list and `None` (Python's word for "nothing"). So `if name:` means "if name is not empty".

## Repeating with for

Use `for` when you have a collection, or know how many times to repeat.

```python run
for city in ["Pune", "Delhi", "Chennai"]:
    print(city)

for number in range(1, 4):   # 1, 2, 3: the end is not included
    print(number, number * number)
```

## Repeating with while

Use `while` when you repeat until something changes.

```python run
savings = 1000
years = 0
while savings < 2000:
    savings = savings * 1.1
    years += 1
print(years, "years to double at 10%")
```

If nothing in the loop changes the condition, it never ends. This site stops such code after 10 seconds.

## The accumulator pattern

A large share of loops you will write look like this: start with an empty result, go through the items, update the result.

```python run
total = 0
for amount in [120, 80, 45]:
    if amount < 50:
        continue        # skip to the next item
    total += amount
print(total)
```

`break` leaves the loop completely. `continue` skips to the next round.
@@ exercise
Write `fizzbuzz(n)`. It returns a list with one string for each number from 1 to `n`:

- `"Fizz"` if the number divides by 3
- `"Buzz"` if it divides by 5
- `"FizzBuzz"` if it divides by both
- otherwise the number as text, such as `"7"`

You add to a list with `result.append(value)`.
@@ starter
def fizzbuzz(n):
    result = []
    # loop here
    return result


print(fizzbuzz(15))
@@ tests
check("first five", lambda: fizzbuzz(5), ["1", "2", "Fizz", "4", "Buzz"])
check("15 is FizzBuzz", lambda: fizzbuzz(15)[-1], "FizzBuzz")
check("has n items", lambda: len(fizzbuzz(100)), 100)
check("zero gives an empty list", lambda: (fizzbuzz(0), len(fizzbuzz(1))), ([], 1))
@@ solution
def fizzbuzz(n):
    result = []
    for number in range(1, n + 1):
        if number % 15 == 0:
            result.append("FizzBuzz")
        elif number % 3 == 0:
            result.append("Fizz")
        elif number % 5 == 0:
            result.append("Buzz")
        else:
            result.append(str(number))
    return result


print(fizzbuzz(15))
@@ hint
Order matters. If you test for 3 first, 15 becomes `"Fizz"` and the later branches never run. Test for "both" first. `range(1, n + 1)` includes `n`.
@@ quiz
? Which numbers does `range(2, 5)` give?
+ 2, 3, 4
- 2, 3, 4, 5
- 3, 4, 5
> The start is included and the end is not.
? In an if / elif / else chain, how many blocks run?
- Every block whose condition is true
+ Exactly one
- At least one
> Python runs the first true branch, or `else` if none is true.
? What does `continue` do?
- Ends the loop
+ Skips to the next round of the loop
- Starts the loop again from the first item
> `break` ends the loop; `continue` only skips the rest of this round.
@@ lesson | py-functions | Functions | 40
A function is a named piece of work. You give it inputs, it gives back an output. Functions let you think about one small problem at a time, which is the core skill of programming.

```python run
def area(width, height):
    return width * height

print(area(3, 4))
print(area(height=2, width=10))   # inputs can be given by name
```

`def` only *describes* the work. Nothing happens until you **call** it with parentheses.

## Return is not print

`print` shows something to a human. `return` hands a value back to the code that called. A function with no `return` gives back `None`.

```python run
def add_print(a, b):
    print(a + b)

def add_return(a, b):
    return a + b

x = add_print(1, 2)
y = add_return(1, 2)
print("x is", x)
print("y is", y, "and I can use it:", y * 10)
```

Prefer returning. A returned value can be tested, reused and combined. A printed one is gone.

## Defaults

```python run
def greet(name, greeting="Hello"):
    return f"{greeting}, {name}!"

print(greet("Ravi"))
print(greet("Ravi", "Namaste"))
```

> Never use a list or dict as a default value. `def f(items=[])` creates one list when the function is defined, and every call shares it. Write `items=None` and create the list inside.

## Names inside stay inside

Names made in a function exist only during that call. This is called **scope**. It means you can reuse simple names without breaking other code.

## Breaking a problem down

Suppose you want to grade a class. Don't write one big block. Ask: what small questions must I answer? *What is one student's average? What letter is that average?* Each becomes a function with a clear name, and the final function reads almost like English.

A good function does one thing, takes everything it needs as inputs, and fits on a screen.
@@ exercise
Write two functions:

- `average(numbers)` returns the mean of a list, or `0` for an empty list
- `grade(numbers)` uses `average` and returns `"A"` for 80 or more, `"B"` for 60 or more, and `"C"` below that

`sum(numbers)` and `len(numbers)` are built in.
@@ starter
def average(numbers):
    pass


def grade(numbers):
    pass


print(grade([90, 85]))
@@ tests
check("average of three", lambda: average([10, 20, 30]), 20)
check("average of nothing is 0", lambda: average([]), 0)
check("A", lambda: grade([90, 85]), "A")
check("exactly 80 is an A", lambda: grade([80]), "A")
check("B", lambda: grade([60, 70]), "B")
check("C", lambda: grade([]), "C")
@@ solution
def average(numbers):
    if not numbers:
        return 0
    return sum(numbers) / len(numbers)


def grade(numbers):
    score = average(numbers)
    if score >= 80:
        return "A"
    if score >= 60:
        return "B"
    return "C"


print(grade([90, 85]))
@@ hint
Dividing by `len([])` is dividing by zero, so deal with the empty list first and return early. In `grade`, call `average` once and keep the result in a name.
@@ quiz
? What does a function return if it has no `return` line?
- 0
- An empty string
+ None
> Python returns `None` when you don't return anything.
? Why is `def add(item, items=[])` risky?
- Lists can't be parameters
+ All calls that use the default share one list
- It is slower
> The default is created once, when the function is defined.
? You want other code to use a function's result. What should it do?
+ return it
- print it
- store it in a global name
> A returned value can be used, tested and combined.
@@ lesson | py-collections | Lists, dicts and sets | 50
Choosing the right container makes code short and fast. The wrong one makes it slow in ways that only show up with real data. This lesson comes back in every system design topic.

## Lists: things in order

```python run
tasks = ["email", "gym", "code"]
tasks.append("read")
print(tasks[0], tasks[-1])   # first and last: counting starts at 0
print(tasks[1:3])            # a slice: from 1 up to, not including, 3
print(len(tasks), "gym" in tasks)
```

## Dicts: look things up by a key

A dict connects keys to values, like a phone book.

```python run
stock = {"apple": 5, "mango": 2}
stock["banana"] = 7
print(stock["apple"])
print(stock.get("grape", 0))      # a fallback instead of an error
for fruit, count in stock.items():
    print(fruit, count)
```

## Sets: unique things

```python run
seen = {"a", "b"}
seen.add("a")                # already there, nothing changes
print(len(seen))
print({1, 2, 3} & {2, 3, 4}) # in both
```

There is also the **tuple**, `(3, 4)`: a small fixed group that can't be changed. It works as a dict key, which a list can't.

## Why speed differs

To check `x in some_list`, Python looks at every item. With a million items that is up to a million comparisons. A dict or set computes a **hash** of the key, a number that says where to look, and goes almost directly there.

```python run
import time
n = 200_000
as_list = list(range(n))
as_set = set(as_list)

start = time.perf_counter()
for i in range(100): (n - 1) in as_list
print(f"list: {time.perf_counter() - start:.4f} s")

start = time.perf_counter()
for i in range(100): (n - 1) in as_set
print(f"set:  {time.perf_counter() - start:.4f} s")
```

We describe this growth with **Big O**. The list check is O(n): double the data, double the work. The set check is O(1) on average: it stays about the same however large the set is. A loop inside a loop over the same data is O(n²): 10 times the data is 100 times the work.

## The counting pattern

```python run
words = "to be or not to be".split()
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts)
print(sorted(counts.items(), key=lambda pair: pair[1], reverse=True))
```

`lambda pair: pair[1]` is a tiny function without a name. Here it tells `sorted` to order by the count.
@@ exercise
Write `two_sum(numbers, target)`. Return the **positions** of two different items that add up to `target`, as a tuple with the smaller position first. Return `None` if there is no such pair.

A loop inside a loop works but is too slow for the last check, which has 20,000 numbers. Go through the list once, and use a dict to remember where you saw each number.
@@ starter
def two_sum(numbers, target):
    seen = {}  # number -> position
    for position, number in enumerate(numbers):  # enumerate gives 0, 1, 2... with each item
        pass
    return None


print(two_sum([2, 7, 11, 15], 9))
@@ tests
import time
check("2 + 7", lambda: two_sum([2, 7, 11, 15], 9), (0, 1))
check("the same value twice", lambda: two_sum([3, 1, 3], 6), (0, 2))
check("one item is not used twice", lambda: (two_sum([5, 1], 10), two_sum([5, 5], 10)), (None, (0, 1)))
def _big():
    nums = list(range(0, 40000, 2)); t = time.perf_counter(); r = two_sum(nums, 79994)
    return r, time.perf_counter() - t < 0.5
check("fast with 20,000 numbers", _big, ((19998, 19999), True))
@@ solution
def two_sum(numbers, target):
    seen = {}  # number -> position
    for position, number in enumerate(numbers):
        needed = target - number
        if needed in seen:
            return (seen[needed], position)
        seen[number] = position
    return None


print(two_sum([2, 7, 11, 15], 9))
@@ hint
Standing at `number`, the partner you need is `target - number`. Ask whether you have already seen it. Only after asking, store the current number, so an item is never paired with itself.
@@ quiz
? You must check a million times whether a user ID is in a collection. Which one?
- list
+ set
- A string joined with commas
> Set lookups take about the same time at any size. A list is scanned item by item.
? What does `d.get("x", 0)` do if "x" is missing?
- Raises KeyError
+ Returns 0
- Adds "x" with value 0
> `get` returns the fallback and leaves the dict unchanged. `d["x"]` would raise KeyError.
? A function has a loop inside a loop over the same n items. Data grows 10 times. The work grows about:
- 10 times
- 20 times
+ 100 times
> That is O(n²): 10 × 10.
@@ lesson | py-files | Text, files and JSON | 40
Real programs read data, clean it, and save results. Most of that data is text.

## Cleaning text

```python run
raw = "  Asha Rao, PUNE ,28 \n"
parts = [p.strip() for p in raw.split(",")]
print(parts)
print(parts[1].title(), parts[0].lower().replace(" ", "."))
print(" | ".join(parts))
```

Strings never change. Each method gives back a **new** string, so `name.strip()` on its own line does nothing useful. Write `name = name.strip()`.

## Files

```python run
from pathlib import Path

path = Path("notes.txt")
path.write_text("first line\nsecond line\n", encoding="utf-8")

with open(path, encoding="utf-8") as f:
    for line in f:
        print(line.strip())
```

`with` closes the file for you, even if something fails in the middle. Looping over the file reads one line at a time, so it works on files bigger than your memory. Always give `encoding="utf-8"`, or text such as "नमस्ते" may break on another computer.

(Each run here happens in a temporary folder, so these files vanish afterwards.)

## JSON: how programs talk

JSON is text that looks like Python dicts and lists. Nearly every web API, including AI ones, sends and receives it.

```python run
import json

user = {"name": "Asha", "tags": ["admin", "beta"], "active": True}
text = json.dumps(user, indent=2)      # Python -> text
print(text)
back = json.loads(text)                # text -> Python
print(back["tags"][0])
```

Remember the pair: `dumps` = dump to **s**tring, `loads` = load from **s**tring. Without the s, `json.dump` and `json.load` work on open files.

## Nested data

API responses are often dicts in lists in dicts. Take them one step at a time, from the outside in:

```python run
data = {"orders": [{"id": 1, "items": [{"sku": "A", "qty": 2}]}, {"id": 2, "items": []}]}
for order in data["orders"]:
    count = sum(item["qty"] for item in order["items"])
    print(order["id"], count)
```
@@ exercise
A web server writes log lines such as `2026-01-05 ERROR payment timeout`: a date, a level, then a message that may contain spaces.

Write `summarize(log_text)`. It returns a **JSON string** of a dict that counts each level, for example `{"ERROR": 2, "INFO": 1}`. Skip blank lines, and lines with fewer than three parts.
@@ starter
import json


def summarize(log_text):
    counts = {}
    return ""


print(summarize("2026-01-05 ERROR payment timeout\n2026-01-05 INFO started ok\n"))
@@ tests
import json as _j
L = "2026-01-05 ERROR payment timeout\n\n2026-01-05 INFO started ok\nbroken\n2026-01-06 ERROR disk full now\n"
check("returns text", lambda: type(summarize(L)).__name__, "str")
check("counts levels", lambda: _j.loads(summarize(L)), {"ERROR": 2, "INFO": 1})
check("an empty log", lambda: _j.loads(summarize("")), {})
@@ solution
import json


def summarize(log_text):
    counts = {}
    for line in log_text.splitlines():
        parts = line.split()
        if len(parts) < 3:
            continue
        level = parts[1]
        counts[level] = counts.get(level, 0) + 1
    return json.dumps(counts)


print(summarize("2026-01-05 ERROR payment timeout\n2026-01-05 INFO started ok\n"))
@@ hint
`log_text.splitlines()` gives the lines. `line.split()` with nothing in the parentheses splits on any spaces, and gives an empty list for a blank line. Then use the counting pattern from the last lesson, and finish with `json.dumps`.
@@ quiz
? What is the difference between `json.loads` and `json.load`?
+ `loads` takes a string, `load` takes an open file
- `loads` loads several files
- There is none
> The s stands for string.
? After `name.strip()` alone on a line, what is `name`?
- The trimmed text
+ Unchanged
- None
> Strings can't be changed. Keep the result with `name = name.strip()`.
? Why loop over a file instead of calling `f.read()` on a 20 GB log?
- Looping is required for text files
+ Looping keeps one line in memory at a time
- `read()` can't open big files
> `read()` would try to hold all 20 GB in memory at once.
@@ lesson | py-errors | Errors and debugging | 40
You will spend more time fixing code than writing it. So being calm and methodical with errors is worth more than knowing syntax.

## Read a traceback from the bottom

```text
Traceback (most recent call last):
  File "main.py", line 8, in <module>
    print(total(["5", "x"]))
  File "main.py", line 3, in total
    result += int(p)
ValueError: invalid literal for int() with base 10: 'x'
```

The **last line** says what went wrong. The lines just above say where. Going up shows how the program got there. Here: `int("x")` failed, on line 3, called from line 8.

| Error | Usually means |
|---|---|
| `NameError` | a typo, or used before it was created |
| `TypeError` | the wrong type, such as text + number |
| `KeyError` / `IndexError` | that key or position isn't there |
| `AttributeError: 'NoneType'...` | something returned `None` and you didn't expect it |

## Handling errors

```python run
def to_int(text):
    try:
        return int(text)
    except ValueError:
        return None

print(to_int("42"), to_int("forty"))
```

Catch only the error you expect. A bare `except:` hides typos and real bugs too, which turns a clear failure into a mystery.

Handle an error only where you can do something useful: retry, use a fallback, or tell the user. Otherwise let it travel up.

## Raising your own

Stop bad data at the door. A clear error at the start beats a strange one an hour later.

```python run
def withdraw(balance, amount):
    if amount <= 0:
        raise ValueError(f"amount must be positive, got {amount}")
    return balance - amount

try:
    withdraw(100, -5)
except ValueError as error:
    print("Refused:", error)
```

`finally:` after `try` runs whatever happens. Use it to clean up.

## A method for bugs

1. **Reproduce it.** Find the smallest input that fails.
2. **Predict.** Say what each value should be at each step.
3. **Look.** Print the real values, or put `breakpoint()` in a file you run in your terminal.
4. **Find the first place where the two differ.** The bug is there, not where it crashed.
5. **Fix the cause**, then write a test so it can't come back.
@@ exercise
Write `parse_age(text)`:

- it returns the age as an `int`, and spaces around it are fine
- if the text is not a whole number, it raises `ValueError`
- if the age is below 0 or above 150, it also raises `ValueError`

Then write `valid_ages(texts)`, which returns a list of only the good ages and skips the bad ones, using `parse_age`.
@@ starter
def parse_age(text):
    pass


def valid_ages(texts):
    pass


print(valid_ages(["30", "abc", " 7 ", "-1", "200"]))
@@ tests
check("trims spaces", lambda: parse_age(" 42 "), 42)
raises("text is refused", lambda: parse_age("abc"), ValueError)
raises("negative is refused", lambda: parse_age("-1"), ValueError)
raises("over 150 is refused", lambda: parse_age("151"), ValueError)
check("0 and 150 are allowed", lambda: (parse_age("0"), parse_age("150")), (0, 150))
check("skips bad ones", lambda: valid_ages(["30", "abc", " 7 ", "-1", "200"]), [30, 7])
@@ solution
def parse_age(text):
    age = int(text)  # raises ValueError by itself for text like "abc"
    if not 0 <= age <= 150:
        raise ValueError(f"age out of range: {age}")
    return age


def valid_ages(texts):
    ages = []
    for text in texts:
        try:
            ages.append(parse_age(text))
        except ValueError:
            continue
    return ages


print(valid_ages(["30", "abc", " 7 ", "-1", "200"]))
@@ hint
`int(" 42 ")` already ignores the spaces and already raises `ValueError` for bad text, so you only need to add the range check. In `valid_ages`, put the `try` *inside* the loop, or one bad value ends everything.
@@ quiz
? Where do you start reading a Python traceback?
- At the top
+ At the last line
- In the middle
> The last line names the error; the lines right above say where it happened.
? Why avoid a bare `except:`?
+ It also hides bugs you did not expect
- It is slower
- It only works in functions
> It catches everything, typos included, so real problems disappear silently.
? A crash happens on line 90 because a value is wrong. Where is the bug?
- Always on line 90
+ At the first place the value became wrong
- In Python itself
> The crash is where the problem was noticed. Trace back to where the value first differs from what you expect.
@@ lesson | py-classes | Classes and dataclasses | 45
So far data and functions were separate. A **class** ties together some data and the operations that keep it correct.

```python run
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("deposit must be positive")
        self.balance += amount

a = Account("Asha")
b = Account("Ravi", 500)
a.deposit(100)
print(a.owner, a.balance)
print(b.owner, b.balance)
```

`Account` is the plan. `a` and `b` are **objects** made from it, each with its own data. `__init__` runs when an object is created. `self` is the object the method was called on: `a.deposit(100)` means "run `deposit` with `self` being `a`".

## Dataclasses: when it is mostly data

```python run
from dataclasses import dataclass, field

@dataclass
class Order:
    id: int
    customer: str
    items: list[str] = field(default_factory=list)

    @property
    def is_empty(self):
        return not self.items

o = Order(1, "Asha")
o.items.append("tea")
print(o, o.is_empty)
print(Order(1, "x") == Order(1, "x"))
```

You get `__init__`, readable printing and comparison for free. `default_factory=list` makes a new list for each object, which avoids the shared-default trap. `@property` lets you read a computed value without parentheses.

## Composition over inheritance

Inheritance (`class Dog(Animal)`) lets one class extend another. It is easy to overuse. Prefer **composition**: give an object the parts it needs.

```python run
class EmailSender:
    def send(self, to, text):
        print(f"email to {to}: {text}")

class FakeSender:                      # for tests: remembers instead of sending
    def __init__(self): self.sent = []
    def send(self, to, text): self.sent.append(to)

class Signup:
    def __init__(self, sender):        # the part comes from outside
        self.sender = sender
    def register(self, email):
        self.sender.send(email, "Welcome!")

Signup(EmailSender()).register("a@example.com")
fake = FakeSender()
Signup(fake).register("b@example.com")
print(fake.sent)
```

Passing parts in from outside is called **dependency injection**. It is why you will later be able to test an AI app without paying for a single model call.

> Use a plain function until you notice several functions passing the same data around. That is when a class helps.
@@ exercise
Build a `Cart` class:

- `add(name, price, quantity=1)` adds an item; adding the same name again increases its quantity
- `remove(name)` removes the item completely, and raises `KeyError` if it is not there
- `total` is a **property** that gives the full cost
- `len(cart)` gives the number of different items (define `__len__`)
@@ starter
class Cart:
    def __init__(self):
        self.items = {}


cart = Cart()
@@ tests
def _two():
    c = Cart(); c.add("tea", 10, 2); c.add("pen", 5); return c
check("total", lambda: _two().total, 25)
check("len counts different items", lambda: len(_two()), 2)
def _again():
    c = _two(); c.add("tea", 10); return c.total, len(c)
check("adding again increases quantity", _again, (35, 2))
def _rm():
    c = _two(); c.remove("tea"); return c.total
check("remove", _rm, 5)
raises("removing a missing item", lambda: Cart().remove("x"), KeyError)
def _sep():
    a, b = Cart(), Cart(); a.add("x", 1); return len(b)
check("carts don't share items", _sep, 0)
@@ solution
class Cart:
    def __init__(self):
        self.items = {}  # name -> [price, quantity]

    def add(self, name, price, quantity=1):
        if name in self.items:
            self.items[name][1] += quantity
        else:
            self.items[name] = [price, quantity]

    def remove(self, name):
        del self.items[name]  # raises KeyError by itself

    @property
    def total(self):
        return sum(price * quantity for price, quantity in self.items.values())

    def __len__(self):
        return len(self.items)


cart = Cart()
@@ hint
Store `name -> [price, quantity]` in the dict. `del some_dict[key]` already raises `KeyError` when the key is missing. A property is a method with `@property` on the line above.
@@ quiz
? What is `self`?
- The class
+ The object the method was called on
- A Python keyword for the module
> In `a.deposit(5)`, `self` is `a`.
? Why pass an email sender into a class instead of creating it inside?
- It uses less memory
+ You can swap in another one, such as a fake for tests
- Python requires it
> This is dependency injection. The class depends on what the part does, not on which part it is.
? When does a dataclass fit best?
+ When the class mostly holds data
- When you need no fields
- Only for database code
> It writes `__init__`, `__repr__` and `__eq__` for you.
@@ lesson | py-projects | Types, modules and project setup | 40
This lesson takes you from "a file that runs" to "a project others can run". Part of it happens in your own terminal and editor, because that is where you will work. VS Code with its Python extension is a fine choice.

## Type hints

```python run
def split_bill(total: float, people: int) -> float:
    return total / people

def find_user(user_id: int) -> str | None:     # text, or nothing
    return {1: "Asha"}.get(user_id)

print(split_bill(900, 3), find_user(2))
```

Python does **not** enforce hints when it runs. They are for people, editors, and checkers such as `mypy` or `pyright`, which find mistakes before you run anything. Use them on function inputs and outputs. AI libraries read them too: you will describe tools and outputs to a model with them.

## Modules and imports

Every `.py` file is a **module**. If `pricing.py` contains `split_bill`, another file can use it:

```python
from pricing import split_bill
import json                       # standard library: comes with Python
import requests                   # third party: you must install it
```

Code at the top level of a module runs when it is imported. Put your start-up code behind this line, so it only runs when the file is started directly:

```python run
def main():
    print("running as a program")

if __name__ == "__main__":
    main()
```

## Virtual environments

Two projects may need different versions of the same library. A **virtual environment** gives each project its own set. Do this once per project, in your terminal:

```bash
mkdir expenses && cd expenses
python3 -m venv .venv
source .venv/bin/activate
pip install requests pytest
pip freeze > requirements.txt
```

On Windows, activate with `.venv\Scripts\activate`. On Ubuntu, if `venv` is missing, install the `python3-venv` package.

## A layout that scales

```text
expenses/
  expenses/          your code
    __init__.py
    storage.py       reads and writes data
    report.py        pure calculations
    cli.py           talks to the user
  tests/
    test_report.py
  requirements.txt
  README.md
  .gitignore         contains .venv/ and .env
```

The important part is the split: calculations know nothing about files or screens. You can test them easily, and replace the edges later (a web page instead of a terminal) without touching the middle.

## Git in five commands

```bash
git init
git add .
git commit -m "Add expense report"
git log --oneline
git diff
```

Commit whenever something works. Never commit passwords or API keys: they stay in the history even after you delete the file.
@@ exercise
Practise separating calculation from printing. Write these with type hints:

- `monthly_totals(expenses: list[dict]) -> dict[str, float]`: each expense looks like `{"date": "2026-01-15", "amount": 120.0}`. Return totals by month, with keys such as `"2026-01"`.
- `format_report(totals: dict[str, float]) -> str`: one line per month, **in date order**, such as `2026-01: 120.00`, joined with newlines.

Neither function may print.
@@ starter
def monthly_totals(expenses: list[dict]) -> dict[str, float]:
    return {}


def format_report(totals: dict[str, float]) -> str:
    return ""


if __name__ == "__main__":
    data = [{"date": "2026-02-01", "amount": 50.0}, {"date": "2026-01-15", "amount": 120.0}]
    print(format_report(monthly_totals(data)))
@@ tests
E = [{"date": "2026-02-01", "amount": 50.0}, {"date": "2026-01-15", "amount": 120.0}, {"date": "2026-01-20", "amount": 30.5}]
check("totals by month", lambda: monthly_totals(E), {"2026-02": 50.0, "2026-01": 150.5})
check("report is in date order", lambda: format_report({"2026-02": 50.0, "2026-01": 150.5}), "2026-01: 150.50\n2026-02: 50.00")
check("has type hints", lambda: monthly_totals.__annotations__.get("return") is not None and monthly_totals(E) != {})
@@ solution
def monthly_totals(expenses: list[dict]) -> dict[str, float]:
    totals: dict[str, float] = {}
    for expense in expenses:
        month = expense["date"][:7]
        totals[month] = totals.get(month, 0) + expense["amount"]
    return totals


def format_report(totals: dict[str, float]) -> str:
    return "\n".join(f"{month}: {totals[month]:.2f}" for month in sorted(totals))


if __name__ == "__main__":
    data = [{"date": "2026-02-01", "amount": 50.0}, {"date": "2026-01-15", "amount": 120.0}]
    print(format_report(monthly_totals(data)))
@@ hint
The month is the first seven characters of the date: `date[:7]`. `sorted(totals)` gives the keys in order, and dates written year-first sort correctly as text.
@@ quiz
? What happens if you pass a string to a function hinted `x: int`?
- Python raises TypeError at the call
+ Python runs it; a type checker would complain
- The string is converted
> Hints aren't enforced at run time.
? Why use a virtual environment?
+ Each project gets its own library versions
- It makes Python faster
- It hides your code
> Without it, upgrading a library for one project can break another.
? You committed an API key, then deleted it in the next commit. Is it safe?
- Yes, it is gone
+ No, it is still in the history. Revoke the key
> Anyone with the repository can read old commits. Always revoke a leaked key.
@@ lesson | py-iterators | Comprehensions, generators, decorators | 45
These three features separate Python that works from Python that reads well. You will meet all of them in libraries.

## Comprehensions

Build a collection in one readable line: *what* you want, *from where*, and *under which condition*.

```python run
numbers = [1, 2, 3, 4, 5]
print([n * n for n in numbers if n % 2])
print({w: len(w) for w in ["tea", "coffee"]})
print({len(w) for w in ["tea", "pea", "coffee"]})
```

If you need two conditions and a nested loop, write a normal loop. Short is only good while it's clear.

## Generators: one value at a time

A function with `yield` doesn't run to the end. It pauses at each `yield`, hands over a value, and continues when the next one is asked for.

```python run
def countdown(n):
    while n > 0:
        yield n
        n -= 1

for x in countdown(3):
    print(x)

def lines_with(word, lines):
    for line in lines:
        if word in line:
            yield line

print(next(lines_with("err", ["ok", "err 1", "err 2"])))   # the third line is never looked at
```

A list holds everything in memory. A generator holds one item. That is how you process a huge file, and how an AI model's answer is shown word by word as it arrives. A generator can be used only once: after a full loop it is empty.

## Functions are values

You can pass a function to another, or return one.

```python run
def apply_twice(f, x):
    return f(f(x))

print(apply_twice(lambda x: x + 10, 1))
```

## Decorators

A decorator takes a function and returns a wrapped version with extra behaviour. `@timed` above a function means `slow = timed(slow)`.

```python run
import functools, time

def timed(f):
    @functools.wraps(f)                     # keep the original name
    def wrapper(*args, **kwargs):           # accept any inputs
        start = time.perf_counter()
        try:
            return f(*args, **kwargs)
        finally:
            print(f"{f.__name__} took {time.perf_counter() - start:.3f}s")
    return wrapper

@timed
def slow(n):
    time.sleep(0.05)
    return n * 2

print(slow(4))
```

`*args` collects the positional inputs and `**kwargs` the named ones, so the wrapper works for any function. Web frameworks use decorators to connect a URL to a function, and the standard library has `functools.lru_cache`, which remembers results for you.
@@ exercise
Write two things:

- `batches(items, size)`: a **generator** that yields lists of up to `size` items. `batches([1,2,3,4,5], 2)` yields `[1,2]`, `[3,4]`, `[5]`. It must work with any iterable, including another generator.
- `retry(times)`: a decorator used as `@retry(3)`. It calls the function up to `times` times in total, returns the first success, and raises the last error if every attempt fails.

You will use both in real AI apps: batching work, and surviving network failures.
@@ starter
import functools


def batches(items, size):
    yield []


def retry(times):
    def decorator(f):
        @functools.wraps(f)
        def wrapper(*args, **kwargs):
            return f(*args, **kwargs)  # retry here
        return wrapper
    return decorator
@@ tests
check("batches", lambda: list(batches([1, 2, 3, 4, 5], 2)), [[1, 2], [3, 4], [5]])
check("no empty batch at the end", lambda: list(batches([1, 2], 2)), [[1, 2]])
check("nothing in, nothing out", lambda: list(batches([], 3)), [])
def _lazy():
    import itertools
    return next(batches(itertools.count(), 3))
check("works on an endless generator", _lazy, [0, 1, 2])
def _flaky(fail, times):
    calls = []
    @retry(times)
    def f(x):
        calls.append(1)
        if len(calls) <= fail: raise ValueError("no")
        return x
    return f, calls
def _ok():
    f, c = _flaky(2, 3); return f(7), len(c)
check("succeeds on the third try", _ok, (7, 3))
raises("raises when all fail", lambda: _flaky(5, 3)[0](1), ValueError)
def _count():
    f, c = _flaky(5, 3)
    try: f(1)
    except ValueError: pass
    return len(c)
check("calls exactly 3 times", _count, 3)
@@ solution
import functools


def batches(items, size):
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch


def retry(times):
    def decorator(f):
        @functools.wraps(f)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return f(*args, **kwargs)
                except Exception:
                    if attempt == times:
                        raise
        return wrapper
    return decorator
@@ hint
For `batches`, collect into a list, yield it when full, start a new list, and after the loop yield what remains if it isn't empty. For `retry`, loop over the attempts with `try` / `except Exception`. On the last attempt, a bare `raise` sends the current error onward.
@@ quiz
? What is the main benefit of a generator?
- It can be looped over many times
+ It produces one item at a time, so it needs little memory
- It always runs faster
> It never holds the whole collection. It can also be consumed only once.
? `@cache` above `def f()` is the same as:
+ `f = cache(f)`
- `cache = f()`
- `f = cache()`
> The decorator receives the function and gives back the one that replaces it.
? What do `*args, **kwargs` do in a wrapper?
- Make the function faster
+ Accept any positional and named inputs
- Check the input types
> So one decorator works on functions with any signature.
@@ lesson | py-testing | Testing your code | 40
A test is code that runs your code and checks the answer. Tests let you change things without fear. That matters even more once AI writes part of your code: you need a way to know that it's right.

## The simplest test

```python run
def slugify(title):
    return "-".join(title.lower().split())

def test_slugify():
    assert slugify("Hello World") == "hello-world"
    assert slugify("  many   spaces ") == "many-spaces"
    assert slugify("") == ""

test_slugify()
print("passed")
```

`assert` does nothing when the condition is true and raises an error when it is false.

In a real project use **pytest**. Put tests in files named `test_*.py`, in functions named `test_*`, and run `pytest` in the terminal. It finds them, runs them all, and shows the values that differ.

```python
import pytest
from shop import discount

@pytest.mark.parametrize("price, expected", [(100, 90), (0, 0), (50, 45)])
def test_discount(price, expected):
    assert discount(price) == expected

def test_negative_price_is_refused():
    with pytest.raises(ValueError):
        discount(-1)
```

## What to test

- **The normal case**, once
- **The edges**: empty, zero, one item, the largest allowed, exactly on the limit
- **Bad input**: does it fail the way you promised?
- **Every bug you fix**: write the failing test first, then the fix

Test what a function promises, not how it does it. If renaming an inner variable breaks a test, the test looks at the wrong thing.

## Things that are hard to test

Time, randomness and the network make tests slow and unreliable. Pass them in, and give the test a fake:

```python run
import time

def is_expired(created_at, max_age, now=time.time):
    return now() - created_at > max_age

print(is_expired(100, 60, now=lambda: 130))
print(is_expired(100, 60, now=lambda: 161))
```

No waiting, and the same answer every time. Many exercises in the system design stage use this trick with a fake clock.

> A rhythm that works: write a failing test, write the simplest code that passes, then clean up while the test protects you.
@@ exercise
This time you write the **test**. A teammate wrote several versions of `clamp(value, low, high)`, which should force a value into a range: below `low` gives `low`, above `high` gives `high`, and anything between stays as it is.

Write `test_clamp(clamp)`. It takes a clamp function and uses `assert`. It must accept the correct version and catch every broken one.
@@ starter
def test_clamp(clamp):
    assert clamp(5, 0, 10) == 5
    # add more


def good(value, low, high):
    return max(low, min(value, high))


test_clamp(good)
print("the good version passes")
@@ tests
def _catches(f):
    try: test_clamp(f)
    except AssertionError: return True
    return False
check("accepts the correct version", lambda: _catches(lambda v, l, h: max(l, min(v, h))), False)
check("catches: ignores the lower limit", lambda: _catches(lambda v, l, h: min(v, h)), True)
check("catches: ignores the upper limit", lambda: _catches(lambda v, l, h: max(v, l)), True)
check("catches: low is always 0", lambda: _catches(lambda v, l, h: max(0, min(v, h))), True)
check("catches: wrong when value equals high", lambda: _catches(lambda v, l, h: h - 1 if v == h else max(l, min(v, h))), True)
check("catches: wrong when value equals low", lambda: _catches(lambda v, l, h: l + 1 if v == l else max(l, min(v, h))), True)
@@ solution
def test_clamp(clamp):
    assert clamp(5, 0, 10) == 5
    assert clamp(-3, 0, 10) == 0
    assert clamp(99, 0, 10) == 10
    assert clamp(0, 0, 10) == 0
    assert clamp(10, 0, 10) == 10
    assert clamp(1, 3, 8) == 3
    assert clamp(-9, -5, -1) == -5


def good(value, low, high):
    return max(low, min(value, high))


test_clamp(good)
print("the good version passes")
@@ hint
Test below, above, exactly on each limit, and with a `low` that is not 0.
@@ quiz
? Where do most bugs hide?
- In the normal case
+ At the edges: empty, zero, exactly on a limit
- In long names
> The normal case gets noticed while you write the code. Edges don't.
? You found a bug. What do you write first?
+ A test that fails because of it
- The fix
- A comment
> The failing test proves you understood the bug, and stops it from returning.
? How do you test code that depends on the current time?
- Use sleep in the test
+ Pass in a clock, and give the test a fake one
- Don't test it
> The test becomes instant and gives the same result every time.
@@ lesson | py-async | Concurrency and calling APIs | 50
Programs that use the network spend nearly all their time **waiting**. Concurrency lets you do something else in the meantime.

```diagram
= One worker, three requests. While one waits for the network, the next one starts.
l: worker | Event loop / one thread | 0,1
a: cloud | Request A / waiting | 1.6,0
b: cloud | Request B / waiting | 1.6,1
c: cloud | Request C / answer is here | 1.6,2+
l -> a: start
l -> b: start
c -> l: +continue here
```

## HTTP in one minute

Your program sends a **request**: a method (`GET` reads, `POST` creates), a URL, headers, and maybe a JSON body. The server answers with a **status code** and a body.

| Code | Meaning | What you do |
|---|---|---|
| 2xx | it worked | use the body |
| 4xx | your request is wrong | fix it; repeating won't help (except 429) |
| 429 | too many requests | wait, then retry |
| 5xx | the server failed | retry, waiting longer each time |

```python
import requests

r = requests.get("https://api.github.com/repos/python/cpython", timeout=10)
r.raise_for_status()          # turn 4xx and 5xx into an exception
print(r.json()["stargazers_count"])
```

**Always set a timeout.** `requests` has none by default, and one stuck server can freeze your whole program.

## Waiting together with asyncio

```python run
import asyncio, time

async def fetch(name, seconds):
    await asyncio.sleep(seconds)      # stands in for a network call
    return f"{name} done"

async def main():
    start = time.perf_counter()
    results = await asyncio.gather(fetch("a", 0.3), fetch("b", 0.3), fetch("c", 0.3))
    print(results, f"{time.perf_counter() - start:.1f}s")

asyncio.run(main())
```

Three waits of 0.3 seconds took 0.3 in total. `async def` makes a function that can pause. `await` is where it pauses and lets others run. One thread does everything and switches at each `await`.

So a slow normal call such as `time.sleep(5)` or `requests.get` inside async code blocks **everyone**. Use async libraries there (`httpx`, for example), or `await asyncio.to_thread(slow_function)`.

## Limit how much runs at once

Starting 10,000 requests together gets you blocked. A **semaphore** is a counter that lets only so many in:

```python run
import asyncio

async def main():
    gate = asyncio.Semaphore(2)
    async def job(i):
        async with gate:
            print("start", i)
            await asyncio.sleep(0.1)
    await asyncio.gather(*(job(i) for i in range(4)))

asyncio.run(main())
```

## Which tool when

- **Waiting on many network calls:** `asyncio`, or threads with `concurrent.futures.ThreadPoolExecutor`
- **Heavy calculation:** separate processes. In standard Python, the global interpreter lock (GIL) lets only one thread run Python code at a time, so threads don't speed up calculation
- **Many connections and calculation together:** this is where Go shines, and it's your next stage
@@ exercise
Write `fetch_all(fetch, urls, limit)`, an async function:

- it calls `await fetch(url)` for every URL, with at most `limit` running at the same time
- it returns the results **in the same order as the URLs**
- if one fetch raises an error, its result is `None` and the others still finish
@@ starter
import asyncio


async def fetch_all(fetch, urls, limit):
    results = []
    return results


async def demo(url):
    await asyncio.sleep(0.05)
    return url.upper()


print(asyncio.run(fetch_all(demo, ["a", "b", "c"], 2)))
@@ tests
import asyncio as _a, time as _t
async def _f(u):
    _f.now += 1; _f.peak = max(_f.peak, _f.now)
    try:
        await _a.sleep(0.05 if u != "slow" else 0.12)
        if u == "bad": raise RuntimeError("down")
        return u.upper()
    finally: _f.now -= 1
def _run(urls, limit):
    _f.now = _f.peak = 0; t = _t.perf_counter()
    r = _a.run(fetch_all(_f, urls, limit)); return r, _f.peak, _t.perf_counter() - t
check("keeps the order", lambda: _run(["slow", "b", "c"], 3)[0], ["SLOW", "B", "C"])
check("an error becomes None", lambda: _run(["a", "bad", "c"], 3)[0], ["A", None, "C"])
check("never more than the limit", lambda: _run(list("abcdefgh"), 3)[1], 3)
check("really runs together", lambda: _run(list("abcdefgh"), 8)[2] < 0.3 and _run(list("ab"), 2)[1] == 2)
@@ solution
import asyncio


async def fetch_all(fetch, urls, limit):
    gate = asyncio.Semaphore(limit)

    async def one(url):
        async with gate:
            try:
                return await fetch(url)
            except Exception:
                return None

    return await asyncio.gather(*(one(url) for url in urls))


async def demo(url):
    await asyncio.sleep(0.05)
    return url.upper()


print(asyncio.run(fetch_all(demo, ["a", "b", "c"], 2)))
@@ hint
Write an inner `async def one(url)` that enters the semaphore, tries the fetch, and returns `None` on an error. `asyncio.gather` already returns results in the order you passed them in.
@@ quiz
? An API answers 429. What should your program do?
- Retry immediately
+ Wait, then retry
- Give up for good
> 429 means too many requests. Retrying at once makes it worse.
? What happens if you call `time.sleep(5)` inside an async function?
- Only that task pauses
+ Everything in the event loop stops for 5 seconds
- It raises an error
> Only `await` gives others a turn. Use `await asyncio.sleep(5)`.
? You need to resize 10,000 images, which is heavy calculation. Best choice in standard Python?
- asyncio
- Threads running Python code
+ Several processes
> The GIL allows one thread at a time to run Python code, so calculation needs processes.
