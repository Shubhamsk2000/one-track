@@ study | go-basics
= Read and write simple Go without a reference
= Explain zero values, and why Go has no exceptions
* book | The Go Programming Language | Chapter 1, Tutorial, and Chapter 2, Program Structure | https://www.gopl.io/ | Chapter 1 tours the language with real programs. Type them in
* docs | A Tour of Go | Basics | https://go.dev/tour/ | Quick and interactive. Skip what you know from Python
* book | 100 Go Mistakes and How to Avoid Them | The code organisation section, starting with shadowed variables | https://100go.co/ | A free summary of every mistake is online
? What does `x := 5` inside an `if` do to an `x` outside it?
! Nothing. It creates a second `x` that hides the first until the block ends. Use `=` to change the outer one.
? Why is an unused variable an error and not a warning?
! Because warnings get ignored. Go prefers few rules that are always enforced.
---
Go leaves things out on purpose. It was designed at Google for large programs that many people work on for years, and there, code is read far more often than it's written. So the designers accepted a little more typing for less guessing.

You see it in the zero value. A variable always has a usable starting value, never garbage. Good Go types build on that: a `sync.Mutex` or a `bytes.Buffer` works right away, without a constructor. Try to give your own types a zero value that makes sense.

@@ study | go-slices
= Explain length, capacity and the shared array
= Spot the bug when two slices share memory
* docs | The Go Blog | Go Slices: usage and internals | https://go.dev/blog/slices-intro | Copy the diagrams by hand. They answer most questions
* docs | The Go Blog | Go maps in action | https://go.dev/blog/maps | Note the part about concurrency
* book | The Go Programming Language | Chapter 4, Composite Types | https://www.gopl.io/ | Do the exercises on reversing and rotating in place
? You keep a 10-byte slice of a 1 GB file. How much memory stays in use?
! All of it. The slice keeps the whole array alive. Copy the 10 bytes with `slices.Clone` or `bytes.Clone`.
? Why does Go change the order when you loop over a map?
! So that nobody relies on an order that was never promised. Sort the keys if you need one.
---
A slice is a small value with three fields: a pointer to an array, a length and a capacity. When you pass it to a function, those three are copied, but the array isn't.

That explains both sides of its behaviour. A function that changes `s[0]` changes your data, because the array is shared. A function that appends may not affect you, because only its copy of the length grew, or because it moved to a new, larger array. This is why `append` returns a slice, and why you must always keep the result.

@@ study | go-structs
= Choose between a value and a pointer receiver
= Build larger types by embedding
* book | The Go Programming Language | Chapter 6, Methods | https://www.gopl.io/ | The section on embedding shows what it is and what it isn't
* docs | Effective Go | Methods, and Embedding | https://go.dev/doc/effective_go | Short, and from the language team
* book | 100 Go Mistakes and How to Avoid Them | The functions and methods section | https://100go.co/ | Begins with the choice of receiver type
? When must a method have a pointer receiver?
! When it changes the value, or when the value holds something that must not be copied, such as a mutex.
? Is embedding the same as inheritance?
! No. The outer type gets the methods, but it isn't a kind of the inner type. The inner one knows nothing about the outer one.
---
In Python you never decide whether something is copied. In Go you always do, and it's an advantage: a value that was copied can't be changed behind your back.

Start with the meaning, not with speed. Is this a **thing** with an identity, such as an account or a connection? Then use a pointer, because two copies would be wrong. Is it a **value**, such as a date or a point? Then copy it. Copying small structs is often faster than following pointers, because the data lies next to each other in memory.

@@ study | go-interfaces
= Write functions that accept behaviour, not types
= Define small interfaces where they are used
* book | The Go Programming Language | Chapter 7, Interfaces | https://www.gopl.io/ | The section on a nil pointer inside an interface saves you an afternoon
* book | Learn Go with Tests | Dependency Injection, and Mocking | https://quii.gitbook.io/learn-go-with-tests | Free. It shows why small interfaces make tests easy
* book | 100 Go Mistakes and How to Avoid Them | The mistakes about interfaces | https://100go.co/ | Especially creating them too early
? Where should an interface be defined: next to the type, or next to the code that uses it?
! Usually next to the user. It knows which methods it needs. The type doesn't have to know the interface at all.
? A function returns a nil `*MyError` as `error`. Is `err != nil`?
! Yes, surprisingly. The interface holds a type together with the nil pointer, so it isn't nil itself. Return a plain `nil`.
---
In most languages a type announces which interfaces it fulfils. In Go it simply has the methods, and the compiler sees the match. So you can write an interface **later**, even for types from a library that you can't change.

This turns the usual order around. Don't start with interfaces. Write the concrete code, and introduce one when a second version really appears, often a fake for a test. `io.Reader` has a single method, and connects files, networks, compression and memory. The smaller the interface, the more things fit.

