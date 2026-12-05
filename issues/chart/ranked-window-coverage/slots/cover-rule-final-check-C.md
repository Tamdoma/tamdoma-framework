# Final-shape check: cover-rule (slot C)

no defect

Checked:
- Rule steps 1–6 against `ranked-window.ts` `assignRankedWindows`, `windowContains`, `openingKey`: every stated case passes (`n=11, rank 4` -> `4-8, 3-7, 2-6`; `rank 1` -> all `1-5`; tail-rank `n=11, rank 11` -> `7-11`; fixed peer covering client avoided while free opening exists; overflow counts differ by at most 1; fixed excluding window preserved; `clientRank === 0` falls back to `candidates`).
- Forced test changes across `ranked-window.test.ts`, `prepare-briefs.test.ts` (including `page-brief-baseline`), `verify-network.test.ts` (including `synth-topn` and `legacy ranked windows`), `readable-outbound-links-e2e.test.ts`, and `cross-site-copy-rule.test.ts`: no missing forced test change.
