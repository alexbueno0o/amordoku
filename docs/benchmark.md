# Generator benchmark

20 random boards per tier, generated with `npm run bench` on Intel(R) Xeon(R) Processor @ 2.10GHz (Node v22.23.5).

| Tier | Grid | Unique & solvable | Median time | p90 time | Avg. clues | Avg. difficulty score | Max. technique |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 · Aprendiz | 6×6 | 80 % | 36 ms | 141 ms | 6.2 | 8.8 | 2 |
| 2 · Detective | 7×7 | 100 % | 116 ms | 463 ms | 8.2 | 16.2 | 2 |
| 3 · Inspectora | 8×8 | 100 % | 635 ms | 2646 ms | 10.6 | 24.4 | 3 |
| 4 · Comisaria | 9×9 | 100 % | 901 ms | 2142 ms | 12.3 | 35.1 | 4 |
| 5 · Leyenda | 10×10 | 85 % | 2507 ms | 9431 ms | 13.5 | 69.8 | 6 |

Every case counted as a success was checked independently: the exact solver finds exactly one solution and the human-style solver reaches it.
