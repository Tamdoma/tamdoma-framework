# Review A: undersized-photo-hold

Base `89cec7291`, reviewed head `3205c36a8`. Debate was off (`debate: no`), so no position/rebuttal artifacts exist — expected.

## Scope

Diff = 2 files: `.claude/hooks/validation/validate-photo-intake.ts` (+31/−2), `.claude/hooks/tests/validate-photo-intake.test.ts` (+148/−7). Matches plan W1.U1 exactly; no other surface touched. Design exclusions respected: optimizer, `RECIPE_VERSION`, map schema fields written by the optimizer, satellite photos and `site-media-publisher`/`image-slot-assignment`/`mockup-bundle` readers all untouched (they read the file, which does not change shape for maps it already writes).

## Judged against the diff

- `isMapEntry` requires numeric `width`/`height` and `kind` in the literal union → the failed-result refusal with the rerun message covers criterion 4; `bytes` stays unrequired, matching the design ("must also require numeric `width`, `height` and `kind`" — nothing else).
- `sizeLeftoversFor` runs after every stale/membership check (design order requirement); `kind === 'photo'` exempts logos at any size (criterion 3); `Math.max(width,height) < 1920` is the literal longest-side floor (criterion 3 edge covered by DC3's 1919/1920 pair).
- `evidence_revision` = live source sha256: replaced bytes → stale refusal first, then a new problem id after rerun; unchanged bytes → same id, recorded proceed keeps answering (criterion 2). Verified live: DC2 green on head.
- `uncertainty: ''` → `recommend` returns `fix`, resolving the design's open question as planned.
- Hold message (gate `holds` join) carries location, `WxH` and "full-size original" (criterion 1); DC1 asserts all three across the four blueprints.

## Tests vs criteria

Every done-criterion has a real approve-path test (`resolveCheckpointGate({action:'approve'})` over `runPhotoIntake` output). DC3 asserts literal 1919/1920 boundaries, not the implementation constant. Missed F4 reseed at plan time was caught by the suite run and corrected in `3205c36a8`; the DC2 assertion correction (`a4262cb17`) cites real observed output. `Test-Change:` trailers present on every test-touching commit.

## Verification evidence

- `check photo-gate-suite: 0` — `check-photo-gate-suite-1792844410499-212836.log`: 15 pass, 0 fail (content identical to committed head `3205c36a8`)
- `akrogon verify` → `verify cheap: 0` `check-cheap-1792844464369-230088.log`, `verify leaf 3205c36a8…: green`
- Earlier red runs recorded in report are the plan's intended reds plus two real corrections; consistent trail, nothing inconsistent.

## Docs / AREA.md

No AREA.md in the diff. Changed behavior (gate hold contents) is documented nowhere in `docs/`, `.claude/README.md`, or subroutine docs; `resolve-assets.md` describes the map file, which is unchanged. No documented behavior changed.

## Findings

### Nits

- N1 (report only): plan.md lists per-criterion `bun test -t 'DCn'` commands; the implementation recorded a combined `-t 'DC'` run covering all five tests plus the whole-file suite run. Same tests, same cases, green — recorded as a proof-recording nit, not a defect.

No Fixes. No operator actions.

## Verdict

`ready`
