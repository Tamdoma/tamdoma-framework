# Brief 1 — unit-outcomes.ts: manifest unit is the only identity authority

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-path-authority-u1` (detached at `fb3c571e0`, your cwd).

## 1. Goal

Plan decisions D1: `unit-outcomes.ts` takes every unit's output path and input paths from the manifest unit only. The item overlay `{...manifestUnit, ...item}` and `unitPathOf`'s absoluteness heuristic are deleted (brief done-criterion 5; #429/#439 mechanisms).

## 2. Acceptance criteria

1. `unitPathOf` resolves `manifestUnit.path` under `resolveOutputDir(manifestDir, manifest.output_dir)` and nothing else: no read of any item/work item field, no `resolvePath(x) === x` absoluteness return.
2. `evaluateUnits` contains no merged `{...manifestUnit, ...item}` record; `kindFor`, `unitPathOf`, `inputPathsOf`, `familyEvidence` all read `manifestUnit` (possibly `undefined`).
3. `recordOutcomes`, `requestIdFor`, `resolveDeclaredPath`, `revisionsMatch` structure unchanged; `revisionsMatch` still calls `inputPathsOf(manifestUnit)`.
4. The poisoned-item and source tests pass: `bun test --test-name-pattern "manifest unit wins|unitPathOf" ./.claude/hooks/tests/unit-path-authority.test.ts` → 2 pass.
5. No regressions in the named suites (§7).

## 3. Read-first list

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — the whole file (your only edit target).
- `.claude/hooks/tests/unit-path-authority.test.ts` — the planned tests already committed (`fb3c571e0`); read the `manifest unit wins` and `unitPathOf carries no` tests for the expected shape.
- `.claude/hooks/tests/unit-outcomes.test.ts` — existing fixture conventions.
- `ponytail.md` in the implement-issue skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Only file: `.claude/skills/_shared/scripts/unit-outcomes.ts`.

- `unitPathOf` (~L236): signature `(unit, manifest, manifestDir)` → make it `(manifestUnit: Record<string, unknown> | undefined, manifest: Record<string, unknown>, manifestDir: string): string | null`. Body: `const declared = manifestUnit?.path; if (typeof declared !== 'string' || declared === '') return null; return resolvePath(resolveOutputDir(manifestDir, manifest.output_dir), declared);` (`resolvePath` = `node:path` `resolve`, already imported; `resolveOutputDir` defined ~L123 in the same file).
- `evaluateUnits` (~L386): delete `const unit = { ...manifestUnit, ...item };`. Then `kindFor(skill, manifestUnit)`; `unitPathOf(manifestUnit, manifest, manifestDir)`; `familyEvidence(manifestUnit, assignments, unitPath)`; `inputRevisionFor(unitId, inputPathsOf(manifestUnit), review)`. Update the neighboring comment to say identity comes from the manifest unit.
- Nothing else changes: the outputs rebase loop, `domainCheck`, `recordOutcomes`, `liveRequestIds`, `unfinishedUnits`, `unitStatus` all stay verbatim.
- Shared test resource: the committed test file — you run it, never edit it. A worker writes and edits no test.

## 5. Do-not, reasons and exceptions

- Do not touch `design-prep.ts` — owned by a sibling worker (wave partner).
- Do not edit any test file — planned tests are A's; a red or wrong expectation is a mismatch, not a worker fix. Exception: none.
- Do not change `resolveDeclaredPath`, `requestIdFor`, record shape, or any export's signature — other lanes depend on them. `unitPathOf` is module-private, so its signature may change. Exception: none.
- Do not add tests, helpers, fallbacks, or error branches — the plan deletes code, it does not add. Exception: none.
- If the criteria cannot be met by these edits, return a mismatch naming the conflict and evidence — never widen scope. Exception: a revised brief from A.
- Reasons restated: minimal diff to the manifest-authority rule; every exclusion above protects a sibling-owned path or a locked interface; the only escape is a mismatch report to A.

## 6. Ordered steps

1. `cd` to the worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (node_modules absent in fresh worktrees).
2. Read `unit-outcomes.ts` fully; edit `unitPathOf` and `evaluateUnits` per §4 (criterion 1–3).
3. Run `bun test --test-name-pattern "manifest unit wins|unitPathOf" ./.claude/hooks/tests/unit-path-authority.test.ts` → 2 pass (criteria 4; before your edit these fail on `missing: [.../no/such/decoy-output.json]` and `resolvePath(` found).
4. Run the §7 suites → all pass (criterion 5). `bun run hooks:typecheck` clean.
5. Commit only `.claude/skills/_shared/scripts/unit-outcomes.ts` on the detached HEAD with message `fix(unit-path-authority): resolve unit identity from the manifest unit alone`, return the commit id.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `bun test --test-name-pattern "manifest unit wins|unitPathOf" ./.claude/hooks/tests/unit-path-authority.test.ts`
- `bun test ./.claude/hooks/tests/unit-outcomes.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts ./.claude/hooks/tests/unit-outcome-consumers.test.ts ./.claude/hooks/tests/output-dir-identity.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts`
- `bun run hooks:typecheck`
- Keep output via `akrogon run-check --name u1-<label> -- <cmd>` run from `/home/ivan/Work/infra/tamdoma/framework` (the registered checkout; cite the `check <label>: <exit> <path>` line it prints).

## 8. Done-when, evidence and report

All §2 criteria met, commit id returned, report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
