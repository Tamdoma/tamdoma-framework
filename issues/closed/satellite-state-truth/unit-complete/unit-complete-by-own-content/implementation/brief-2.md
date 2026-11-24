# Brief 2 — U2: unit-outcomes evaluator reads the unit's own evidence (Wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u2` (detached at the leaf HEAD after Wave 1 lands; A fills in the commit).

## 1. Goal

Plan decision D2 of `plan.md`: `.claude/skills/_shared/scripts/unit-outcomes.ts` makes a `write-satellite-batch` page unit's own `evidence_path` decide its outcome — the file is hashed into `artifact_revision` and content-checked by the shared `checkPageEvidence`, whatever the worker log claims.

## 2. Acceptance criteria

1. `evaluateUnits` computes `isSatellitePageUnit({...manifestUnit, skill})` per unit (import `{checkPageEvidence, isSatellitePageUnit, unitSlug}` from `'../libraries/page-evidence'` and `pageBodySha256` from `'../../write-satellite-content/scripts/content-weaver-contract'`).
2. For selected units only, `manifestUnit.evidence_path` appends to `artifactPaths` (after `unitPath`); non-selected units keep today's `artifactPaths` exactly (`unit-outcomes-declared.test.ts` parity depends on this).
3. `domainCheck(kind, artifactPaths, artifactPath)` gains a 4th optional param `pageEvidence?: {slug: string; evidencePath: string; bodySha256: string | null}`. After the existing missing/empty checks pass, `pageEvidence !== undefined` calls `checkPageEvidence` and returns `{ok: false, missing: check.reasons, review: null}` on failure; `ok: true` flow unchanged otherwise.
4. `evaluateUnits` passes `pageEvidence` as `{slug: unitSlug(manifestUnit)!, evidencePath: manifestUnit.evidence_path, bodySha256: <pageBodySha256(resolved unit path) or null on throw>}`. Resolve the page path the same way `artifactPaths` resolution treats declared paths (`resolveDeclaredPath`); a non-string/absent `unitPath` yields `null`.
5. The planned criterion test `unit-complete-by-own-content: page evidence decides the outcome > overwritten evidence before and after recording flips to pending; untouched units stay complete` in `.claude/hooks/tests/unit-outcomes.test.ts` goes from red to green; the rest of that file stays green.
6. `bun run skills:typecheck` stays green.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u2/.claude/skills/_shared/scripts/unit-outcomes.ts`:
  - `evaluateUnits` (~L460-555) — `artifactPaths` construction at ~L520, `domainCheck` call at ~L531, `artifactRevisionFor(artifactPaths)` at ~L537.
  - `domainCheck` (~L355-380) — missing/empty logic and its `{ok, missing, review}` return.
  - `resolveDeclaredPath` (~L210) — declared→absolute resolution convention.
  - `kindFor`, `unitPathOf` — how `kind`/`unitPath` are derived.
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u2/.claude/skills/_shared/libraries/page-evidence.ts` — the landed Wave-1 interface; read the file, do not re-derive it.
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u2/.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `pageBodySha256(pageFile)` (throws on unparsable frontmatter; catch → `null`).
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u2/.claude/hooks/tests/unit-outcomes.test.ts` — the new describe block `unit-complete-by-own-content: page evidence decides the outcome` (~L190-300) shows the fixture shape the change must satisfy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit alone): `.claude/skills/_shared/scripts/unit-outcomes.ts`.

Minimal diff expected (~30 lines): two imports, the `isSatellitePageUnit` call + `evidence_path` append + `pageEvidence` arg in `evaluateUnits`, and the 4th-param check inside `domainCheck`. Do not reorder or rename anything else. `unitSlug` returns `null` for non-selected units — call it only under the selected branch.

Depends on: U1 (`page-evidence.ts` must exist — read it first). Commit A created the worktree at: <filled at wave start>.

## 5. Do-not, reasons and exceptions

- Do not touch `readOutcomes`, `revisionsMatch`, `unitStatus`, `recordOutcomes`, `transferInventory`, `supersedeReviewedArtifacts` — stale-after-record behavior comes free from the new `artifact_revision` key; touching them risks double semantics. Exception: a revised brief.
- Do not append `evidence_path` to `artifactPaths` for non-selected units — `site-review`/`rendered-*` units declare no evidence and a blanket append changes their recorded revisions (regression the design explicitly bars).
- Do not edit any test — the worker writes and edits no test; a planned test that stays red once the code is correct is a mismatch returned to A.
- Do not swallow `pageBodySha256` errors into a different reason — `null` is the contract (`page_unreadable`).
- Never run any `git stash` subcommand — all worktrees share one stash. To set work aside: WIP commit, then `git reset --soft <creation commit>` and make one returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; exception: revised brief from A.

Restated: the exclusions protect the replay parity of non-satellite units and keep one semantic owner of staleness; the only escape is a revised brief from A.

## 6. Ordered steps

1. Read `page-evidence.ts` (landed U1) and the `unit-outcomes.ts` regions above. (criteria 1-4)
2. Edit `unit-outcomes.ts` per the change list. (criteria 1-4)
3. `bun test --isolate --timeout=60000 ./.claude/hooks/tests/unit-outcomes.test.ts` — new case green, file green. (criterion 5)
4. `bun test --isolate --timeout=60000 ./.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts` — declared-artifact parity intact. (criterion 2 non-regression)
5. `bun run skills:typecheck`. (criterion 6)
6. Commit the one file.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test --isolate --timeout=60000 ./.claude/hooks/tests/unit-outcomes.test.ts`
- `bun test --isolate --timeout=60000 ./.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts`
- `bun run skills:typecheck`

## 8. Done-when, evidence and report

- Criteria 1-6 hold; pasted outputs for the two test files and typecheck.
- `akrogon run-check --name <label> -- <cmd>` for kept output; cite `check <label>: <exit> <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
