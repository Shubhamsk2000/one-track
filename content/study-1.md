@@ study | py-values
= Use the right one of int, float, str and bool without thinking
= Explain what `=` really does
* book | Think Python, 3rd edition | Chapter 2, Variables and Statements | https://allendowney.github.io/ThinkPython/ | Free online. Do the exercises at the end, they take ten minutes
* lecture | Harvard CS50P | Week 0, Functions and Variables | https://cs50.harvard.edu/python/weeks/0/ | Watch how one small program is improved step by step
* book | Fluent Python, 2nd edition | Chapter 6, Object References, Mutability, and Recycling | https://www.fluentpython.com/ | Only the opening on labels and boxes. Come back for the rest after the collections lesson
? After `a = [1]; b = a; b.append(2)`, what is `a`, and why?
! `[1, 2]`. Both names point to the same list. Assignment never copies.
? Why is `0.1 + 0.2 == 0.3` false?
! A float stores the nearest binary fraction, and 0.1 has no exact one. Compare with a tolerance, and use `decimal` or whole cents for money.
---
Many books draw a variable as a box that holds a value. *Fluent Python* argues for a better picture: a variable is a **label** that you tie to an object. The object exists on its own, and it can carry several labels.

For numbers and text the difference doesn't show, because they can't change. For lists and dicts it explains almost every surprise you'll meet: changing the object through one label is visible through all of them. Get used to asking "how many labels does this object have?", and a whole class of bugs becomes easy to see.

@@ study | py-flow
= Turn a rule in plain words into if and for
= Choose between `for` and `while`, and know why a loop ends
* lecture | Harvard CS50P | Week 1, Conditionals, and Week 2, Loops | https://cs50.harvard.edu/python/weeks/1/ | Note how the lecturer shortens nested conditions
* book | Think Python, 3rd edition | Chapter 5, Conditionals and Recursion, and Chapter 7, Iteration and Search | https://allendowney.github.io/ThinkPython/ | The search pattern in chapter 7 returns in almost every program
* lecture | MIT 6.100L | The lectures on branching and iteration | https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022/ | Slower and more thorough, if loops still feel strange
? How can you be sure that a `while` loop ends?
! Name a value that moves toward the stop condition in every round. If you can't, the loop may run forever.
? Why put the special case first and return early?
! The rest of the code no longer needs to think about it, and the main path stays at the left edge.
---
Every correct loop has a sentence that's true at the start of each round. In the accumulator pattern it's: "`total` is the sum of everything seen so far". Computer scientists call it a **loop invariant**.

It sounds theoretical, but it's a practical tool. Say the sentence, then check three moments: is it true before the first round? Does one round keep it true? And when the loop ends, does it give you what you wanted? Most off-by-one errors fail one of these checks, and you find them without running anything.

@@ study | py-functions
= Split a problem into functions with one clear job
= Tell a function that returns from one that only acts
* book | Think Python, 3rd edition | Chapter 3, Functions, and Chapter 6, Return Values | https://allendowney.github.io/ThinkPython/ | Chapter 6 shows incremental development: a few lines, test, a few more
* book | Fluent Python, 2nd edition | Chapter 7, Functions as First-Class Objects | https://www.fluentpython.com/ | For later: what it means that a function is a value
* lecture | MIT 6.100L | The lectures on decomposition, abstraction and functions | https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022/ | Follow the drawings of what exists during a call
? What's wrong with `def add(item, items=[])`?
! The default list is created once, when the function is defined. All calls share it. Use `None`, and create the list inside.
? How do you notice that a function does too much?
! You need the word "and" to describe it, or you can't test it without preparing a lot.
---
A function is a promise: give me this, and you get that. The caller should need only the promise, never the inside. That's **abstraction**, and it's the main tool for keeping large programs in your head.

It also shows where to cut. Separate code that **calculates** from code that **acts**, such as printing, saving or calling a service. The first kind always gives the same answer for the same input, so it needs no preparation to test. Programs with a large calculating core and a thin acting shell stay easy to change. You'll use this split in every project here.

@@ study | py-collections
= Pick list, dict, set or tuple for a reason
= Predict which operation gets slow as the data grows
* book | Fluent Python, 2nd edition | Chapter 2, An Array of Sequences, and Chapter 3, Dictionaries and Sets | https://www.fluentpython.com/ | In chapter 3, look for the practical consequences of how dicts work
* book | Think Python, 3rd edition | Chapters 9 to 11, Lists, Dictionaries and Tuples | https://allendowney.github.io/ThinkPython/ | A gentler version of the same ground
* video | Raymond Hettinger | Transforming Code into Beautiful, Idiomatic Python | https://www.youtube.com/watch?v=OSGv2VnC0go | Copy each before-and-after pair. The examples are in Python 2, the ideas haven't aged
? Why can't a list be the key of a dict?
! The position of a key depends on its content. If the content could change, the dict would look in the wrong place.
? You check `x in items` a million times. What do you change?
! Turn the list into a set once. Each check then takes about the same time, whatever the size.
---
A dict finds things without searching. It turns the key into a number with a **hash function**, and that number says where to look. So a lookup in a million entries costs about as much as in ten.

