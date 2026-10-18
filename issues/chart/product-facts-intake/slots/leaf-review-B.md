# Slot B leaf review: product-facts-intake

Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/pf`. Draft paths below are relative to that root. Reviewed both leaves' ISSUE, brief, design, readiness and state files, the taken decision, and standing design.

## purchase-capture

### F1. The capture contract prevents the downstream missing-record proof

Draft: `purchase-capture/purchase-capture/brief.md:13` requires a missing product record to fail before any launch. But `purchase-facts/purchase-facts/brief.md:11` requires prep itself to stop that product, and `:16` asks the real run to show that criterion. Its design at `:30` explicitly includes missing-record and absent-fact inputs. The prerequisite promises only a complete-record chain and page substitution. It does not promise a way to launch prep on those inputs, retain the expected stop, and finish without launching the writer. The product leaf would have to extend machinery or count the capture driver's refusal as prep evidence.

Repo evidence: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:390` launches prep, but `:399` then requires a manifest and assignments. `capture-website.ts:444` already has prep-only cases, while `:727` chooses them from a fixed set. The product admission belongs to prep under `issues/chart/product-facts-intake/forks/intake-shape.md:19`. Standing design `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:10` requires missing proof machinery to be delivered by the prerequisite.

Exact change wanted: make purchase-capture accept supplied product-record variants, including an intentionally absent record or fact, and support a prep-only outcome that retains the actual response/artifacts without dispatching writing. Use a different malformed capture input, such as a missing inventory file, for the machinery's deliberate pre-launch failure. Keep purchase-facts as the sole owner of the expected purchase-fact refusal. In purchase-facts criterion 7, separate the real successful chain and real prep/review variants from the direct validator checks for dropped or changed spec facts. One successful chain cannot demonstrate all the negative branches in criteria 2–5.

## purchase-facts

### F2. The recorded product chain has no assigned replay owner

Draft: `purchase-capture/purchase-capture/design.md:38` excludes the replay test. `purchase-facts/purchase-facts/design.md:34` assigns only product surfaces plus the shared validator and its tests. `purchase-facts/purchase-facts/brief.md:16` requires a recording, but neither leaf assigns replay of that recording through the real consumers and checks inside full verify. The leaves can meet their written criteria while leaving only stored artifacts and validator tests, with no check connecting the captured prep, writer and review outputs.

Repo evidence: `.claude/hooks/tests/client-voice-spine.test.ts:20` describes the existing recorded prep/writer chain with real batch/read checks. `:30` describes replay of review evidence with real edit checks, and `:38` confirms replay needs no live model. `package.json:8` runs this test directory through `hooks:selftest`, included by full verify at `:178`. Standing design `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15` requires this spine in the consumer suite and prohibits a live-model merge requirement.

Exact change wanted: assign purchase-facts the product recordings, their re-recording after its prompt changes, and product replay assertions in the existing suite. Keep capture orchestration and its own behavior checks owned by purchase-capture. Add a behavioral criterion that the recorded product chain is checked through its real local consumers during normal verification, fails on missing or inconsistent required evidence, and needs no live model at merge. Put the test path and verification command in the design/proof mapping, not in the done-criterion. Replay ordinary assertions in the existing runner does not require another machinery leaf under standing design line 10.

## Citation check

The brief names base `e8668e9fc`. Current HEAD and origin/main are now `edf36f8068d93091b068a5da2ed46b66cbcc8ec9`. The shared-helper citations in both designs at `:27`, and purchase-capture design at `:34`, describe the old base correctly but need refreshing before opening on current main: `capture-shared.ts:157` launches, `:167` checks the child tier, `:176` records cost and `:195` saves session evidence. The parent pin now lives in `.claude/workflow/scripts/lib/phase-capture.ts:31`, re-exported by `capture-shared.ts:42`. The launch flags and child pins remain as drafted. Reuse the moved helpers rather than recreating them.

No done-criterion names a test file. The recorded Sonnet launch prerequisite remains held as the review brief specifies. No drafts were edited and no model sessions were launched.