@@ study | go-errors
= Add useful context to an error on its way up
= Check for a certain error without comparing text
* docs | The Go Blog | Errors are values | https://go.dev/blog/errors-are-values | Rob Pike shows how to avoid repeating the same check
* docs | The Go Blog | Working with Errors in Go 1.13 | https://go.dev/blog/go1.13-errors | The reason behind `%w`, `errors.Is` and `errors.As`
* book | The Go Programming Language | Chapter 5, Functions | https://www.gopl.io/ | The sections on errors, deferred calls, panic and recover
? Log an error **and** return it?
! Choose one. Otherwise the same problem appears in the log five times. Usually: return it, and log once at the top.
? When is `panic` right?
! When the program itself is wrong and can't sensibly continue. Never for a missing file or bad input.
---
Read an error message from left to right, and it should tell the story: `load config: open /etc/app.yaml: permission denied`. Each level adds what **it** was trying to do, and no level repeats the others. So leave out words like "failed to", because everybody knows that it failed.

Wrapping with `%w` is also a promise. Callers can now test for the inner error, so it becomes part of your interface. If you'd like to be free to change the inside, use `%v`: the text stays, the link goes.

@@ study | go-goroutines
= Start goroutines that you know will end
= Use channels to pass on work and ownership
* video | Rob Pike | Go Concurrency Patterns | https://www.youtube.com/watch?v=f6kdp27TYZs | The classic talk. Stop it before each solution, and try it yourself
* book | The Go Programming Language | Chapter 8, Goroutines and Channels | https://www.gopl.io/ | The concurrent web crawler is good preparation for the link checker
* docs | The Go Blog | Go Concurrency Patterns: Pipelines and cancellation | https://go.dev/blog/pipelines | How stages stop when a later one gives up
? What happens when nobody ever reads from an unbuffered channel?
! The sender waits forever. Its goroutine never ends and its memory is never freed: a goroutine leak.
? Who should close a channel?
! The sender, and only when it's sure that nobody else sends. Sending on a closed channel panics.
---
Go's proverb is: don't communicate by sharing memory, share memory by communicating. When you send a value through a channel, you hand over **responsibility** with it. At each moment one goroutine owns the data, so there's nothing to protect.

This comes from a 1978 paper by Tony Hoare about processes that exchange messages. It doesn't make locks wrong. A rule of thumb: use channels to pass work along, and a mutex to protect a value that stays in place, such as a counter or a cache. And before you write `go`, be able to say how that goroutine will end.

@@ study | go-sync
= Find a race with the detector, and explain it
= Pass cancellation through every layer
* book | The Go Programming Language | Chapter 9, Concurrency with Shared Variables | https://www.gopl.io/ | It builds the same cache several times. Compare the versions
* docs | The Go Blog | Go Concurrency Patterns: Context | https://go.dev/blog/context | Why the context is the first parameter
* video | Bryan C. Mills | Rethinking Classical Concurrency Patterns | https://www.youtube.com/watch?v=5zXAHh5tJqQ | More demanding. Watch it after your link checker works
? The race detector reports nothing. Is the program free of races?
! No. It only sees what really happened in this run. Test with load, and with many goroutines.
? Why isn't `counter++` safe?
! It's three steps: read, add, write. Two goroutines can read the same value, and one of the additions is lost.
---
Without synchronisation, one goroutine may never see what another one wrote, or see it in a different order. Compilers and processors both rearrange memory access. This isn't a rare accident. It's how modern hardware gets its speed.

The Go memory model defines when a write is guaranteed to be visible: when there's a **happens-before** relation, for example between unlocking a mutex and locking it again, or between sending and receiving. You don't need the details. The advice in the document itself is enough: if you have to read it to understand your program, you're being too clever.

@@ study | go-http
= Build a service with timeouts, clear errors and tests
= Explain what middleware is
* docs | The Go Blog | Routing Enhancements for Go 1.22 | https://go.dev/blog/routing-enhancements | Methods and wildcards in the standard router. Older tutorials don't have it
* book | Let's Go, by Alex Edwards | The complete book | https://lets-go.alexedwards.net/ | Paid. One web application from start to finish
* lecture | MIT 6.824 | Lecture on Go patterns, by Russ Cox | https://pdos.csail.mit.edu/6.824/schedule.html | Lecture 5 in the schedule, with slides
? Why is a server without timeouts dangerous?
! A client can hold a connection open for as long as it likes. A few thousand such clients use everything up.
? What must happen in a handler after `http.Error`?
! `return`. The function carries on otherwise, and writes a second answer after the first.
---
The whole of Go's web world rests on one method: `ServeHTTP(w, r)`. A handler has it, the router has it, and middleware is a function that takes one and returns another. So everything fits together, whoever wrote it.

Middleware is like the layers of an onion. A request passes inward through logging, login and limits, reaches your code, and the response travels back out. The order is part of the design: logging belongs outside, to see refused requests too. Recovery from panics must stand outside of everything it's meant to catch.
