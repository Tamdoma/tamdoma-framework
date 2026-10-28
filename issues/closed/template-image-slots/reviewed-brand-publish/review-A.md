# Review A: reviewed-brand-publish

Base `d9d9d7b25018e9422ca4109fdea1ca1060d219bf`; reviewed head `451f91e1b2fee9191999110fdc639102f5a95c1b` (commits `b97f72965` tests-first, `451f91e1b` product+docs).

## Evidence

- `check smp-tests: 0 implementation/check-smp-tests-1793157361021-2611986.log` — 39 pass / 0 fail on head.
- `check spine-s6: 0 implementation/check-spine-s6-1793157368382-2613575.log` — 3 pass / 0 fail on head.
- `akrogon verify` green: run `e08821c5-c324-45fd-a189-702fa7e153f2` on `451f91e1b`.
- Diff inspected live: `git diff d9d9d7b25..HEAD` (5 files, stat above). Brand lane moved before the assignments loop verbatim (membership filter, encode predicate, push order unchanged); reviewed-miss branch adds the `brandByPath` exact-path lookup with `sourceHash` comparison before the existing bundle-miss throw; `Test-Change` trailers present on `b97f72965` for both touched test files.
- Docs: `site-media-map.md` `entries` line and `site-media-publish.md` rewrite-pass line updated in place; claims verified against the diff. No AREA.md touched; no other documented behavior changed.
- Criteria trace: C1/C2 proven by the new publisher test (verbatim → shared `/media/brand/06-nalazi.webp`, one files row, byte-change rejects); C3 refusal by name for outside-lane and missing-brand-file paths; C4 bundle precedence via `containedIdentity` before `brandByPath`; C5 real assign→map→publish→astro-build in stage 6 with `dist/shot/index.html` and dist bytes.

## Verdict: nits

No Fix findings: all five done-criteria have green proofs on the reviewed head, the diff matches plan D1–D4, `checks` (verify/cheap) is green, and planned tests ran through the planned commands.

### Nits

- **N1 — Non-member brand paths still refuse.** A reviewed assignment naming a file under `.spec/shared/business/brand/assets` that is not a planned brand-lane member (a `.webp`/`.svg`/`.gif` screenshot, or a chrome-named file that `BRAND_ENCODE_EXTS`/declaration skips) throws `SITE_MEDIA_DERIVATIVE_MISSING` as before. Realistic source: a reviewer drops an already-compressed `.webp` product screenshot — the leaf's exact use case — and publish fails by name. Deferred because no done-criterion covers non-PNG brand files (C1–C4 all exercise `.png`), and the design's open-for-plan note leaves membership as the resolved scope; the locked text's "exact contained path" phrasing could read wider. Promotion evidence: a real reviewed fill of a non-encodable/non-chrome brand file that must publish, or an amended criterion. Same looseness appears once in `site-media-map.md`'s updated `entries` line ("by its exact path under …/brand/assets"), mirroring the design wording.
- **N2 — Spine test mutates the shared stage-6 specRoot.** The new test writes `brand/assets/screenshots/06-nalazi.png` and a compositions dir into the `stage6Delivery()` spec root shared by sibling tests. No assertion breaks today (siblings use member lookups/`toContain`, never full-set equality, and no sibling passes `--compositions`), but a future exact-set assertion over map entries or files would silently see this leaf's additions. Promotion evidence: a sibling stage-6 test that asserts a closed set over the map, files, copied or rewritten lists.

No operator actions; no lesson lines touched; `learnings/LESSONS.md` not consulted as input.
