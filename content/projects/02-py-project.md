@@ project | py-project | Expense tracker | 480 | mini | python | py-async
@@ summary
A command-line app you'll really use, with storage, reports and tests.
@@ stack
Python, argparse, JSON, pytest
@@ skills
Structure, testing, clear error messages, git
@@ body
Build a command-line app that you would really use. This is where scattered knowledge becomes skill, so expect to get stuck, and give yourself time. Work in your own editor and terminal.

```bash
python3 -m expenses add 120 food "lunch with team"
```

```bash
python3 -m expenses report --month 2026-01
```

## What it must do

- `add` an amount, category and note, dated today unless `--date` is given
- `list` expenses, with an optional `--category`
- `report` totals by category for a month
- Keep everything in a file, and survive a missing or empty file
- Refuse bad input with one helpful line, not a traceback

## Things to look up yourself

`argparse` (commands and options), `datetime.date` and `csv`. Reading documentation is part of the job: open the [Python documentation](https://docs.python.org/3/library/argparse.html), find the smallest example, run it, then adapt it.
@@ milestones
## Foundations
- [ ] Create the folder, virtual environment, git repository and `.gitignore`
- [ ] Write an `Expense` dataclass, with a check that the amount is positive
- [ ] Write `storage.py`: save and load a list of expenses as JSON. Test it with a temporary file
> Done when: your storage test passes with a temporary file, and with a missing one.

## Reports and commands
- [ ] Write `report.py`: pure functions for totals by category and by month, with tests for empty data
- [ ] Write `cli.py` with `argparse`, and `__main__.py` so that `python3 -m expenses` works
- [ ] Handle bad amounts, bad dates and a damaged file with clear messages
> Done when: every bad input gives one helpful line.

## Make it yours
- [ ] Add one feature of your own: a monthly budget warning, or export to CSV
- [ ] Write a README that lets a stranger run it in two minutes, then commit
- [ ] Use it for a week, and write down what annoys you
> Done when: you've used it for a week.
@@ stretch
- Read a CSV export from your bank
- Recurring expenses, such as rent
- A chart of the month, drawn with text
@@ judge
- Can you test the report without touching a file?
- Could you swap JSON for a database by changing only `storage.py`?
- Does every function fit on a screen and have a name that explains it?

If one answer is no, refactor. That second pass teaches the most.
@@ resume
Built a tested Python CLI for expense tracking with a clean split between storage, reporting and interface; [N] tests, used daily for [weeks] weeks.
@@ linkedin
I finished my first complete Python app: an expense tracker for the command line.

The code was half of it. Tests, clear error messages and a README that works for a stranger were the other half.

{result}

Code: {repo}
@@ reddit
r/learnpython
My first complete project: a command-line expense tracker, feedback welcome

Storage, reports and the command line are separate modules, so that I can test reports without files.

After using it for a week: {result}

I'd like feedback on the structure and the tests.

{repo}
