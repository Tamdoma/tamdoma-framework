# Review A: root-files

Base: `d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7`
Reviewed head: `63d38d556` ("root-files: shared-root block, seed, package and lock updater policies")
Debate: off (`debate: no`) — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run test:factory-update` → all 46 fixture files passed (`/tmp/factory-update-tests/2026-09-26T15-55-28.374Z.log`).
- `bun run skills:typecheck`, `bun run hooks:typecheck` → clean.
- `AKROGON_BASE=d7d4d0b4… bun run hooks:parity` → 17/17; `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `git check-ignore` spot set unchanged by the `.gitignore` wrap (marker lines are comments; report's pre/post recording matches: `.claude/skills/_template/SKILL.md` not ignored, five others ignored).
- AREA.md path check: every path named in `.claude/skills/AREA.md` exists; no AREA.md was added or removed in the diff.
- Doc pages for changed behavior opened: `admin-factory-update/SKILL.md` `--check` line now names `shared:` outcomes (matches D8); `admin-project-init/SKILL.md` Step 2 prepends `print-framework-block.ts` output with the old between-markers sentence deleted (matches D9/A15). `docs/reference-index.md` names nothing this leaf changed; no stale claims found.
- Reproduction fixture (verbatim-shipped markerless consumer): `/tmp/root-files-repro-verbatim.ts` (transient, outside the tree) → exit 1 with the two false refusals quoted in F1.

## Findings

### Fix

- **F1 — markerless `shippedTexts` excludes the HEAD blob even when that blob is a shipped tuple, so a consumer holding a verbatim old-release shared file is refused instead of adopted.** In `run-factory-update.ts` (~line 709) the loop skips any tuple whose blob equals `headTree.get(p)?.blob`. D2 says `shippedTexts` is built "on each tuple blob, deduped" — no exclusion — and for a verbatim file the HEAD blob *is* the provenance record. Consequences, reproduced live: consumer `package.json` identical to shipped release v1 and `CLAUDE.md` identical to shipped v0, incoming release v2 (markerless run, three-release walk): the run exits 1 with `refusal: CLAUDE.md … block differs` and `refusal: package.json scripts.build consumer value never shipped`. Per D5/A12 both must succeed: the HEAD block equals a shipped block (replace byte-exact) and `scripts.build` equals v1's value (take incoming). The verbatim case is a strict subset of the fixture's own passing "older-release-equal" mix and is the common pristine-consumer path (cloned at install, never edited). Note the sibling file-ownership walk does *not* apply this exclusion — `planUpdate` matches verbatim HEAD tuples via `shipped` — so shared paths are stricter than owned paths for the identical question. Fix direction: drop the HEAD-blob skip so shipped tuples are the sole provenance filter (the incoming-blob skip is dead either way: equal head/incoming blocks short-circuit `unchanged`, and key matching compares H against shipped values). No shipped fixture covers a verbatim shared file at HEAD — add one.

### Nits

- **N1 — `planBlock` labels a HEAD-absent write `block-adopted`.** D8's vocabulary has no `block-created`, so this is defensible, and the `--check` adoption suffix correctly suppresses when HEAD is absent. Harmless wording.
- **N2 — the incoming-blob skip in the `shippedTexts` build is dead weight** (equal head/incoming blocks return `unchanged` before provenance; key matching needs H==shipped-value, not N). Harmless, but worth deleting in the F1 repair if it simplifies.

## Re-check (repair head `dc8a8e91b`, R7)

Repair diff (`63d38d556..dc8a8e91b`): two files. `run-factory-update.ts` drops the HEAD/incoming blob skip so every walked tuple text enters `shippedTexts` deduped — shipped tuples are the sole provenance filter, matching D2 verbatim. `root-markerless.fixtures.ts` gains a verbatim-shipped case (CLAUDE.md at v0, package.json at v1, incoming v2) asserting exit 0, byte-exact block replace and `scripts.build` → `b2`.

F1 confirmed fixed: my verbatim-shipped reproduction now exits 0 with `build=b2` and the incoming CLAUDE.md block byte-exact. Refusal paths preserved: the edited-file never-shipped fixtures still pass. The now-included incoming blob is inert (equal blocks short-circuit `unchanged`; key matching compares H to shipped values, not N). No defect introduced by the repair; N1/nit-N2 resolved in passing (the skip is gone).

Re-check evidence on `dc8a8e91b`:
- `bun run test:factory-update` → all 46 fixture files passed (`/tmp/factory-update-tests/2026-09-26T16-11-32.898Z.log`).
- `bun run skills:typecheck`, `bun run hooks:typecheck` → clean.
- `AKROGON_BASE=d7d4d0b4… bun run hooks:parity` → 17/17; `bun run contracts:verify` → `contracts: ok` (pre-existing warnings).

## Merge evidence

Rebase: `root-files` rebased cleanly onto `origin/main` `d45be551a` (old base `d7d4d0b4`); no conflicts, no range-diff needed. Resolved head `275c67105`.

Checks post-rebase (AKROGON_BASE refreshed to `d45be551a`):
- `bun run hooks:parity` → 17/17 pass.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `test` (parity + contracts) and `test_changed` (parity + contracts under refreshed AKROGON_BASE) → green.
- `bun run hooks:selftest` → 1779 pass, 0 fail.
- `bun run test:factory-update` → all 46 fixture files passed (`/tmp/factory-update-tests/2026-09-26T16-14-27.912Z.log`); `skills:typecheck` and `hooks:typecheck` clean.

## Verdict

`ready` (was `fix`; F1 repaired at `dc8a8e91b`)
