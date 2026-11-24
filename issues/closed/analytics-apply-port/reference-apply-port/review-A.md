# Review A: reference-apply-port

Date: 2026-11-22. Reviewed blind (no read of review-B).

- Base: `a17c7e8269094bc4eb5b4bc65db38e470828f4ef` (refreshed `AKROGON_BASE`)
- Reviewed head: `cee46488af87ab5c0f8fb2f4b04dca1143acfec8`
- Diff: 184 files, +6536/-3722, 8 commits

## Evidence

- `akrogon verify` leaf receipt: green on `cee46488af` (`check-cheap-1795372620913-1266093.log`, `verify leaf cee46488af: green`).
- C1: `check-c1-byte-identity-final-1795371736159-207374.log` — 157 copies byte-identical, 9 deletes absent, 0 failures.
- C2: `check-c2-merge-markers` clean on 14 merged files; the 9 SKILL.md catalog rows are the intended resolution, proven by `check-c2-skill-catalog` (19 rows, 4 columns, dropped ids absent, R1 texts present); `--check` green (`check-u4-coverage-check-lane-1795364297567`).
- C3: all ten named commands green (cited logs in `implementation/report.md`).
- C4: `check-c4-sk-tests` 43 pass/0 fail; `check-c4-frozen-install` 0; `check-c4-decl` PASS.
- C5: `check-c5-removed-names-final` zero references.
- Independent spot-verification during this review: deferred `gtm.js` (`startGtm`, 1500 ms, `?form=`) survives in `dev-build-astro/subroutines/analytics/gtm.md` at lines 165-191; `ad_signals` schema/consent drift survives (`config-schema.yaml:115,243`, `contracts.md:81-156`); e-commerce open-item drift survives (`analytics-tracking.md:449`, `ecommerce-website.md:1125`); `implementation-guide.md.j2` kept the framework's 26-line deletion; `.env.example` merge produced exactly the R1 addition with framework lines intact; `package.json`/`bun.lock` diffs are 3 additions and 1 entry respectively.
- Leaf-touched tests not covered by named criterion commands run green: `analytics-preflight-election.test.ts` + `analytics-config-contracts.test.ts`, 12 pass 0 fail.
- No `AREA.md` in the diff. `docs/reference-index.md` unchanged and still accurate. No paid launches; `budget.jsonl` join not applicable. Buffalo clone untouched (read-only).

## Fixes

None.

## Nits

- N1 — `test:analytics-config` carries `--path-ignore-patterns=.../open-event-items.test.ts`, so the directory run excludes one file the `SK/test/` name suggests it covers. Deferred: required by the `verify-aliases` single-reach rule (`open-event-items` is still reached once via its own alias); repo precedent exists in `hooks:selftest`. Promote if a criterion ever requires that file inside the directory run.
- N2 — Workers u2/u4 finished but their report payloads were lost in delivery (`already_delivered`); commits were verified in-lane instead (absence check, `--check` rerun, diff inspection). Process artifact only, no diff consequence.

## Verdict

`nits`
