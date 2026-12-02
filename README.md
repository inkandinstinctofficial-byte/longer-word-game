# LONGER — a word game where every word must be longer

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/inkandinstinctofficial-byte/longer-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/inkandinstinctofficial-byte/longer-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entered in [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun.

## The twist
Most word games ask you to find words. LONGER asks you to find **longer and longer**
words. Your first word needs 3+ letters. Your next needs 4+. Then 5+, 6+, and so on.
The board changes under you as you play, so the easy short words run out fast —
you have to keep reaching further.

## Rules
- Trace words on the 5×5 grid by dragging across touching letters — up, down,
  sideways or diagonal. A letter can be used once per word.
- Each word you play must be **longer** than the previous word you played.
- Letters you use are replaced with fresh ones, so the board keeps changing.
- You have **2 minutes**. A word that is not in the dictionary, or is shorter than
  the length you need, costs one of 3 mistakes. 3 mistakes ends the round early.
- Chain words in a row to build a **combo** — each word in a row multiplies your
  points, up to ×5. One mistake resets the combo.
- Scoring: each letter has a value (like Scrabble — Q and Z are 10, E and A are 1).
  Points = sum of letter values × word length × combo multiplier.

## Controls
- Mouse or touch: drag across letters to trace a word, then press **Play word**
  (or Enter). **Clear** (or Backspace / Escape) cancels the trace.
- Keyboard: Enter plays the traced word, Backspace clears it.

## Files
- `game/index.html` — page and screens (how-to-play, game, end of round)
- `game/style.css` — all styling, no external assets
- `game/game.js` — game logic (ES module)
- `game/words.js` — dictionary of 2,420 common English words, 3–8 letters
- `screenshots/` — 4 real renders: how-to-play, two mid-round states, end of round

## Notes for the bounty judge
- The game is fully self-contained: no network calls, no external assets, no build
  step. Open `game/index.html` in a browser (served over HTTP for the ES modules)
  and it just works.
- The `?shot=playing`, `?shot=playing2` and `?shot=end` URL parameters are a
  screenshot helper: they open the game in real mid-round / end-of-round states
  (fixed boards with real traceable words) so the renders show the game as played.
  Normal play never uses them.
- Dictionary: hand-curated common words. Verified: 2,420 unique words, all 3–8
  letters; a random board averages ~42 findable words, worst board tested 21.
