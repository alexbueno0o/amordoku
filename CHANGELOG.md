# Changelog

## 1.1.0

- README rewritten in English, shorter, with the engine and its benchmark up front.
- Architecture notes moved to `docs/architecture.md` and translated.
- `npm run bench`: generator benchmark on random boards for every tier.
- ESLint and Prettier, with a single `npm run check` for types, lint, tests and build.
- Playwright tests for the app: example project, clue generation in the worker, editors and book preview.
- One CI workflow: checks, end-to-end tests, the example book as a PDF artifact and deployment to GitHub Pages.

## 1.0.0

- First version: character, scenario and case editors, clue generator with two solvers, book layout and PDF export.
