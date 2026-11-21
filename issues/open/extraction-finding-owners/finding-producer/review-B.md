# Slot B review

- Base `afcdff6a9e587ce35620f8cf0c996fd301afce33`
- Reviewed head `bcf68da33ce9adb7d23531fa14daff43a344764b`
- Verdict **fix**

## Fixes

**F1. Criterion 1 lacks a committed fixture for an unreadable Props form.** The criterion names a component with an unreadable Props form. This can be a valid Astro component whose frontmatter declares `interface Props extends Base {}`, a form named in this leaf's design. The fixture at `.claude/skills/dev-build-astro/test/check-extracted-entries/producer-routing/components/comp-unreadable.astro:1` contains only `const broken = {`. At `.claude/skills/_shared/libraries/component-loader/index.js:127`, that input takes the parser-error path and returns null. A syntactically valid declaration with inherited members takes the empty-result path at lines 171–175. If the loader stopped reporting the latter, the committed suite would still pass and a real component using that form would lose its `dev-build-astro` finding. The existing fixture runner can prove this with the same expected finding on an Astro component declaring `interface Props extends Base {}`. The direct CLI check below confirms that case works on the reviewed head with the current loader.

## Evidence

- `bun run test:check-extracted-entries` ran all 35 fixture directories and passed on the committed head. Kept log `implementation/check-review-b-producer-routing-1795230905868-1799523.log`, exit 0. The original green run preceded the commit by two seconds. This rerun confirms the result on the committed tree.
- The direct CLI on a temporary copy of the fixture with the valid inherited interface emitted `plumbing promo props-unavailable comp-unreadable:unreadable dev-build-astro`. The checker exited 1 as expected and the assertion passed. Kept log `implementation/check-review-b-unreadable-props-form-1795230966727-1828017.log`, exit 0. The copy was removed.
- Read the reported red logs `implementation/check-producer-routing-red2-1795230701485-1557655.log` and `implementation/check-producer-routing-temp-edit-red2-1795230694086-1556187.log`. The fixed-extractor run loses the new composition and component labels. The deliberate fixed-composition edit loses the extractor labels. Each run exits 1. The runner stops at each fixture's first failed assertion and prints the full finding list.
- The configured `cheap` check has a green receipt `cf1c3ba2-55b6-4dad-af41-d7a6517d5846` on the reviewed head. The plan's suite placement is inaccurate. `package.json:184` runs the cheap checks and `package.json:185` and `:187` put the fixture suite in the full merge command via `framework:verify:core` and `framework:verify:rest-b`.
- Traced the changed call sites through the checker, candidate binding and component loader. The composition, component and extraction labels match the brief's ownership rules. The missing file fixture exercises the loader with the resolved map entry. Variant selection belongs to the separate lookup leaf.
- Read the reference index, skills area, extraction and finalize docs. The documented check behavior and evidence output still apply. No `AREA.md` files changed.
- No live or paid operation appears in the plan, logs or timings. No grant count applies.

## Test-Change trailers

Both trailers are in `675e8fed6d`. Each path matches the `test` segment rule in akrogon's `src/test-files.ts`.

- `Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-n1-ambiguous/fixture.json brief done-criterion 1: n1-unresolved lines now assert producer design-create-compositions; no existing expectation changed` — accepted. The brief's mapping names composition for this kind. The two previous findings and count are still asserted.
- `Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-missing-unit/fixture.json brief done-criterion 1: missing-unit line now asserts producer dev-extract-batch; no existing expectation changed` — accepted. The brief assigns every remaining kind to extraction. The previous finding and count are still asserted.

## 2026-11-21 check.repair

Slot A reported no fixes. F1 is the only open finding on `bcf68da33ce9adb7d23531fa14daff43a344764b`. The direct CLI evidence above confirms the checker already emits the expected producer for the missing case. This pass made no commits. The proof inputs are unchanged since slot B's green run.

### Handed to A

- **F1, criterion 1.** Add the missing case to the existing fixture proof, `bun run test:check-extracted-entries`. Use a valid Astro component with `interface Props extends Base {}` in `producer-routing` and assert `props-unavailable` with producer `dev-build-astro`. The existing runner can exercise this case with the current loader. This is a missing fixture case under the slot A exception.

## 2026-11-21 check.review after check.fix

- Base `afcdff6a9e587ce35620f8cf0c996fd301afce33`, prior reviewed head `bcf68da33ce9adb7d23531fa14daff43a344764b`, current head `338fe5eba8ea82b50067c02e71f83b7101fec775`.
- Verdict **ready**. F1 is resolved. Range-diff shows the original commits intact, the fixture change at `7923b05b5`, and a trailer-only commit at `338fe5eba8`. The repair has no new blocking findings.
- `producer-routing` feeds the real CLI a matched `comp-extends` with `interface Props extends Base {}` and requires `plumbing promo-d props-unavailable comp-extends:unreadable dev-build-astro`. The stub exercises the loader's parseable declaration with no direct members. The earlier direct CLI proof also covers this declaration inside a valid Astro component's frontmatter. The other finding assertions remain in place and the total increases from 9 to 10 for the added case.
- The kept deliberate-break log `implementation/check-extends-form-deliberate-break-1795231092327-1870346.log` exits 1 and shows the new line stamped `dev-extract-batch` under the break. The runner reports the old unreadable line first because it stops at the first missing expected finding. The kept green log `implementation/check-extends-form-green-1795231103806-1874254.log` exits 0 with all 35 fixtures passing on the repaired tree. The runner and proof command are unchanged.
- Configured `cheap` check receipt `b8d5a0e1-7bfd-4565-861a-0bdfeebda440` is green. It covers tree `99ec2a1342fc7e2702db67cc757413862c9dba80` at both repair commits. The trailing commit adds a citation and has an empty diff. The plan notes now record the correct fixture suite placement in the full merge check.
- No documented behavior changed in the repair. No live or paid operation appears in the repair record or timing entries.

### Repair Test-Change trailers

- `7923b05b5` cites brief criterion 1 and F1 for `producer-routing/fixture.json`, `component-map.json`, `composition.json`, `data/page.json`, and `writer/plumbing.md`. Accepted. The changes wire the added inherited-Props case and assert its finding. Increasing the expected count by one follows from that case.
- `338fe5eba8` cites the same source for `producer-routing/components/comp-extends.astro`. Accepted as a citation for the new stub introduced in `7923b05b5`.
