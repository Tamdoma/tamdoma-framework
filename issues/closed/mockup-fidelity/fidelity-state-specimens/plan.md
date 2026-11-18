# Plan: fidelity-state-specimens

Single-author synthesis from the locked brief and design (K5, V18-corr, standing-design line). No debate artifact exists; design decisions are verbatim-locked.

## Decisions

- **D1 — Multi-specimen wrapper match (K5, brief 1).** In `verify-mockup-fidelity.js` the comp-wrapper authority block keeps `roots.length === 0` → `Library authority: missing root "<key>" inside "<compId>"` unchanged. For `roots.length >= 1` each descendant `data-section="<key>"` element is a specimen. The built component "matches a specimen" when its tag equals the specimen's tag and the kept class comparison (padding-stripped; multiset-equal → "class order differs" finding, strict-equal → silent) is non-erroring. Any full match satisfies the check. On no full match: if no specimen's tag equals the component tag → one tag-mismatch error against the first specimen naming the specimen count; else the first tag-matching specimen drives the kept class branch (`isWrapped && missingRequiredClass` → error, else finding). The `ambiguous root` error text is deleted; no model judgment is invoked (match/no-match is a mechanical comparison — the model-choice reading does not apply).
- **D2 — "one data-section per file" verdict: removed (V18-corr S4, brief 2).** The per-component-file hard exit on `markers.length > 1` has no one-right-answer source: `design-create-components/kit/contracts.md:140-158` and `libraries/naming-convention.md` bind only the `comp-*` → `data-section` mapping, the code's own comment cites "the framework contract" without naming one, and no doc requires a single marker per file. Removal is inside `implementation/report.md`: `P6 check "one data-section per file": removed — no source`. The file loop pushes every marker; unchanged guards still catch the real defects (duplicate `data-section` key across markers → error; dynamic `data-section={...}` → error; no marker in file → skipped).
- **D3 — Report readers of the ambiguous-root code (design "Open for the plan").** The only reader in-repo is `internal-gate-function.test.ts`'s `expectIncludes`/`expectExcludes` over verifier output, updated via the fixture descriptors below. `issues/seeds/641-…` names no consumer parsing the message. The `Library authority:` prefix and `missing root` text stay so live failure triage keeps its shape; the plan edits no SKILL.md or gate prose (fidelity-gate.md has no verbatim pin of the deleted text).
- **D4 — Fixture updates.** `fidelity-library-wrap-synth/fixture.json` reworked: comp-block-duo's two specimens become tag-divergent (`<div>` vs `<section>`, distinct classes) with the build matching the second → `expectStatus: "pass"`; expectExcludes keeps the nested/extra guards and gains `"duo"` + `"multiple data-section"`. New `fidelity-library-multi-specimen/fixture.json`: same pass case (`duo`, build matches specimen 2 of two) plus `absent` (wrapper holds two specimens, no component file) → `expectStatus: "fail"` expecting `"Missing component"` + `absent`, expecting the duo tag mismatch, and excluding `"ambiguous"`. New `fidelity-pass-multi-section-file/fixture.json`: one `.astro` file carrying `data-section="hero"` and `data-section="extra"` markers, both mockup-declared, both matching → `expectStatus: "pass"`, expectIncludes `[PASS]` + `Component sections: 2`, expectExcludes `multiple data-section`. One dedicated test added to `internal-gate-function.test.ts` beside the existing mutation test: materialize `fidelity-library-multi-specimen`, rewrite `Duo.astro`'s tag to one no specimen carries, assert exit 1 and output excludes `"ambiguous root"` (the "matches none" fail-path).
- **D5 — Doc scope.** Only `implementation/report.md` (new, under leaf `implementation/` per lifecycle) carries the verdict and count lines. `design-create-components/kit/contracts.md` is out of leaf ownership; its single-specimen example is a format example, not a binding count rule (per issue's own read) — recorded as a review note, not edited.

## Read-first

- `issues/open/mockup-fidelity/fidelity-state-specimens/brief.md`, `design.md`, `readiness.yaml`
- `issues/seeds/641-verify-mockup-fidelity-strict-fails.md` (fail-first error shapes, 12-case list)
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (lines ~225-250 per-file rule; ~395-430 wrapped-root lookup)
- `.claude/skills/dev-build-astro/scripts/lib/comp-section-scan.js` (`scanElements`, `extractCompSections`, `descendantDataSections` input)
- `.claude/hooks/tests/internal-gate-function.test.ts` (fixture `kind:"fidelity"` harness, mutation-test precedent)
- `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-wrap-*/fixture.json`
- `.claude/skills/design-create-components/kit/contracts.md` (Component Spec Format, naming convention)
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (gate prose — unchanged)
- `issues/chart/framework-proxy-gates/slots/audit-B.md` P6; `slots/map-merged.md` K5; `forks/widened.md` V18
- `learnings/LESSONS.md` (2026-11-12 sibling-test lesson → proof commands use `-t` pattern `fidelity`, not single-fixture names)

## Interfaces

None new. The verifier's report strings keep the `Library authority:` error prefix; `fixture.json` descriptors keep the `kind: "fidelity"` schema (`expectStatus`, `expectIncludes`, `expectExcludes`, `mockup`, `components`, `library`).

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-wrap-synth/fixture.json` | 1 |
| 2 | `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-multi-specimen/fixture.json` (new) | 1 |
| 2a | `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-multi-specimen-pass/fixture.json` (new, check.fix B F1) | 1 |
| 3 | `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-pass-multi-section-file/fixture.json` (new) | 2 |
| 4 | `.claude/hooks/tests/internal-gate-function.test.ts` (one mutation test) | 1 |
| 5 | `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` | 1, 2 |
| 6 | `implementation/report.md` (new — verdict, count lines, kept-check list) | 2 |

**Wave 1 — unit `fidelity-specimens`** (serial-solo: only unit; owns all listed paths, no shared test resource, no external dependency). Files 1-4 are the test commit (land before file 5); file 5 is the product commit; file 6 closes with the verdict record.

Doc checklist: `implementation/report.md` is the only human-readable artifact added; no agent or human doc is affected beyond it (fidelity-gate.md, contracts.md, SKILL.md unchanged — review note in report).

## Verification

Criterion-to-proof mapping (each names the boundary, the state change, the failure caught, the command):

| Criterion | Test / check | Proof command (runner exists at base; fixtures new in test commit) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 pass-when-matches | auto fixture test `fixture fidelity-library-wrap-synth` + `fixture fidelity-library-multi-specimen` | `akrogon run-check --name c1-green -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts -t fidelity` | seconds | script or fixtures change |
| 1 fail-when-matches-none | dedicated mutation test in internal-gate-function.test.ts | same `-t fidelity` run | seconds | specimen-selection code changes |
| 1 fail-when-no-component | `fidelity-library-multi-specimen` `absent` case + wrap-synth `mini` | same run | seconds | missing/matching resolution changes |
| 1 sibling regression | all `fidelity*` fixture tests + recorded fidelity replay | same run (lesson 2026-11-12: sweep the whole `-t fidelity` set, never one name) | seconds | any verify-mockup-fidelity edit |
| 2 removal test | `fixture fidelity-pass-multi-section-file` | `akrogon run-check --name c2-test -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts -t fidelity` (same run as c1-green; one command covers both criteria) | seconds | file-scan loop changes |
| 2 verdict record | `implementation/report.md` P6 verdict line — reviewing seat reads it (standing-design: choice records take function checks only; grep below proves presence, review proves the verdict) | `grep -n 'data-section per file' /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-fidelity/fidelity-state-specimens/implementation/report.md` | seconds | report rewrite |

Deliberate-break coverage (condition checks): D1's "matches one" and "matches none" cases are shown red at planning by the fail-first run below (base emits `ambiguous root` before any comparison — functionally identical to a temp edit that refuses multi-specimen wrappers, so no synthetic edit needed). ~~Specimen-selection discrimination: a pick-first-specimen regression is caught by the duos~~ **Corrected at check.fix (B F1, 2026-11-17):** the `fail`-expecting fixtures cannot prove specimen-two acceptance — every multi-specimen fixture still fails overall for the `absent`/`mini`/`Tag mismatch` cases regardless of which specimen matched, so a `roots[0]` pick-first verifier passed the whole fidelity suite. The discriminator is new fixture `fidelity-library-multi-specimen-pass` (`expectStatus: "pass"`, only the `duo` wrapper, `expectExcludes` `duo`): exit-0 requires specimen two to be accepted, and the deliberate break `const authority = roots[0]` turns it red. D2's removal red = fail-first `multiple data-section markers` hard exit. "Fails when no component exists" traced-reason: both edits sit inside branches that never run for an absent component (D1 requires `roots.length >= 1`; D2 only appends markers to `componentMarkers`), so neither can reach it; the `absent` and `mini` cases stand as the green guard.

## Red evidence at planning

`akrogon run-check --name c1c2-red-fail-first -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts -t fidelity` → exit 1, `check c1c2-red-fail-first: 1 issues/open/mockup-fidelity/fidelity-state-specimens/implementation/check-c1c2-red-fail-first-1794936112260-1534395.log`. On unmodified base code (pre-test-commit):

- `fixture fidelity-library-wrap-synth` FAIL — output carries `Library authority: ambiguous root "duo" inside "comp-block-duo" (2 matches)` vs `expectExcludes` `duo`; the #641 fail-first shape.
- `fixture fidelity-library-multi-specimen` FAIL — `ambiguous` exclude hit by the same base error on `duo`; `absent` case's `Missing component` includes already hold.
- `fixture fidelity-pass-multi-section-file` FAIL — base hard-exits `ERROR: multiple data-section markers found in component: .../Home.astro`; `[PASS]` absent. This is criterion 2's formerly failing case.
- `fidelity rejects a multi-specimen wrapper the built component matches none of` FAIL — base emits `ambiguous root "duo"` where the new code must emit `Library authority: tag mismatch`.
- All 9 untouched fidelity tests pass on base, including `fidelity-library-wrap-pass`/`wrap-fail` and the recorded fidelity replay — the kept surface is stable pre-change.

## Green evidence after implementation

`akrogon run-check --name full-file-fidelity -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts` → exit 0, `check full-file-fidelity: 0 implementation/check-full-file-fidelity-1794936205421-1578644.log`: 20/20 pass — every fidelity fixture (multi-specimen pass, absent, wrap-synth), the mutation tests, both recordings and all composition fixtures. Intermediate `check c1-green2` (exit 0, `-t fidelity`, 13/13) verified the criterion proofs; `check c1-green` (exit 1) caught an over-broad `"duo"` exclude colliding with the pre-existing mockup-lane class finding, fixed in the amended test commit `45de2b04d8`.

Landed: test commit `45de2b04d8` (fixtures + mutation test, before product code), product commit `c73fd9bae3` (verifier only), verdict + count lines in `implementation/report.md`.

## Grant / credential notes

`akrogon status` shows `env_names: []` and no `Missing:` lines; no grants in `readiness.yaml`; the leaf launches no paid or live operation — `akrogon run-check` wraps only local `bun test`/`grep`. Grant count lines: none required.
