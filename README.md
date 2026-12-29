# One Track

A learning platform for Python, Go, system design and AI applications: 53 lessons and 35 projects, in one order.
It runs on your own computer. It needs Python 3.10+ and, for the Go lessons, Go 1.22+. Nothing else to install.
Some projects need more, such as Docker. They say so.

    ./start.sh

Then open http://localhost:8420. Ctrl+C in the terminal stops it.

## How to use it

1. Open **Study plan**, choose a path and your hours each week.
2. Do the lessons in order: read, run the examples, solve the exercise, answer the quiz.
3. Build the projects in your own editor. Tick off the steps, then use **Write it up** to explain what you built.
4. Start each session with **Review**.

Already know something? Go straight to "Your turn". If your code passes, move on.

## Good to know

- **Progress** is in `data/progress.json`. Copy that file to back it up. `--data FOLDER` uses another place.
- **Your code runs with your own user's rights**, as if you ran it in a terminal. It is stopped after 10 seconds
  (Go: 90 seconds, including compiling). The server only accepts requests from its own page on this computer.

## Online version

`python3 build.py` writes a version without a server to `dist/`. Vercel runs it on every push, as set in `vercel.json`.

- Python runs in the visitor's browser with [Pyodide](https://pyodide.org), downloaded from the jsDelivr CDN on first use.
- Go code can be read and copied there, but runs only in the local version.
- Progress stays in the visitor's browser. **Study plan** has buttons to download it and load it elsewhere.
- Never put `server.py` on the internet. It runs any code it is sent.

To try it here: `python3 build.py && python3 -m http.server 8431 --bind 127.0.0.1 --directory dist`

## Change or add content

| What | Where |
|---|---|
| Lessons | `content/1-python.md` to `4-ai.md` |
| Study guides: goals, books, lectures, questions | `content/study-1.md` to `study-4.md` |
| Playlists in the library | `content/playlists.md` |
| Drawings and interactive labs | `web/figures.js` |
| Projects, one file each | `content/projects/` |
| Library page | `content/resources.md` |
| Pages, shared code, styles | `web/app.js`, `web/core.js`, `web/style.css` |
| Online version | `build.py`, `web/online.js`, `web/pyworker.js` |

Then run `python3 check_course.py`. It checks that every solution passes, every starter fails, every example runs,
and that no lesson or project is missing a part.
