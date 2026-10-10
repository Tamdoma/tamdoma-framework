# Brief 2: pre-page check 8 — declared sections and content block, markers are findings (leaf internal-gate-function, U2)

## 1. Goal

Make pre-page check 8 halt only when a composition-driven page's data lacks a declared section or its content, and treat missing structured-entry markers (`sectionId`, `parseStatus`, `component`, `blocks[]`) as non-blocking findings. Implements plan.md D3, D4, D6 (composition fixtures only). Owned paths:

- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (check 8 row, :69)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (CUSTOM lane only)
- `.claude/skills/dev-build-astro/test/internal-gate-function/` (new fixture descriptors)

No shared test resource. Landed first: nothing (sibling U1 touches different files).

## 2. Acceptance criteria

1. A CUSTOM data file carrying every composition-declared section with real content but no marker fields exits `verify-composition-coverage.js` 0 with warnings naming the missing marker fields — no `COMPOSITION_IGNORED`, no violation.
2. A CUSTOM data file missing one declared section's entry exits 1 and the message names the page (`custom/<slug>`) and the section key.
3. A CUSTOM data file missing the `sections` wrapper entirely still exits 1 (`COMPOSITION_CONTRACT` violation stays).
4. A CUSTOM entry whose `component` field exists but differs from the composition's `section.component` still exits 1 (binding mismatch stays functional); a missing `component` field is a warning.
5. `pre-page-gate.md` check 8 text: blocks only on a missing declared section or missing content; absent markers are review findings; report line reads like "N sections present per page, M marker findings". Other checks 1-7 and the file's frontmatter unchanged.
6. Every pre-existing fixture under `test/section-required-fields/`, `test/section-content-purity/`, `test/image-prop-wiring/`, `test/canonical-data-source-fixtures/`, `test/n1-content-source-fixtures/` still passes its own runner (these runners exercise the same CUSTOM lane).

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — the `custom/` walk: `COMPOSITION_CONTRACT` sections-wrapper block, `COMPOSITION_IGNORED` zero-structured block, per-entry marker checks (`sectionId`, `parseStatus`, `sourceRawKey`, `component`, `blocks[]`), expected-key presence check, `perPageDiagnostics`. Template lane is the allowed pattern: marker checks there already warn.
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` :60-75
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` — fixture materialization/spawn pattern.
- `.claude/skills/dev-build-astro/test/section-required-fields/pass-custom-child-listing-populated/fixture.json` — descriptor shape: `kind: custom`, `slug`, `expectStatus`, `composition`, `data`.
- `issues/open/split-phase-gates/internal-gate-function/plan.md` (D3, D4, D6, concrete scenario).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**`verify-composition-coverage.js` (CUSTOM lane, the `customDir` walk):**
- Delete the `COMPOSITION_IGNORED` violation block (`expectedStructuredSections` / `structuredCount === 0` push). Keep `perPageDiagnostics` populated (telemetry consumed by `verify-astro-architecture.js` report); if the count there becomes meaningless without the delete, keep counting `parseStatus === 'structured'` entries as before.
- Marker-field checks on `parsedData.sections` entries — missing `sectionId`, `sectionId !== key`, missing/invalid `parseStatus`, `sourceRawKey` present, missing `component`, missing `blocks[]`: change `if (strict) violations.push else warnings.push` → unconditional `warnings.push` (demote to findings in both modes). Rationale: these are the structured-entry markers; check 8's function is carried by the expected-key presence check which stays a violation.
- `component` *mismatch* (`entry.component !== section.component`): unchanged violation.
- `validateRequiredSectionFields`, `validateSectionContentPurity`, `validateImagePropWiring`, orphan-key checks, canonical-dataSource checks: unchanged.
- Keep section-entry presence/object-shape violations (`sections[key]` missing/null/not-an-object) as violations — that is the functional "declared section absent" contract.
- TEMPLATE lane: untouched.

**`pre-page-gate.md` check 8 row:** new wording: inspect each composition-driven page's data file for an entry per composition-declared section carrying content; HALT when a declared section or its content is absent, naming page and section; absent `sectionId`/`parseStatus`/`component`/`blocks[]` markers are recorded as review findings. CUSTOM pages still require the `sections` wrapper (blocking). Expected column reads "0 missing sections; findings recorded" rather than zero-structured HALT.

