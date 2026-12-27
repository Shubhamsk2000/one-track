@@ phase | go | Go | go
Go is a small language built for servers that do many things at once. You already know how to program, so this stage goes faster. Pay attention to what differs from Python: types are fixed, errors are ordinary values, and concurrency is part of the language.
@@ lesson | go-basics | Go basics for a Python programmer | 45
Go is **compiled**: a tool checks the whole program and turns it into one executable file before it runs. Many mistakes that Python finds while running, Go finds before.

```go run
package main

import "fmt"

func add(a int, b int) int {
	return a + b
}

func main() {
	name := "Asha"          // := creates a variable, and the type is worked out
	var count int           // no value given, so it is 0
	count = add(2, 3)
	fmt.Println(name, count)
	fmt.Printf("%s has %d items, %.2f each, type %T\n", name, count, 9.5, count)
}
```

What to notice:

- Every program has `package main` and starts at `func main()`
- Braces mark blocks, not indentation. Running `gofmt` formats your code the same way as everyone else's
- `:=` creates a variable, `=` changes one that exists
- An unused variable or import is a **compile error**

## Zero values

A variable without a value is never garbage. It gets the zero value of its type: `0`, `""`, `false`, or `nil` for pointers, slices and maps.

## Types don't mix

`int` and `float64` don't combine by themselves. You convert on purpose: `float64(count) * 1.5`. Dividing two ints gives an int, so `7 / 2` is `3`.

## if, for, switch

`for` is the only loop, in several forms.

```go run
package main

import "fmt"

func main() {
	for i := 0; i < 3; i++ {
		fmt.Print(i, " ")
	}
	n := 1
	for n < 100 {               // this is Go's "while"
		n *= 2
	}
	fmt.Println(n)

	switch {                    // the first true case wins, no break needed
	case n > 100:
		fmt.Println("big")
	default:
		fmt.Println("small")
	}
}
```

## Several return values

```go run
package main

import "fmt"

func divmod(a, b int) (int, int) {
	return a / b, a % b
}

func main() {
	q, r := divmod(17, 5)
	fmt.Println(q, r)
	_, onlyRest := divmod(9, 4)   // _ throws a value away
	fmt.Println(onlyRest)
}
```

You will see this constantly, because it is how Go reports errors.
@@ exercise
Write `Stats(numbers []int) (int, int, float64)`. It returns the smallest, the largest and the average. For an empty slice, it returns `0, 0, 0`.

Loop over a slice with `for _, n := range numbers`. The `_` is the position, which you don't need here. The first run in Go takes a few seconds while it compiles.
@@ starter
package main

import "fmt"

func Stats(numbers []int) (int, int, float64) {
	return 0, 0, 0
}

func main() {
	fmt.Println(Stats([]int{4, 9, 2}))
}
@@ tests
package main

import "testing"

func TestStats(t *testing.T) {
	lo, hi, avg := Stats([]int{4, 9, 2})
	expect(t, "smallest", lo, 2)
	expect(t, "largest", hi, 9)
	expect(t, "average", avg, 5.0)
	_, _, avg = Stats([]int{1, 2})
	expect(t, "the average keeps decimals", avg, 1.5)
	lo, hi, _ = Stats([]int{-5, -2})
	expect(t, "negative numbers", []int{lo, hi}, []int{-5, -2})
	lo, hi, avg = Stats(nil)
	expect(t, "empty input", []float64{float64(lo), float64(hi), avg}, []float64{0, 0, 0})
}
@@ solution
package main

import "fmt"

func Stats(numbers []int) (int, int, float64) {
	if len(numbers) == 0 {
		return 0, 0, 0
	}
	lo, hi, sum := numbers[0], numbers[0], 0
	for _, n := range numbers {
		if n < lo {
			lo = n
		}
		if n > hi {
			hi = n
		}
		sum += n
	}
	return lo, hi, float64(sum) / float64(len(numbers))
}

func main() {
	fmt.Println(Stats([]int{4, 9, 2}))
}
@@ hint
Start `lo` and `hi` at the **first number**, not at 0, or negative numbers go wrong. Convert both sides to `float64` before you divide.
@@ quiz
? What is `7 / 2` in Go?
- 3.5
+ 3
- A compile error
> Both are ints, so the result is an int.
? What is the value after `var s string`?
- nil
+ An empty string
- Undefined
> Every type has a zero value. For strings it is `""`.
? What is the difference between `:=` and `=`?
+ `:=` creates a variable, `=` assigns to an existing one
- `=` is only for constants
- There is none
> `:=` also works out the type from the value.
@@ lesson | go-slices | Slices and maps | 45
Slices are Go's lists and maps are its dicts. They look familiar, but slices have one behaviour that surprises everyone once.

```go run
package main

import "fmt"

func main() {
	langs := []string{"python", "go"}
	langs = append(langs, "sql")       // append RETURNS the new slice
	fmt.Println(langs, len(langs), langs[1:])

	stock := map[string]int{"tea": 5}
	stock["pen"] = 2
	fmt.Println(stock["cake"])         // missing key: the zero value, no error

	count, ok := stock["cake"]         // ok tells you if it was there
	fmt.Println(count, ok)
	delete(stock, "pen")

	for i, l := range langs {
		fmt.Println(i, l)
	}
}
```

Always write `x = append(x, ...)`. And remember the `value, ok` form: otherwise "missing" and "zero" look the same.

## What a slice really is

