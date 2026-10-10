# Plan: photo-intake-optimizer

Mode: direct synthesis (`debate: no` in state.yaml; no positions or rebuttals exist).
Blocked-by `residue-triage` is satisfied: it merged 2026-10-08 and its API
(`buildTriageProblems`, `recordAnswer`, `residueDisposition` in
`.claude/hooks/infrastructure/residue-triage.ts`) is live in this worktree.

Credentials: none. `readiness.yaml` has empty inputs, the design names no
variable, and `akrogon status photo-intake-optimizer` prints no `Missing:`
lines. No human-only blocker.

## Read-first paths

- `.claude/hooks/AREA.md`, `.claude/skills/AREA.md` (commands, ownership)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`approveCheckpoint`, approval funnel)
- `.claude/hooks/validation/business-write-gate.ts` (`decideBusinessWrite`, narrow entry point)
- `.claude/hooks/infrastructure/residue-triage.ts` (triage API this leaf calls)
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (spine-test precedent to mirror)
- `learnings/LESSONS.md` 2026-09-28 repo-root-cache, 2026-09-26 shared-process ordering,
  2026-09-30 missing-deps-poison-tsc (all bite this leaf's test shape)

## Decisions

- D1: optimizer lives at `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`
  (importable module plus one CLI entry), invoked from the info-gathering step.
- D2: map path and shape verbatim from the design:
  `.spec/shared/business/media/web/photo-map.json` holding
  `{revision, recipe_version, entries[], excluded[]}` with entry fields
  `source_path, source_hash, output_path, output_hash, width, height, bytes,
  kind: photo | logo` and excluded fields `source_path, reason, action`.
  `RECIPE_VERSION = "1"`.
- D3: output name is `<stem>-<first 8 hex of sha256(repo-relative source path)>.webp`
  in the mirrored subfolder. Deterministic per source path, rerun-stable,
  unique for `team.jpg` vs `team.png`, independent of pool membership.
  Logos keep their exact filename, copied byte-for-byte into the mirrored subfolder.
- D4: eligibility gate is extension allowlist (`jpg, jpeg, png, tif, tiff, webp,
  avif`) plus a sharp metadata probe: `pages > 1` or animated frames means
  unsupported (catches APNG/animated WebP; GIF is already out by extension).
  Anything failing the gate lands in `excluded[]` with reason and action
  `export as JPEG`; originals untouched.
- D5: publish is stage-then-swap: convert into a fresh staging dir, write the map
  into it, rename over the managed tree, delete retired derivatives absent from
  the new map. A kill mid-run leaves the previous completed revision in place;
  the next run clears stale staging first. Staging dirs are never read as output.
- D6: current-ness = exact source membership + source hash + recipe version +
  verified output hash (validator re-hashes outputs). Refusal messages name the
  missing, stale (which of membership, source hash, recipe version, output hash)
  or failed result.
- D7: approval pass/fail on a current map: entries empty plus excluded empty
  passes (explicit no-photo result for a genuinely empty intake); any excluded
  entry with an open triage problem holds approval; excluded entries all answered
  `proceed` pass even with zero entries (operator-accepted, never counted as
  empty-intake success). Unsupported-only pools therefore hold until answered.
- D8: triage sync lives in the approval validator, not the optimizer. The
  optimizer only records `excluded[]`; the validator builds one triage problem
  per excluded source path (stable id per path, fix action `export as JPEG`)
  idempotently per map revision and reads answers via `residueDisposition`.
- D9: refusal point is `approveCheckpoint()` in `hook-state-checkpoint.ts`,
  checked before the gate clears and only when the gated phase is
  `info-gathering` in one of the four blueprints. It returns the existing
  invalid-gate shape so the message surfaces through `checkpoint-resolution-blocked`.
- D10: write-gate entry in `decideBusinessWrite`, before the info-gathering
  blanket allow: optimizer-attributed writes (agent id carrying the declared
  optimizer output) are allowed only under
  `.spec/shared/business/media/web/photos/` or equal to `photo-map.json`, and
  refused anywhere else.
- D11: `sharp` pinned as `"sharp": "^0.35.4"` in `dependencies` (caret matches
  file style; 0.35.4 matches the lockfile's already-resolved optional dep),
  then `bun install` to promote it to a direct dep.
- D12: `media_path` consumers point at the managed tree. README "Best For"
  resolution: look up the named original filename against map entries by source
  basename, then use that entry's `output_path`. Consumers never glob originals.
- D13: this leaf creates `.claude/hooks/tests/media-intake-spine.test.ts`
  (verified: no media spine file exists, all five sibling stage owners are still
  in `plan.synthesis`). Stage 1 runs real on generated fixtures; stages 2-6 are
  labelled hand-written stand-ins this leaf's successors replace.

## Needed interfaces (all live, no new contracts)

- `approveCheckpoint()` / `resolveCheckpointGate({action})` for the refusal hook (D9).
- `decideBusinessWrite({filePath, operation, agentId})` for the narrow entry (D10).
- `buildTriageProblems`, `residueDisposition`, `recordAnswer` for unsupported holds (D8).
- sharp `metadata()` (orientation, pages, format, space) and `webp({quality: 80,
  alphaQuality: 100})` with `rotate()` (EXIF first), `resize({width: 1920,
  withoutEnlargement: true})`, `toColorspace('srgb')`.

## Units and waves

Wave 1 (disjoint paths, no shared resource, no prerequisites):

- U1 optimizer core. Owns `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`,
  `.claude/hooks/tests/photo-intake-optimizer.test.ts`, `package.json` + `bun.lock`
  (D11 only). Proves C1, C2, C3-tree, C5-detect, C6. Fixtures generated in-test
  with sharp (EXIF-rotated JPEG, 4000px transparent PNG, CMYK JPEG, 16-bit TIFF,
  WebP, AVIF, HEIC-stub/animated-GIF/multipage-TIFF for exclusion, logos/);
  expected dimensions and hashes computed independently of the optimizer.
  Prerequisite of U2, U4, U5. Shared test resource: none.
- U3 write-gate entry. Owns `.claude/hooks/validation/business-write-gate.ts`
  (D10 hunk only) and its cases in `.claude/hooks/tests/business-write-process.test.ts`.
  Proves C7. Prerequisite of none. Shared test resource: none.

Wave 2 (each needs U1's landed map format; mutually disjoint, no shared resource):

- U2 approval gate. Owns `.claude/hooks/validation/validate-photo-intake.ts` (new),
  the D9 hunk in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`,
  the info-gathering step text in the four blueprints (paths under Docs),
  `.claude/hooks/tests/validate-photo-intake.test.ts` (new, drives the real
  `resolveCheckpointGate({action: 'approve'})` path). Proves C3-refusal, C4, C5-hold.
  Needs U1 first. Shared test resource: none.
- U4 consumers. Owns the four consumer docs (paths under Docs) plus resolution
  cases in `.claude/hooks/tests/photo-intake-resolve.test.ts` (new). Proves C8.
  Needs U1 first. Shared test resource: none.
- U5 media spine. Owns `.claude/hooks/tests/media-intake-spine.test.ts` (new) and
  `.claude/hooks/tests/fixtures/media-intake/` (stage-1 real fixtures plus
  labelled stand-ins for stages 2-6). Proves C9. Needs U1 first.
  Shared test resource: none.

Ordering rule applied: U2/U4/U5 each import U1's map format, so they sit one wave
later; U1 and U3 share no paths and no test resource, so they share wave 1.

## Docs affected

- `.claude/workspaces/website/blueprints/local-business-website.md`: info-gathering gains the optimizer step and approval precondition.
- `.claude/workspaces/website/blueprints/national-brand-website.md`: same step text.
- `.claude/workspaces/website/blueprints/ecommerce-website.md`: same step text.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: same step text.
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`: source switches to the managed tree.
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`: `media_path` resolves to the managed tree.
- `.claude/skills/design-create-mockup/subroutines/prep/page-planner.md`: inventory and README lookup go through the map.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`: inventory and README lookup go through the map.
- Human docs: none affected.

## Acceptance criteria (brief order; each maps to proof)

- C1 recipe fidelity (U1). Proof: `bun test --isolate ./claude/hooks/tests/photo-intake-optimizer.test.ts`.
  Catches: wrong orientation/size/colorspace/metadata handling, hash mismatch,
  original mutation. Size: minutes (sharp fixture generation). Rerun when the
  optimizer or recipe changes.
- C2 deterministic unique names (U1). Proof: same file. Catches: `team.jpg` /
  `team.png` collision, rerun instability. Size: seconds within the same run.
  Rerun when naming logic changes.
- C3 exact-set plus crash safety (U1 tree behavior, U2 refusal of unfinished).
  Proof: same file plus `bun test --isolate ./claude/hooks/tests/validate-photo-intake.test.ts`.
  Catches: retired derivative left behind, partial revision approved. Size: minutes.
  Rerun when publish/swap or validator changes.
- C4 approval refuse/pass in all four blueprints (U2). Proof: validator test file
  above, one case per blueprint plus empty-intake pass. Catches: missing/stale/failed
  result approved, empty intake blocked. Size: seconds. Rerun when validator or
  blueprint step text changes.
- C5 unsupported triage hold (U1 detection, U2 hold/release). Proof: both files
  above. Catches: HEIC/animated/multipage converted or silently dropped,
  unsupported-only pool passing as empty, hold not releasing on operator answer.
  Size: seconds. Rerun when gate list, probe, or triage sync changes.
- C6 logos byte-identical (U1). Proof: optimizer test file. Catches: logo
  recompressed, renamed, or hash-mismatched. Size: seconds. Rerun when copy path changes.
- C7 write-gate narrow entry (U3). Proof: `bun run hooks:selftest`.
  Catches: optimizer writes outside tree/map allowed, writes inside refused.
  Size: minutes (full suite). Rerun when the gate changes.
- C8 map resolution (U4). Proof: `bun test --isolate ./claude/hooks/tests/photo-intake-resolve.test.ts`.
  Catches: README mapping resolving to originals, `media_path` listing originals.
  Size: seconds. Rerun when consumer docs or resolution rule change.
- C9 media spine stage 1 real (U5). Proof: `bun run hooks:selftest`.
  Catches: spine missing, stage 1 not real, stand-ins unlabelled. Size: minutes.
  Rerun when the spine or stage 1 changes.

Not a slow-run leaf: no restart boundaries needed.

## Verification (leaf scope only; no added merge checks)

1. `bun install` first (a missing `node_modules` poisons every compiled check).
2. `bun test --isolate ./claude/hooks/tests/photo-intake-optimizer.test.ts`
3. `bun test --isolate ./claude/hooks/tests/validate-photo-intake.test.ts`
4. `bun test --isolate ./claude/hooks/tests/photo-intake-resolve.test.ts`
5. `bun test --isolate ./claude/hooks/tests/media-intake-spine.test.ts`
6. `bun run hooks:selftest` (C7, C9, no regressions; `--isolate` is authoritative)
7. `bun run hooks:typecheck`, `bun run skills:typecheck` (new files clean)
8. `bun run contracts:verify` (blueprint/consumer doc edits consistent)

## Open limitation (preserved, not solved here)

Stand-in fixtures for spine stages 2-6 are provisional: sibling owners are all
still in `plan.synthesis`, so their output formats are unknown and this leaf's
stand-ins assert shape only loosely. Each owner replaces its stand-in on landing.

## Implementation notes (2026-10-09)

- The proof commands above misspell the test dir as `./claude/`; the real path is
  `./.claude/`. Workers run `bun test --isolate ./.claude/hooks/tests/<file>` from
  the repo root (refines Verification; no decision changed).
- U4's resolution test asserts fixed literal paths (managed tree, `photo-map.json`)
  in the four consumer docs, never prose wording, per the discovery-prose-assertions
  lesson (refines D12; no decision changed).
- U1's test resets the repo-root cache around its temp spec root per the
  operator-photos-repo-root-cache lesson (refines U1; no decision changed).

## Implementation notes (2026-10-09, check.fix)

- B-F1 (second pass): the complete-prev design still left mixed live states
  at inter-rename kills, so the mechanism was replaced per B's re-check
  direction (plan/design change reserved for A): prepare-then-switch. New
  outputs land in the live tree under content-derived names via temp file
  plus atomic rename, so the previous map and every previous output stay
  readable with old hashes until the single atomic map rename flips the
  revision; retired outputs are removed after the switch and recovery is
  temp-litter removal. Staging/prev machinery removed. D3's tag is now
  sha256(source path + NUL + source bytes): deterministic, unique per
  source path, rerun-stable (design Taken preserved; formula changed).
  Fixed public paths, initial publication, write-gate contract (optimizer
  writes stay under the tree or equal the map; script-internal temps are
  dotfiles beside their targets) and validator currentness checks are
  unchanged. No existing pools exist (unmerged). Kill-boundary tests
  K1/K2/K3/K4 prove each interruption point.
- B-F1 logos (third pass): same-filename logo bytes stage to hidden temps
  during prepare and rename into exact names only after the map switch, so
  old logo bytes stay readable with old hashes until the switch. K5/K6
  prove both boundaries. Byte-identical output (C6) preserved.
- B-F1 logos final (fourth pass): exact-name placement still split the
  switch (new map plus old logo bytes), so logos now take content-derived
  names with the original extension and bytes, placed during prepare like
  photos. One map rename publishes every output; K6 asserts the complete
  new revision pre-recovery. Brief/design require byte-identity, matching
  hashes and deterministic unique names per path — all preserved; exact
  logo filenames were a plan-level reading, revised under B's direction.
- B-F2: consumers read Best-For mappings from the source intake README
  (`media/photos/README.md`) and resolve through the map via the new
  `resolveMappedOutput` helper; managed tree carries derivatives only.
  Refines D12; no decision changed.
- B-F3: change-list extension (missing planned integration under D12): the
  media_path single owner (`input-resolution.md` Step 2.6) now resolves to
  the managed tree, and the shared discovery photo/logo rows inventory
  managed files. Refines D12's consumer scope; no decision changed.
