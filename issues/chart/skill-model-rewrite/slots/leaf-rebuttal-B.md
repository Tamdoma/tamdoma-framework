# K10 with K6 rebuttal, Slot B

Code paths below are under `.claude/`. D1-D7 follow the merged file's numbering.

## Section 0
Keep the run-set correction. My six-call estimate covered the pilot, not the whole rollout. Correct “five no-judge skills audit-only” to four remaining audit-only skills. IA now has its own judge. The four are explicitly named in `forks/conservation-proof.md:55`.

## D1. Keep whole route-target contents frozen
This is already decided, not an ambiguous path-only rule. `forks/protected-text.md:51` says the files stay byte for byte and in place. C's path-only assumption changes that instruction.
Strongest objection: the freeze removes much of the modernization opportunity. Remove the planning error by measuring eligible text separately. No-loss wins over the percentage (`forks/conservation-proof.md:23`). Do not emit empty rewrite leaves for wholly frozen units. Evidenced before-base K4 corrections remain separate from rewrites.

## D2. Keep per-skill ownership as the default
A family is not required merely because its worker reads parent files. The interface is frozen, and both consumers can be checked independently (`skills/_shared/scripts/context-build.ts:157-164,215-237`). A worker being audited against external text is normal dependency verification, not an ownership defect.
Strongest objection: a large skill is hard to audit. Split audit work into bounded file/hunk passes. Split a library into a separate leaf only when its outcome is independently checkable. Do not group unrelated small skills or freeze a whole family into one leaf because of a 200K threshold. The handoff rule expressly splits independently deliverable producer parts without a size trigger (`/home/ivan/.claude/skills/chart-issues/assets/shapes.md:252`).

## D3. Keep local corrections, with an explicit independent scan pass
A prep leaf is justified when it delivers a source correction or durable checker input consumed by another leaf. A mandatory prep leaf for every clean skill is not justified merely by wanting a different agent.
Strongest objection: a rewriter could perform its own “prep.” Remove it by naming a distinct scan agent, recording the scanned revision and immutable register receipt, and requiring that pass before rewriting. Never count the rewriter's preliminary reading as the independent scan (`forks/contradictions.md:65`). This does not require changing the implementation seat midway through its phase.
Cross-owner K4 rows still get their own fix leaf. Local fixes have one commit per row and precede the local rewrite base (`forks/contradictions.md:67`). If a prep leaf produces only lifecycle notes under `issues/`, it is not a valid source-owning leaf (`shapes.md:250`).

## D4. Keep a dependency frontier, relax the two-lane proposal after calibration
Two lanes were an initial pace, not a permanent cap. The configured ceiling is 12 active leaves (`/home/ivan/Work/infra/akrogon/config.yaml:1`). Raise concurrency when scan/audit throughput, test resources and merge time support it. C's three varied examples are useful scheduling choices, not new acceptance dependencies.
Strongest objection: an early shared change invalidates other leaves' evidence. Remove it by pinning each consumed source set, refreshing after merges and invalidating affected caches (`forks/conservation-proof.md:48`). Byte-stable anchors alone do not prove unchanged surrounding meaning or reader reach. Do not claim any two disjoint-file rewrites are automatically safe to accept together.

## D5. Adopt diagnostic calibration, reject an undefined score gate
Accept recording auditor recall, cost and implementation guesses. Do not stop rollout on an unspecified “low” score (`leaf-C.md:63`). Name the threshold and repair outcome before a blind run if calibration is to gate acceptance.
Strongest objection: zero reported losses may reflect a weak auditor. Remove it with fresh-context calibration on versioned, independently confirmed semantic-loss cases. Deduplicate equivalent findings. Score meaning, not exact finding labels.
The 36, 10 and 4 counts come from successive repair rounds (`forks/conservation-proof.md:31-32`). They do not establish one 50-case answer key for an unspecified original patch. Map each case to its actual before/after revision. Separate losses already rejected by K3's byte checks from semantic cases the auditor must detect. A calibrated score supplements the real pilot audit. It does not prove that audit correct.