A slice is a small window onto an array: a pointer, a length and a capacity. Two slices can look at the same array.

```go run
package main

import "fmt"

func main() {
	a := []int{1, 2, 3, 4}
	b := a[:2]
	b[0] = 99
	fmt.Println(a)            // a changed too: same array underneath

	c := make([]int, len(a))  // a separate copy
	copy(c, a)
	c[0] = 1
	fmt.Println(a[0], c[0])
}
```

When `append` runs out of capacity, it moves everything to a bigger array. If you know the size, reserve it at the start: `make([]int, 0, 1000)`.

## Map facts

- The order when you loop over a map is **random** on purpose. If order matters, collect the keys and sort them
- Reading a `nil` map works, but writing to one crashes. Create it with `make(map[string]int)` or `{}`
- Maps are not safe to change from several goroutines at once. A later lesson covers this

```go run
package main

import (
	"fmt"
	"sort"
	"strings"
)

func main() {
	counts := map[string]int{}
	for _, w := range strings.Fields("b a b c a b") {
		counts[w]++                     // the zero value makes counting easy
	}
	keys := make([]string, 0, len(counts))
	for k := range counts {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		fmt.Println(k, counts[k])
	}
}
```
@@ exercise
Write `TopWords(text string, n int) []string`. It returns the `n` most frequent words in lower case, most frequent first. Words with the same count go in alphabetical order. If there are fewer than `n` different words, return them all.

`sort.Slice(items, func(i, j int) bool { ... })` sorts using your rule: return true if item `i` should come before item `j`.
@@ starter
package main

import "fmt"

func TopWords(text string, n int) []string {
	return nil
}

func main() {
	fmt.Println(TopWords("the cat and the dog and the bird", 2))
}
@@ tests
package main

import "testing"

func TestTop(t *testing.T) {
	expect(t, "most frequent first", TopWords("the cat and the dog and the bird", 2), []string{"the", "and"})
	expect(t, "ignores case", TopWords("Go go GO py", 1), []string{"go"})
	expect(t, "ties are alphabetical", TopWords("c b a", 3), []string{"a", "b", "c"})
	expect(t, "n larger than the number of words", len(TopWords("x y", 10)), 2)
	expect(t, "empty text", len(TopWords("", 3)), 0)
}
@@ solution
package main

import (
	"fmt"
	"sort"
	"strings"
)

func TopWords(text string, n int) []string {
	counts := map[string]int{}
	for _, w := range strings.Fields(strings.ToLower(text)) {
		counts[w]++
	}
	words := make([]string, 0, len(counts))
	for w := range counts {
		words = append(words, w)
	}
	sort.Slice(words, func(i, j int) bool {
		if counts[words[i]] != counts[words[j]] {
			return counts[words[i]] > counts[words[j]]
		}
		return words[i] < words[j]
	})
	if n > len(words) {
		n = len(words)
	}
	return words[:n]
}

func main() {
	fmt.Println(TopWords("the cat and the dog and the bird", 2))
}
@@ hint
Count with a map, collect the keys into a slice, sort that slice by count and then by name, and cut it with `words[:n]`. Slicing past the end crashes, so limit `n` first. You will need to import `sort` and `strings`.
@@ quiz
? What does reading a missing key from a map give?
- An error
+ The zero value of the value type
- nil, always
> Use `v, ok := m[k]` to tell "missing" from "zero".
? `b := a[:2]` then `b[0] = 9`. What happens to `a`?
+ `a[0]` becomes 9 as well
- Nothing
- The program crashes
> Both slices look at the same array.
? In which order does `range` visit a map?
- The order of insertion
- Sorted by key
+ An unspecified order that can change every time
> Sort the keys yourself when order matters.
@@ lesson | go-structs | Structs, methods and pointers | 45
Go has no classes. It has **structs** (data) and **methods** (functions attached to a type).

```go run
package main

import "fmt"

type Account struct {
	Owner   string
	balance int
}

func (a *Account) Deposit(amount int) {   // changes the account
	a.balance += amount
}

func (a Account) Summary() string {       // only reads
	return fmt.Sprintf("%s: %d", a.Owner, a.balance)
}

func main() {
	acc := Account{Owner: "Asha"}
	acc.Deposit(100)
	fmt.Println(acc.Summary())
}
```

A capital first letter means **exported**: visible to other packages. A small letter means private to the package. That's the whole access system.

## Pointers: copy or original?

Go passes **copies**. A function that receives a struct gets its own copy, and changes to it are lost. A **pointer** (`*Account`) holds the address of the original.

```go run
package main

import "fmt"

type Counter struct{ n int }

func byValue(c Counter)    { c.n++ }
func byPointer(c *Counter) { c.n++ }

func main() {
	c := Counter{}
	byValue(c)
	fmt.Println(c.n)     // still 0
	byPointer(&c)        // &c means "the address of c"
	fmt.Println(c.n)     // 1
}
```

Python passes references to objects, so changes there are always visible. In Go you choose.

Use a pointer when the method changes the struct, when the struct is large, or when it holds something that must not be copied, such as a lock. If one method needs a pointer, use pointers for all of that type's methods.

A pointer can be `nil`, and using a nil pointer's fields crashes. That is Go's version of "NoneType has no attribute".

## Constructors and embedding

There is no `__init__`. By convention you write a `New...` function. To reuse another type's fields and methods, put it inside without a field name:

