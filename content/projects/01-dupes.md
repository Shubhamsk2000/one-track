@@ project | dupes | Duplicate file finder | 180 | mini | python | py-errors
@@ summary
Scan a folder, find files with identical content, and report how much space you could free.
@@ stack
Python, pathlib, hashlib, argparse
@@ skills
Dicts and sets, file handling, choosing a fast approach
@@ body
Your Downloads folder has the same PDF four times. You will write a tool that proves it. The interesting part isn't comparing files, it's **avoiding** most comparisons.

```flow
Walk the folder > Group by size > Hash the first 64 KB > Hash the whole file > Report
```

Each step removes most candidates before the next, more expensive one. Two files of different size can't be identical, and checking the size costs almost nothing.

## The one piece you need

Read a large file in blocks, so that a 4 GB video doesn't fill your memory:

```python
import hashlib

def file_hash(path, limit=None):
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        if limit:
            digest.update(f.read(limit))
        else:
            while block := f.read(1024 * 1024):
                digest.update(block)
    return digest.hexdigest()
```
@@ milestones
## Find the files
Start with a tiny folder you made yourself, where you know the right answer.
- [ ] Create a test folder with two identical files, two of equal size but different content, and one empty file
- [ ] Walk it with `Path.rglob("*")`. Skip folders and symbolic links
- [ ] Group paths by size in a dict, and drop groups with one member
> Done when: your tool prints the candidate groups for the test folder.

## Prove they are identical
- [ ] Hash the first 64 KB of each candidate and regroup
- [ ] Hash the full file only for those that still match
- [ ] Decide what to do with empty files, and write the decision in the README
- [ ] Handle a file you may not read: report it and carry on
> Done when: the equal-size, different-content pair isn't reported.

## Make it a tool
- [ ] Add `argparse`: the folder, `--min-size` and `--json`
- [ ] Print each group with its size, and the total space you'd free
- [ ] Time it with and without the size step on a large folder
- [ ] Write a README with an example and your two timings
> Done when: someone else can run it from the README alone.
@@ stretch
- Add `--delete` that moves duplicates to a trash folder, and only after a confirmation
- Remember hashes between runs in SQLite, keyed by path, size and modified time
- Show progress for large folders
@@ judge
- Can you explain why grouping by size first is safe?
- What happens if a file changes while you're reading it?
@@ resume
Built a Python command-line tool that finds duplicate files by staged hashing (size, partial, full), cutting scan time from [before] to [after] on a [size] GB folder.
@@ linkedin
I wrote a small tool that finds duplicate files, and learned more from the part I *avoided* than the part I built.

The obvious version hashes every file. Mine checks the size first, then the first 64 KB, and only then the whole file. Most files never reach the last step.

Result: {result}

Code: {repo}
@@ reddit
r/learnpython
Duplicate file finder: checking size before hashing made the biggest difference

I'm learning Python and built a tool that finds duplicate files. It groups by size, then by a hash of the first 64 KB, then by a full hash.

What I measured: {result}

I'd like feedback on how I handle unreadable files and on the code structure.

{repo}