**Fixtures** — `.claude/skills/dev-build-astro/test/internal-gate-function/`, descriptor shape copying `section-required-fields` exactly (same `kind`/`slug`/`expectStatus`/`composition`/`data` keys; they will be materialized by the leaf's replay test — you only write descriptors, no runner):
- `pass-custom-sections-no-markers/` — `expectStatus: pass`, `expectIncludes` may be empty; composition `custom/homepage.json` declaring sections `hero` + `services`; `data` = `{ meta: {...}, sections: { hero: { heading, body, items... }, services: { ... } } }` with NO `sectionId`/`parseStatus`/`component`/`blocks` keys anywhere. AC1.
- `fail-custom-missing-declared-section/` — `expectStatus: fail`, `expectIncludes: ["services"]`; same composition but `data.sections` lacks `services`. AC2.
- `warn-custom-marker-fields-absent/` — `expectStatus: pass`, `expectIncludes` naming one marker warning substring (e.g. `missing required parseStatus`); entries fully marker-free like fixture 1 but with different content, so both directions are covered. AC1.

Keep fixtures minimal: two sections, short strings, no image props (avoids `validateImagePropWiring` noise), roles omitted or a role with empty `required_fields`.

## 5. Do-not, reasons and exceptions

- Do not touch the TEMPLATE lane of `verify-composition-coverage.js` — excluded by the leaf design ("Other pre-page checks" and template paths are out of scope; template markers already warn). Exception: a revised brief.
- Do not touch `verify-astro-architecture.js`, `verify-mockup-fidelity.js`, `fidelity-gate.md`, `whole-skill-default.md`, `verification-gates.json` — owned by sibling U1 or excluded. Exception: none; return a mismatch.
- Do not weaken the sections-wrapper (`COMPOSITION_CONTRACT`), expected-key presence, orphan-key, required-fields, content-purity, image-prop, canonical-dataSource or component-mismatch checks — they carry the functional protection the HALT guarded. Exception: a revised brief.
- Do not write a fixture runner or hooks test — unit 4 owns the replay test; your fixtures must conform to the `section-required-fields` descriptor shape so the shared runner can read them. Exception: a revised brief.
- Do not edit files under `issues/`.
- Reasons restated: scope boundaries prevent parallel-worker collisions and keep the gate's function intact; return a mismatch naming the conflict and smallest correction instead of widening scope.

## 6. Ordered steps

1. Edit `verify-composition-coverage.js` CUSTOM lane (AC1-AC4).
2. Edit `pre-page-gate.md` check 8 row (AC5).
3. Write the three fixture descriptors (AC1, AC2).
4. Verify against the real verifier before committing, using `mktemp -d` materialization like `verify-section-required-fields-fixtures.js` does: write the composition JSON + data JSON, run `bun <script> --project-path <proj> --composition-maps-path <maps>` (no `--no-strict`; strict is default). Expect: pass fixture exit 0 with warnings; missing-section fixture exit 1 naming `custom/<slug>` and the section; sections-wrapper-missing case exit 1 with `COMPOSITION_CONTRACT`. Paste these outputs in the report.
5. Run the sibling regression sweep (AC6): `bun run test:section-required-fields && bun run test:section-content-purity && bun run test:canonical-data-sources && bun run test:n1-content-source && bun run test:image-prop-wiring`. If any pre-existing fixture turns red because it relied on CUSTOM markers being violations, inspect it: a fixture asserting `expectStatus: fail` solely from marker absence is now wrong and may be flipped to `expectStatus: pass` with a comment/commit-note citing leaf brief criteria 3-4 — paste the before/after as evidence. Do not weaken it silently; if its failure is unrelated to markers, return a mismatch.
6. Run the section-7 command; commit script + gate doc + fixtures in one commit.

Size: ~5 files, under 25 turns.

## 7. Commands

```bash
AKROGON_BASE=8f3ec3d53ab524c3430375eff6b5cc972f269eda bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. `bun install` first if `node_modules` is absent.

## 8. Done-when, evidence and report

- AC1-AC6 hold; step-4 outputs and step-5 sweep tails pasted (including any flipped fixture with its reason).
- The section-7 command exits 0.
- Commit ID on top of the worktree HEAD, message `feat(internal-gate-function): pre-page check 8 blocks on missing sections, demotes markers` or similar. If a pre-existing fixture's `expectStatus` was changed, end the commit message with `Test-Change: .claude/skills/dev-build-astro/test/<dir>/fixture.json <source: leaf brief criteria 3-4 — markers demoted to findings>` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
