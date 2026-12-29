@@ project | minilog | Build your own Kafka | 540 | mini | systems | sd-streams
@@ summary
Write an event log that survives a crash, serves several groups of readers, and handles hundreds of thousands of messages a second.
@@ stack
Go or Python, files, TCP or HTTP
@@ skills
Append-only storage, offsets, batching, measuring throughput
@@ body
Kafka sounds like a giant. Its core is a file that only grows and a number that says how far you've read. You can build that in a weekend, and then Kafka is no longer a mystery.

```diagram
= Messages go to the end of a segment file. A small index finds any position quickly.
p: server | Producer | 0,0.5
l: worker | Log | 1.2,0.5
s: file | Segments / old ones, read only | 2.5,0
i: search | Index / offset to position | 2.5,1
c: worker | Readers / each with an offset | 1.2,1.6
p -> l: append
l -> s
l -> i
l -> c: from offset 1042
```

## The format

A record is a length, a checksum and the data. The checksum tells you after a crash whether the last record was written completely:

```python run
import struct, zlib

def record(data: bytes) -> bytes:
    return struct.pack(">II", len(data), zlib.crc32(data)) + data

r = record(b"order 17 placed")
size, crc = struct.unpack(">II", r[:8])
print(r[:8].hex(), size, crc == zlib.crc32(r[8:]))
```

`write` alone doesn't put data on the disk. The operating system collects it first. Only `fsync` forces it, and that's slow. Whether you call it for every message, every 100, or once a second is **the** trade between safety and speed. Measure all three.
@@ milestones
## A log that survives
- [ ] Append records to a file, and return the offset of each
- [ ] Read from any offset
- [ ] On start, check the last records and cut off a half-written one
- [ ] Kill the process with `kill -9` while it writes, ten times in a loop
> Done when: no confirmed message is ever missing after a restart.

## Segments and an index
- [ ] Start a new file after 16 MB, named after its first offset
- [ ] Keep an index with one entry for about every 4 KB, not for every message
- [ ] Delete old segments by age or total size
> Done when: reading from the middle of a million messages takes under a millisecond.

## Readers
- [ ] Offer it over the network: append, and read from an offset
- [ ] Remember the offset for each group of readers
- [ ] Let a reader wait for new messages, so that it needn't ask all the time
- [ ] Add partitions, chosen by the hash of a key
> Done when: two groups read the same data at different speeds.

## Measure
- [ ] Compare the three ways to use `fsync`, in messages per second
- [ ] Compare single messages with batches of 100
- [ ] Draw both comparisons as charts in the README
> Done when: you can explain the largest difference in one sentence.
@@ stretch
- Copy the log to a second process, and switch over when the first one dies
- Compact the log: keep only the newest message for each key
- Compress batches, and measure size against speed
@@ judge
- What exactly do you promise when you confirm a message?
- Two readers of one group ask for the same partition. What happens?
