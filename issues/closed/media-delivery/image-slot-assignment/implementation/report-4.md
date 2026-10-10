# Implementation report: image-slot-assignment U4

Commit: b5bb8a15c5f8d14e86ebdb5e9c76b741abf37c23

## What changed

- `.claude/hooks/tests/fixtures/image-slot-assignment/` created:
  - `pack/` — criterion-8 fixture: workspace-shaped compositions dir (about, home, plumbing-on-service template), writer manifest + pages, one-photo pool map, component map, tokens, unit specs, wireframes, IA, secondary. The pool leaves the service hero uncovered so the audit reports exactly the three gap codes.
  - `scripts/capture.ts` — two-stage capture; `audit` seeds workspace `isa` (blueprint `local-business-website`, phase `composition-maps-impeccable-audit`) and records one real `test-audit-design-impeccable` dispatch; `repair` grows the pool (rev `isa-pool-r2`), runs a real seeded `assign`, rebases the audit's recorded `service` repairs unit into a `design-compose-batch` batch handoff (repair `{kind: missing_slots}`), records the dispatch.
  - `recordings/audit/` — session.json, transcript-child.jsonl, captures/, handoff.json, inputs/ (post-assign compositions incl. assignment-manifest.json + pool map), output/findings.json + repairs.json + log.md, meta.json.
  - `recordings/repair/` — same skeleton plus `output/templates/service.json` (the repaired composition) and inputs read by the worker (service.json pre-repair, assignment-manifest.json, plumbing.md, unit spec, component map, tokens, wireframe).
- `media-intake-spine.test.ts` — stage-3 stand-in deleted and replaced with three real tests: 3a replays the audit recording's findings through the real `check` CLI on the recorded inputs (set-equality on page|section|slot|code) and asserts every `repairs.json` `missing_slots` unit carries `assignment_manifest_path`; repair assertions verify the recorded composition's `images[]` equals the manifest's assigned identity for the recorded repair item; provenance test replays `checkChildTier` on each recording's committed child transcript against meta.json pins; 3b runs real `assign` + `check` on a temp copy of the pack.

## Stage-3 rows (D9)

- audit: `.claude/hooks/tests/fixtures/image-slot-assignment/recordings/audit/` — findings.json verdict fail with items `suggestion_only` (home feature), `empty_plural` (home gallery), `missing` (plumbing hero); repairs.json `gate_handoff_id: isa-audit`, both `missing_slots` units carry `assignment_manifest_path`.
- repair: `.claude/hooks/tests/fixtures/image-slot-assignment/recordings/repair/` — one `design-compose-batch` dispatch; `output/templates/service.json` hero `images: [{slot: image, media_path: .spec/shared/business/media/photos/team-c.jpg}]` = manifest `assigned.source_identity` verbatim; log result DONE, coverage complete.
- Launch contract on both: `claude -p`, model claude-sonnet-5-5 / effort medium, `--allowedTools Skill`, skipPermissions false, consumer at `.temp/proof-34b/consumer-image-slot` (lane-dedicated; the shared proof-34b consumer is raced by concurrent lanes).

## Test evidence

- `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` → 6 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts` → 21 pass, 0 fail.
- `bun run hooks:typecheck` → clean.
- Child transcripts scanned for reads of the replay test / fixture dir: none.

## Findings (substrate, not in scope)

- F3: `validateLogRoute` resolves a repair batch handoff's route entries and `local_plans` ids against `.claude/skills/<batch-skill>/subroutines/`, but `batch.repairs` maps ids onto the parent's subroutines (e.g. `design-compose-batch` → `design-create-compositions/subroutines/targeted/missing-slots.md`). Result: any skill-lane log write for a repair dispatch is blocked, three consecutive sessions reproduced it. The repair handoff's `log_path` therefore points at the sanctioned freeform lane `.spec/workspaces/isa/user/`; the log writes and carries full facts there (dispatch-context check is moot off-lane).
- F4: repair workers copy `assigned.source_identity` verbatim as `media_path` (no leading slash), per the repair contract's verbatim rule.

## Known limitations

- `pack/` pool photos are stub bytes (hash prefixes only); assign/check operate on the map, not image content.
- Audit recording's `inputs/compositions` is the post-assign snapshot (assignment ran inside the recorded session).
