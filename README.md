# One Track

A learning platform for Python, Go, system design and AI applications: 39 lessons and 19 projects, in one order.
It runs on your own computer. It needs Python 3.10+ and, for the Go lessons, Go 1.22+. Nothing else to install.
Some projects need more, such as Docker. They say so.

    ./start.sh

Then open http://localhost:8420. Ctrl+C in the terminal stops it.

## How to use it

1. Open **Study plan**, choose a path and your hours each week.
2. Do the lessons in order: read, run the examples, solve the exercise, answer the quiz.
3. Build the projects in your own editor. Tick off the steps, then use **Publish it** for your resume, LinkedIn and Reddit.
4. Start each session with **Review**.

Already know something? Go straight to "Your turn". If your code passes, move on.

## Good to know

- **Progress** is in `data/progress.json`. Copy that file to back it up. `--data FOLDER` uses another place.
- **Your code runs with your own user's rights**, as if you ran it in a terminal. It is stopped after 10 seconds
  (Go: 90 seconds, including compiling). The server only accepts requests from its own page on this computer.

## Change or add content

| What | Where |
|---|---|
| Lessons | `content/1-python.md` to `4-ai.md` |
| Study guides: goals, books, lectures, questions | `content/study-1.md` to `study-4.md` |
| Projects, one file each | `content/projects/` |
| Library page | `content/resources.md` |
| Pages, shared code, styles | `web/app.js`, `web/core.js`, `web/style.css` |

Then run `python3 check_course.py`. It checks that every solution passes, every starter fails, every example runs,
and that no lesson or project is missing a part.
