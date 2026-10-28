# Review B: design-attempt-identity

Date: 2026-10-27
Phase: check.review
Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`
Reviewed head: `8d960a4616dfd261e9e10b00b35160f2b9133134`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions.

Reviewed the complete two-file diff against brief C1–C5, design Q2 and its correction, plan D1–D6 and the implementation report. The working tree was clean and HEAD remained unchanged. No implementation changes or commits were made during review. The peer's review was not read.

The generation is persisted in the existing YAML spec and increases only past candidate paths with the same DONE frontmatter evidence pretool checks. An outstanding plan retains its generation. Site ids use the already-computed cycle and revision. The pretool guard and old logs are unchanged.

Consumer trace: unit-outcomes treats handoff.id as an opaque attempt id. record-design-step uses the handoff path. The recordStep helpers in record-homepage-chain and run-satellite-live-replay read the completed site's package revision before their id-tail fallback. Plan D5's statement that `/-(\d+)$/` matches the new `-rN` tail is inaccurate, but successful site dispatches have the package manifest and no current behavior failure was identified.

Opened docs/reference-index.md, design-satellite-homepage/SKILL.md and its network-plan subroutine. No documented behavior changed. No AREA.md, index, runner configuration or lesson file changed.

## Verification

Reused current implementation evidence, read back using `akrogon log`. No required check was skipped, filtered or disabled in this diff. The final C1–C4 run includes the corrected admission fixture and all 14 cases. No proof-command correction was made. Existing green evidence was sufficient, so no suites were rerun.

- C1: seeded DONE plan-1 and plan-2 logs produce plan-3, and legacy DONE site logs produce new c1-r1 paths. The real pretool hook accepts the emitted plan and both site handoffs.
- C2: consecutive unchanged prep runs preserve plan and site handoff bytes.
- C3: DONE generations are skipped, generation 3 is written to the YAML spec, and outstanding work keeps its number.
- C4: legacy-to-package create, operator redesign and review repair produce distinct c1-r1, c2-r2 and c2-r3 ids.
- C5: real pretool tests retain DONE, complete-batch and legacy-partial log-collision refusals, plus the existing blocked-owner exception.

Kept results:

```text
check c1-attempt-identity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/design-attempt-identity/implementation/check-c1-attempt-identity-1793131278754-831749.log
check c5-log-collision: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/design-attempt-identity/implementation/check-c5-log-collision-1793131297993-834801.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/design-attempt-identity/implementation/check-cheap-1793131323069-837739.log
```

C1–C4: 14 pass, 0 fail. C5: 47 pass, 0 fail. Required cheap verification passed through akrogon verify. Merge checks remain the merge seat's responsibility.

Read back the base-red and deliberate-break logs as well:

- `check-c1-attempt-identity-1793131034849-666273.log`: 12 pass, 2 fail. Base emits colliding plan-1 and legacy site-1-1.
- `check-c2-outstanding-reraise-1793131002019-644503.log`: outstanding-plan byte comparison fails when generation is always raised to 99.
- `check-c4-reused-site-id-1793131024655-651260.log`: distinct-id assertion fails when every site attempt uses c1-r1.

All three are under this leaf's implementation directory. The final green run follows these discarded deliberate changes and the admission fixture correction.

## Test-Change trailers

The changed existing test file matches src/test-files.ts's test-path rule. Both test commits include its exact path:

1. `5c743c5c6812defdd73bf0130c9ce19d8a5d292c`:
   `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts — fixtureNetwork gains a directions opt-out and run() a per-call env for TAMDOMA_TEST_SPEC_ROOT; new attempt-identity describe seeds DONE design logs, seats the blueprint admission fixture and runs the real pretool-skill hook; new spec/spec-env readers assert generation and non-colliding log paths.`
   Accepted: plan D6 and C1–C4 authorize these additions. Existing directions fixture behavior is preserved by the extracted helper. No existing expectation is removed or weakened.
2. `f21a270c5fef9b986c94ae723298abfd436e2287`:
   `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts — fixture copies the three .claude/schemas files pretool rules load and the plan-admission assertion reports spawn output; no existing expectation changed.`
   Accepted: the real admission rules require the checkout schemas. This supplies fixture dependencies and retains the same exit-zero assertion with diagnostics.

Product commit `8d960a4616dfd261e9e10b00b35160f2b9133134` changes no test file and needs no Test-Change trailer.
