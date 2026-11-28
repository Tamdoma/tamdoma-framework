# Review A: section-reader-walk-port

- Base: `11baee480a` (AKROGON_BASE)
- Reviewed head: `61b9bc421` (commits `64301e0197` tests, `fc37f2eb19` port, `61b9bc421` trailer-only)
- Verdict: **ready**

## Verification evidence (independent of report.md)

- `git -C <Buffalo> show 6159d9942:website/src/utils/section-content.ts` diffed against `test/section-reader/canonical-buffalo-section-content.ts`: **byte-identical** (local read-only `git show`, same operation class as the leaf grant; no credential).
- `canonical-buffalo-section-content.ts` vs `kit/section-content.ts`: exactly one line differs — `export type Surface = 'canvas' | 'mist' | 'brand' | 'deep';` → `export type Surface = string;`. Criterion 1 met byte-exact.
- `cmp`: `stage11-site/.../section-content.ts` and `schema-spine/fixture-site/.../section-content.ts` both equal the kit file; `schema-spine/recordings/worker/output/.../section-content.ts` differs and the leaf diff touches nothing under `recordings/` (criterion 5).
- Fixture provenance replayed: `buffalo-kenmore-services-grid.json`'s `services-grid` + page frame byte-equal `27035ebad:website/src/data/home/kenmore.json`; `buffalo-agent-shaped.json` byte-equal `ba79aa88e:.../kaisertown.json` (`services-grid`, `testimonials`) and `27035ebad:.../mice.json` (`service-intro`). Both hold the #806/#821 pre-normalization shapes the criteria name.
- Kept green runs on the reviewed head: `check-section-reader-tests-1795519282460-368923.log` (12/12), `check-composition-spine-1795519286098-369077.log` (110/110), `check-schema-spine-1795519293777-370132.log` (35/35), `akrogon verify` receipt green on `fc37f2eb19`.
- `Surface` consumer check: no repo code pins the four union literals (`grep` for `'canvas'|'mist'|'brand'|'deep'` hits only unrelated uses); `surfaceStyle` builds `--surface-<name>` vars from any string — the widening is behavior-compatible.
- `Test-Change:` trailers: `61b9bc421` cites both fixture-copy paths with criterion 5 as source (later trailer-only commit, the allowed exception); new test/fixture paths were recorded at the plan.synthesis move, so `64301e0197` needs none.
- No `AREA.md` in the diff; no doc page's described behavior changed: `kit/README.md` §`section-content.ts` and `page-assembly.md`'s helper list name `sectionParts`/`sectionBody`/`sectionProse`/`itemText`/`firstLink`, all still present and unchanged; `normalizePage` guidance is deferred to page-data-spine-rerecord by design (locked exclusion).
- Report runs the commands plan.md names on the stated head; no test, runner or fixture changed after its green run.

## Fixes

None.

## Nits

- N1 — `expect(read(RECORDED_COPY)).not.toBe(kit)` proves "differs from kit", not "equals the recorded bytes"; a stray rewrite of the recorded file to any third content would still pass. Deferred: the leaf diff provably doesn't touch the file (git diff empty under `recordings/`), so nothing breaks today; promotion evidence would be a mutation the current assertion cannot catch, or the rerecord leaf landing without updating this expectation.
- N2 — `biome lint` reports 12 warnings on the three ported files (`.reduce` spreads, optional chains), identical to the canonical fixture's warnings and exit 0. Deferred: criterion 1 locks the file byte-exact, so touching them would be a defect; lint is warnings-tolerant (`lint` exits 0).

## Operator actions

None.