```go run
package main

import "fmt"

type Base struct{ ID int }

func (b Base) Label() string { return fmt.Sprintf("#%d", b.ID) }

type User struct {
	Base            // embedded: User gets ID and Label
	Name string
}

func NewUser(id int, name string) *User {
	return &User{Base: Base{ID: id}, Name: name}
}

func main() {
	u := NewUser(7, "Ravi")
	fmt.Println(u.Label(), u.Name)
}
```

That is composition again: `User` *has* a `Base`. It isn't a kind of `Base`.
@@ exercise
Build a `Stack` of ints (last in, first out):

- `NewStack() *Stack`
- `Push(v int)`
- `Pop() (int, bool)`: removes and returns the last value, or `0, false` if the stack is empty
- `Len() int`

Which methods must have a pointer receiver?
@@ starter
package main

import "fmt"

type Stack struct {
	items []int
}

func NewStack() *Stack { return &Stack{} }

func (s Stack) Push(v int) {}

func (s Stack) Pop() (int, bool) { return 0, false }

func (s Stack) Len() int { return len(s.items) }

func main() {
	s := NewStack()
	s.Push(1)
	s.Push(2)
	fmt.Println(s.Pop())
}
@@ tests
package main

import "testing"

func TestStack(t *testing.T) {
	s := NewStack()
	_, ok := s.Pop()
	expect(t, "pop on an empty stack gives false", ok, false)
	s.Push(1)
	s.Push(2)
	expect(t, "length after two pushes", s.Len(), 2)
	v, ok := s.Pop()
	expect(t, "last in, first out", []any{v, ok}, []any{2, true})
	v, _ = s.Pop()
	expect(t, "then the first one", v, 1)
	expect(t, "empty again", s.Len(), 0)
}
@@ solution
package main

import "fmt"

type Stack struct {
	items []int
}

func NewStack() *Stack { return &Stack{} }

func (s *Stack) Push(v int) { s.items = append(s.items, v) }

func (s *Stack) Pop() (int, bool) {
	if len(s.items) == 0 {
		return 0, false
	}
	last := len(s.items) - 1
	v := s.items[last]
	s.items = s.items[:last]
	return v, true
}

func (s *Stack) Len() int { return len(s.items) }

func main() {
	s := NewStack()
	s.Push(1)
	s.Push(2)
	fmt.Println(s.Pop())
}
@@ hint
`func (s Stack) Push` works on a copy, so the change is lost. Change the receivers to `*Stack`. Remove the last item with `s.items = s.items[:len(s.items)-1]`.
@@ quiz
? A method with receiver `(c Counter)` does `c.n++`. What does the caller see?
+ No change
- n increased by one
- A compile error
> The method worked on a copy. Use `*Counter`.
? What makes a struct field visible in other packages?
- The word `public`
+ A capital first letter
- Being listed first
> Capital means exported, small means private to the package.
? What does `&x` give you?
- A copy of x
+ The address of x, a pointer
- The value stored at x
> `&` takes an address, and `*p` follows one.
@@ lesson | go-interfaces | Interfaces | 40
An **interface** lists methods. Any type that has those methods satisfies it, automatically. There is no `implements` keyword.

```go run
package main

import "fmt"

type Notifier interface {
	Notify(to, text string) error
}

type Email struct{}

func (Email) Notify(to, text string) error {
	fmt.Println("email to", to, "->", text)
	return nil
}

type SMS struct{ From string }

func (s SMS) Notify(to, text string) error {
	fmt.Println("sms from", s.From, "to", to)
	return nil
}

func Welcome(n Notifier, user string) error {   // needs only the behaviour
	return n.Notify(user, "Welcome!")
}

func main() {
	Welcome(Email{}, "asha")
	Welcome(SMS{From: "555"}, "ravi")
}
```

`Welcome` doesn't know or care how a message is sent. In tests you hand it a fake. It is the same dependency injection as in Python, but checked by the compiler.

## Keep them small

The most used interfaces in Go have one method:

- `io.Reader`: `Read(p []byte) (n int, err error)`: files, network connections, strings
- `io.Writer`: `Write(p []byte) (n int, err error)`
- `error`: `Error() string`
- `fmt.Stringer`: `String() string`

Because so many things are an `io.Reader`, one function can process a file, a web response, or a string in a test:

```go run
package main

import (
	"bufio"
	"fmt"
	"io"
	"strings"
)

func CountLines(r io.Reader) int {
	n := 0
	s := bufio.NewScanner(r)
	for s.Scan() {
		n++
	}
	return n
}

func main() {
	fmt.Println(CountLines(strings.NewReader("a\nb\nc")))
}
```

> A Go proverb: accept interfaces, return structs. Define the interface where it is **used**, with only the methods you need there.

## any, and finding the real type

`any` accepts every value, but you can do little with it until you find out what's inside:

```go run
package main

import "fmt"

func describe(v any) string {
	switch x := v.(type) {
	case int:
		return fmt.Sprint("int, doubled: ", x*2)
	case string:
		return "string of length " + fmt.Sprint(len(x))
	default:
		return fmt.Sprintf("something else: %T", x)
	}
}

func main() {
	fmt.Println(describe(4), describe("hey"), describe(1.5))
}
```

When you want one function for many types and still want type safety, Go has **generics**: `func Max[T int | float64](a, b T) T`. Use them for containers and helpers, not everywhere.
@@ exercise
Write a small storage layer:

- `MemoryStore` with `NewMemoryStore()`, which satisfies the `Store` interface using a map. `Get` returns `"", false` for a missing key.
- `CountingStore`, which **wraps any `Store`**, passes calls through, and counts the calls to `Get` in its field `Gets`.

Wrapping one interface in another like this is how you add caching, logging or metrics without changing the original.
@@ starter
package main

import "fmt"

type Store interface {
	Get(key string) (string, bool)
	Set(key, value string)
}

type MemoryStore struct {
}

func NewMemoryStore() *MemoryStore { return &MemoryStore{} }

func (m *MemoryStore) Get(key string) (string, bool) { return "", false }
func (m *MemoryStore) Set(key, value string)         {}

type CountingStore struct {
	Inner Store
	Gets  int
}

func (c *CountingStore) Get(key string) (string, bool) { return "", false }
func (c *CountingStore) Set(key, value string)         {}

func main() {
	var s Store = &CountingStore{Inner: NewMemoryStore()}
	s.Set("a", "1")
	fmt.Println(s.Get("a"))
}
@@ tests
package main

import "testing"

type fake struct{ sets int }

func (f *fake) Get(k string) (string, bool) { return "fake-" + k, true }
func (f *fake) Set(k, v string)              { f.sets++ }

func TestStore(t *testing.T) {
	var s Store = NewMemoryStore()
	_, ok := s.Get("x")
	expect(t, "a missing key gives false", ok, false)
	s.Set("a", "1")
	v, ok := s.Get("a")
	expect(t, "set, then get", []any{v, ok}, []any{"1", true})
	f := &fake{}
	c := &CountingStore{Inner: f}
	v, _ = c.Get("z")
	c.Get("y")
	c.Set("k", "v")
	expect(t, "passes Get to the inner store", v, "fake-z")
	expect(t, "passes Set to the inner store", f.sets, 1)
	expect(t, "counts the Gets", c.Gets, 2)
}
@@ solution
package main

import "fmt"

type Store interface {
	Get(key string) (string, bool)
	Set(key, value string)
}

type MemoryStore struct {
	data map[string]string
}

func NewMemoryStore() *MemoryStore {
	return &MemoryStore{data: map[string]string{}}
}

func (m *MemoryStore) Get(key string) (string, bool) {
	v, ok := m.data[key]
	return v, ok
}

func (m *MemoryStore) Set(key, value string) { m.data[key] = value }

type CountingStore struct {
	Inner Store
	Gets  int
}

func (c *CountingStore) Get(key string) (string, bool) {
	c.Gets++
	return c.Inner.Get(key)
}

func (c *CountingStore) Set(key, value string) { c.Inner.Set(key, value) }

func main() {
	var s Store = &CountingStore{Inner: NewMemoryStore()}
	s.Set("a", "1")
	fmt.Println(s.Get("a"))
}
@@ hint
Give `MemoryStore` a `map[string]string` field and create the map in `NewMemoryStore`: writing to a nil map crashes. `CountingStore` never touches a map. It only calls `c.Inner`.
@@ quiz
? How does a type satisfy an interface in Go?
- By declaring `implements`
+ By having the listed methods
- By embedding the interface
> It's automatic, so even types you didn't write can satisfy your interface.
? Why accept `io.Reader` instead of a file name?
+ The function then works with files, network data and strings in tests
- It is always faster
- Files can't be opened in functions
> Depending on behaviour rather than one source makes code reusable and testable.
? Where should you usually define an interface?
- Next to the type that implements it
+ Where it is used, with only the methods needed
- In a package named interfaces
> The user of the behaviour knows what it needs. Small interfaces are easier to satisfy.
@@ lesson | go-errors | Errors as values | 35
Go has no exceptions for ordinary failures. A function that can fail returns an `error` as its last value, and you deal with it right there.

```go run
package main

import (
	"fmt"
	"strconv"
)

func parsePort(s string) (int, error) {
	n, err := strconv.Atoi(s)
	if err != nil {
		return 0, fmt.Errorf("port %q: %w", s, err)
	}
	if n < 1 || n > 65535 {
		return 0, fmt.Errorf("port %d is out of range", n)
	}
	return n, nil
}

func main() {
	for _, s := range []string{"8080", "abc", "99999"} {
		port, err := parsePort(s)
		if err != nil {
			fmt.Println("error:", err)
			continue
		}
		fmt.Println("ok:", port)
	}
}
```

`if err != nil` appears a lot. The benefit is that every place where something can fail is visible when you read the code.

## Add context while passing it up

`fmt.Errorf("loading config: %w", err)` wraps the error. After a few levels you get a readable trail: `starting server: loading config: open app.json: no such file`. Say what you were doing, and don't write "error" or "failed to" at every level.

## Ask what kind of error it is

```go run
package main

import (
	"errors"
	"fmt"
)

var ErrNotFound = errors.New("not found")

type LimitError struct{ Limit int }

func (e *LimitError) Error() string { return fmt.Sprintf("over the limit of %d", e.Limit) }

func find(id int) error {
	if id == 0 {
		return fmt.Errorf("user %d: %w", id, ErrNotFound)
	}
	return fmt.Errorf("user %d: %w", id, &LimitError{Limit: 5})
}

func main() {
	fmt.Println(errors.Is(find(0), ErrNotFound))   // is it this error, however deeply wrapped?
	var le *LimitError
	if errors.As(find(1), &le) {                   // is it this type? then give it to me
		fmt.Println("limit was", le.Limit)
	}
}
```

