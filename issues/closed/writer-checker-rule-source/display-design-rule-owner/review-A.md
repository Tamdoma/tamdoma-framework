# Review A: display-design-rule-owner

Base `d41fd0ce3f`, reviewed head `38db64dfea`. Pass: check.review, slot A, blind of B.

## Diff judged

4 commits: `3f64cf8ed` criterion tests (red-first), `49a17c942` product, `23a9b69c5` SKILL.md catalog row, `38db64dfe` inject-context copy-list fix. 14 files.

## Findings

No Fix found. Per-file judgment:

- `context-build.ts` — appends are explicit, guarded on `skillName` and `selected` documents only, import the owner's export, use `emitDir` (correct: `write-satellite-batch` resolves the parent's `subroutines/shared/`). Display guard covers `write-satellite-content`/`write-satellite-batch` with either targeted doc selected; the design guard requires both `units/site-design` and `repairs/site-design-repair`, so `network-plan` (selects only `units/network-plan`) stays free of the list. Matches D2/D3/D4 and the transport binding.
- `home-display.ts` — `DISPLAY_COPY_RULE` gone; `FIELD_CHECK_CODES`, `homeDisplayFieldErrors`, `loadDisplayCheckCtx` untouched. Criterion 4: the check accepts/refuses unchanged.
- `check-design-instructions.ts` — `checkRuleBlock` + import gone; `--check-subroutines` still checks the vendored skill, constraint rule/override, network-plan spread rules, FORBIDDEN_TOKENS and `--spec`. It exits 0 on the edited docs (verified directly). Nothing else in the script changed; criterion 5's "other checks accept and refuse what they do today" holds.
- Subroutine docs — both design docs lost only the `## The rules` section; display docs lost only the rule paragraph, keep a one-line pointer. `pinning` field reworded since the block no longer sits below. `units/site-design.md` and `repairs/site-design-repair.md` retain vendored-skill ref, constraint texts, `contact_profile` silence sentence — all still enforced by `checkSubroutines`.
- `display-copy-rule.md` — verbatim rule text under a heading + ownership line; matches the `cross-site-copy-rule.md` owner pattern. SKILL.md catalog row added so the scaffold-catalog test's file enumeration stays exact.
- Test deletions — exactly the two word-for-word equality tests the brief names (DISPLAY_COPY_RULE describe; verbatim-block + staged-block agreement). Every other `design-instructions.test.ts` case stays.
- New tests — run the real `buildContext` through `TEST_SPEC_ROOT_ENV` handoffs; T4 asserts `occurs(SITE_PACKAGE_RULES) === 1` (base shows 2, head 1 — the exact defect the brief names); T6 pins live-export binding (`MANIFEST_VERSION` interpolation, stale-copy absence, sentinel-based doc absence). No mocking of the unit under test.
- `inject-context.test.ts` — one line added to the private-copy list for `contrast-core` (leaf-caused module-graph reach); failure was caught, fixed, suite green. `Test-Change:` trailer cites the real source.

## Verification evidence (kept logs cited from report)

- `check leaf-tests: 0`, `check test-satellite-content: 0` (788), `check test-homepage-design: 0` (220), `check hooks-selftest: 0` (5009 incl. context-paging-walk + inject-context), `check tsc-leaf: 0`.
- `akrogon verify` on head: `verify leaf 38db64dfea4b04e311ecadd800a81e4d1cb1ec06: green`.
- C3 byte-equality: route-hash diff base vs head changed exactly `design-satellite-homepage/default` and `write-satellite-content/display-copy`; `write-satellite-batch` representative handoffs identical.
- `--check-subroutines` exit 0 post-edit; greps for `DISPLAY_COPY_RULE`/`checkRuleBlock` clean.

## Notes (non-blocking)

- `## Rule:` sections sit immediately before `## Log facts`; placement is consistent with section ordering and paged delivery.
- `write-satellite-batch` has no `routes` key so it is outside `routeCases`; its byte-equality was proven on three representative handoffs, not the whole batch space — the guard's `selected.includes` predicate makes broader divergence unreachable by construction.

Verdict: **ready**
