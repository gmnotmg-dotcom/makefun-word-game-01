# Letterdrift

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gmnotmg-dotcom/makefun-word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gmnotmg-dotcom/makefun-word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Letterdrift** is an original browser word game built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

Letters drift down a river in five lanes. Catch them to spell words — click a letter
tile, or type the letter on your keyboard — then press **Enter** (or the BANK button)
to bank your word before its letters float away.

**The twist: the chain.** The first word of a round can start with any letter, but every
word after it must start with the *last letter* of the word before it. Each word you bank
in a row raises your chain multiplier (x1, x1.25, x1.5, …), so the longest chain wins the
most points. Hot tiles (marked ×2) pay double while they are fresh on the river.

One round lasts 90 seconds. Bank as many chained words as you can before the clock runs out.

## How to play

| Input | Does |
| --- | --- |
| Click a letter tile / type a letter | Add it to the word you are building |
| Enter / BANK button | Bank the word (3+ letters, in the word list, obeying the chain) |
| Backspace | Remove the last letter |
| Esc / Clear | Clear the word you are building |
| Space / click | Start, or play again |
| P | Pause |

## Running it

No build step, no network. Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome.

## Layout

- `game/index.html` — the page; loads the game from `game/src/`.
- `game/src/config.js` — tuning numbers, lanes, letter points, colours.
- `game/src/words.js` — the word list every banked word is checked against.
- `game/src/random.js` — seeded random numbers, so `?seed=N` replays the same river.
- `game/src/letters.js` — the river: spawning, drifting and freeing letter tiles.
- `game/src/world.js` — the rules: picking, the chain, scoring, the 90-second clock.
- `game/src/render.js` — drawing only: river, tiles, HUD, word tray and panels.
- `game/src/input.js` — keyboard and pointer input, queued for the loop.
- `game/src/shots.js` — the `?shot=start|play|end` scenes (a real autopilot plays the rules).
- `game/src/main.js` — boot and the one game loop.
- `main.ts` — the make.fun hand-in: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.
- `screenshots/` — real renders of this game in a browser (start, play, end).

## License

MIT — see [LICENSE](LICENSE).
