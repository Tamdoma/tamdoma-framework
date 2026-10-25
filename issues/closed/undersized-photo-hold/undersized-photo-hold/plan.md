# Plan: undersized-photo-hold

Direct synthesis (`debate: no`) from brief and locked design. One file is modified: `.claude/hooks/validation/validate-photo-intake.ts`; one file is test-modified: `.claude/hooks/tests/validate-photo-intake.test.ts`.

## Read-first

- `brief.md`, `design.md` (this leaf)
- `.claude/hooks/validation/validate-photo-intake.ts` — the gate; `isMapEntry`/`parseMap`, `leftoversFor`, `evaluatePhotoIntakeGate` loop over `map.entries`
- `.claude/hooks/infrastructure/residue-triage.ts` — `LeftoverInput`, `buildTriageProblems`, `residueDisposition`, `recordAnswer` (`'good enough'` = proceed; `'fix'` = routed)
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — `PhotoEntry` already writes `width`, `height`, `kind: 'photo'|'logo'`; `isLogoPath` = a `logos/` path segment; resize `{width:1920, withoutEnlargement:true}` so sources under 1920 pass through unresized
- `.claude/hooks/tests/validate-photo-intake.test.ts` — the approve-path boundary: `resolveCheckpointGate({action:'approve'})` over `runPhotoIntake` output on a temp root
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:364` — the gate's call site inside approve
- Lesson applied: `bun test` needs a `./`-prefixed path or it name-filters (learnings 2026-09-13)

## Decisions

- D1 Floor: exported `PHOTO_MIN_LONGEST_SIDE_PX = 1920` in `validate-photo-intake.ts`. Undersized ⇔ `Math.max(width, height) < 1920` on the map entry's post-rotate dimensions (design Q2-2a). Optimizer untouched (Q3-3a).
- D2 Parser: `MapEntry` gains `width: number`, `height: number`, `kind: 'photo'|'logo'`; `isMapEntry` requires numeric `width`/`height` and `kind` in that literal union (design: map parser requires all three). Any entry failing produces the existing failed-result refusal `photo intake result failed: … rerun the photo intake optimizer` — same message as today; the message already names the rerun, satisfying done-criterion 4.
- D3 Size leftover: entries with `kind === 'photo'` and longest side < 1920 each contribute one `LeftoverInput` built the way `leftoversFor` builds excluded leftovers: `location: entry.source_path`, `obligation: 'photo-intake-size'` (own name, per design), `effect` naming the photo, its `width x height` dimensions and the request for the full-size original; `evidence` repeating the same identification; `evidence_revision: sha256File(source)` so a replaced photo is a new problem and an unchanged one keeps its recorded answer; `uncertainty: ''` keeps `recommend(item)` → `fix` (decides the design's open question: default recommendation is fix — ask for the original first).
- D4 Ordering: size leftovers build only after the existing stale/membership checks pass (map parse → recipe version → per-entry source/output hash → output membership → excluded membership → source membership). They are appended to the `leftovers` array alongside the excluded leftovers and flow through the unchanged `buildTriageProblems`/`applyTriageProblems`/`residueDisposition` loop; hold text joins the same `holds` list.
- D5 Test reseed (design: every seeded photo is a 20×20 `solidPng`): tests whose point is approval get a `largePng` fixture (2500×900 PNG source → 1920-wide derivative): `C4: current result approves and advances`, `C5: unsupported upload holds approval until the operator answers` (seed `ok.png` large), `C5: a fix answer holds until the pool is repaired and rerun` (seed `ok.png` large and the repair photo `old.jpg` large). No expectation is weakened. Suites checked for the design's open question — every other file using `resolveCheckpointGate` (hook-state, manual-gate-entry, manual-phase-close, phase-advance-decisions, step-commit-*, validate-video-intake) never seeds `media/photos` or a photo-map, so the photo gate never runs or refuses earlier there; `media-intake-spine.test.ts` runs `runPhotoIntake` directly and never approves. Only this file is affected.
- D6 Proof boundary: all new tests drive the real `resolveCheckpointGate({action:'approve'})` path per blueprint, `runPhotoIntake` producing real maps over literal fixture photos (design: approve path covers criteria 1–2; parser and numeric cases may use direct checks — they use the same approve path here for a single harness). Expected dimensions in assertions are literals (1919, 1920), never derived from the implementation constant.

## Interfaces

No new exported surface beyond `PHOTO_MIN_LONGEST_SIDE_PX` (D1). `evaluatePhotoIntakeGate(state)` signature unchanged; `LeftoverInput`/`buildTriageProblems`/`residueDisposition` unchanged; `PhotoMap`/`PhotoEntry` in the optimizer unchanged (it already writes the fields the parser now requires).

## Waves

Serial-solo: one unit, one wave — the only edited production file and the test file are a single coherent change; nothing is parallelizable.

- W1.U1 Gate + tests
  - Owns: `.claude/hooks/validation/validate-photo-intake.ts`, `.claude/hooks/tests/validate-photo-intake.test.ts`
  - Shared test resource: the file's temp project root; none outside the file
  - Depends on: nothing

## Docs affected

None. No doc describes the gate's hold contents; the new hold text lives only in the leftover `effect`/`evidence` (design lists `resolve-assets.md` consumers as unaffected: the map file itself does not change).

## Done-criteria proofs

### Criterion 1 — four blueprints hold under 1920, hold names photo + dimensions + ask for original, passes on proceed with entry intact

- Test: `DC1: undersized photo holds info-gathering approval in all four blueprints until proceed` in `validate-photo-intake.test.ts`
  - For each blueprint: seeds `a.png` 1919×1000 (real `runPhotoIntake`), arms info-gathering, approves → `invalid-gate`, message matches `/a\.png/`, `/1919/`, `/full-size original/`; triage problem has `obligation 'photo-intake-size'` and `recommendation 'fix'`; `recordAnswer(..., 'good enough', …)` then approve → `resolved`; `photo-map.json` still parses with `entries[0]` present (`source_path`, `output_path`, `width`, `height` fields).
- Command: `akrogon run-check --name dc1-blueprints -- bun test --timeout=120000 -t 'DC1' ./.claude/hooks/tests/validate-photo-intake.test.ts`
- Observes: the real approve path each blueprint runs; the failure it catches is a missing/incorrect size hold or a proceed that does not release.
- Size: minutes (four `runPhotoIntake` calls). Rerun trigger: any change to `evaluatePhotoIntakeGate`, `leftoversFor`, or `residue-triage` dispositions.

### Criterion 2 — fix keeps the hold; replacement asks again; unchanged photo keeps its answer

- Test: `DC2: fix keeps the hold, a replaced photo asks again and an unchanged photo keeps its proceed` in `validate-photo-intake.test.ts`
  - Seeds `small.png` 1919×1000 → hold; records `fix` → second approve still `invalid-gate`; overwrites `small.png` with new undersized bytes → approve is still `invalid-gate` (stale source hash is an acceptable refusal: the replacement is caught); reruns `runPhotoIntake` → approve holds again and `readTriageProblems()` now lists two `'photo-intake-size'` problems with distinct `problem_id`s (replaced photo asks again); records `good enough` on the new problem → `resolved`.
  - Unchanged-answer arm: seeds `same.png` 1919×1000 → hold → `good enough` → `resolved`; reruns `runPhotoIntake` with bytes untouched → `resolved` again (same problem id keeps its recorded answer).
- Command: `akrogon run-check --name dc2-fix-replace -- bun test --timeout=120000 -t 'DC2' ./.claude/hooks/tests/validate-photo-intake.test.ts`
- Observes: disposition continuity through `evidence_revision` on real state; the failure it catches is a fix answer that releases, or an acceptance surviving new source bytes.
- Size: minutes. Rerun trigger: changes to `evidence_revision` construction or `applyAnswerToState`/`artifactCurrent`.

### Criterion 3 — no hold at ≥1920 (photo and at-floor), no hold for logos at any size

- Test: `DC3: no size hold at the floor, for a portrait photo or for a logo of any size` in `validate-photo-intake.test.ts`
  - `tall.png` 1000×1919 (portrait, longest 1919) → `invalid-gate` naming `tall.png`; `exact.png` 1920×800 → `resolved`; `wide.png` 2500×900 → `resolved`; `logos/brand.svg` (svg bytes, `kind:'logo'`, dims 0×0) → `resolved`.
  - Sub-asserts each case in one blueprint (`local-business-website`); per-blueprint coverage lives in DC1.
- Command: `akrogon run-check --name dc3-floor -- bun test --timeout=120000 -t 'DC3' ./.claude/hooks/tests/validate-photo-intake.test.ts`
- Observes: the literal boundary (1919 vs 1920), portrait-vs-landscape longest-side, and the `kind` exemption; the failure it catches is an off-by-one floor, a width-only check, or a logo hold.
- Size: minutes. Rerun trigger: floor value, longest-side expression or `kind` filter changes.

### Criterion 4 — map entries lacking width/height/kind refuse as a failed result with a rerun message

- Test: `DC4: a map whose entries lack width, height or kind refuses as a failed result` in `validate-photo-intake.test.ts`
  - Runs `runPhotoIntake` on a valid seed, then rewrites `photo-map.json` three times deleting `width`, then `height`, then `kind` from `entries[0]`; each approve → `invalid-gate` with `/rerun the photo intake optimizer/` and never `resolved`.
- Command: `akrogon run-check --name dc4-mapshape -- bun test --timeout=120000 -t 'DC4' ./.claude/hooks/tests/validate-photo-intake.test.ts`
- Observes: the parser's boundary at the real approve path; the failure it catches is a field-drift map silently approved.
- Size: minutes. Rerun trigger: `isMapEntry`/`parseMap` changes.

Existing-suite proofs kept: `cheap` (`bun run framework:verify:cheap` via the configured check) remains the cheap-suite run; no `merge_checks` added beyond what the brief names.

## Open limitation preserved

Design Q3 limit stands: whether the reported consumer (tamdoma-framework#385) ran intake is unverified; the gate guards projects running the info-gathering checkpoint and retro-fixes no shipped site.

## Known red at plan time

New tests DC1–DC4 are red before implementation: no `'photo-intake-size'` obligation exists, `isMapEntry` accepts field-less entries, and no size hold exists. Reseeded approval tests (D5) stay green only after reseed; with old seeds they would hold — the reseed is committed with the new tests in the same test-first commit.

Recorded red runs (each `check <label>: <exit> <path>` line cites its log):

- `check dc1-blueprints: 1` — `Expected: "invalid-gate" Received: "resolved"` at line 315, all-blueprint hold missing
- `check dc2-fix-replace: 1` — `Expected: "invalid-gate" Received: "resolved"` at line 340, initial hold missing
- `check dc3-floor: 1` — `Expected: "invalid-gate" Received: "resolved"` at line 383, undersized portrait does not hold
- `check dc4-mapshape: 1` — `Expected: "invalid-gate" Received: "resolved"` at line 410, field-less entry accepted
- `check existing-suite: 1` — whole file: 10 pass, 5 fail; the 5 fails are exactly DC1, DC2×2, DC3, DC4; all 10 pre-existing tests pass after the D5 reseed

The DC2 test title names both arms, so the single `-t 'DC2'` run covers fix-keeps-hold, replacement-asks-again and unchanged-keeps-answer.

## Operator blockers

None. `env: []`, `env_names: []` in leaf state; no credential is named by the design.