Never compare the text of errors. Text changes.

## defer, panic, recover

`defer` schedules a call for when the function ends, however it ends. Put it right after opening something: `f, err := os.Open(name)`, check `err`, then `defer f.Close()`.

`panic` stops the program. It is for bugs, such as an index out of range, not for expected problems like a missing file.
@@ exercise
Write a transfer between accounts:

- `Transfer(accounts map[string]int, from, to string, amount int) error`
- If either account doesn't exist, return an error that wraps `ErrNoAccount` and includes the account's name
- If the amount is not positive, return any error
- If there is not enough money, return a `*FundsError` with `Need` and `Have` filled in
- **On any error, no balance may change**
@@ starter
package main

import (
	"errors"
	"fmt"
)

var ErrNoAccount = errors.New("no such account")

type FundsError struct{ Need, Have int }

func (e *FundsError) Error() string {
	return fmt.Sprintf("need %d but have %d", e.Need, e.Have)
}

func Transfer(accounts map[string]int, from, to string, amount int) error {
	return nil
}

func main() {
	acc := map[string]int{"asha": 100, "ravi": 0}
	fmt.Println(Transfer(acc, "asha", "ravi", 30), acc)
}
@@ tests
package main

import (
	"errors"
	"strings"
	"testing"
)

func TestTransfer(t *testing.T) {
	acc := map[string]int{"a": 100, "b": 5}
	err := Transfer(acc, "a", "b", 30)
	expect(t, "a good transfer has no error", err == nil, true)
	expect(t, "balances moved", acc, map[string]int{"a": 70, "b": 35})
	err = Transfer(acc, "a", "zed", 10)
	expect(t, "wraps ErrNoAccount", errors.Is(err, ErrNoAccount), true)
	expect(t, "names the account", err != nil && strings.Contains(err.Error(), "zed"), true)
	expect(t, "a missing sender too", errors.Is(Transfer(acc, "nobody", "a", 1), ErrNoAccount), true)
	var fe *FundsError
	ok := errors.As(Transfer(acc, "b", "a", 500), &fe)
	expect(t, "is a FundsError", ok, true)
	if ok {
		expect(t, "with the details", *fe, FundsError{Need: 500, Have: 35})
	}
	expect(t, "negative amounts are refused", Transfer(acc, "a", "b", -5) != nil, true)
	expect(t, "failures changed nothing", acc, map[string]int{"a": 70, "b": 35})
}
@@ solution
package main

import (
	"errors"
	"fmt"
)

var ErrNoAccount = errors.New("no such account")

type FundsError struct{ Need, Have int }

func (e *FundsError) Error() string {
	return fmt.Sprintf("need %d but have %d", e.Need, e.Have)
}

func Transfer(accounts map[string]int, from, to string, amount int) error {
	if amount <= 0 {
		return fmt.Errorf("amount must be positive, got %d", amount)
	}
	for _, name := range []string{from, to} {
		if _, ok := accounts[name]; !ok {
			return fmt.Errorf("account %q: %w", name, ErrNoAccount)
		}
	}
	if accounts[from] < amount {
		return &FundsError{Need: amount, Have: accounts[from]}
	}
	accounts[from] -= amount
	accounts[to] += amount
	return nil
}

func main() {
	acc := map[string]int{"asha": 100, "ravi": 0}
	fmt.Println(Transfer(acc, "asha", "ravi", 30), acc)
}
@@ hint
Do **all** the checks first, and change balances only at the end. Use `_, ok := accounts[name]` to see whether an account exists, and `%w` in `fmt.Errorf` to wrap.
@@ quiz
? What does `%w` in `fmt.Errorf` do?
- Prints a warning
+ Wraps the error, so `errors.Is` and `errors.As` can still find it
- Writes to a log
> `%v` would keep only the text.
? When is `panic` right?
- When a file is missing
- When a user types bad input
+ When the program has a bug and can't sensibly go on
> Expected failures should be returned as errors.
? When does a deferred call run?
- At once
+ When the surrounding function ends
- When the program exits
> It runs on every way out of the function, early returns included.
@@ lesson | go-goroutines | Goroutines and channels | 55
This is why many people choose Go for servers. A **goroutine** is a function running alongside others. It starts with a few kilobytes of memory, so having 100,000 of them is normal.

```go run
package main

import (
	"fmt"
	"sync"
	"time"
)

func main() {
	start := time.Now()
	var wg sync.WaitGroup
	for i := 1; i <= 3; i++ {
		wg.Add(1)
		go func() {                       // go starts it and moves on
			defer wg.Done()
			time.Sleep(100 * time.Millisecond)
			fmt.Println("worker", i)
		}()
	}
	wg.Wait()                             // wait for all three
	fmt.Println(time.Since(start).Round(10 * time.Millisecond))
}
```

The order of the output changes between runs. When `main` returns, the program ends, even if goroutines are still working. That's why we wait.

(Since Go 1.25 there is also a shorter form, `wg.Go(func() { ... })`, which does the Add and Done for you.)

## Channels: passing values between goroutines

```go run
package main

import "fmt"

func main() {
	results := make(chan int)
	go func() {
		for i := 1; i <= 3; i++ {
			results <- i * i        // send: waits until someone receives
		}
		close(results)              // no more values
	}()
	for r := range results {        // receives until the channel is closed
		fmt.Println(r)
	}
}
```

