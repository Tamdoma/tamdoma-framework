# Review A — test-cleanup-shared

Base: `23fe386316be7f45e4d79e3eb171c936653a109c` · Reviewed head: `7288560cd` (4 commits)
Diff: 26 files, +1066/−344. Artifacts: `implementation/report.md`, `verdicts-shared.md`, `verdicts-workflow.md`, `verdicts-browser-integrations.md`, `evidence-u4-seeded-breaks.log`, briefs 1-4.

## What the diff does

- `shutdown-core.ts`: `!` + `as DeployLog` + `?? null` on paths already guarded by `isNonEmptyString`/`halt` — unblocks the owned locked-policy script `test:migrate-deploy-workers:typecheck` that was red at base on a real defect. Verified: guard sits immediately above each site; runtime behavior unchanged.
- `test:integrations` glob widened → `./integrations/`; `_internal/ssh.test.ts` now executes (269→275 tests observed in fragment and reproduced: `bun run test:integrations` exit 0, 276 pass including new `verify.test.ts`).
- `lens-verify-closures.test.ts`: byte-exact `PARTITION_MEANING` pin → key-set + `Resolved in Lens` semantics. Cited source: no byte-exact consumer (README:195 documents semantics). Seeded-break transcript pasted in fragment (delete key → fail; benign reword → pass; restore → 7 pass). Legitimate per the change-expectation rule.
- 10 shared-owned runners converted fail-fast → collect-all (`integrations/verify.ts`, `verify-rule-consistency`, `repo-paths`, `motion-vocabulary`, `verify-secret-env`, `verify-secret-env-index` + `-shared`, `sanctions-register`, plus per-case exception collection in `verify-validator-fixtures`, `render-paragraph-coverage`, `image-slot-coverage`). Spot-verified each keeps the same checks: same comparisons, same fixture tables; only accumulation + single summary throw. Exit contract preserved (0 on clean, non-zero naming every failure) — reproduced by my own sweep: all 8 proof files + every converted runner exit 0 clean.
- 8 criterion-3 proofs: each spawns the real runner with two seeded failures via narrow seams (`--expected`, `--fixture-value`, `--root`, `--fixtures-root`, `--spec-root`, temp repo root for `verify.test.ts`) and asserts both names + non-zero exit. All pass; defaults unchanged, so the seam cannot weaken the gate.
- browser-core: 3 test files pass `BROWSER_CORE_RUNTIME_DIR` (already honored by `cdp-core.mjs:66`) pointing at a short mkdtemp dir → exercises the real `sockPath`. Reproduced: `TMPDIR=<40+ chars> npm test` 187/0/2 (was 6 EINVAL fails); `TMPDIR=/tmp` unchanged.
- `.claude/workflow` `check-*` verifiers deliberately left first-failure-wins — documented contract consumed by hooks-leaf fixture tests; consistent with verdict fragment.
- `report.md` records all four criteria with commands, wall times and limitations.

## Verification evidence (rerun by me)

- Standalone sweep of every owned script: 24/24 exit 0 (contracts:verify, scans, 9 validators:*, font-inputs, sanctions-register, satellite-network-blueprint, ahrefs-client, redirect-continuity, integrations:verify, test:integrations, migrate-deploy-workers:typecheck, ahrefs:typecheck, fingerprint:typecheck, lint, skills:typecheck, hooks:parity).
- `bun run hooks:selftest`: 2059 pass / 0 fail.
- `(cd .claude/browser-core && npm test)` under akrogon TMPDIR: 187/0/2.
- All 8 criterion-3 proof files: exit 0.
- `bun -e` equivalence check on `escapeRegExp` old vs new regex: identical output.

## Docs check

Changed behaviors: runner failure output format (new `FAIL <name>` lines — additive), `test:integrations` glob (doc updated in `add-integration.md` step 9, verified), browser-core runtime dir (no doc describes test internals; `tests/README.md` names no paths). No AREA.md in diff. `integrations/seo-spider/docs/test-guide.md` untouched — grep shows no claim about the runner output shape. No documented behavior contradicts the diff.

## Findings

### Nits (2)

- **N1**: `integrations/verify.ts` still reads `_runner.ts` via bare `readFileSync` outside the `record` collector — a missing `_runner.ts` produces an uncaught ENOENT instead of a named `FAIL` line. Deferred: identical exposure pre-change (old code also read it directly); whether `_runner.ts` absence is itself a named check is a design call, not a repair. Promotes to Fix if a real failure mode is shown where this masks another check's result — today `loadRegistry`/import-boundary already cover the realistic breakages.
- **N2**: `escapeRegExp` regex edit in `integrations/verify.ts` (`^$` → `$^$`... adds `$` again in class) is identical-output churn — verified equivalent by direct run. Noise, not a defect.

No Fixes. Done-criteria: criterion 1 proven by the sweep above (reproduced independently); criterion 2 covered by the single merge-replace's pasted seeded-break transcripts; criterion 3 by 8 passing proofs asserting two-named-failures + non-zero exit; criterion 4 green (`contracts:verify`, `hooks:parity` rerun by me). The four `open` verdicts are consistent with the brief's keep-running rule and verify-aliases' composition ownership. No red unexplained by the diff; no base-run needed.

## Verdict

`nits` — mergeable; the two nits are cosmetic/pre-existing and carry no blocking consequence today.
