# Review A — internal-gate-function

Base: `8f3ec3d53` · Reviewed head: `01b4a0b00` · Diff: scripts (`verify-mockup-fidelity.js`, `verify-composition-coverage.js` CUSTOM lane), gate docs (`fidelity-gate.md`, `pre-page-gate.md` check 8, `whole-skill-default.md` fidelity copy), proof driver `run-internal-gate-function-proof.ts` + `package.json` entry, committed recordings, replay test `internal-gate-function.test.ts`, fixtures, checksums.

## Verification evidence

- `bun run hooks:parity` → 17/0. `bun run contracts:verify` → `contracts: ok` (pre-existing backlink warnings only). `bun run hooks:selftest` → 2167 pass / 0 fail / 147 files (includes the new test).
- Live proof report `.temp/internal-gate-function-proof/report.md`: run-fidelity `non-blocking` with `class order differs for "hero"` finding at verifier exit 0; run-pre-page `non-blocking` with 8 marker warnings at exit 0; recordings committed under `.claude/hooks/tests/fixtures/internal-gate-function/recordings/` with `gate_text_sha256` drift pinning.
- Spot-diffed all changed scripts line by line: demotions match plan D1/D4 exactly; `id`/tag mismatch, missing component, dynamic/multi/duplicate markers, `_component-map.json` contract checks, expected-key presence, component-binding mismatch, `COMPOSITION_CONTRACT` wrapper, orphan keys, required fields, content purity, image-prop wiring all still blocking. TEMPLATE lane untouched.

## Findings

### Fix

**F1: Post-build verification checklists still fail the marker-free page this leaf sanctions.**

- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:273-275` and the same block copied in `whole-skill-default.md:1248-1250` run on the `page-assembly-finalize` route (and whole-skill path) — after pre-page gate. Items: `Composition consumption proof: [N] structured per page [PASS/FAIL]` and `Zero composition-driven pages with 0 structured entries: [PASS/FAIL]`, feeding `Final Status: [PASS/FAIL]` and "do NOT mark the skill as complete".
- Realistic source: a real build on the `local-business-website` chain whose data extraction produced section content without structured-entry markers — the exact input this leaf's criterion 3 declares legal at pre-page. Traced: check 8 passes it with marker findings (verifier warnings, exit 0); pages assemble; at the final gate the entry count of `parseStatus: "structured"` is 0, so the checklist item fails and `Final Status` is FAIL — the build is halted and sent for hand repair at a later, costlier point. That re-blocks by markers what this leaf demoted, defeating the brief ("missing markers are recorded as a review finding") one gate later.
- Consequence today: any composition-driven build producing marker-free-but-content-complete data passes the repaired check 8 then fails final verification. The outcome the leaf exists to permit remains impossible end to end.
- Criterion hit: brief done-criterion 3 (the marker-free page "passes" only at check 8 while the pipeline's own final gate still fails it) and the design intent "Form differences become findings for the rendered review" — this checklist is the rendered-review surface.
- Required repair: restate the two lines so the function is "every composition-declared section carries content" and marker absence counts as findings — e.g. `[N] sections present per page, [M] marker findings` and `Zero composition-driven pages missing a declared section or its content`. One line each, both files. `content-extraction.md:215`'s own `COMPOSITION_IGNORED` HALT is producer-side during extraction and stays correct — it halts when extraction produced zero entries, not when markers are absent.

### Nits

**N1: An entry that exists but carries no content fields passes the content check.**
Composition `sections[key] = {}` (or whitespace-only strings) satisfies the expected-key presence check and, absent a `shape`/`required_fields` role, produces no violation. Criterion 4's named failure is a *missing* section, so "present but empty" is uncovered. Deferred: no real source traced — every empty entry in a real extraction run is produced by extraction's own earlier HALTs (`SECTION_FIELD_EMPTY`, `UNRESOLVED_CONTENT_SOURCE`); promotion evidence would be a real marker-free data file whose entry is `{}`.

**N2: `perPageDiagnostics` still counts `parseStatus === "structured"`.**
Marker-free passing pages emit `structured: 0` in `.render-coverage-report.json`, consumed by `verify-astro-architecture.js` as telemetry (labeled non-blocking there). Cosmetic drift in meaning; promoting evidence would be a downstream consumer treating that count as an integrity signal.

**N3: Recording `source_revision` predates the last leaf commit.**
Recordings were captured at `7a88fc89d`; replay keys on `gate_text_sha256`, not revision, so coverage is intact. Deferred: provenance only; no behavior.

**N4: `comp-rich-text` built a `RichText.astro` with no mockup counterpart → `[FINDING]` "component but mockup does not".**
Expected by staging; confirms extra components are findings. No defect.

## Verdict

`fix` — F1 blocks: same semantic gate re-blocks the sanctioned input on the same flow, one route later.

## AREA.md / doc pointers

No `AREA.md` in the diff. Followed the doc surface of the changed behavior (`post-build-gate.md`, `whole-skill-default.md`, `content-extraction.md`, `kit/contracts.md`); all live paths exist. `kit/contracts.md` documents the writer-side contract (it still produces markers) — accurate as written.
