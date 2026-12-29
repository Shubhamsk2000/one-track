@@ project | wrapped | Your coding year, wrapped | 300 | mini | python | py-iterators
@@ summary
Read your Git history and turn it into a colourful card: your busiest hour, longest streak, favourite words and night-owl score.
@@ stack
Python, git, SVG
@@ skills
Generators, dates, counting, making pictures without a library
@@ body
Music apps show you your year every December. Your Git history knows as much about you: when you work, what you fix, and how often you write "fix" three times in a row.

```diagram
= One command gives you everything. The rest is counting and drawing.
g: db | Git history | 0,0
p: worker | Read / one commit at a time | 1.2,0
c: search | Count / hours, streaks, words | 2.4,0
s: file | Card / as SVG | 3.6,0
g -> p
p -> c
c -> s
```

## Get the data

Ask Git for exactly what you need, separated by a character that doesn't appear in texts:

```python
import subprocess

def commits(repo):
    out = subprocess.run(
        ["git", "-C", repo, "log", "--no-merges", "--format=%H%x1f%an%x1f%aI%x1f%s"],
        capture_output=True, text=True, check=True).stdout
    for line in out.splitlines():
        yield line.split("\x1f")
```

An SVG is only text, so an f-string can draw. `<rect x="10" y="20" width="8" height="40" rx="2"/>` is a bar.
@@ milestones
## The numbers
- [ ] Read all commits of one repository with a generator, and keep only your own
- [ ] Find the busiest hour, the busiest weekday and the longest streak of days
- [ ] Count the words in your messages, without "the", "a" and similar ones
- [ ] Test the streak with made-up dates, including a gap of one day and two commits on one day
> Done when: the numbers match what you count by hand in a small repository.

## The card
- [ ] Draw a card of 1080 by 1350 as SVG, with your three best facts in very large type
- [ ] Add a chart of the 24 hours
- [ ] Choose two colours and one font, and keep to them
- [ ] Give a title for the type of coder: early bird, night owl, weekend hero
> Done when: you'd be happy to show it to a friend.

## For everybody
- [ ] Accept several repositories and combine them
- [ ] Add `--year` and `--author`
- [ ] Handle an empty repository and a year without commits
- [ ] Make it installable, so that `wrapped ~/code/*` works
> Done when: a friend has made their own card.
@@ stretch
- Five cards that tell a story, one fact each
- Compare this year with the last one
- An animated version with CSS inside the SVG
@@ judge
- Which time zone does "2 in the morning" mean? Did you decide it on purpose?
- Does it stay fast in a repository with 100,000 commits?
