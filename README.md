# SortSmart ♻

**Which bin does it go in?** SortSmart is an offline waste-sorting assistant:
search 69 everyday household items, get the right bin (recycle / compost /
landfill / hazardous / e-waste / donate), a prep tip, and an estimated CO₂e
saving — then test yourself in the 10-round Sort Challenge and track your
weekly diversion goal.

Built for **Arbiter Hacks V1** (Devpost), Theme Track: **Rethinking Waste**.

![Home / search](screenshots/home.png)

## Try it

- Live demo: https://fahrezigalib-hue.github.io/sortsmart/
- Or just open `index.html` in any browser — no build step, no server needed.

## Features

- **Searchable database of 69 household items** — name, material, bin, prep
  tip, and estimated CO₂e saved vs. landfill for each.
- **Fuzzy search** — aliases ("soda can", "tetra pak") and typo-tolerant
  subsequence matching ("botle" still finds bottles).
- **Category filter** — one-tap chips per bin with live counts.
- **Item detail card** — bin banner, material, CO₂e estimate, prep tip, and
  an "I sorted this ✓" log button.
- **Sort Challenge quiz** — 10 rounds, 4 choices, score + streak tracking,
  and an explanation after every answer.
- **Impact counter** — items sorted correctly → estimated CO₂e diverted,
  persisted in `localStorage` (no account, no tracking).
- **Weekly goal ring** — set your own weekly target; progress resets each
  ISO week.
- **Zero dependencies, works offline** — plain HTML/CSS/JS, system fonts,
  CSS/emoji/SVG icons only, no external assets. Responsive and accessible
  (labels, focus states, live regions, reduced-motion support).

## Run the tests

Pure logic lives in `logic.js` (DOM-free, exported for Node):

```bash
node tests/logic.test.js
# 24 tests passed
```

## Project structure

```
index.html          page structure
style.css           all styling (no external fonts/assets)
logic.js            pure logic: item database, fuzzy search, quiz engine,
                    impact + weekly-goal maths (Node-testable)
app.js              UI wiring, localStorage persistence, deep links
tests/logic.test.js plain node:assert test suite
screenshots/        home / detail / quiz screenshots
DEVPOST-DRAFT.md    hackathon submission draft
```

Deep links for demos: `?view=quiz`, `?view=impact`, `?q=battery`,
`?item=pizza-box`, `?bin=e-waste`, `?seed=42` (reproducible quiz).

## A note on the numbers

CO₂e figures are order-of-magnitude educational estimates per item versus
landfill, meant to make diversion tangible — not a certified lifecycle
analysis. Local collection rules vary; when in doubt, check your city/council
guidance, especially for hazardous waste and e-waste.

## License

MIT © 2026 Fahrezi Galib — see [LICENSE](LICENSE).
