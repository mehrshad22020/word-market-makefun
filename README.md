# WORD MARKET — Buy low. Spell high.

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mehrshad22020/word-market-makefun/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mehrshad22020/word-market-makefun/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for the make.fun bounty
**[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)**
($100 in USDC on Solana · deadline 2026-12-06T20:00:00Z).

## The game

**Word Market** is a word game where every letter is a stock.

Prices tick up and down all day — rare letters like **Q** and **Z** cost a
fortune, plain **E**s are cheap. Spell a word from your hand and sell it for
the **live price of its letters**. Sell too much of one letter and you flood
the market: its price crashes. Buy the letters you need before they spike.
Hit the day's sales target before the 90-second bell — five days, and the
targets keep climbing. Streaks multiply payouts; news events (Vowel Boom,
Q Crash, Rare Rally, Double Time) shake the whole board.

## How to play

1. **Buy** letters off the market board, or take the free tiles in your hand.
2. **Spell** a real word (3–7 letters) by clicking tiles or typing.
3. **Sell** it — longer words and hot streaks pay multipliers.
4. **Beat the target** before the 90-second bell, five days running.

## Controls

| Input | Does |
|---|---|
| Click tiles / type letters | Spell a word from your hand |
| Click a market letter | Buy it into your hand |
| **Enter** | Sell the word |
| **Backspace** | Undo a letter |
| **Space** | Shuffle the hand |
| **R** | Redraw unpicked tiles (¢10) |

## Play it

No install, no network. Serve `game/` with any static server and open it:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly from a static host. The game is one
page plus ES modules under `game/src/`, with a built-in dictionary of
2,981 words — everything runs offline.

Screenshot scenes (used for `screenshots/`): `?shot=start`, `?shot=play`,
`?shot=end` (each takes an optional `&seed=`).

## Files

- `game/index.html` + `game/style.css` — the page and the trading-floor look
- `game/src/words.js` — the built-in 2,981-word dictionary
- `game/src/market.js` — letter prices, ticks, floods, news events
- `game/src/game.js` — days, coins, hand, streaks, targets, clock
- `game/src/render.js` — everything the player sees
- `game/src/input.js` — mouse + keyboard
- `game/src/main.js` — boot + game loop + `?shot=` scenes
- `game/src/shots.js` — the three deterministic screenshot scenes
- `game/src/random.js` — seeded random + shuffle
- `main.ts` — hands `game/` + `screenshots/` in via `vendor/makefun-game.ts`
- `screenshots/` — 1-start, 2-play, 3-end (real renders of the game)

## License

MIT — see [LICENSE](./LICENSE).