An unbuffered channel makes sender and receiver meet. `make(chan int, 10)` has a buffer, so a sender waits only when it's full.

Rules worth memorising:

- The **sender** closes the channel, never the receiver. Sending on a closed channel panics
- Receiving from a closed, empty channel gives the zero value at once
- If every goroutine is waiting, Go stops with `all goroutines are asleep - deadlock!`
- A goroutine waiting forever is a **leak**. Always know how each one you start will end

## select: wait for whichever comes first

```go run
package main

import (
	"fmt"
	"time"
)

func main() {
	answer := make(chan string, 1)
	go func() {
		time.Sleep(300 * time.Millisecond)
		answer <- "done"
	}()
	select {
	case a := <-answer:
		fmt.Println(a)
	case <-time.After(100 * time.Millisecond):
		fmt.Println("gave up waiting")
	}
}
```

The buffer of 1 matters. Without it the slow goroutine would wait forever to send an answer nobody wants.
@@ exercise
Write `ParallelMap(items []int, workers int, f func(int) int) []int`: a **worker pool**. It applies `f` to every item using exactly `workers` goroutines, and returns the results in the original order.

This pattern gives you speed *and* a limit, so you don't overload a database or an API.
@@ starter
package main

import (
	"fmt"
)

func ParallelMap(items []int, workers int, f func(int) int) []int {
	results := make([]int, len(items))
	return results
}

func main() {
	fmt.Println(ParallelMap([]int{1, 2, 3, 4}, 2, func(n int) int { return n * n }))
}
@@ tests
package main

import (
	"sync/atomic"
	"testing"
	"time"
)

func TestPool(t *testing.T) {
	sq := func(n int) int { return n * n }
	expect(t, "results in order", ParallelMap([]int{1, 2, 3, 4}, 2, sq), []int{1, 4, 9, 16})
	expect(t, "empty input", len(ParallelMap(nil, 3, sq)), 0)
	var now, peak int64
	slow := func(n int) int {
		c := atomic.AddInt64(&now, 1)
		for {
			p := atomic.LoadInt64(&peak)
			if c <= p || atomic.CompareAndSwapInt64(&peak, p, c) {
				break
			}
		}
		time.Sleep(20 * time.Millisecond)
		atomic.AddInt64(&now, -1)
		return n
	}
	start := time.Now()
	ParallelMap(make([]int, 20), 5, slow)
	expect(t, "uses all 5 workers, never more", atomic.LoadInt64(&peak), int64(5))
	expect(t, "faster than one by one", time.Since(start) < 300*time.Millisecond, true)
}
@@ solution
package main

import (
	"fmt"
	"sync"
)

func ParallelMap(items []int, workers int, f func(int) int) []int {
	results := make([]int, len(items))
	jobs := make(chan int) // positions to work on
	var wg sync.WaitGroup
	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := range jobs {
				results[i] = f(items[i])
			}
		}()
	}
	for i := range items {
		jobs <- i
	}
	close(jobs)
	wg.Wait()
	return results
}

func main() {
	fmt.Println(ParallelMap([]int{1, 2, 3, 4}, 2, func(n int) int { return n * n }))
}
@@ hint
Send **positions**, not values, through a `jobs` channel. Start the workers first; each loops with `for i := range jobs` and writes to `results[i]`. No two workers write to the same position, so no lock is needed. After sending everything, `close(jobs)` and then wait.
@@ quiz
? Who should close a channel?
+ The sender, when there is nothing more to send
- The receiver
- Always main
> Sending on a closed channel panics, so only the sender knows when it is safe.
? `main` starts a goroutine and returns at once. What happens to the goroutine?
- It finishes in the background
+ It is cut off when the program ends
- Go waits for it
> Wait with a WaitGroup or a channel.
? What is the point of a worker pool compared with one goroutine per item?
- Goroutines are too expensive to create
+ It limits how much runs at once, protecting what you call
- It keeps the output sorted
> Goroutines are cheap. The database or API behind them is not.
@@ lesson | go-sync | Shared state, races and context | 50
## The race

If two goroutines change the same variable, updates get lost. `count++` is really three steps: read, add, write. Two goroutines can read the same old value.

```go run
package main

import (
	"fmt"
	"sync"
)

type Counter struct {
	mu sync.Mutex
	n  map[string]int
}

func (c *Counter) Inc(key string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.n[key]++
}

func main() {
	c := Counter{n: map[string]int{}}
	var wg sync.WaitGroup
	for i := 0; i < 1000; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); c.Inc("hits") }()
	}
	wg.Wait()
	fmt.Println(c.n["hits"])
}
```

A **mutex** lets one goroutine in at a time. Without it, this program would crash or lose counts. Go can find races for you: run your tests with `go test -race`. Make it a habit.

- Keep the locked part short. Never hold a lock during a network call
- `sync.RWMutex` allows many readers or one writer
- For a single number, `atomic.Int64` is simpler

> Channel or mutex? Use a channel to hand over work or ownership. Use a mutex to protect data that several goroutines share.

## Context: stop when nobody is waiting

A user closes the page. Should the server keep running their expensive query? `context.Context` carries a deadline and a cancel signal through all your calls.

```go run
package main

import (
	"context"
	"fmt"
	"time"
)

func query(ctx context.Context) (string, error) {
	select {
	case <-time.After(500 * time.Millisecond):   // the slow work
		return "rows", nil
	case <-ctx.Done():                           // cancelled or too late
		return "", ctx.Err()
	}
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 100*time.Millisecond)
	defer cancel()
	fmt.Println(query(ctx))
}
```

