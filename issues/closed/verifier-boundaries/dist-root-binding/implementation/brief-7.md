# Worker brief U7 — handoff readers + test-verify subroutine docs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u7

## 1. Goal

Remove the `dist_path`/`deliverable_dir`/`join(projectPath,'dist')`/rebuild fallback chains from the two `_shared` coverage handoff readers (plan D7) and update the two test-verify subroutine docs that resolve `dist_path` (plan D11). `inputs.dist_root` is the only source.

## 2. Acceptance criteria

1. `render-paragraph-coverage/scripts/lib/handoff.ts`: `resolveDistPath` (~:48-58) resolves ONLY `inputs.dist_root` (check both `testVerifyHandoff.inputs` and `producerHandoff.inputs`/`outputs` for the `dist_root` key — keep whichever lookup order the existing `firstExistingPath` chain used, but only for the `dist_root` key; `dist_path` and `deliverable_dir` candidates deleted). Missing → throw `RenderCoverageHalt('MISSING_DIST', ...)` naming `dist_root`. The `join(projectPath, 'dist')` probe is deleted. If the handoff types name `dist_path`, rename the field to `dist_root` and update all readers of it.
2. `image-slot-coverage/scripts/lib/handoff.ts`: same rewrite of `resolveDistPath` (:207-232): only `dist_root` candidates from the three handoffs; delete `runBuildFallback` (:234+) and `BuildAttempt` machinery if it exists solely for the fallback (check imports of `BuildAttempt`/`emptyBuildAttempt` — remove the whole chain, including the `buildAttempt` field in the return type if nothing else consumes it; if the coverage report surfaces `buildAttempt`, keep the field as `{ ran: false }` shape or remove it — smallest diff that compiles). Missing `dist_root` → `ImageCoverageError('MISSING_INPUT', ...)`; the existing `IMAGE_COVERAGE_NO_DIST` fail code in `report-emitter.ts` stays for "dist unreadable" — validation errors carry the `DIST_ROOT_*` code inside the message.
3. Both handoffs validate `dist_root` via the shared reader semantics: exists, is dir, non-empty, record+pointer `build_id` match. Reuse: `import` the CJS module `../../../../dev-build-astro/scripts/lib/dist-dir.js` (Bun handles CJS↔TS interop; verify the relative path from each handoff file — `render-paragraph-coverage/scripts/lib/` and `image-slot-coverage/scripts/lib/` both sit at `_shared/libraries/<lib>/scripts/lib/`). If the import shape is awkward, smallest alternative: call `assertDistRoot` via `createRequire`; do NOT reimplement the checks. On `error` map to the module's own error type carrying the `DIST_ROOT_*` code in the message.
4. `test-verify/subroutines/verify/css-output-coverage.md:42`: step 1 becomes "Resolve `dist_root` from `inputs.dist_root`." — delete the build-command fallback clause entirely (the Read block at :38 and Cross-reference wording updated to `dist_root`; the `dist/_astro/*.css` references stay — they describe paths inside the root).
5. `test-verify/subroutines/verify/meta-content-coverage.md:54,59,71-72`: `dist_path` → `dist_root` (resolves from `inputs.dist_root`; drop "or the build artifact named by the phase contract" fallback clause).
6. Green: `bun run validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures` (package.json scripts — check they exist; run whatever those scripts invoke). Also `bun run hooks:typecheck` if these files are in its tsconfig scope — check `tsconfig.hooks.json`/`tsconfig.skills.json` includes.

## 3. Read-first list

- `_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts` (whole file, ~120 lines)
- `_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` (whole file; `resolveDistPath`, `runBuildFallback`, `BuildAttempt` type in `types.ts`)
- `_shared/libraries/image-slot-coverage/scripts/lib/{types.ts,report-emitter.ts}` — BuildAttempt consumers
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — shared reader API (landed wave 1; CJS exports `parseDistRoot`, `assertDistRoot`, `readPublishedBuild`, `DIST_ROOT_CODES`)
- `test-verify/subroutines/verify/{css-output-coverage.md,meta-content-coverage.md}`
- Fixture runners: `_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (and image-slot equivalent) — they build handoffs that may already pass `dist_root` (grep for `dist_path`/`dist_root` in those test files and their fixture handoff JSONs; fixture handoffs carrying only `dist_path` need the key renamed to `dist_root`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths:
- `_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts` (+ its `types.ts`/fixture verify scripts if `dist_path` appears)
- `_shared/libraries/image-slot-coverage/scripts/lib/{handoff.ts,types.ts,report-emitter.ts}` + its verify-fixtures script/fixture handoffs (only where `dist_path` appears)
- `test-verify/subroutines/verify/css-output-coverage.md`, `meta-content-coverage.md`

Shared reader (CJS, landed): `assertDistRoot(projectPath, distRoot) → { distRoot } | { error: { code, message } }`.

`project_path` in handoffs still resolves source reads — unchanged.

## 5. Do-not, reasons, exceptions

- Do not keep ANY fallback: no `dist_path` key, no `deliverable_dir`, no project-join, no rebuild. Brief criterion 3 names these exact lines.
- Do not edit `build-record.ts`, `tree-hash.ts`, the reader module, or gate jsons.
- Do not rename unrelated handoff fields; the only field rename is `dist_path` → `dist_root` where the input key is consumed.
- Do not change coverage logic, verdicts, or report shapes beyond removing `buildAttempt` plumbing if it becomes dead.
- Reasons/exceptions restated: fallback removal is the criterion; sibling-owned files stay untouched; unexpected shared consumers of `dist_path`/`buildAttempt` are a mismatch, not a silent scope expansion.

## 6. Ordered steps (~6 files)

1. `image-slot-coverage/handoff.ts` — rewrite `resolveDistPath`, remove `runBuildFallback`+`BuildAttempt` if dead, wire `assertDistRoot` through `createRequire` or import.
2. `render-paragraph-coverage/handoff.ts` — same rewrite.
3. Grep both libraries for remaining `dist_path`/`deliverable_dir`/`buildAttempt`; clean references in `types.ts`/`report-emitter.ts` and fixture handoffs (rename key to `dist_root`; fixture handoff JSONs under the libraries' fixtures need `.build-published.json` at their fake project root + record inside their dist — fabricated literals).
4. Update the two test-verify `.md` files.
5. Run the two `validators:verify-*-fixtures` commands + typecheck scope.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run validators:verify-render-coverage-fixtures
bun run validators:verify-image-slot-coverage-fixtures
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run from the worktree root. (If those script names don't exist, find the real ones in package.json matching `render-coverage`/`image-slot-coverage` and run those.)

## 8. Done-when, evidence, report

Committed on top of HEAD (one commit). Fixture handoff JSON changes under `fixtures/`/`test/` dirs need `Test-Change:` trailers per file (one trailer may cover a batch of record additions). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
