@@ project | torrent | Write a BitTorrent client | 720 | mini | go | go-http
@@ summary
Download a Linux image from dozens of strangers at once, with a client that you wrote from the specification.
@@ stack
Go, TCP, SHA-1, goroutines
@@ skills
Reading a protocol, binary data, worker pools, trusting nobody
@@ body
BitTorrent is one of the finest pieces of system design you can hold in your hand. There's no central server for the data. Everyone who downloads also shares, so a popular file gets **faster** the more people want it.

```diagram
= The tracker knows who has the file. The pieces come from many computers in parallel.
t: file | .torrent file / hashes of all pieces | 0,1
y: worker | You | 1.3,1
k: search | Tracker / who has it? | 1.3,0
a: user | Peer A | 2.7,0
b: user | Peer B | 2.7,1
c: user | Peer C | 2.7,2
t -> y
y -> k: 1 ask
y <-> a: piece 1
y <-> b: piece 2
y <-> c: piece 3
```

Why can you trust strangers? The `.torrent` file has a **hash of every piece**. If someone sends rubbish, the hash is wrong, and you throw the piece away. You've met this idea in the lesson on file storage, or you will.

Two texts are all you need: the short [official specification](https://www.bittorrent.org/beps/bep_0003.html), and [Jesse Li's guide](https://blog.jse.li/posts/torrent/), which builds a client in Go. Read a section, close it, and write your own version.

> BitTorrent is a normal technology, and Linux distributions offer their images through it. Use one of those. Download and share only what you're allowed to.
@@ milestones
## Read the file
- [ ] Write a parser for "bencode", the simple format of torrent files. Test it well
- [ ] Read the name, length, piece length and the list of hashes
- [ ] Calculate the info hash that identifies the torrent
> Done when: your info hash matches the one another client shows.

## Find and meet others
- [ ] Ask the tracker for peers and decode the compact list
- [ ] Do the handshake with one peer, with a timeout
- [ ] Read messages: a length, a type, then data
> Done when: a peer tells you which pieces it has.

## One piece, then all
- [ ] Request a piece in blocks of 16 KB, and check its hash
- [ ] Keep several requests open at the same time, and measure the difference
- [ ] Put all pieces into a queue, with one worker for each peer
- [ ] Put a piece back if a peer fails or sends wrong data
> Done when: the finished image has the checksum from the distribution's website.

## Make it pleasant
- [ ] Show progress, speed and the number of peers
- [ ] Write pieces to disk directly, so memory stays small
- [ ] Continue after an interruption, by checking what's already there
> Done when: you stop it halfway, start it again, and it goes on.
@@ stretch
- Upload pieces as well, and be a good neighbour
- Download the rarest pieces first
- Magnet links
@@ judge
- What does your client do when a peer lies, stalls or sends a length of 4 GB?
- Why are pieces checked one by one, and not only the finished file?
