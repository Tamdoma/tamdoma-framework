# Review A: apply-change-skeleton-in-context

Base `43177cfb599ca57200686f7a0b44ea5b3d7c638e`. Reviewed head `b0bee96c1925f82cbe6cb97e9324dc1a8d2afcb8`.

## Diff against plan

- D1-D5 (`context-build.ts:330-347`). The selected file's text is read once and the wrapper section is pushed. If the text names `_shared/subroutines/targeted/apply-change.md`, the existing `section()` helper adds `## Shared subroutine: targeted/apply-change` right after it. A guard on that title keeps it to one copy, and a missing shared file fails loudly through `section()`. The key is the file text, not the id or skill name, which matches the design Key.
- D6 (shared skeleton). Step 4 now has the no-change rule: continue to Steps 5 and 6, write an empty `## Affected Files`, and return the parent's reply format. Step 5 makes an empty list valid and limits `AFFECTED_FILES_UNAVAILABLE` to an undeterminable list. The reply format stays with the parent (2a). The Step 6 heading is unchanged. This meets criterion 3.
- D7. One sentence at `skill-shape-contract.md:54`.
- Exclusions respected: no wrapper, parent SKILL.md, common-boilerplate, log-facts, hook or recording file is touched.

## Consumers checked

- `buildSlotRender` (`context-build.ts:433-464`) calls `buildContext`, so slot renders get the same injection. There is no separate path.
- `hooks:verify-libraries`: `check a-verify-libraries: 0 implementation/check-a-verify-libraries-1795102350431-3403059.log`.
- `foundation-split-acceptance.test.ts` (builds an apply-change handoff): `check a-foundation-split: 0 implementation/check-a-foundation-split-1795102355819-3409284.log`.
- inject-context, context-delivery, context-delivery-recordings and context-pages tests: `check consumers-rebased: 0` (report.md), on this head.

## Tests and criteria

- Criteria 1 and 2: `apply-change-routes.test.ts`, run as `check final-criteria-rebased: 0` on this head (30 pass). The wrapper routes are enumerated from the route maps (11 today). Each case asserts exit 0 for both the full render and `--page 1` (page fit), the log step once, the title once, and the order wrapper → title → step. The planning reds cover the deliberate break (missing injection) and the condition violations (twice, before wrapper, keyed on id).
- Criterion 3: prose, read here against D6. It holds.
- `akrogon verify`: `verify leaf b0bee96c1...: green`. No `checks` are configured.
- The test commit carries a `Test-Change:` trailer (adds cases only).

## Docs

`skill-shape-contract.md:54` now states the injection. Line 78 (context-delivery order) and `docs/reference-index.md:27` stay accurate, because the shared section is one of the route's subroutine documents. No `AREA.md` is in the diff.

## Findings

- N1 (Nit). `_shared/subroutines/README.md:40` lists 10 consumers of `targeted/apply-change` and omits dev-build-emdash. This was there before the diff and the change does not touch it. The README gives no behavior, so there is no consequence today. A routing or doc check that reads that table would promote it.

No Fix.

## Verdict

ready
