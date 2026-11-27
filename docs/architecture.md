# Architecture

How Amordoku is put together, for anyone who wants to understand, maintain or extend it.

## Overview

```
┌──────────────┐   Project (JSON)   ┌──────────────┐   React tree   ┌─────────────┐
│ App (React)  │ ─────────────────▶ │ book/ layout │ ─────────────▶ │ Print / PDF │
│ src/app      │                    └──────────────┘                └─────────────┘
│              │  case + options    ┌──────────────┐
│ web worker   │ ─────────────────▶ │ engine/ (TS) │  clues, solution, difficulty
└──────────────┘                    └──────────────┘
```

- **No server.** Everything runs in the browser (Vite, React 18, strict TypeScript). State lives in `localStorage` through Zustand and can be exported and imported as JSON.
- **The engine is plain TypeScript** with no React or DOM, so the app, the web worker, the Node scripts and the tests all use the same code.
- **The book is a set of React components measured in millimetres** (127 × 190.5 mm). The same output feeds the on-screen preview, the browser print dialog and the Playwright PDF export.

## Folders

| Folder | Contents |
| --- | --- |
| `src/engine/` | Logic model, clue semantics, Spanish clue texts, both solvers and the generator. Public API in `index.ts`. |
| `src/domain/` | App data model (`Project`), defaults, the scenario DSL, case building and regeneration. |
| `src/catalog/` | Object catalogue: noun and gender, occupiable or blocking, size, variants. |
| `src/assets/` | Vector illustration: parametric avatars, floors and objects, as SVG in JSX. |
| `src/render/` | `BoardView` (the floor plan) and the scratch grid. |
| `src/book/` | Book layout: cover, instructions, case spreads, solutions, glossary, back cover. |
| `src/app/` | The app: pages, UI components, store, hash router, web worker and print view. |
| `scripts/` | PDF export with Playwright and the generator benchmark. |
| `examples/` | The public example project, written with the DSL. |
| `private/` | A personal book. Ignored by git. |
| `tests/` | Vitest for the engine and the example project; Playwright for the app. |

## Data model (`src/domain/types.ts`)

- `Character`: name, grammatical gender (for agreement), group, optional article and an `AvatarSpec`.
- `Scenario`: a `BoardSpec` (cells with room and floor, rooms, objects with rectangle and rotation, wall features) plus floor styles and label positions.
- `CaseFile`: scenario, cast (with per-case outfits), target, structured clues, texts (question, punchline, sticky note, tip, legends) and derived data (solution, culprit, difficulty, explanation).
- `BookSettings`: covers, credits, instruction texts and case order.

Clues are stored **structured**, for example `{ kind: 'besideObject', p: 'leo', type: 'stool' }`, never as text. The Spanish sentence is produced at layout time by `engine/clues/text-es.ts`, which handles gender agreement, articles depending on how many objects of a type exist, contractions and common nouns used as names.

## Engine (`src/engine`)

### Board and semantics

`buildBoard` precomputes, per cell, whether it can be occupied, its room, which object types are on it and next to it (same room, orthogonal), which windows it touches and whether it is a corner. Every clue kind has a semantic definition in `clues/semantics.ts`:

- **Unary**, about one person: in a room, on or beside an object, in front of a window, row or column, corner, floor type.
- **Binary**, between two people: north, south, east or west of, same room, alone with, N columns apart.
- **Global**: nobody on a carpet, no empty room, counts.
- **Target**: the last free cell, or alone with the culprit.

### Two solvers

1. **Exact** (`solver/exact.ts`): backtracking over per-person domains with an MRV heuristic, row and column constraints, forward checking of binary clues and pruning. It counts solutions up to two, which is what guarantees uniqueness.
2. **Human-style** (`solver/human.ts`): applies deduction techniques from easiest to hardest and scores the difficulty.

| Level | Technique |
| --- | --- |
| 0 | Reading the clues (initial domains) |
| 1 | Only one possible cell |
| 2 | Single candidate in a row or column, a row with one cell left, a person confined to a row |
| 3 | Relations between people, reasoning by rooms, counts |
| 4 | Intersecting cells (rectangle corners) |
| 5 | Pairs and triples of rows or columns |
| 6 | Trial and error (hypothesis with propagation) |

Every elimination is logically sound: if the human solver places everyone, the solution is unique by construction. Tests check on random boards that it never eliminates the real solution and that it agrees with the exact solver. `solver/explain-es.ts` turns the steps into the explanation printed in the solutions pages.

### Generator (`generator/generate.ts`)

1. **Placement.** Draw a solution that respects the story pins (allowed rooms or cells), a fixed culprit and the target rule, biased towards interesting cells next to objects and windows.
2. **Candidates.** Compute every true clue for that placement, each with a naturalness weight (`candidates.ts`).
3. **Phase A.** One clue per suspect.
4. **Phase B.** While the human solver is still stuck, look ahead over a sample of candidates and add the one that most reduces the remaining entropy, `Σ log₂ |domain|`, without exceeding the tier's technique level.
5. **Phase C.** Remove redundant clues.
6. **Phase D.** Swap clues to bring the difficulty score into the tier's range.
7. **Phase E.** Replace unnatural clues (numeric rows and columns) with equivalent ones when possible.
8. **Verification** with the exact solver, independently.

`tiers.ts` defines the five tiers: allowed clue kinds, score range, maximum technique level, recommended grid size and target rule. If a tier cannot produce a unique case, `regenerate.ts` and `caseBuilder.ts` widen the repertoire gradually. `npm run bench` measures all of this on random boards; see [benchmark.md](benchmark.md).

## Illustration (`src/assets`)

- **Avatars** without facial features, like the original books: a two-tone face, parametric geometry (build, jaw, length) and independent layers (back hair, clothes, face, beard, front hair, glasses, hats, jewellery, extras). Hats that cover the head clip the hair with a `clipPath`.
- **Floors** are SVG patterns per 100-unit cell.
- **Objects** have one renderer per type; they receive width, height, variant and colour, and the board applies the rotation.

## Book layout (`src/book`)

- `Book.tsx` assembles the book: cover, half-title, credits, four pages of instructions, cases as double-page spreads (left page even), solutions two per page, glossary and back cover, padded with blank pages to a multiple of four.
- `CaseSpread.tsx` places photos and clue cards in staggered columns with a packing algorithm that measures the text, and on the right page the plan, the scratch grid, legends, sticky note and the question slip, shrinking sizes when things do not fit.
- Everything is in millimetres in `book.css`, with `@page { size: 127mm 190.5mm }` for printing.

## App (`src/app`)

- **Hash router** (`#/casos/c01`), so the build works as static files.
- **Zustand store** with `persist` in `localStorage` and immutable actions per entity.
- **Web worker** (`workers/generate.worker.ts`) generates and analyses cases without blocking the UI; it only receives the slice of the project it needs.
- **Page previews** are scaled and rendered lazily with `IntersectionObserver`.
- The initial project is loaded with `import.meta.glob` from `private/` if it exists, otherwise from `examples/`. A `builtAt` stamp lets the app offer a regenerated version.

## Ideas

- Export each page as an image.
- Undo and redo in the editors.
- More languages: clue texts are isolated in `text-es.ts` and `bookTexts.ts`.