Conventions: the context is the **first parameter**, it is called `ctx`, and you pass it on to everything that can block. Always call `cancel`, usually with `defer`.
@@ exercise
Build a cache that is safe for many goroutines and whose entries expire:

- `NewCache(ttl time.Duration, now func() time.Time) *Cache`
- `Set(key, value string)`
- `Get(key string) (string, bool)`: gives `false` if the key is missing or if `ttl` or more has passed since it was set
- `Len() int`: how many entries are stored. An expired entry must be **removed** when `Get` finds it

`now` is a clock passed in from outside, so the tests don't have to wait. `t1.Sub(t0)` gives the duration between two times.
@@ starter
package main

import (
	"fmt"
	"time"
)

type Cache struct {
	ttl time.Duration
	now func() time.Time
}

func NewCache(ttl time.Duration, now func() time.Time) *Cache {
	return &Cache{ttl: ttl, now: now}
}

func (c *Cache) Set(key, value string) {}

func (c *Cache) Get(key string) (string, bool) { return "", false }

func (c *Cache) Len() int { return 0 }

func main() {
	c := NewCache(time.Minute, time.Now)
	c.Set("a", "1")
	fmt.Println(c.Get("a"))
}
@@ tests
package main

import (
	"fmt"
	"sync"
	"testing"
	"time"
)

func TestCache(t *testing.T) {
	clock := time.Unix(1000, 0)
	c := NewCache(10*time.Second, func() time.Time { return clock })
	c.Set("a", "1")
	v, ok := c.Get("a")
	expect(t, "set, then get", []any{v, ok}, []any{"1", true})
	_, ok = c.Get("zzz")
	expect(t, "a missing key", ok, false)
	clock = clock.Add(9 * time.Second)
	_, ok = c.Get("a")
	expect(t, "still there after 9 seconds", ok, true)
	expect(t, "one entry stored", c.Len(), 1)
	clock = clock.Add(1 * time.Second)
	_, ok = c.Get("a")
	expect(t, "gone after 10 seconds", ok, false)
	expect(t, "the expired entry is removed", c.Len(), 0)
	c = NewCache(time.Hour, time.Now)
	var wg sync.WaitGroup
	for i := 0; i < 200; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := 0; j < 50; j++ {
				c.Set(fmt.Sprint(i, "-", j), "x")
				c.Get("0-0")
				c.Len()
			}
		}()
	}
	wg.Wait()
	expect(t, "200 goroutines at once", c.Len(), 10000)
}
@@ solution
package main

import (
	"fmt"
	"sync"
	"time"
)

type entry struct {
	value string
	at    time.Time
}

type Cache struct {
	mu   sync.Mutex
	data map[string]entry
	ttl  time.Duration
	now  func() time.Time
}

func NewCache(ttl time.Duration, now func() time.Time) *Cache {
	return &Cache{data: map[string]entry{}, ttl: ttl, now: now}
}

func (c *Cache) Set(key, value string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.data[key] = entry{value, c.now()}
}

func (c *Cache) Get(key string) (string, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	e, ok := c.data[key]
	if !ok {
		return "", false
	}
	if c.now().Sub(e.at) >= c.ttl {
		delete(c.data, key)
		return "", false
	}
	return e.value, true
}

func (c *Cache) Len() int {
	c.mu.Lock()
	defer c.mu.Unlock()
	return len(c.data)
}

func main() {
	c := NewCache(time.Minute, time.Now)
	c.Set("a", "1")
	fmt.Println(c.Get("a"))
}
@@ hint
Store a small struct with the value and the time it was set. Lock in **all three** methods, `Len` included. Don't call one locking method from another: a Go mutex can't be locked twice by the same goroutine, and the program would hang.
@@ quiz
? Why can `count++` in two goroutines lose an update?
+ It is read, add, write, and both can read the same old value
- Go skips slow goroutines
- Ints are too small
> Protect it with a mutex or an atomic.
? What does `ctx.Done()` tell you?
- The work succeeded
+ The caller cancelled or the deadline passed, so stop
- The program is exiting
> `ctx.Err()` says which of the two it was.
? What must you avoid while holding a lock?
+ Slow work such as a network call
- Reading a map
- Returning a value
> Everyone else who needs the lock waits for you.
@@ lesson | go-http | Web services in Go | 55
Go's standard library contains a web server good enough for production. No framework needed.

```go
package main

import (
	"encoding/json"
	"log"
	"net/http"
)

type Health struct {
	Status string `json:"status"`
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(Health{Status: "ok"})
	})
	log.Fatal(http.ListenAndServe("localhost:8080", mux))
}
```

A **handler** gets the request `r` and writes the answer to `w`. The server runs each request in its own goroutine, so anything shared between handlers needs a lock.

`json:"status"` is a **tag**: it sets the name in JSON. Only exported (capital) fields are included.

## The order matters

Set headers first, then the status with `w.WriteHeader(201)`, then the body. Writing the body first sends status 200, and it's too late to change it. After `http.Error(w, "bad input", 400)` you must `return` yourself, or the handler continues.

## Paths and bodies

Since Go 1.22, patterns can hold a method and named parts: `"GET /users/{id}"`, read with `r.PathValue("id")`.

