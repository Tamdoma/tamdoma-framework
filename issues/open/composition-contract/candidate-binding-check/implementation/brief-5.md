# Sub-brief 5: retarget fixtures and stale assertions to binding.shown

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/candidate-binding-check-u5

## 1. Goal

Update every fixture/assertion that encoded the removed role-wide required-field table so the suites assert the new `binding.shown` semantics (done-criteria 5, 6). Plan decision D9.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/scan-section-shape-alignment.test.ts` T01b asserts hero `required_fields` equals `['heading']` — the cited source: brief criterion 5/6 + design "Replaced: role-wide hero eyebrow/subheadline and cta ctaText/ctaHref requirements" (the old expectation `['heading','eyebrow','subheadline']` contradicted it). Add nothing else; T01c unchanged.
2. `.claude/skills/dev-build-astro/test/section-required-fields/` — U3's report flipped `fail-custom-cta-empty`, `fail-custom-hero-eyebrow-empty`, `fail-custom-hero-subheadline-empty` to pass. Re-instrument each so it still guards shown-blank semantics: give its `fixture.json` composition section a `binding: { shown: [<the previously required prop>, ...] }` block so the fixture still fails with `SECTION_FIELD_EMPTY` under the new rule (message now contains `shown:` role encoding — verify actual output and update `expectIncludes`). Keep `fail-custom-hero-empty` failing on `heading` (still shape-required; verify only).
3. In the same directory add ONE positive fixture `pass-custom-hero-no-eyebrow`: a hero entry with no eyebrow whose binding `shown` does NOT list eyebrow → expects pass (proves criterion 5's "hero without eyebrow passes when the approved design shows none"). If an equivalent fixture already exists, skip with note.
4. `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline`: add `binding.shown: ['heading','subheadline']` to its composition hero section so it still fails `SECTION_FIELD_EMPTY: plumbing/hero:hero:subheadline` — verify actual output may now read `...:shown:subheadline`; update `expectIncludes` accordingly. Sweep every other case dir: any case whose expected failure relied on a removed role-field (`fail-field-empty` and friends) either gains a `binding.shown` covering it or is deleted with the reason recorded in your report (cited source: the same brief outcome — a prop is required only when shown). Pass fixtures need no bindings (required = shape-defining only without binding).
5. `bun run test:section-required-fields`, `bun run test:extract-template-family`, `bun run test:n1-content-source`, `bun run test:composition-rules`, `bun run test:canonical-section-coherence`, `bun test --isolate ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` all exit 0 in the worktree.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/candidate-binding-check/plan.md` — D7–D9.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — new `shownFieldErrors` (read the committed lane version; required = role `required_fields` ∪ `binding.shown`; encoding `{role:'shown', field}`).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` `checkRequiredFields` — same union; `binding` field on `CompositionSection`.
- Fixture runner `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` and `verify-extract-template-family-fixtures.ts` for fixture schema (`fixture.json` fields: `kind`, `composition`, `data`, `expectStatus`, `expectIncludes`).
- `scan-section-shape-alignment.test.ts` lines ~95–110.
- This skill's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (edit only these):
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts`
- `.claude/skills/dev-build-astro/test/section-required-fields/**` (fixtures: edit + one add)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/**` (fixtures only)
- Any other fixture JSON under `.claude/skills/dev-build-astro/` or `.claude/skills/design-create-compositions/kit/fixtures/` proven to encode the removed role table — sweep via the commands in §2.5 and record each touched/untouched file with reason.

Binding shape (read-only): `binding = { consumer_id, sources, component, props: {...}, shown: string[] }` — fixtures only need `shown` for required-field behavior; include `consumer_id`, `sources`, `component`, `props` minimally for realism matching the section's own fields.

## 5. Do-not, reasons and exceptions

- Do not edit production code, docs, or `composition-spine` fixtures — those belong to U1–U4.
- Do not weaken a failing fixture into a pass without a `binding.shown` that preserves its guard — every former negative must still fail for the same effective reason OR be deleted with the cited outcome written in the report.
- Do not touch `verify-composition-coverage.js`, runners, or expectation harnesses — fixture data only.
- Reasons: criterion 6 requires the three readers to produce the same required set as the binding; dropping the negative fixtures entirely would leave `SECTION_FIELD_EMPTY` unguarded. Exception: revised brief from A authorizing the change.

## 6. Ordered steps

1. Read read-first; run `bun run test:section-required-fields` and `bun run test:extract-template-family` to capture the current flip list.
2. Edit T01b (AC1).
3. Re-instrument the flipped fixtures (AC2); add `pass-custom-hero-no-eyebrow` (AC3).
4. Fix extractor fixtures (AC4) including the full-directory sweep.
5. Run all commands in AC5; iterate to green.
6. `bun run hooks:typecheck` if the test file changed typing (it's TS).

Advisory size: ~10 fixture files + 1 test file, ~40 turns.

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8 bun run hooks:parity && bun run contracts:verify`

Plus the AC5 suite list. Install dependencies: `bun install --frozen-lockfile` in the worktree first.

## 8. Done-when, evidence and report

All AC5 commands exit 0; commit on detached HEAD. Commit message `test(candidate-binding): fixtures assert binding.shown required-set` with `Test-Change: <path> <source: brief criteria 5-6 / plan D9>` trailers — one per changed pre-existing file under `test/`, `tests/`, `fixtures/` (the trailer rule applies to every path matching those segments). Report the four lines plus the flip/delete list with reasons.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
