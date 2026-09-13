# Review B: strip-removed-field

Base: 1b033431059ad5a9fb4ff483c9bf68164ba5acec
Reviewed head: 6dcffbaa1 (commits 1ae24aa6e + 6dcffbaa1)

## Verdict: nits

## Verification evidence

- `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` → empty (criterion 1)
- `grep -rn -B1 'key: subroutines' .claude/skills --include='*.md'` → empty (criterion 2)
- Representative blocks quoted in `implementation/report.md` for test-verify (non-empty default), test-audit-journey-strategy (`default: []`), test-audit-technical-seo (named routes); verified in the diff that both branches survive keyed on the resolved route (criterion 3)
- `bun run skills:scan` → exit 0, compliant=79, regressions=0 (criterion 4)
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 269 pass; new test asserts `inputs-subroutines-removed` on a `test-verify` handoff with `route: 'css-output'` + `inputs.subroutines` (criterion 5)
- `bun run hooks:selftest` → 1330 pass, 0 fail; `bun run hooks:typecheck` → exit 0 (criterion 6)
- `test_changed` (parity + contracts) → green; `contracts: ok` with pre-existing `outputs_written` warnings in test-audit-backlink-portfolio, unrelated

## Review-time repairs by B (committed 6dcffbaa1)

- `design-create-mockup/kit/orchestration.md`: corrected `route: "build/page-builder"` phrasing — `route:` takes a route name, not a subroutine id; now reads "a resolved route carrying `build/page-builder`".
- `_shared/common-boilerplate.md:72`: replaced stale singular-field halt ("no `subroutine` is provided") with the contract's unit-evidence wording (`skill-shape-contract.md:127`).

## Findings

### Nits

- N1: `meta-create-blueprint/SKILL.md:40,139` still declares singular `key: subroutine` input and "When `subroutine` is present" dispatch prose — the legacy singular field, a sibling surface outside this leaf's plural-field scope.
- N2: `variants[].when: {subroutines: [...]}` in `dev-build-astro/SKILL.md` and `write-content/SKILL.md` are dead conditions — `subroutines` is neither a valid input nor a top-level handoff field, and the variant matcher cannot express resolved-route-entry matching. Recorded in the implementation report for the chart; design excludes other handoff-contract-gaps decisions.
- N3: Executable consumers `pairing.ts:6-7` and `run-bootstrap.mjs:34,41` still read `handoff.subroutines` — recorded chart follow-up per design, not migrated here.
- N4: `contracts:verify` warnings on `test-audit-backlink-portfolio` `outputs_written` entries are pre-existing at base and unrelated.

No Fix findings: every done criterion verified, both dispatch branches preserved everywhere, no live contract keys removed (`context_loading.targets.subroutines`, `routes:` maps, `subroutines/` paths intact), and the validator change is the minimal 3-line check the design specified.
