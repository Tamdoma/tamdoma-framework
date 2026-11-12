# Worker brief U2 — projected-input evaluation in `unit-outcomes.ts`

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

Worktree: `/home/ivan/.akrogon/worktrees/framework/content-prep-forecast-u2` (detached at `7c9f00c51b`). Run `bun install --frozen-lockfile --backend=copyfile` there once before tests.

## 1. Goal

Implement plan decision D4 in `.claude/skills/_shared/scripts/unit-outcomes.ts`: let the unfinished/completeness evaluation run against a projected request — a manifest object that exists only in memory plus caller-supplied input bytes — while every existing call keeps its current behavior.

## 2. Acceptance criteria

1. `unfinishedUnits` gains an optional third parameter `opts?: { inputBytes?: ReadonlyMap<string, Buffer> }` and forwards a `projected` argument to `readOutcomes`. Callers passing no `opts` get byte-identical behavior.
2. `readOutcomes` gains an optional second parameter `projected?: { request: Record<string, unknown>; inputBytes?: ReadonlyMap<string, Buffer> }`. When passed:
   - `requestIdFor(request)` counts as a live request id even though no manifest file exists for it.
   - The unit index for that request is `manifestUnitIndex(request)` (the projected manifest's own units), not a disk read.
   - `revisionsMatch` for records of that request hashes each declared input path through `inputBytes` first; a path absent from the map falls back to `fileBytes` (disk). Artifact-revision checks keep hashing disk bytes only.
3. Wire-through shape (naming free, semantics fixed): `revisionsMatch` and `inputRevisionFor` take an optional `bytesFor` resolver `(declared: string) => Buffer | null`; `readOutcomes` builds it from `inputBytes` (string→Buffer via `Buffer.from(content)` handled by the caller — the map holds Buffers). Only the projected request's records see the resolver; all other requests evaluate exactly as today.
4. `unitStatus`, `evaluateAttempt`, `recordOutcomes`, `transferInventory`, `liveRequestIds`, `readStoreFile` and every other export keep their signatures and behavior; the only public API change is the optional parameter on `unfinishedUnits` (and `readOutcomes` if you add the parameter there — optional either way; `readOutcomes` is also called from `advance-phase.ts` through a lazy structural type, which must keep working).
5. No new exports required beyond what you touch; no new files; no dependency.
6. Targeted proofs green (section 7).

## 3. Read-first list

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — the file you edit. Key internals: `liveRequestIds`, `manifestUnitIndex`, `revisionsMatch` (line ~615), `inputRevisionFor` (line ~335), `fileBytes`, `readOutcomes` (~line 730), `unfinishedUnits` (~line 770).
- Callers that must not break: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`unfinishedUnits(artifactRoot, {...})`, `unitStatus`), `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`unfinishedUnits(reviewDir, storedManifest)`), `.claude/workflow/scripts/advance-phase.ts` (structural `unfinishedUnits`/`unitStatus`/`readOutcomes` via lazy require).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — style contract.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/unit-outcomes.ts` only.

Reference shape (U3, a sibling unit, will call it — do not implement its code):

```ts
unfinishedUnits(artifactRoot, requestManifest, {
  inputBytes: new Map(briefWrites.map(w => [w.specPath, Buffer.from(w.content, 'utf8')]))
})
// equivalent inside:
readOutcomes(manifestDir, { request: requestManifest, inputBytes })
```

In `readOutcomes` the projected request needs two things the disk path gives a stored request today: liveness (skip `existsSync`/`requestIdFor`-on-file for `projected.request` — its id is already `requestIdFor(projected.request)`) and `indexes` entry `manifestUnitIndex(projected.request)`. For every other request keep the existing flow verbatim.

`revisionsMatch(record, manifestUnit, bytesFor?)`: loop over `record.artifact_revision` with `fileBytes` as today; compute `inputRevisionFor(record.unit_id, inputPathsOf(manifestUnit), rendered, bytesFor ?? fileBytes)`. `inputRevisionFor` hashes inputs through the passed resolver.

## 5. Do-not, reasons and exceptions

- Do NOT edit `prepare-briefs.ts` or create `forecast-content.ts` — sibling units own those; concurrent edits conflict.
- Do NOT change behavior when `opts`/`projected` is absent — the file is shared by rendered-review, batch lanes and advance-phase; byte-identical fallback is the contract.
- Do NOT touch test files — a red or wrong planned test returns a mismatch to A, never a test fix.
- Do NOT add docstrings beyond the file's existing terse comment style.
- Do NOT widen `inputBytes` to artifact paths — artifacts are the real network's files, by design only inputs may be projected.
- If the parameter cannot reach `revisionsMatch` without restructuring more than described, return a mismatch naming the blocker rather than improvising scope.

Restated: scope is one file with an optional parameter; anything else returns a mismatch with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read `readOutcomes`, `liveRequestIds`, `revisionsMatch`, `inputRevisionFor`, `unfinishedUnits` end-to-end.
3. Add the `bytesFor` resolver through `inputRevisionFor`/`revisionsMatch` (optional, default `fileBytes`).
4. Add `projected` handling in `readOutcomes` and the `opts` parameter on `unfinishedUnits`.
5. Run targeted commands (section 7); iterate until green.
6. Commit with message `feat(content-prep-forecast): projected request/input bytes in unit-outcomes` on top of `7c9f00c51b`; return the commit id.

Advisory size: 1 file, under 25 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from the worktree root:

- `akrogon run-check --name u2-declared -- bun test ./.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts`
- `akrogon run-check --name u2-phase-close -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'request.json match resumes'`
- `akrogon run-check --name u2-review-callers -- bun test ./.claude/skills/test-audit-satellite-network/test/ -t 'variety'` (the run-fixtures variety unit exercises `unfinishedUnits`; if the glob errors, run `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` instead and report which ran)

All must be green. Note: `prepare-briefs.test.ts` fails to load in this worktree because `forecast-content.ts` is owned by a sibling unit — use the `-t` selector form shown; if bun still fails the whole file at import, report that as evidence and run `bun test ./.claude/skills/write-satellite-content/test/phase-close.test.ts` instead.

## 8. Done-when, evidence and report

Done when: the optional projected path exists with the semantics above; all existing callers' behavior is unchanged; targeted commands green; one commit exists on the detached HEAD.

Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <hash>
