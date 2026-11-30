# New Shorts Project

Vertical (9:16) explainer Shorts/Reels built with Remotion + React (+ three.js for 3D),
ElevenLabs voice/SFX/music, and a measured-timing audio pipeline.

Start with `CLAUDE.md` (structure + rules), `LEARNINGS.md` (what we've learned), and `playbook/`.

## Shorts

| # | Folder | Topic | Status | Compositions |
|---|--------|-------|--------|--------------|
| 01 | [01-coin-toss](01-coin-toss/) | The fake coin flip: a wobble that never turns over | Approved (3D cartoon, v2) | `CoinToss` |
| 02 | [02-pizza-box-fridge](02-pizza-box-fridge/) | Fold the pizza box into plates + a wedge that fits the fridge | Approved (3D cartoon, v1, Liam) | `PizzaBox` |
| 03 | [03-matchstick-square](03-matchstick-square/) | Move one match: turn the plus into a (tiny) square | Final rendered (3D cartoon, v4, Callum) | `Matchstick` |
| 04 | [04-shirt-fold](04-shirt-fold/) | Fold a shirt in 2 seconds (reference re-creation) | Test video — awaiting approval (Liam + Theo reactions) | `ShirtFold` |
| 05 | [05-voxel-shirt-fold](05-voxel-shirt-fold/) | 2-second shirt fold in a voxel world (shader-lit, no interpenetration) | Audio approved (Liam) → blocking | `Shirt` |
| 06 | [06-sheriff-notch](06-sheriff-notch/) | The sheriff and the tally stick: 3 fake notches, and the sticks that burned Parliament (reference retelling) | Final v1 shipped, 63 s (Chris) | `Sheriff` |
| 07 | [07-infinite-chocolate](07-infinite-chocolate/) | The infinite chocolate bar: a free square every swap, until the bar runs out (reference re-creation) | Final v1 shipped, 31.6 s (Chris + Rafi reactions) | `Chocolate` |
| 08 | [08-onion-tears](08-onion-tears/) | Why onions make you cry: Niko interrogates an onion (60 s cartoon-explainer ep re-cut to 34 s, rebuilt) | Final v1 shipped, 34.3 s (Liam/Sarah/Callum, fair-skin cast) | `Onion` |
| 09 | [09-chocolate](09-chocolate/) | Win the last chocolate bar with 3 rock-paper-scissors psychology tricks (reference re-creation) | Final v1 shipped, 40.7 s (Callum + Liam/Sarah), 0-collision gate | `RPS` |
| 10 | [10-grilled-cheese-hotdog](10-grilled-cheese-hotdog/) | The crispy grilled-cheese hot dog hack: flip it cheese side down (reference re-creation) | Final v1 shipped, 37.3 s (Liam + Sarah reactions), 0-collision gate | `Hotdog` |

## Quick start (any short)

```bash
cd NN-slug
npm install
cp .env.example .env    # add ELEVENLABS_API_KEY (only needed to regenerate audio)
npx remotion studio     # preview
npx remotion render <CompositionId> out/<name>.mp4
```
