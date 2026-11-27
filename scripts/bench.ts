/**
 * Benchmark del generador: crea casos sobre planos aleatorios para cada nivel
 * de dificultad y mide tasa de éxito, tiempo, número de pistas y dificultad.
 *
 *   npm run bench               (20 semillas por nivel)
 *   npm run bench -- --seeds 50
 *
 * Escribe el resultado en docs/benchmark.md.
 */
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { typeLookup } from '../src/catalog/objectTypes';
import { buildBoard, compileModel, countSolutions, generateCase, randomBoard, solveHuman, TIERS } from '../src/engine';

const arg = process.argv.indexOf('--seeds');
const SEEDS = arg > 0 ? Number(process.argv[arg + 1]) : 20;

const quantile = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN;
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

interface Run {
  ok: boolean;
  ms: number;
  clues: number;
  score: number;
  level: number;
}

function runTier(tier: (typeof TIERS)[number]): Run[] {
  const size = tier.sizes[0];
  const runs: Run[] = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const board = buildBoard(randomBoard({ size, seed }), typeLookup());
    const persons = Array.from({ length: size }, (_, i) => ({
      id: `p${i}`,
      name: `P${i}`,
      gender: (i % 2 ? 'f' : 'm') as 'm' | 'f',
    }));
    const targetId = persons[size - 1].id;
    const start = performance.now();
    const res = generateCase({
      board,
      persons,
      targetId,
      targetMode: tier.targetMode,
      allowedKinds: tier.allowedKinds,
      difficulty: tier.difficulty,
      maxGlobal: tier.maxGlobal,
      maxPerPerson: tier.maxPerPerson,
      seed,
      attempts: 40,
      timeBudgetMs: 8000,
    });
    const ms = performance.now() - start;
    // Independent check: exactly one solution and a human-style solve.
    const model = compileModel({ board, persons, targetId, clues: res.clues });
    const unique = res.clues.length > 0 && countSolutions(model, { limit: 2 }).count === 1;
    const human = solveHuman(model, { allowTrial: tier.difficulty.maxLevel >= 6 });
    runs.push({
      ok: res.ok && unique && human.solved,
      ms,
      clues: res.clues.length,
      score: human.score,
      level: human.maxLevel,
    });
  }
  return runs;
}

const rows = TIERS.map((tier) => {
  const runs = runTier(tier);
  const ok = runs.filter((r) => r.ok);
  const fmt = (n: number, d = 0) => (Number.isNaN(n) ? '-' : n.toFixed(d));
  const row = [
    `${tier.id} · ${tier.name}`,
    `${tier.sizes[0]}×${tier.sizes[0]}`,
    `${Math.round((ok.length / runs.length) * 100)} %`,
    `${fmt(
      quantile(
        runs.map((r) => r.ms),
        0.5,
      ),
    )} ms`,
    `${fmt(
      quantile(
        runs.map((r) => r.ms),
        0.9,
      ),
    )} ms`,
    fmt(mean(ok.map((r) => r.clues)), 1),
    fmt(mean(ok.map((r) => r.score)), 1),
    fmt(Math.max(0, ...ok.map((r) => r.level))),
  ];
  console.log(row.join(' | '));
  return row;
});

const table = [
  '| Tier | Grid | Unique & solvable | Median time | p90 time | Avg. clues | Avg. difficulty score | Max. technique |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

writeFileSync(
  'docs/benchmark.md',
  `# Generator benchmark\n\n${SEEDS} random boards per tier, generated with \`npm run bench\` on ${cpus()[0]?.model ?? 'unknown CPU'} (Node ${process.version}).\n\n${table}\n\nEvery case counted as a success was checked independently: the exact solver finds exactly one solution and the human-style solver reaches it.\n`,
);
console.log('\nSaved to docs/benchmark.md');