You write that as O(1), against O(n) for walking through a list. The notation describes **growth**, not speed: for five items, a list may well be faster. What matters is what happens when the data becomes a thousand times larger. An O(n) check inside a loop over the same data is O(n²), and that is the most common reason why a program that was fine in testing stands still in real use.

@@ study | py-files
= Read and write text and JSON safely
= Explain the difference between text and bytes
* lecture | Harvard CS50P | Week 6, File I/O | https://cs50.harvard.edu/python/weeks/6/ | Follow along with the CSV part
* book | Think Python, 3rd edition | Chapter 8, Strings and Regular Expressions, and Chapter 13, Files and Databases | https://allendowney.github.io/ThinkPython/ | Chapter 13 also finds duplicate files, like your first mini project
* book | Fluent Python, 2nd edition | Chapter 4, Unicode Text Versus Bytes | https://www.fluentpython.com/ | Read the opening and the advice on handling text files
? Your program stops halfway through writing a file. What's left?
! Possibly half a file. Write to a temporary file, then rename it over the old one. The rename happens completely or not at all.
? Why always write `encoding="utf-8"`?
! Otherwise the default can depend on the computer, and the same file reads differently elsewhere.
---
Computers store **bytes**. Text is an interpretation of them, and the encoding is the rule for it. *Fluent Python* recommends a sandwich: turn bytes into text as early as possible, work only with text in the middle, and turn it back into bytes as late as possible.

This applies to more than letters. At every border of your program, such as a file, the network or a user, data arrives in a loose form. Convert and check it **there**, once. Then the inside can trust its data, and doesn't need to be suspicious everywhere.

@@ study | py-errors
= Find the cause from a traceback, not by guessing
= Decide where an error should be handled
* lecture | Harvard CS50P | Week 3, Exceptions | https://cs50.harvard.edu/python/weeks/3/ | Notice how little stands inside each `try`
* book | Think Python, 3rd edition | The debugging section at the end of each chapter | https://allendowney.github.io/ThinkPython/ | Short, and useful at any level
* book | Fluent Python, 2nd edition | Chapter 18, with, match, and else Blocks | https://www.fluentpython.com/ | For how `with` cleans up even after an error
? Why is a bare `except:` harmful?
! It also catches typing mistakes and Ctrl+C. The program carries on with wrong data, and the bug shows up far away.
? Where should you catch an error?
! Where you can do something useful about it: retry, use another way, or tell the user. Everywhere else, let it pass.
---
Debugging is science on a small scale. You have an observation and a question. Form a hypothesis that could be **wrong**, choose the experiment that would show it, and change one thing.

The strongest move is halving. If the input is right and the output is wrong, check the middle. Whatever you find, half of the code is no longer under suspicion. Ten such steps search a thousand places. The same method works later on a system with twenty servers, where "the middle" is a log line between two services.

@@ study | py-classes
= Decide when a class helps, and when a function is enough
= Build from parts in place of deep inheritance
* lecture | Harvard CS50P | Week 8, Object-Oriented Programming | https://cs50.harvard.edu/python/weeks/8/ | Watch how checks move into the class
* book | Fluent Python, 2nd edition | Chapter 5, Data Class Builders, and Chapter 1, The Python Data Model | https://www.fluentpython.com/ | Chapter 1 explains why `len(x)` and not `x.len()`
* book | Think Python, 3rd edition | Chapters 14 to 17, on classes | https://allendowney.github.io/ThinkPython/ | One example, grown over four chapters
? When is a class better than a dict?
! When the data has rules that must always hold, or behaviour that belongs to it.
? A `Square` inherits from `Rectangle`, which lets you set the width. What breaks?
! Setting only the width would break the rule of the square. It can't stand in for its parent everywhere, so inheritance is the wrong tool.
---
The point of a class isn't to group data. It's to protect a **rule**. An account whose balance may never be negative should make a negative balance impossible, not hope that every caller checks.

Python adds a second idea. If your class has the right special methods, such as `__len__` or `__iter__`, then the language's own tools work with it. *Fluent Python* opens with this: a class of a few lines behaves like a built-in sequence. Look for the smallest set of methods that lets your object join in, and you often need no inheritance at all.