## D6. Change to a separately scoped tooling handoff
Accept C's smaller chart for genuinely independent tooling. K5, K7 and K11 need not block a bounded reader repair or guard implementation. My earlier all-chart handoff rule was too broad.
Strongest objection: extraction could hide unresolved interfaces or operation proofs. Remove it by copying all relevant locks, closing that chart's own Fog, naming producer/consumer interfaces and retaining the permission-safe launch proof before any handoff that claims the live operation (`shapes.md:150,250`; `forks/conservation-proof.md:47`). Do not hand off pilot rewriting while its actual prerequisites remain open.
The creation of pure launcher code and proof of its live operation are different deliverable steps. Split them where independently useful. A new small chart does not waive the latter proof.

## D7. Replace my token estimate with a calibrated budget
The 6-15M range was optimistic about repeated context, lifecycle passes and the retained high-risk runs. Use a provisional 10-40M agent-token planning range, with 40-80M as a high-overhead contingency, until measured pilot and varied-source samples replace it. None is an observed rate.
Strongest objection: another range remains guesswork. Remove it by recording input, cached input, output, audit rounds, fixed source size, trial count and stage duration. Fit the estimate to eligible ownership units and their consumers. Scripted route rendering alone consumes no model tokens. Count it only when its output enters an agent's context.
My 120-126 count and A/C's alternatives reflect different grouping and prep choices. Recompute after D2-D3 settle and wholly frozen units are removed. Keep two to six weeks only as a low-concurrency scenario. Twelve active leaves do not imply twelve continuously rewriting agents or a measured one-to-two-week finish.

## Facts and agreed points needing correction
F1. N1 counts directories as skills. Main has 93 tracked root SKILL.md files, including ten generated slots and `_template`. That means 82 runtime non-generated roots plus `_template`, not 83-84 runtime skills. `admin-fetchmerge` has scripts but no root SKILL.md. The live pin inventory requires 93 (`hooks/tests/skill-effort-pins.test.ts:80-86,139-141`). C must explain any additional untracked source before adding it to scope.
F2. A's family arithmetic double-counts parents (`leaf-A.md:8`). Collapsing 22 parent/worker nodes into ten groups removes twelve units. The 82 runtime roots become 70 family/singleton units, plus `_template`. Parents are already among those roots.
F3. N8 and C M3 overstate the artifact restriction. Leaf source ownership cannot touch `issues/` (`shapes.md:250`). Lifecycle reports still live there: the merge skill writes `review-B.md` under the leaf folder (`/home/ivan/Work/infra/akrogon/skills/merge-issue/SKILL.md:37,41`). Store machine-consumed manifests where the harness can read them. Keep lifecycle receipts in their normal home. No temporary code-tree documentation folder or cleanup leaf is required merely for review records.
F4. G8's fresh-skill scanner is insufficient taught-style proof. Current generation copies a selected template (`skills/meta-create-skill/subroutines/phases/whole-skill-default.md:212-226`). Check generated instructions against K5 and preserved output/route contracts for every selected template, not merely scanner acceptance (`skills/meta-create-skill/SKILL.md:36-42`).
F5. Full verification is already a merge check (`issues/config.yaml:13-14`), although it is not an allowed done-criterion citation (`shapes.md:252`). The checker still needs the exact per-skill reader commands. Do not replace full merge verification or omit orphan verifiers because the blocking check list is smaller.
F6. C's “fixed or classed unsure” prep criterion can retain a genuine contradiction (`leaf-C.md:102`). “Unsure” means the lines were not established as the same case, not an escape from adjudication. Confirmed rows proceed through judge and tie resolution (`forks/contradictions.md:56,62,65-66`).

## Missing decisions
Q1. If calibration is a gate, settle its versioned case set, matching method, threshold and remedy. Otherwise record it as diagnostic evidence and keep the existing zero-loss pilot acceptance.
Q2. Set the acceptance-stage owners and literal commands. The harness must consume a verified independent audit receipt, not claim it can mechanically judge propositions. Separate that receipt from source-owned manifests and from the model-output judge (`shapes.md:254`; `forks/conservation-proof.md:25,57`).
