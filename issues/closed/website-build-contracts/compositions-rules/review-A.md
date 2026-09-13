# Review A: compositions-rules

Base: `b23ddb3f47b001d2c06ac81f0d07d27f6e97c992`
Reviewed head: `499e431ad` (compositions-rules: propsSource framing binding, CTA/geo/orphan gates, parity error)
Debate: off (`debate: no`) — no positions/rebuttal artifacts expected or read.

## Verification evidence

- `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` — PASS (rerun by A)
- `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` — PASS (rerun by A)
- `AKROGON_BASE=b23ddb3f… bun run hooks:parity` — 36/36 PASS (rerun by A)
- `bun run contracts:verify` — ok, pre-existing warnings only in test-audit-backlink-portfolio (rerun by A)
- `bun run sections:scan` — COMPLIANT; `bun run skills:scan` — compliant=78 failures=0 (rerun by A)
- AREA.md files in diff: none — path-existence check vacuous.
- Excluded surfaces untouched: `section-shape-contract.{ts,md}` and `dev-build-astro` absent from diff.
- Live contracts: `cta` and `service-area-grid` exist in `section-shape-contract.ts` vocabulary; page-type keys (`homepage`, `service-detail`, `industry-detail`, `geo-page`) match `write-content/kit/templates.md` canonical_section_props block; manifest `units[]` carries `unit_id`/`route`/`path` per `write-content/kit/contracts.md`; section markers match `section-markers.json`.
- Index pointers: `docs/reference-index.md` is area-level only, no per-file pointers to update.
- `unit_specs_path` removed from both build subroutines; only remaining references are validator + SKILL.md, consistent with D6.

## AC check

- AC1: contracts.md documents `propsSource` in both field lists, drops hydration from `props`; template example shows binding; Gate 9.4 validates shape, rejects literals, resolves against `canonical_section_props`. Harness `validateFraming` mirrors all three branches. Holds.
- AC2: template-composition Step 4.6 + page-composition Step 6c state both rules; Gate 10 enforces on custom and template. Holds.
- AC3: Gate 11 covers non-SECONDARY pages via manifest resolution; Gate 6.1 is `HALT: BACKGROUND_PARITY`. Holds.
- AC4: six composition-rules fixtures + two new coherence negatives, each negative halts on its code; existing fixtures updated and pass. Holds.

## Findings

### Nits

- **N1 — Gate 6.1 changed semantics, not only severity.** Plan D5 described escalating "same-component background alternation parity" from WARN to HALT. The implementation rewrote item 1 as "adjacent sections within a page must not share the same `background` class" — a different, stricter, more testable rule that drops the cross-composition same-component check entirely. The doc is self-consistent and the fixture tests the implemented rule, so nothing is broken; but the plan's "escalates" framing did not pin this semantic change. Recorded for visibility.
- **N2 — Two Gate 9.4 branches have no fixture coverage.** `unit_specs_path` absent while a service-area-grid section exists (`CANONICAL_FRAMING_MISSING` with `unit_specs_path absent` detail) and `propsSource` on a non-service-area-grid component (shape-only validation, `UNKNOWN_CANONICAL_PROJECTION` on unknown projection) are doc rules not exercised by the harness. Plan D8 did not require fixtures for them; coverage gap only.
- **N3 — Harness slug convention for root route is a guess.** `customSlug` maps `page: "/"` to `home`, but the writer manifest convention is `unit_id: homepage` (extract-unit-specs.md). A homepage orphan would silently pass the simulated Gate 11. Fixture-only simplification; report-2 discloses it.
- **N4 — Atom-level `when_present` on a cta role not fixtured.** Disclosed in report-2; `conditional-cta-negative` covers section-level `conditional: true` only.

### Fixes

None.

## Verdict

`nits` — all four ACs hold, blocking checks pass, findings are disclosed limitations and coverage gaps, not defects.

## Merge evidence (slot A)

- First push rejected non-fast-forward; remote had advanced to `6ede1eae4` (components-stem-sampling). Rebased onto `origin/main` cleanly, head `0a8353c6c`; `AKROGON_BASE` refreshed to `6ede1eae4`.
- `bun run hooks:parity` — 36/36 PASS (post-rebase).
- `bun run contracts:verify` — ok, pre-existing warnings only (post-rebase).
- `test_changed` (`AKROGON_BASE` guard + parity + contracts) — PASS.
- `bun run hooks:selftest` — 1507/1507 PASS (post-rebase).
- Push `HEAD:main` fast-forward: `6ede1eae4..0a8353c6c` confirmed.
- Peer verdict: B `nits` (review-B.md); aggregate nits → merge.
