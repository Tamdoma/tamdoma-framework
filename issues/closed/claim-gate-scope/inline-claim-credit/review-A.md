# Review A: inline-claim-credit

Base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`. Reviewed head: `f15959ac785dd17dbc06fac2d4975ec01f5e5316` (5 commits: test plan cases, U2 set-compare, U1 contract, A test correction, A product repair). Diff: 2 product files + 3 test files, +441/-31.

Verification evidence (all on this head):
- `check u1-fixes: 0 .../check-u1-fixes-1793870829619-2151500.log` — content-weaver-contract.test.ts 69 pass.
- `check u2-lane: 0 .../check-u2-lane-1793870803513-2134501.log` — review-copy-edit.test.ts 11 pass.
- `check crit1-digits|crit2-heading|crit3-host|crit4-review|crit5-source-display|crit5-display-field: 0` — per-criterion proofs green (logs under `implementation/`).
- `akrogon verify` green on the head (`verify leaf f15959ac78...: green`).
- Regression sweep run by this seat: `check review-satellite-suite: 1 .../check-review-satellite-suite-1793871042164-2181277.log` — `bun test --isolate ./.claude/skills/write-satellite-content/test/` → 675 pass, **1 fail**.

Docs: no doc or SKILL/subroutine file names the gate internals this diff changed (grep for `Source:`/`link_targets`/host-match in write-satellite-content and write-review-copy docs returns nothing); no `AREA.md` in the diff. No documented behavior claim to update.

## Findings

### F1 — Fix: `review-page-contracts.test.ts` keeps a stale body-wide host-credit expectation, leaving `test:satellite-content` red on the head

- Realistic source: `bun run test:satellite-content` (repo suite in `framework:verify:rest-d`, run by `bun run framework:verify`) on this head — run above shows the failure.
- Consequence today: the tracked suite fails on the leaf head (`CLAIM_BINDING_WRONG_PROVIDER: 4.9` in `review-page-contracts.test.ts` 'Phoenix dossier values bound through the website form pass and stay city-scoped'), so every later full verify of this checkout reports a red suite, and the stale expectation documents the removed body-wide host rule as if current.
- Detail: the test's body prints dossier values in one sentence and `Numbers per phoenix-reviews.example, observed 2026-09-01.` in a later sentence. Design 3a precise form scopes host credit to "within that sentence's own text" (plan D4), so the leaf correctly fails this body. The expectation itself is what design 3a contradicts — a cited brief/design outcome sanctions correcting it (move the host naming inside the claim sentence, keeping the city-scoping assertions, or delete with the design citation).
- Criterion/gap it hits: brief criterion 3 / design 3a; red tracked suite on the head.
- Repair route: test-expectation correction → `Handed to A` per check.repair's exclusions.

### N1 — Nit: a second sentence starting mid-heading-line is treated as non-heading text

`headingByStart` keys heading sentences by `section.start`; a sentence beginning later on the same heading line (e.g. `## Rated 4.9. Alpha leads`) is scanned as body text and could both demand and supply credit as a "non-heading" sentence. Deferred: no known writer output puts a second sentence on a heading line; evidence to promote would be a real authored body doing so and a criterion naming it.

### N2 — Nit: shipped bodies with trailing `Source: host, date.` prose lose their non-Google credit

The seed fixtures (`homepage-chain/seed/.../bodies/*.body.md`) use trailing `Source: maps.example, 2026-05-01.` attribution. Under the new sentence scope those lines credit nothing; if a live network re-verifies such a body it fails `CLAIM_BINDING_WRONG_PROVIDER`. Deferred: no fixture or shipped body in-repo is re-run through `assertClaimBindings` today (fixture suites never invoke it), and 5a keeps the linked `Source: [Name](url)` form passing; evidence to promote would be a live network rerun failing on that form.

## Judgment notes

- Implementation matches plan D1–D7 and design 1a–5a: `urlHost` normalization, `printedNumbers` letter/hyphen-letter skip, provider-name offset mask, per-binding heading sections via `findBodyHeadings`, `googleForm` (both Google kinds + `source_url === gbp.value` with profile), `namesHost` sentence-scoped with optional `www.`/case-insensitive, `sharedProviders` untouched, exported signatures unchanged, set-compare with before-record normalization.
- A's test correction (`04a63941e1`, `Test-Change:` trailer) cites design 3a for the profiled-provider count case; the added `##/###/##` boundary case pins the repaired section-end scan.
- No grants, no paid launches, no env requirements; count lines n/a.

## Verdict

`fix` — one Fix (stale red test in the tracked suite) plus two Nits.
