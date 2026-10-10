# Implementation report: image-slot-assignment

Base: 9722632da1f732838e7a627376ec23a97ad38ad5
Head: see `git log -5` on the leaf branch.

## Changed files and reasons

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — shared assignment stage. `assign` resolves every declared image slot into `<compositions_dir>/assignment-manifest.json` (mockup `media_path` kept verbatim with `pool_revision: 'reviewed'` and a sha256 of real bytes; unfilled slots pool-picked, logos excluded, first-unclaimed-per-slot across entities so `source_identity` never repeats), normalizes singular `image` to `images`, expands templates via `resolveFamilies`. `check` is the single gap predicate (`missing`, `suggestion_only`, `empty_plural`, `empty_pool`, `shared_identity`) over composition and wired domains. CLI mirrors `family-membership.ts` contract.
- `.claude/hooks/tests/image-slot-assignment.test.ts` — 15 boundary tests covering every gap code, normalization, reviewed-`media_path` preservation, pool revision recording.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — Step 0 runs `assign`; image checklist rows replaced by `check` gap reporting (`page <p> section <s> slot <slot>: <code>` per item); Unit Derivation carries `assignment_manifest_path`; inputs table gained manifest/writer-manifest/secondary/pool-map resolutions.
- `.claude/skills/design-compose-batch/SKILL.md` — `reads.create` and `reads.repair` gained `assignment_manifest_path`.
- `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md` — image-slot items fill `images[]` from the manifest entry keyed by page/section/slot; never `suggestion`.
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — manifest contract emits `assignment_manifest_path: null` on every unit (manifest cannot exist at create time).
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` — Step 6 recheck via `check --data`, HALT map incl. `IMAGE_SLOT_RECHECK_FAILED`, Validation line.
- `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js` — `runImageSlotRecheck` spawnSyncs the shared check CLI when `assignment-manifest.json` exists; maps gaps to `IMAGE_SLOT_UNASSIGNED`/`IMAGE_SLOT_SHARED_IDENTITY`/`IMAGE_SLOT_RECHECK_FAILED`.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — recheck call after both loops.
- `.claude/skills/dev-build-astro/kit/contracts.md` — recheck contract in the SectionImage block.
- `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` + 3 new fixtures — recheck cases inside the existing test surface.
- `.claude/hooks/tests/media-intake-spine.test.ts` — stage 3 real (recording replay + real `assign`/`check`), stage-3 stand-in deleted, STANDINS entry removed.
- `.claude/hooks/tests/fixtures/image-slot-assignment/` — criterion-8 fixture pack, `scripts/capture.ts`, `recordings/{audit,repair}/` with meta.json (model, date, revision, capture command), transcripts, hook captures, outputs.
- `.claude/hooks/tests/apply-change-routes.test.ts`, `batch-size-fit.test.ts`, `finished-site-review.test.ts`, `fixtures/composition-spine/oversized/manifest.yaml` — carry the new required `assignment_manifest_path` read key (null on create units, materialized path on staged repair units).

## Commands run

- `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` — 15 pass, 0 fail
- `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/image-slot-assignment.test.ts` — 21 pass, 0 fail
- `node .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` — 18 pass (15 existing + 3 new recheck fixtures)
- `bun test` on apply-change-routes + batch-size-fit + family-resolver + finished-site-review — 73 pass, 0 fail
- `bun run hooks:parity` — 23 pass, 0 fail
- `bun run contracts:verify` — ok (pre-existing warnings on unrelated backlink files)
- `bun run hooks:typecheck` — clean (worker-reported on U1/U4)
- `bun run hooks:selftest` — 3050 pass, 0 fail, 5 todo, 211 files, ~121.6s (wall ~2.0 min)
- Two real `claude -p` captures: audit run ~9:39Z and repair run ~10:03Z on 2026-10-09 via `fixtures/image-slot-assignment/scripts/capture.ts` (sonnet-5-5 medium parent, opus-5-5 child, `skipPermissions: false`); each under its 30-min session budget, tier checks pass, recordings committed with meta.json.

## First red and repair

`hooks:selftest` first lane run: 4 fails (`apply-change-routes` missing_slots case, `batch-size-fit` design-compose-batch, `family-resolver` oversized manifest, `finished-site-review` per-producer repair staging) — all `batch-missing-read: ... assignment_manifest_path` because `check-batch-reads` requires every `reads` key present per unit mode. Repaired by emitting `assignment_manifest_path: null` on create units and a materialized manifest path on repair units (in-repo fixtures and the planner contract). Second run: 0 fail. No base-run needed — the cause was in the leaf diff.

## Done-criteria mapping

1-4, 6: `image-slot-assignment.test.ts` (all gap codes incl. suggestion-only, empty plural, per-card missing, template entity, empty pool, shared identity, normalization).
5: `assign` preserves reviewed `media_path` verbatim + `pool_revision` recorded; test + recording.
7-8: recorded audit `findings.json`/`repairs.json` — per-gap items and `assignment_manifest_path` on `missing_slots` units; replayed in `media-intake-spine.test.ts`.
9: `recordings/{audit,repair}/` with meta.json provenance; replay asserts the real checker reproduces the gap set and the repair output holds the manifest `source_identity`.
10: stage-3 stand-in deleted; `media-intake-spine.test.ts` runs the stage real under `bun run hooks:selftest`.

## Known limitations / Nits

- Substrate finding (not leaf-owned): `validateLogRoute` resolves a repair dispatch's route entries under `<batch-skill>/subroutines/` while `batch.repairs` ids map to the parent skill's subroutines — skill-lane log writes for repair dispatches are blocked (reproduced 3× by the U4 worker; workaround used the sanctioned `.spec/workspaces/isa/user/` log lane). Worth an upstream issue.
- Recordings pin instructions as run once; later instruction edits re-record per the spine rule.
- `check` wired domain omits `--pool-map`: `empty_pool` is a composition-domain signal; at recheck, absent bytes report `IMAGE_SLOT_UNASSIGNED`.

## Unverified criteria

None — every criterion has committed evidence inside `bun run hooks:selftest` plus the committed recordings.

## 2026-10-09 check.fix (slot A, F5)

`review-B.md`'s `Handed to A`: F5 — a manifest pick satisfied the composition fill obligation, so post-`assign` `check` reported 0 gaps on suggestion-only slots (`checkComposition` in `image-slot-assignment.ts` continued on `manifestEntry` before inspecting `decl.fill`).

- `ff1f02340` fix — manifest entries now only feed `fills` for `shared_identity` bookkeeping; the gap branch runs whenever the slot itself holds no `media_path`. Updated the two stale expectations that assumed picks fill compositions (`CLI check exits 0...`, wired-join test now writes the repaired template shape), plus a new F5 regression test asserting picked-but-unfilled slots still gap (`image-slot-assignment.test.ts`).
- `854e7a009` test — re-recorded `recordings/{audit,repair}` via `scripts/capture.ts` (two real `claude -p` launches, provenance in meta.json): the buggy checker had suppressed the manifest-covered `about` gap in the recorded findings, so the audit/repair artifacts were re-captured under corrected semantics. `findings.json` now names all four real gaps.

Proof: `image-slot-assignment.test.ts` 20/0, `media-intake-spine.test.ts` 7/0, `verify-image-prop-wiring-fixtures.js` 18 pass, `hooks:typecheck` clean, `bun run hooks:selftest` 3056 pass / 0 fail / 5 todo (211 files, ~123s).

## 2026-10-09 check.fix round 2 (slot A, F5 template half)

B's re-check held the template half of F5: the documented repair wrote one entity's `source_identity` into the shared template section's `images[]`, extraction preserved it verbatim to every member, and the composition checker's `decl.fill` satisfaction made that fan-out invisible.

- `5ab432e3d` — template slots now bind per entity through the assignment manifest end to end:
  - `image-slot-assignment.ts` check: template-decl slots are satisfied by their manifest entry, never by a shared-section `media_path`; custom slots still need real `media_path`. The shared identity predicate keeps comparing the manifest picks.
  - `image-slot-assignment.ts` assign: a shared template `media_path` is inert — it produces no reviewed manifest entry and claims no pool identity; each entity gets its own pool pick. Template docs skip the singular-to-plural writeback for the same reason.
  - `extract-template-family.ts`: member `images[]` resolve `media_path` from `assignment-manifest.json` (sibling of `templates/` or the composition dir) by `<member>|<consumer>|<slot>`; template-authored `media_path` is dropped.
  - `missing-slots.md`: template items write nothing to the shared section; the manifest entry is verified and logged. `content-extraction.md` Step 3b documents the member-binding rule.
  - `pass-three-families` fixture gains an `assignment-manifest.json` and its golden now shows the member-bound path.
  - Spine: the recorded-repair recheck drives real `extract-template-family`; a new two-member test runs assign → repaired-shape assertion → extraction → wired recheck → second `assign`+`check` proving distinct picks persist with no shared_identity and no reviewed conversion.
  - `recordings/repair/` re-captured (real `claude -p`): the repaired `service.json` carries no `media_path`.
  - `plan.md` D5/D7 revised to the manifest-binding contract (B's "plan-change" handoff item).

Proof: `image-slot-assignment.test.ts` 21/0, `media-intake-spine.test.ts` 8/0 (incl. two-member chain), `verify-extract-template-family-fixtures` all pass, `verify-image-prop-wiring-fixtures` 18 pass, `hooks:typecheck` clean, `bun run hooks:selftest` 3058 pass / 0 fail / 5 todo (211 files, ~123s).