@@ study | py-projects
= Set up a project that another person can run
= Use type hints where they help
* lecture | MIT Missing Semester | Version Control (Git) | https://missing.csail.mit.edu/2020/version-control/ | It explains Git from its data model. After that, the commands make sense
* book | Fluent Python, 2nd edition | Chapter 8, Type Hints in Functions | https://www.fluentpython.com/ | Good on where hints help and where they don't
* book | Architecture Patterns with Python | Chapter 1, Domain Modeling | https://www.cosmicpython.com/book/preface.html | Free online. Read it after your first project
? Do type hints stop a wrong call while the program runs?
! No. Python ignores them. Your editor or a checker, such as mypy, finds the mistake before you run it.
? What belongs in a commit message?
! Why you made the change. The diff already shows what changed.
---
A Git commit is a **complete snapshot** of your project with a pointer to the one before. A branch is only a movable label on a commit. With that picture, most commands explain themselves: merging creates a commit with two parents, and "going back" means moving a label.

It also explains why commits are safe. What's committed almost never gets lost, because moving a label doesn't delete a snapshot. What you haven't committed is the part in danger. So commit small and often, and tidy up later.

@@ study | py-iterators
= Process data that doesn't fit into memory
= Write a decorator, and explain what it returns
* book | Fluent Python, 2nd edition | Chapter 17, Iterators, Generators, and Classic Coroutines, and Chapter 9, Decorators and Closures | https://www.fluentpython.com/ | You can skip classic coroutines. Take your time with closures
* lecture | Harvard CS50P | Week 9, Et Cetera | https://cs50.harvard.edu/python/weeks/9/ | The part on generators, near the end
* docs | Python documentation | itertools | https://docs.python.org/3/library/itertools.html | Read the recipes at the bottom: small, elegant building blocks
? You loop over a generator twice. What happens the second time?
! Nothing. It's used up. Create a new one, or keep the values in a list if they fit.
? What does `@timed` above a function do?
! It's the same as `f = timed(f)`. The name now points to whatever `timed` returned.
---
A generator separates **producing** values from **using** them. You can connect several, like pipes in a terminal: one reads lines, the next drops the empty ones, a third parses. No stage holds all the data. The last one pulls, and each value travels through alone.

So a 50 GB file needs no more memory than a small one. It also allows sources without an end, such as a growing log. Remember that nothing happens until someone pulls: an error in a generator appears where it's used, not where it was created.

@@ study | py-testing
= Write tests that fail for one clear reason
= Replace time, network and chance in a test
* lecture | Harvard CS50P | Week 5, Unit Tests | https://cs50.harvard.edu/python/weeks/5/ | See how testing changes the design of the function
* docs | pytest | How to use fixtures | https://docs.pytest.org/en/stable/how-to/fixtures.html | Learn `tmp_path` and `monkeypatch` first
* book | Architecture Patterns with Python | Chapter 3, on coupling and abstractions | https://www.cosmicpython.com/book/preface.html | How a small redesign makes a hard test easy
? All tests pass. What have you proven?
! That these cases work. Tests show the presence of bugs, never their absence. So choose cases where bugs like to live: empty, one, many, the limits.
? A test needs twelve lines of preparation. What is it telling you?
! The code depends on too many things. Listen to it, and simplify the code before the test.
---
A useful test checks **behaviour**, not construction. If you reorganise the inside and the result stays the same, no test should fail. Tests that repeat the implementation make every change expensive, and people start to ignore them.

For things you can't control, such as the clock, the network or random numbers, the cleanest way is to pass them in. A function that takes `now` as a parameter needs no tricks in a test. This is called dependency injection. The name is bigger than the idea. You'll use it to test AI code without calling a model.

@@ study | py-async
= Tell waiting from calculating, and choose the matching tool
= Limit parallel work, so you don't overload anyone
* book | Fluent Python, 2nd edition | Chapter 19, Concurrency Models in Python, and Chapter 21, Asynchronous Programming | https://www.fluentpython.com/ | Chapter 19 solves one problem with threads, processes and asyncio
* docs | Python documentation | A Conceptual Overview of asyncio | https://docs.python.org/3/howto/a-conceptual-overview-of-asyncio.html | The best short explanation of the event loop
* video | Rob Pike | Concurrency is not Parallelism | https://www.youtube.com/watch?v=oV9rvDllKEg | It uses Go, but the distinction holds in every language
? Why does one `time.sleep(5)` stop all other tasks?
! There's one thread. Tasks change only at `await`, and `time.sleep` never gives control back. Use `await asyncio.sleep(5)`.
? Can asyncio have race conditions with only one thread?
! Yes. If you read a value, `await`, and then write it, another task may have changed it in between.
---
**Concurrency** is about structure: several things in progress. **Parallelism** is about execution: several things at the same moment. A cook with three pots is concurrent. Three cooks are parallel.

When a program waits for the network, one cook is enough, because the pots cook by themselves. That's asyncio. When it calculates, someone has to stir all the time, and you need more cooks: more processes. If you mix the two up, your program becomes more complicated and not faster. So first ask what it's doing while you wait.
