<p align="center">
  <img src="docs/img/cover.png" alt="An Amordoku book: the cover and a double-page case with suspects, clues and the floor plan" width="100%">
</p>

<h1 align="center">Amordoku</h1>

<p align="center">
  Turn your memories into a printed book of logic puzzles.<br>
  <a href="https://alexbueno0o.github.io/amordoku/"><b>Open the app</b></a> · <a href="docs/architecture.md">Architecture</a> · <a href="docs/benchmark.md">Benchmark</a>
</p>

<p align="center">
  <a href="https://github.com/alexbueno0o/amordoku/actions/workflows/ci.yml"><img src="https://github.com/alexbueno0o/amordoku/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6" alt="TypeScript strict">
  <img src="https://img.shields.io/badge/React-18-61dafb" alt="React 18">
  <img src="https://img.shields.io/badge/runs-100%25_in_the_browser-7a2a5a" alt="Runs in the browser">
</p>

---

Murdoku books are logic puzzles: a floor plan, a handful of suspects, a few clues, and one person who was alone with the victim. I wanted to give my girlfriend a whole book of them where every case was one of our memories, so I built the tool to make it.

You design the characters, draw the rooms and say who was where. **Amordoku writes the clues itself**, proves that each puzzle has exactly one solution, rates how hard it is and lays out the complete book, ready for the print shop.

<p align="center">
  <img src="docs/img/demo.gif" alt="Generating new clues for a case: each seed gives a different set of clues with a unique solution" width="100%">
</p>

> The interface and the generated clues are in Spanish. The repository ships with an example book starring Alex and Victoria.

## What it does

- **Characters.** A parametric avatar editor: face, build, hair, beard, glasses, jewellery, hats, outfits and extras. Animals and objects can be suspects too.
- **Scenarios.** Paint rooms and floors on a grid and place more than 80 kinds of objects, windows and doors.
- **Cases.** Pick the cast, the target and the culprit, pin people to the rooms where they really were, choose a difficulty from 1 to 5 and generate the clues.
- **The book.** Cover, back cover, instructions, every case as a double page, explained solutions and a glossary, at the size of the original books (12.7 × 19.05 cm).
- **PDF.** Print from the browser or export a print-ready PDF with `npm run pdf`.

## The puzzle engine

Generating a fair puzzle is a constraint satisfaction problem with a twist: the clues have to be *discovered*, not just checked.

- **Exact solver.** Backtracking with MRV ordering, row and column constraints and forward checking. It counts solutions up to two, which is what proves a case has exactly one answer.
- **Human-style solver.** Seven levels of deduction techniques, from "only one cell left" to pairs of rows and trial and error. It solves the case the way a person would and turns the effort into a difficulty score.
- **Generator.** Draws a placement that respects the story, computes every true clue, then adds clues greedily by how much they reduce the remaining uncertainty (`Σ log₂ |domain|`), removes the redundant ones, tunes the difficulty to the chosen tier and verifies the result with the exact solver.
- **Off the main thread.** Generation runs in a web worker, so the editor never freezes.

Measured with `npm run bench` on 20 random boards per tier (not hand-made ones):

| Tier | Grid | Unique & solvable | Median time | p90 time | Avg. clues | Max. technique |
| --- | --- | --- | --- | --- | --- | --- |
| 1 · Aprendiz | 6×6 | 80 % | 36 ms | 141 ms | 6.2 | 2 |
| 2 · Detective | 7×7 | 100 % | 116 ms | 463 ms | 8.2 | 2 |
| 3 · Inspectora | 8×8 | 100 % | 635 ms | 2.6 s | 10.6 | 3 |
| 4 · Comisaria | 9×9 | 100 % | 901 ms | 2.1 s | 12.3 | 4 |
| 5 · Leyenda | 10×10 | 85 % | 2.5 s | 9.4 s | 13.5 | 6 |

When a random board does not produce a unique case, the app retries with another seed or a wider set of clue types. The details are in [docs/architecture.md](docs/architecture.md).

## Make your own book

1. Open the app, online or locally, and replace the example characters, scenarios and cases with your own.
2. Generate the clues for each case. Change the seed until you like them; remove any clue and the app checks again that the solution is still unique.
3. Order the cases from easy to hard, customise the covers and the texts, and print.

Everything is saved in the browser. Use **Export project** to keep a `.json` backup or move it to another computer.

If you prefer code, cases can also be written in TypeScript with a compact DSL (see [`examples/example.ts`](examples/example.ts)). Put your own book in `private/`, which git ignores, so your memories never reach a public repository.

<table>
  <tr>
    <td><img src="docs/img/app-case.png" alt="Case editor with the live double-page preview"></td>
    <td><img src="docs/img/app-characters.png" alt="Character editor"></td>
  </tr>
  <tr>
    <td><img src="docs/img/app-scenarios.png" alt="Scenario editor"></td>
    <td><img src="docs/img/app-home.png" alt="Home screen with the example book"></td>
  </tr>
</table>

## How it is built

```
src/
  engine/     board model, clue semantics, both solvers and the generator (plain TypeScript)
  domain/     project data model, scenario DSL, case building
  assets/     parametric avatars, floors and objects as SVG
  book/       print layout in millimetres
  app/        React pages, Zustand store, web worker, print view
scripts/      PDF export and generator benchmark
examples/     the public example book
tests/        Vitest (engine and example) and Playwright (the app)
```

- **The engine knows nothing about React**, so the app, the worker, the scripts and the tests share it.
- **Clues are data**, like `{ kind: 'besideObject', p: 'leo', type: 'stool' }`. The Spanish sentence, with gender agreement and articles, is written only when the page is laid out.
- **One layout, three outputs.** The same React components render the preview, the browser print and the PDF.

## Run it locally

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run check` | Types, lint, unit tests and production build |
| `npm test` | Engine and example tests (solvers agree, every case is unique) |
| `npm run test:e2e` | Drives the app in Chromium with Playwright |
| `npm run bench` | Generator benchmark, written to `docs/benchmark.md` |
| `npm run pdf` | Exports the book to `out/amordoku.pdf` |

CI runs all of it on every push, attaches the example book as a PDF to each run and deploys the app to GitHub Pages.

## License

© 2026 Alejandro Bueno. All rights reserved: you can read the code and use the online app, but not copy or redistribute it without permission. Amordoku is a homage to the format of Murdoku books and is not affiliated with them; every illustration, scenario and puzzle is generated by this project.
