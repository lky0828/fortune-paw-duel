# Fortune Paw Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lky0828/fortune-paw-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lky0828/fortune-paw-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original open-hand card duel for the make.fun "Make the best card game" bounty
(`best-card-game-20261218-0000`). You can see Madame Hoot's whole hand — read it,
counter it, chain matching suits for +2 power, and bring her from 30 ♥ to zero
before she does the same to you. Zhaocai, a chocolate Labrador, cheers from the felt.

**Status: confirmed by Micheal, submission being prepared.** The make.fun account
is @marry with a linked Solana wallet; `.makefun/owner.json` names that wallet.

## Play it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser — the game is plain static
files (HTML/CSS/classic JS), runs fully offline, and makes no network requests.

- **Mouse:** click a card to select it, click again to play it. Buttons for
  discard-for-energy and end turn.
- **Keyboard:** `1`–`8` or `←`/`→` select, `Enter` play, `E` end turn,
  `D` discard selected for +1 ◆, `H` help, `M` mute, `R` restart.
- **Difficulty:** Puppy / Lucky / Tycoon on the title screen.

## Rules in one breath

Both duelists start at 30 ♥ (Madame Hoot 26/30/34 by difficulty) with a 24-card
deck (two copies of 12 designs across Coin ◉, Wave ≈, Leaf ❧ and Star ★ suits).
Lanterns ◆ pay card costs and refill each round, growing 3 → 6. Playing the same
suit twice in a row chains for +2 damage/shield/healing. Shield soaks damage and
halves each turn; Star Needle pierces it. Once per turn you may discard a card for
+1 ◆. Madame Hoot's hand is face-up and her AI scores lethal, survival, value and
chains in the open, so her turn is readable and counterable. First to 0 ♥ loses;
the end screen shows rounds, damage, cards played and best chain, with Play Again.

## Layout

- `main.ts` — Node 22 entrypoint: copies `game/` + `screenshots/` to `/output`
  (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the vendored library.
- `vendor/makefun-game.ts` — copied unchanged from the competition kit
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).
- `game/index.html`, `game/style.css` — the table.
- `game/src/card-catalog.js` — suits and the 12 card designs (pure data).
- `game/src/duel-engine.js` — rules: turns, lanterns, chains, shields, verdict.
- `game/src/opponent-ai.js` — Madame Hoot's scoring brain.
- `game/src/table-render.js` — hands, health bars, chain meter, log, floaters.
- `game/src/sound.js` — synthesized WebAudio chimes, no audio files.
- `game/src/main.js` — input, rival turn animation, end screens, `?shot=` scenes.
- `screenshots/` — 4 real renders (1280×720 JPEG): table, title, victory, defeat.
  Regenerate from `shots.json` queries against `node serve.ts`.
- `serve.ts` — tiny static server for local play (from the kit starter).
- `TRANSCRIPTS.md` — note on the AI coding-session records for submission.

## Verified locally

- 600 simulated full duels (200 per difficulty, greedy player vs the AI): every
  game reached a winner; player win rates Puppy 96%, Lucky 64.5%, Tycoon 25.5%,
  averaging ~5 rounds.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes a dossier without refusals.
- Screenshots are headless-Chromium renders of the game's own `?shot=` scenes.
