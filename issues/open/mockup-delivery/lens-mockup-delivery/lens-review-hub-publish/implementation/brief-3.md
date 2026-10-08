# Sub-brief U3: publish.md unresolved-mirror wording (leaf lens-review-hub-publish, D3)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u3

## 1. Goal

Make `connectors/publish.md` state the mirror-interruption contract explicitly and remove stale pre-selection wording, so the subroutine text matches behavior and brief done-criterion 4 (interrupted mirror reported unresolved, prunes nothing). Plan decision D3. No behavior change.

## 2. Numbered acceptance criteria

1. Step 3 (Upload Composition Point) states: an interrupted upload (batch failure, prune failure, or remote-set mismatch) reports `HALT: LENS_RUNNER_COMMAND_FAILED` (or the typed subpath halt), leaves the mirror unresolved, and prunes nothing — callers never claim a clean mirror after a mid-run failure. Ground truth is `integrations/lens/commands/upload.ts`: batches write first, `deleteRemoteMockups` runs only after all batches succeed, remote-set equality asserts last.
2. Remove or correct stale wording that predates the active set: e.g. "gallery plus variant files (round 1)" and "Round 1 publishes gallery plus all audited variants" — the staged set equals the active set (recorded selection's artifact only when a selection exists; the full declared plan including missing outputs otherwise; never stray HTML).
3. No new steps, no renumbering beyond what's needed; wording stays in the file's existing voice.

## 3. Read-first

- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — whole file; Steps 2.5/2.6 already carry active-set wording; align Steps' Purpose/Step 3 text with them.
- `integrations/lens/commands/upload.ts` — upload-then-prune-then-verify order (ground truth for criterion 1).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` only.

Owned paths: that file. No shared test resource. No prerequisites.

## 5. Do-not, reasons and exceptions

- Do not change code, halts, step order, or add sections — prose alignment only.
- Do not touch the `HALT:` spellings — they are pinned tokens.
- Do not edit SKILL.md, other subroutines, or blueprints — other units own them.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

Reasons restated: this unit is prose-only; it must not drift into behavior or neighboring files.

## 6. Ordered steps

1. Read publish.md fully; list the stale/unclear lines.
2. Edit: add the unresolved-mirror sentence to Step 3; correct the stale set-description lines to active-set language.
3. Verify no other stale round-1 census wording remains in the file.

Advisory size: 1 file, under 15 turns.

## 7. Commands

```bash
export AKROGON_BASE=e077b26b850e1f83bc53cf3be1a7e827193283c1
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u3
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Criteria 1–3 hold; `contracts:verify` output pasted (it may report the known pre-existing `phase-route-missing`-adjacent mockup publish finding if the U1 check landed — if so, note it; a clean or unrelated-finding run is fine). Commit on worktree HEAD with a conventional message.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
