@@ project | sshsnake | Multiplayer Snake over SSH | 480 | mini | go | go-sync
@@ summary
Friends type one command, `ssh yourserver`, and find themselves in a shared game of Snake. Nothing to install.
@@ stack
Go, Wish, Bubble Tea
@@ skills
Goroutines, channels, one owner for shared state, a fixed game clock
@@ body
SSH is usually for work. But a server decides what a visitor sees, and it doesn't have to be a shell. [Wish](https://github.com/charmbracelet/wish) handles the connection, [Bubble Tea](https://github.com/charmbracelet/bubbletea) draws the screen, and you write the world.

```diagram
= One goroutine owns the game. Players only send wishes and receive pictures.
a: client | Asha / ssh | 0,0
b: client | Ravi / ssh | 0,1
s: server | Session / one per player | 1.3,0
t: server | Session / one per player | 1.3,1
g: worker | Game loop / owns all state | 2.6,0.5
a <-> s
b <-> t
s -> g: turn left
g --> s: state
t -> g: turn up
g --> t: state
```

## The important decision

Many players change the same world. You could protect everything with mutexes. Here's a calmer way: **one goroutine owns the state**, and everyone else sends messages to it. Nobody else ever touches the map, so there's nothing to lock.

```go
for {
	select {
	case m := <-game.moves:
		game.snakes[m.player].want = m.direction
	case <-ticker.C:
		game.step()
		game.broadcast()
	}
}
```

What if a player's connection is slow? `broadcast` must never wait for one person. Send with `select` and `default`, and skip a frame for whoever isn't ready.

> Start on your own computer with `ssh localhost -p 2222`. If you put it on the internet, make sure that it offers only the game, and never a shell.
@@ milestones
## Snake for one
- [ ] Write the rules without any screen: move, eat, grow, crash. Test them
- [ ] Draw the field with Bubble Tea, and move with the arrow keys
- [ ] Use a fixed clock of ten steps a second
> Done when: the tests cover walls, your own tail, and a turn of 180 degrees.

## Through SSH
- [ ] Serve the game with Wish on port 2222
- [ ] Give each session its own channel for pictures
- [ ] Remove the snake when a connection ends, also when it breaks off
> Done when: two terminals on your computer are in the same world.

## Many players
- [ ] Put all state into one game loop, and send only messages
- [ ] Give each snake a colour and a name from the SSH user
- [ ] Decide what happens when two heads meet
- [ ] Run it with `-race`, and with 50 simulated players
> Done when: a frozen client doesn't slow down anybody else.

## Share it
- [ ] Limit the number of players and connections for each address
- [ ] Keep a high score that survives a restart
- [ ] Run it on a small server, and invite three friends
> Done when: someone other than you holds the high score.
@@ stretch
- Bots that chase the food when few people are online
- Send only what changed in place of the whole field, and measure the difference
- Power-ups
@@ judge
- Could a player crash the server with strange input or a tiny window?
- Can you explain why there isn't a single mutex in the game loop?
