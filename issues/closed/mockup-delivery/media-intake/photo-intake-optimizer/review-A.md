# Review A: photo-intake-optimizer (check.review)

Base: 495ef81382c71efdce5e5c8152909bef77c7bf7b
Reviewed head: 0eb294a65
Scope: full diff base..head (34 files) against plan D1-D13, brief C1-C9,
design exclusions, report claims, and live contracts. No AREA.md in diff.
Peer review not read (blind).

## Verification evidence

- Reran targeted suites at head: photo-intake-optimizer 7/7, business-write
  12/12, validate-photo-intake 8/8, resolve 3/3, spine 2/2 (32/32 combined).
- Full `hooks:selftest` green at implement end (2962 pass, 0 fail); the only
  post-selftest commit touches one test import, rerun green (8/8).
- `hooks:typecheck`, strict tsc on the optimizer, `test_changed`
  (parity+contracts), `skills:scan` all exit 0 (checked during implement;
  no code change since except the import fix and empty trailer commit).
- Re-record legitimacy: receipt pins source_revision fa11195a2 (on branch)
  and skill tree 2d40e32; no later commit touches design-create-components;
  checker replays `{"pass":true}`; check-shape-inline-trace.test.ts 9/9.
- F1/F2 below were each reproduced live (see traces).

## Fixes

### F1: animated PNG is flattened to its first frame instead of excluded

- Source: real user content — an APNG upload (`.png` extension) into
  `media/photos/`. APNG is the standard animated-sticker/loader format.
- Trace: the D4 probe checks `(meta.pages ?? 1) > 1` only
  (photo-intake-optimizer.ts). sharp's Metadata docs list pages support for
  "TIFF, HEIF, PDF, animated GIF and animated WebP" — APNG absent. Verified
  live: a valid hand-built 2-frame APNG reports
  `format: png, pages: undefined` under the repo's sharp 0.35.4, so the
  optimizer converts frame one to a static WebP with no excluded entry and no
  triage hold. (Animated WebP verified covered: pages 2 via an
  ImageMagick-authored fixture.)
- Consequence today: supplied animation silently dropped while approval
  passes — worse than the unsupported-only case the brief calls out, because
  there is not even a hold.
- Hits: C5 (animated images hold approval), D4 (probe catches APNG), design
  "animated images are not converted".
- Repair direction: scan PNG chunks for `acTL` before IDAT and exclude on
  presence; test with a hand-built APNG (assert `pages === undefined` on the
  fixture itself so the test proves the probe gap is closed, not the ext gate).

### F2: package-qualified blueprint reference bypasses the approval gate

- Source: real operator/orchestrator action — entering the blueprint by its
  supported qualified reference (e.g. `website/local-business-website`).
  Traced live: `resolveBlueprint` accepts a packageName form
  (blueprint-resolution.ts); `enter-blueprint.ts` takes the raw arg;
  `enterBlueprintChecked` writes `input.blueprint` verbatim into state.md.
- Trace: the D9 hunk matches `PHOTO_INTAKE_BLUEPRINTS.has(
  phaseResolution.blueprint)` with bare names only, and
  `parseEffectivePhases` returns `snapshot.blueprint` verbatim. A qualified
  entry therefore skips `evaluatePhotoIntakeGate` entirely.
- Consequence today: info-gathering approved with no photo result at all.
- Hits: C4.
- Repair direction: match on the blueprint slug (last `/` segment); add one
  qualified-blueprint refusal case to validate-photo-intake.test.ts.

## Nits

### N1: directory walks follow symlinks (optimizer + validator)

- Concern: both `walkFiles` use `statSync(...).isDirectory()`, so a symlink
  loop in the intake would recurse forever at run/approval time.
- Deferred: no realistic intake contains a loop; exposure is read-only (no
  write primitive follows the walk).
- Promotes: a hang report or a symlink-heavy intake fixture.

### N2: resolve test's `output_path` assertion passes vacuously

- Concern: `photo-intake-resolve.test.ts` case 3 passed on the pre-edit docs
  (the literal already occurred elsewhere), so it does not prove the D12 rule
  text landed; cases 1-2 carry C8.
- Deferred: C8 is covered; tightening risks prose coupling.
- Promotes: a doc edit that drops the rule while keeping the literal.

### N3: duplicated walk/filter logic in optimizer and validator

- Concern: two `walkFiles` plus near-identical dotfile filters can drift
  (predicates already differ cosmetically).
- Deferred: both sides are test-covered and behaviorally equal today.
- Promotes: a divergence bug between run-time and approval-time membership.

## Notes (not findings)

- Report claims verified against reruns; base/head recorded correctly.
- No doc made stale by the diff outside owned paths; sibling-owned
  composition/kit references to `media/photos/` belong to image-slot-assignment
  per the design's rule owners.
- No `issues/` paths on the branch; lock diff is one line.

## Verdict

fix (F1, F2 block; N1-N3 deferred)