```go
var in struct{ URL string `json:"url"` }
r.Body = http.MaxBytesReader(w, r.Body, 1<<20)          // at most 1 MB
if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
	http.Error(w, "invalid JSON", http.StatusBadRequest)
	return
}
```

## Middleware

A wrapper around a handler, like a Python decorator. Use it for logging, authentication and limits:

```go
func logged(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Println(r.Method, r.URL.Path, time.Since(start))
	})
}
```

## Test without a network

`httptest` calls a handler directly. This runs here:

```go run
package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
)

func hello(w http.ResponseWriter, r *http.Request) {
	fmt.Fprintf(w, "hello %s", r.PathValue("name"))
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /hi/{name}", hello)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest("GET", "/hi/asha", nil))
	fmt.Println(rec.Code, rec.Body.String())
}
```

> In production, don't use bare `ListenAndServe`. Create an `http.Server` with `ReadHeaderTimeout` and the other timeouts set, or slow clients can hold connections open forever.
@@ exercise
Write `NewServer() http.Handler`: a small notes API kept in memory.

- `POST /notes` with `{"text": "buy tea"}` answers **201** and `{"id": 1, "text": "buy tea"}`. IDs count up from 1
- Invalid JSON or an empty text answers **400**
- `GET /notes/{id}` answers **200** with the note, or **404** if there is none

Requests arrive in parallel, so protect the map.
@@ starter
package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
)

type Note struct {
	ID   int    `json:"id"`
	Text string `json:"text"`
}

func NewServer() http.Handler {
	mux := http.NewServeMux()
	return mux
}

func main() {
	rec := httptest.NewRecorder()
	NewServer().ServeHTTP(rec, httptest.NewRequest("POST", "/notes", strings.NewReader(`{"text":"buy tea"}`)))
	fmt.Println(rec.Code, rec.Body.String())
}
@@ tests
package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

func call(h http.Handler, method, path, body string) (int, Note) {
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(method, path, strings.NewReader(body)))
	var n Note
	json.Unmarshal(rec.Body.Bytes(), &n)
	return rec.Code, n
}

func TestNotes(t *testing.T) {
	s := NewServer()
	code, n := call(s, "POST", "/notes", `{"text":"buy tea"}`)
	expect(t, "create answers 201", code, 201)
	expect(t, "create returns the note", n, Note{1, "buy tea"})
	_, n = call(s, "POST", "/notes", `{"text":"second"}`)
	expect(t, "IDs count up", n.ID, 2)
	code, n = call(s, "GET", "/notes/1", "")
	expect(t, "read it back", []any{code, n}, []any{200, Note{1, "buy tea"}})
	code, _ = call(s, "GET", "/notes/99", "")
	expect(t, "unknown note gives 404", code, 404)
	code, _ = call(s, "POST", "/notes", `{oops`)
	expect(t, "bad JSON gives 400", code, 400)
	code, _ = call(s, "POST", "/notes", `{"text":""}`)
	expect(t, "empty text gives 400", code, 400)
	var wg sync.WaitGroup
	for i := 0; i < 100; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); call(s, "POST", "/notes", `{"text":"x"}`) }()
	}
	wg.Wait()
	_, n = call(s, "POST", "/notes", `{"text":"last"}`)
	expect(t, "100 parallel requests, no lost IDs", n.ID, 103)
}
@@ solution
package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
)

type Note struct {
	ID   int    `json:"id"`
	Text string `json:"text"`
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func NewServer() http.Handler {
	var mu sync.Mutex
	notes := map[int]Note{}
	lastID := 0

	mux := http.NewServeMux()
	mux.HandleFunc("POST /notes", func(w http.ResponseWriter, r *http.Request) {
		var in Note
		err := json.NewDecoder(r.Body).Decode(&in)
		if err != nil || in.Text == "" {
			http.Error(w, "need JSON with a text", http.StatusBadRequest)
			return
		}
		mu.Lock()
		lastID++
		note := Note{ID: lastID, Text: in.Text}
		notes[lastID] = note
		mu.Unlock()
		writeJSON(w, http.StatusCreated, note)
	})
	mux.HandleFunc("GET /notes/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.Atoi(r.PathValue("id"))
		mu.Lock()
		note, ok := notes[id]
		mu.Unlock()
		if err != nil || !ok {
			http.Error(w, "no such note", http.StatusNotFound)
			return
		}
		writeJSON(w, http.StatusOK, note)
	})
	return mux
}

func main() {
	rec := httptest.NewRecorder()
	NewServer().ServeHTTP(rec, httptest.NewRequest("POST", "/notes", strings.NewReader(`{"text":"buy tea"}`)))
	fmt.Println(rec.Code, rec.Body.String())
}
@@ hint
Declare the map, a counter and a `sync.Mutex` inside `NewServer`; the handler functions can use them. Set the header, then `w.WriteHeader(201)`, then encode the body. Convert the path value with `strconv.Atoi`.
@@ quiz
? Why must data shared by handlers be protected?
+ Each request runs in its own goroutine
- Handlers can't read maps
- HTTP requires it
> Two requests can touch the same map at the same moment.
? You write the body, then call `w.WriteHeader(404)`. What status does the client get?
- 404
+ 200
- 500
> The first write already sent 200. Set the status before the body.
? What does Go use for things like logging every request?
- A plugin
+ Middleware: a handler that wraps another handler
- Global variables
> Same idea as a Python decorator.
