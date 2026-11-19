# Implementation report: pagespeed-lcp-diagnosis

Serial-solo run (plan D8): one unit, A implemented directly, no workers, no sub-briefs, no paid or live operations — PSI stage replays the committed recording.

Base: `fbc38bcc002140c2a71ec3e4c425aec7c4e1c8f5` (unchanged; two refreshes ran, branch was already up to date with `origin/main` both times).
Head: `922aa373aaa81c15c97d4f1152c2bad7f4c8388d`.

## Changed files

- `integrations/pagespeed/shared.ts` — added `LcpDiagnosis` interface and optional `lcp_diagnosis?: LcpDiagnosis | null` on `LabSlotMeasured` (D5). `validateLabSlot` untouched: it tolerates extra keys.
- `integrations/pagespeed/commands/collect.ts` — added `parseLcpDiagnosis(audits)` (D1–D4) and `lcp_diagnosis: parseLcpDiagnosis(audits)` on the measured-slot return. Audit located by id `lcp-breakdown-insight`; items located by `type === 'node'` / `type === 'table'`; rows read by keys `subpart`/`duration`. Whole key `null` when audit absent, `scoreDisplayMode === 'notApplicable'`, or `details` not a record/`items` not an array. Missing node scalars write `null`; a table with zero usable rows writes `subparts: []` (flagged-for-review choices recorded in plan.md D3/D4).
- Tests (plan pass, commit `edeb3641b`, `Test-Change:` trailers): `integrations/tests/pagespeed.test.ts` `describe('lcp_diagnosis')` (6 cases) and `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` pass-through case.

No edits to `rank-pagespeed.ts`, `recorded-run/pagespeed.json`, or ingest/triage docs (D6).

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `bun test --isolate ./integrations/tests/pagespeed.test.ts` (`impl-collect-lcp`) | pre-commit working tree of `922aa373a` | 30 pass / 0 fail — `check impl-collect-lcp: 0` log `implementation/check-impl-collect-lcp-1795025627172-2502282.log` |
| `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` (`impl-rank-lcp`) | `922aa373a` | 20 pass / 0 fail — `check impl-rank-lcp: 0` log `implementation/check-impl-rank-lcp-1795025632727-2502968.log` |
| `akrogon verify` (checks: `cheap` = install + guard own-modules + `framework:verify:cheap`) | `922aa373a` | green — `verify leaf 922aa373aaa81c15c97d4f1152c2bad7f4c8388d: green`; log `implementation/check-cheap-1795025657703-2503475.log`, wall time ~4 min |

Planning-era evidence kept in `plan.md` § Red evidence: `plan-collect-lcp` (6/6 red pre-product), `plan-rank-lcp` (T7 green — structural pass-through), `plan-lcp-violations` (temporary wrong implementation red per CD1–CD5, discarded before the test commit).

## Done-criteria proof map

1. Recorded replay carries H1 element + both subparts → `lcp_diagnosis > recorded PSI replay carries the H1 element and both subparts by type and key` — red at `plan-collect-lcp`, green at `impl-collect-lcp`. Covered.
2. Derived copies (no node / selector-only node / no audit / notApplicable+details:null) → the four sibling cases in the same describe — same red→green path. Covered.
3. `lcp_diagnosis` reaches `pagespeed-ranked.json`; keyless files still rank → `rank-pagespeed file mechanics > a measured lab slot's lcp_diagnosis reaches pagespeed-ranked.json untouched, and files without the key still rank` plus `bun test --isolate ./integrations/tests/pagespeed.test.ts` — green at `impl-rank-lcp` and `impl-collect-lcp`. Covered.

## Known limitations

- `spider-findings-triage.md` may read the ranked key as evidence: expected, unproven benefit (design, unchanged docs).
- Real Lighthouse output may carry 4 subparts; the committed recording carries 2 and is the sole replayed input (standing design).
- `notApplicable` with non-null `details` is treated as whole-key `null` (guard runs before details parsing); the brief's case names both conditions together — recorded for review.

## Grant count lines

None — no paid or live launches this pass.
