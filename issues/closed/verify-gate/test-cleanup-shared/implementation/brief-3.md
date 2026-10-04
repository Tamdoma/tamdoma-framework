# Sub-brief U3: browser-core + integrations audit and migration

## 1. Goal

Judge every tracked test file, runner and fixture under `.claude/browser-core/**` and `integrations/**`, plus the multi-group `framework:verify:core` steps, per plan decisions D1, D4, D6, D7. Record verdicts with evidence; identify fail-fast runners for Wave-2 (U4 owns repairs).

## 2. Numbered acceptance criteria

1. One verdict row per tracked test file under your owned paths AND one row per owned chain step (list below), written to `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-shared/implementation/verdicts-browser-integrations.md`. Each row: verdict, guarantee, evidence, old-to-new proof mapping for non-keep/open verdicts.
2. For every check removed, replaced or made advisory: named kept/added test fails on a seeded break, passes restored; paste both runs.
3. `## Fail-fast runners` section (loop location, case count) covering `integrations/verify.ts` (already known fail-fast at lines 13/27/41/51/80 — confirm and enumerate its check list), `integrations/_runner.ts`, `integrations/verify.ts` callers, plus any browser-core runner; `## Already collect-all` for the rest. Do NOT repair.
4. `integrations/_internal/ssh.test.ts` judgment per plan D6: it is not run by `bun test ./integrations/tests/` (path glob). Verdict keep → widen the `test:integrations` script to `bun test ./integrations/` and prove the file's tests execute; delete → evidence it guards nothing.
5. No edits outside `.claude/browser-core/**`, `integrations/**`, and your named `package.json` entries. One commit; return commit ID.

## 3. Read-first list

- `integrations/docs/README.md`, `integrations/docs/integration-contract.md`, `integrations/docs/app-api-contract.md`
- `.claude/browser-core/tests/README.md`, `integrations/seo-spider/docs/test-guide.md`
- `learnings/LESSONS.md` — `bun test` `./` prefix rule, fixture server worker-thread rule
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and owned paths

Owned paths: `.claude/browser-core/**`, `integrations/**`, `package.json` script entries named below.

browser-core files: `tests/unit/*.test.mjs` (~25 files), `tests/integration/*.test.mjs` (~8), `tests/e2e/satellite-live-replay.spec.mjs`, `tests/e2e/satellite-update-replay.spec.mjs`, `tests/helpers/render-harness.mjs`. Scripts: `browser-core:test` (`node --test --test-concurrency=1`), `browser-core:test-render`, plus root scripts `test:e2e:satellite-live-replay`, `test:e2e:satellite-update-replay` (need `SATELLITE_*_EVIDENCE_DIR`; not chain steps; expected open/advisory since they need live replay evidence — verify the claim, don't run them without the env var).

integrations files: `integrations/verify.ts` (script `integrations:verify`, a chain step), `integrations/_runner.ts` (script `integration`), `integrations/tests/*.test.ts` (11 files + fixtures; script `test:integrations`, a chain step), `integrations/_internal/ssh.test.ts`, `integrations/lens/commands/verify-closures.ts`.

Multi-group chain steps owned (verdict + wiring only per D7): `test:ahrefs-client` (`_shared` + `test-audit-journey-strategy` paths — `_shared` half judged by U1; you record the step verdict and any `package.json` wiring), `test:redirect-continuity` (dev-build-redirects + test-audit-technical-seo + test-verify; several groups).

Shared test resource: none. browser-core tests are `node --test` inside `.claude/browser-core/`; integrations tests are `bun test` — different runtimes.

## 5. Do-not, reasons and exceptions

- Do NOT repair fail-fast runners; U4 converts them in Wave 2. Record only.
- Do NOT edit foreign test files named inside multi-group scripts (e.g. `test-audit-journey-strategy`'s runner) — foreign leaves own them; a split decision edits only the `package.json` entry and the report flags the foreign half.
- Do NOT run `test:e2e:*` playwright scripts that require `SATELLITE_*_EVIDENCE_DIR` env vars you don't have; judge them `open`/`advisory` with the recorded dependency as evidence.
- Do NOT run `browser-core:test` if it needs a display/Chrome it can't get — check first, record the environment outcome as evidence.
- Do NOT remove a check before its replacement proof lands and passes; `delete` needs evidence it guards nothing.
- `.env` never opened, printed or written.
- Artifacts go to the absolute leaf path above, never the worktree `issues/` tree.
- Mismatch rule: return `mismatch` with evidence and the smallest correction; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install` in your worktree root; `cd .claude/browser-core && npm install` if its package.json needs it (check node_modules first).
2. Inventory both folders' test files.
3. Run `bun run integrations:verify`, `bun test ./integrations/tests/`, `bun test ./integrations/` (D6 check), `(cd .claude/browser-core && npm test)`; record exits + tails.
4. Judge per file/scenario by the locked guarantee question; exact-output checks block only for named contract/consumer.
5. Repair cheap wiring; land replacement proofs for merge-replace with seeded-break evidence.
6. Enumerate fail-fast vs collect-all runners including `integrations/verify.ts`'s exact check list.
7. Commit; write fragment; return.

Advisory size: ~50 files audited, under 150 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All owned files and steps carry verdict rows with evidence; removed/replaced/advisory checks carry fail-first transcripts; fail-fast enumeration present; D6 resolved with the `test:integrations` script either widened and proven or the file deleted; one commit returned. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
