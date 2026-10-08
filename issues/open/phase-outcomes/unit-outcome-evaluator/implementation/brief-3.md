# Brief U3: prepare-briefs — disposition status, request resume

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u3`

## 1. Goal

Plan.md D1/D3 for the content lane: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` stops using file presence for pending/status and resumes an existing request on re-run instead of recapturing.

## 2. Numbered acceptance criteria

1. The `pending` filter (`711-713`) becomes `unfinishedUnits(artifactRoot, manifest)`-driven: `review_only || !existsSync(path)` is gone; a unit counts as pending exactly when the evaluator store says not-current-complete. The `NO_UNITS` early return keeps working on the new set.
2. `renderManifest` status (`839`): `unitStatus(artifactRoot, unit)` instead of `existsSync` → `complete`/`pending`.
3. Request resume (criterion 5): after the units/briefs/ledgerOps computation and before writing, compare a `requirements_fingerprint` = sha256 over the canonical JSON of `{networkId, phase: 'content-writing', units, briefWrites contents, ledgerOps, choiceDeletes}` against `<controlRoot>/content-handoffs/request.json` `{request_id, requirements_fingerprint}`.
   - Match → resume: skip `briefWrites`/`choiceDeletes` writes (prepared inputs kept), reuse `priorUpdated` (already done), still write manifest + candidate assignments, and emit only the unfinished units' batches under `nextRound` (round-1 handoff ids are never reused — new `content-<net>-r<N>-b*` ids).
   - Mismatch/absent → current behavior + write `request.json`.
   - `request_id` = `requestIdFor(manifest)` from `unit-outcomes.ts` (import it).
4. Ledger mutations (`updateNetworkLedger` loop) still run in both paths — they are idempotent over `setIdeaOutcome`/`setPlannedSlug` on equal input; if resume makes them a no-op that's fine, do not gate them.
5. Test: extend or add a test under `.claude/hooks/tests/` (fixture-driven; `prepare-briefs.test.ts` exists? check `test/` dirs — `write-satellite-content/test/` has tests; extend there following its harness) proving: run A writes briefs + round-1 handoffs; record a fake `complete` outcome for one unit (write `unit-outcomes.json` via the module); run B rewrites no brief file (mtime/content unchanged), emits `round-2` handoffs for only the unfinished units, and prints no round-1 ids.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` whole file — the flow you are modifying (`597-760` main, `711` pending, `720-745` handoffs, `827-850` renderManifest).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `requestIdFor`, `unfinishedUnits`, `unitStatus` signatures.
- `ls .claude/skills/write-satellite-content/test/` — existing harness for fixture networks (`satellite-network-blueprint` tests may cover prep; grep for `prepare-briefs` usage).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` + one test file under its `test/` dir or `.claude/hooks/tests/` (wherever the existing prep harness lives — find it first).

Interfaces: import `requestIdFor`, `unfinishedUnits`, `unitStatus` from `_shared/scripts/unit-outcomes.ts` (relative import like the existing `SHARED_SCRIPTS`/`repo-paths` imports). Manifest dir for the store = `artifactRoot` (the `_content-manifest.yaml` location).

## 5. Do-not, reasons and exceptions

- Do not change `briefJson`, `resolveSiteIdeas`, `smellGate`, ledger lib functions, or the schema — resume must reuse them, not rewrite them.
- Do not emit handoffs for a `complete` unit even if its file was deleted — `current === false` handles that through `unfinishedUnits`.
- Do not touch `update-units.ts`, `finalize-network.ts`, `verify-network.ts`.
- A conflicting requirement returns a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. `bun install`; find the prep test harness (`grep -rln "prepare-briefs" .claude/skills/write-satellite-content/test/ .claude/hooks/tests/`).
2. Test red for §2.5.
3. Edit `prepare-briefs.ts`.
4. Green + adjacent prep tests.
5. Commit.

Advisory size: 2 files, under 70 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u3 && AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:parity && bun run contracts:verify`

(plus the targeted test file(s) from §6.)

## 8. Done-when, evidence and report

Green output pasted; commit `feat: prepare-briefs disposition status + request resume (U3)`; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
