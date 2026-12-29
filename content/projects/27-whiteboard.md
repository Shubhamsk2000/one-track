@@ project | whiteboard | Shared whiteboard with live cursors | 480 | mini | systems | sd-realtime
@@ summary
Several people draw on one canvas in the browser, and see each other's cursors move, as in Figma.
@@ stack
Python or Go, WebSockets, Canvas
@@ skills
Live updates, reconnecting, merging changes from several people
@@ body
It feels like magic when somebody else's cursor glides over your screen. And it's a wonderful lesson in what to keep and what to throw away.

```diagram
= Two kinds of data. A lost cursor position doesn't matter. A lost line does.
a: client | Asha | 0,0
b: client | Ravi | 0,1.4
r: server | Room / one per board | 1.4,0.7
d: db | Strokes / saved | 2.8,0.2
m: cache | Cursors / never saved | 2.8,1.2
a <-> r: draw, move
b <-> r: draw, move
r -> d
r --> m
```

- **Strokes** are precious: number them, save them, and send what was missed after a reconnect
- **Cursors** are worthless after a moment: send at most 20 a second, and never save them

Between two positions, let the browser move the cursor smoothly (`transition: transform 60ms linear`). 20 updates a second then look like 60.

What if two people change the same shape at once? [Figma's engineers explain their answer](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/): for each property, the last change wins. It's simpler than you'd expect, and good enough for them.
@@ milestones
## Draw alone
- [ ] Draw smooth lines on a canvas with the mouse and with a finger
- [ ] Store each line as a list of points with a colour, not as pixels
- [ ] Redraw everything from this list, sharp on high-resolution screens too
> Done when: you can resize the window and the drawing stays sharp.

## Draw together
- [ ] Open a WebSocket for each board, and share finished strokes
- [ ] Show your own line at once, and don't wait for the server
- [ ] Show the cursors of others with name and colour, 20 times a second at most
- [ ] Remove cursors of people who left
> Done when: two browsers side by side feel like one sheet of paper.

## Survive reality
- [ ] Number the strokes, save them in SQLite, and load them when opening
- [ ] After a reconnect, ask only for what's missing
- [ ] Add undo that takes back **your** last stroke, not somebody else's
- [ ] Test with a slow connection, using the browser's network settings
> Done when: you switch off the Wi-Fi, draw, switch it on, and everything is there for both.
@@ stretch
- Shapes and sticky notes that can be moved, with the last change winning
- Two servers that share a room through Redis
- Play back how the drawing came about
@@ judge
- How many messages a second does a board with 20 people cause? Did you calculate it before measuring?
- What does somebody see who joins after an hour?
