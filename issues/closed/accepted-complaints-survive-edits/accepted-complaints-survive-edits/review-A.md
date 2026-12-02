# Review A — accepted-complaints-survive-edits (initial, blind)

Base: `c87d6f386f` (origin/main at implement end). Reviewed head: `9a385dd4bf` (five commits, `0d9081289c`..`9a385dd4bf`).

## Verification evidence

- `akrogon verify` receipt: `verify leaf 9a385dd4bf...: green` (setup exit 0, cheap exit 0), captures in `implementation/check-cheap-1796210678767-254290.log` and `check-setup-*.log`.
- Criterion proofs on the reviewed head: `check-final-c1c2` exit 0 (34 tests), `check-final-c3c4c5` exit 0 (42 tests), `check-final-selftest` exit 0 (6221 tests, 0 fail), `head-typecheck` exit 0.
- Red evidence recorded in `plan.md` with `check-plan-*.log` captures: natural reds for C1/C2/C3/C5, intentional-break reds for C4 (naive void-refusal) and the C5 scope guard, flip reds for both flipped expectations. Shape conforms to standing-design's fail-before/pass-after and deliberate-break rules.
- Spot-verified live behavior beyond the recorded proofs: `gateRunCurrent` binds runs to the attempt and currency (not pass/fail), so the doc's "on pass or fail" claim holds; `consumeGateRunSideEffects` keeps `runCoversFinding` untouched on the pending path; `bindingsFor` still returns bindings when only the attempt/evaluator exists.

## Judgment against plan, design and criteria

- D1 (write/read removal of the manifest binding) matches the diff exactly: `ctx.manifest` write and type field gone, `bindingsFor` copy gone, `manifestCurrent` deleted, stored-type field kept in `hook-state-core.ts`, evaluator computation preserved inside the same branch. C2's sha assertion proves the never-strip invariant.
- D2 refusal chain matches the corrected design: artifact first (both `artifactCurrent` and `artifactsCurrent` naming `artifact`), then attempt, evaluator, build; `bindings.build === undefined` skips the build check; `fix` answers skip the chain; re-entry and `bindings_sha` are not tested because recording re-stamps them. The refused shape reuses the existing `{refused, problem_id, reason}` keys, so the CLI's `refused` output contract is unchanged.
- D3 orphan retirement matches the design: no entry window and no date check for orphans, `gateRunCurrent` still required, produced-key skip unchanged, unit coverage shared through the exported `unitScopeCovered`. The implement-time correction of the planned test (unit-scoped runs cannot cover unattributed orphans) is faithful to the design's coverage rule, and the corrected test proves the two-step retirement (u1 orphan under the covering run, unattributed orphan under the later unscoped run).
- D4 doc edits checked against behavior: the orphan-retirement sentence, the manifest-not-a-currency-binding paragraph, the re-entry re-answer and refusal claims all match the implementation. No other doc page makes claims about this surface (checked `validation.md`, `README.md`, other orchestrator pages: their `binding` mentions are unrelated concepts). `.claude/hooks/AREA.md` and `.claude/workflow/AREA.md` name no paths the diff changed; both are accurate and within shape.
- Criterion 5's "a complaint that run still reports stays unretired": the produced-key skip is structural in `consumeGateRunSideEffects` and the existing `B-F2 A-F1` previous/current assertions cover it unchanged.
- Test sizes match the test-writing rules: disposition unit tests at the function boundary, CLI subprocess tests at the real CLI boundary, one full-chain runner test for the admission criterion. No mocks of the units under test.

## The video-intake lane change

The lane's leftovers located complaints at use-ids, which are not files, so artifact currency could never evaluate them: every intake acceptance was born void at base (verified empirically in implement). Locating at the artifact path makes acceptance genuine — undrifted reads accepted+current, drift reads void, re-answer after drift refuses naming artifact. This matches the design's deep assumption that an answer can take effect, and criterion 3's refusal would otherwise have deadlocked operator acceptance of these holds. The change is a justified consequence of the leaf, not scope creep. Its one behavioral consequence — pre-existing acceptance records keyed by old use-id locations orphan — is harmless because those acceptances never took effect. The photo lane already located at the artifact path, so this aligns the video lane with its sibling and the `LeftoverInput` contract.

## Findings

### Nits

- **N1 — stale test title in `unit-dispatch-signal-close.test.ts`.** The test still reads "criterion 4: problemRecordContext keeps the manifest fingerprint but reads no store" while asserting the manifest fingerprint is absent. Reproduction: read the test head beside its assertions. Deferred because a test title is not an assertion — nothing passes or fails by it, and the body carries a comment explaining the design. Would promote to a Fix if the title misleads a future correction (e.g. someone "restoring" the fingerprint from the title). No new issue.
- **N2 — legacy complaints carrying only a manifest binding.** A pre-change complaint whose only binding was `bindings.manifest` (unit dispatch with no surviving store read) has, after this leaf, no effective currency binding at all: its acceptance reads accepted until re-entry or artifact drift. This is the design's own choice ("drop the manifest binding"), applied to the narrowest legacy shape. Deferred because the evaluator-less shape is exactly the case where the input manifest could not prove anything beyond bytes, and re-entry voiding still applies. No new issue.

No Fixes. No missing-test blocks: every done-criterion has a test that would catch its failure, each shown red at base or against the deliberate break. No paid sessions, no live operations, no credentials. `implementation/report.md` runs the planned tests through the commands `plan.md` names on the reviewed head; the planned-test corrections are committed separately with `Test-Change:` trailers citing real output or the design, and no proof ran before the latest change to a test it exercises (final proofs ran on the committed head after all corrections).

Verdict: **nits**.
