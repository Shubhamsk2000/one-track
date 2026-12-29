@@ project | arena | AI arena: models play against each other | 360 | mini | ai | ai-evals
@@ summary
Let language models compete in Connect Four, rank them like chess players, and find out who really thinks ahead.
@@ stack
Python, several models, Elo rating, a small web page
@@ skills
Fair measuring, structured output, handling wrong answers, statistics
@@ body
Rankings of models are everywhere. Build your own, and you learn why they're so hard to get right. Games are ideal: the rules are clear, and nobody has to judge who won.

```diagram
= The referee is normal code. It checks every move, and no model can argue with it.
a: ai | Model A | 0,0
b: ai | Model B | 0,1.2
r: shield | Referee / rules in code | 1.5,0.6
e: search | Rating / Elo | 3,0
g: file | Replays | 3,1.2
r <-> a: your move?
r <-> b: your move?
r -> e
r -> g
```

**Elo**, known from chess, turns single results into a ranking. If you beat someone stronger, you gain a lot. If you beat someone weaker, nearly nothing:

```python run
def elo(a, b, score, k=32):                 # score: 1 win, 0.5 draw, 0 loss for a
    expected = 1 / (1 + 10 ** ((b - a) / 400))
    change = k * (score - expected)
    return round(a + change), round(b - change)

print(elo(1000, 1000, 1))
print(elo(1000, 1400, 1))
print(elo(1400, 1000, 1))
```

Always add two simple players: one that moves at **random**, and one that looks a few moves ahead without any AI. If a famous model loses to the random player, you've learned more than from any ranking.
@@ milestones
## Game and referee
- [ ] Write Connect Four with tests for all four winning directions and a draw
- [ ] Let two random players play 1,000 games. The first player should win somewhat more often
- [ ] Write a player that looks three moves ahead, with minimax
> Done when: minimax beats random nearly every time.

## Models join in
- [ ] Describe the board as text, and ask for a column in a fixed format
- [ ] On an impossible move, ask once more, then it loses. Count such cases
- [ ] Save every game with all answers, time and cost
> Done when: a complete game runs without you.

## A fair tournament
- [ ] Everyone plays everyone, and each side starts equally often
- [ ] Calculate Elo, and a range of uncertainty by drawing the games again at random (bootstrap)
- [ ] Set a limit for the total cost **before** you start
> Done when: you can say which differences are real, and which are luck.

## Show it
- [ ] A page with the ranking, and replays you can click through
- [ ] Write down three surprising mistakes
> Done when: someone watches a replay and laughs.
@@ stretch
- Describe the board in another way, for example as a list of columns. Does the ranking change?
- A second game, such as Battleship or a negotiation
- People against models
@@ judge
- How many games do you need before the ranking is stable?
- Do you measure thinking, or reading a board made of text? How could you tell?
