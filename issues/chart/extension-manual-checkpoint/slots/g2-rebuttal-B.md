# G2 rebuttal — Slot B

Inspected on 2026-10-25 at main `472a63edb`. Evidence tiers below distinguish inspected repository content (better-than-training), recommendations (model-knowledge), and reported operator observations.

## Evidence

- F1 — E9 misattributes the exact-phase recovery observation to B. B's G2 R3 asks to confirm recovery. It does not report inspecting the consumer run. C's G2 Fork 2 O1 attributes that observation to intake, at operator tier. Keep the recovery conclusion, but attribute the reported run to that operator evidence, not independent B verification. Inspected evidence: better-than-training, `issues/chart/mockup-lane-false-stops/slots/map-B.md`, G2 R3, and `map-C.md`, G2 Fork 2 O1, 2026-10-25. The underlying operator run was not independently inspected in this rebuttal.

Other evidence: no disagreement.

## Q1 options

- F2 — 1a's `(A,B,C as minimum)` overstates agreement on the widened existing guard. A explicitly proposes widening it. B proposes exercising effective extension phases and conditionally adding validation. C proposes a manifest flip or load-time validation. Neither B nor C originally names widening the cadence guard. Label that mechanism A's proposal, with B accepting it in this rebuttal. Inspected evidence: better-than-training, `issues/chart/mockup-lane-false-stops/slots/map-A.md`, G2 Fork Q393, `map-B.md`, G2 D6, and `map-C.md`, G2 Fork 1, 2026-10-25.

- F3 — D-a is no longer conditional for B: choose 1a. The existing `manualCheckpointViolations` rule and its planted-break test already enforce the shipped-source invariant. Widening the source scan removes the demonstrated omission without adding restrictions to two loaders. Preserve the supported low-level manual/non-checkpoint combination. This does not prove that external sources cannot exist, and E5's directory ownership alone does not establish that claim. Inspected evidence: better-than-training, `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`, `manualCheckpointViolations`, `blueprintSources`, and both manual-checkpoint tests; `.claude/hooks/tests/manual-gate-entry.test.ts`, test `manual non-checkpoint phase entry arms no gate`; `.claude/hooks/infrastructure/extension-registry.ts`, `extensionRoot`, 2026-10-25. Recommendation tier: model-knowledge grounded in those sources.

Other Q1 options: no disagreement.

## Q2 options

no disagreement

## Proof

- F4 — Withdraw B's extra functional test as a mandatory done-criterion (D-b). C5 already exercises an armed caller gate through a callee excursion, restore, and approval to the next phase. C7 exercises advancement through selected extension phases. The defect is the shipped manifest flag escaping the source scan. The widened guard failing on this actual phase before the flip, passing afterward, and detecting a planted extension regression directly proves that correction. Require new functional coverage only if implementation changes runtime behavior beyond the proposed flag and guard scope. Inspected evidence: better-than-training, `.claude/hooks/tests/manual-phase-close.test.ts`, C5 and C7; `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`, manual-checkpoint guard and planted-break test; `.claude/extensions/journey-strategy-buildout/extension.yaml`, `journey-strategy-audit-call`, 2026-10-25. Recommendation tier: model-knowledge grounded in those sources. Tests were inspected, not executed.

Other proof: no disagreement.

## Points where slots differ

D-a: B chooses 1a. D-b: B no longer requires an additional extension excursion test. These update B's earlier position rather than correct its historical attribution.
