# Leaf review B

`D/` denotes `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/spec-path/spec-path-categories/spec-path-open-categories/`.

## F1. Criteria imply new shared families and blocking valid protected paths

Evidence: `D/brief.md:11` requires acceptance in each deliverable, QA and context shape “(root, workspace, shared)”. Main has root/workspace QA and context shapes, but no shared QA/context lanes (`.claude/hooks/validation/validate-spec-path.ts:163-172,200-213,279-288,312-325`). The settled shared addition is deliverables only (`INTAKE.md`, Settled without a fork, and `D/design.md:16,25`). An implementer must either invent shared QA/context lanes or fail criterion 2.

Criterion 4 at `D/brief.md:13` also says framework-owned and shared infrastructure paths stay blocked without restricting that to malformed/unrecognized paths. Valid framework-owned patterns are allowed on main; the shared infrastructure test explicitly accepts `deploy-accounts.yaml` (`.claude/hooks/tests/validate-spec-path.test.ts:241-255`).

Fix: require open categories in the existing root/workspace deliverable, QA and context shapes, plus the new shared-deliverable shape. Require malformed/unrecognized protected paths to remain blocked and valid protected paths to remain allowed. Reserved root names must not be interpreted by the category-first patterns, while valid `.spec/user/...` freeform paths keep their user-lane behavior.

## F2. The discovery/materialization contract is incomplete

Evidence: `D/design.md:27` says to scan blueprint save paths and exclude reads/examples but provides no way to distinguish them. They are prose on main: technical SEO says “Write the canonical audit pack” and “Let the framework promote” (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:72-73`). A keyword heuristic can omit a real save path or probe a read/example. `D/brief.md:16` only promises that any **probed** block fails, so an omitted path can leave the check green.

The existing evaluator passes `FIXTURE_WORKSPACE` to every decision (`.claude/hooks/validation/validate-write-lane-reachability.ts:44,114,119`). A newly discovered literal `.spec/workspaces/strategy/...` declaration (`.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md:24`) will therefore fail workspace isolation even after the category fix. The design does not specify a per-probe workspace.

Its placeholder-count rule describes a placeholder root segment **under `.spec`**, but the actual omitted declarations start with `[deliverable_dir]` and contain no literal `.spec` prefix (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:18`). Blueprints also use `<site-slug>`, whereas writer declarations use `[client_slug]`; “trailing placeholders” does not define how both forms are recognized.

Fix: define a scan input contract identifying blueprint save-path declarations separately from reads/examples. Prefer a structured declaration or a clearly bounded existing output section over guessing sentence verbs. Name any declaration additions as owned surfaces. State per-probe workspace selection, both placeholder syntaxes, and counting of leading placeholder-rooted declarations such as `[deliverable_dir]`. Add a functional criterion that a blocked save path discovered from a real blueprint and a blocked subroutine output are each reported, while a read/example is excluded. Keep the operator's accepted count-only handling of opaque roots. Do not reopen it as a demand to resolve every opaque binding.

## F3. The proposed log check contradicts the promised pure decision function

Evidence: `D/design.md:25` puts log-category validation against `getSkillRegistry` in `validate-spec-path.ts`, while :26 says `decideSpecPath` stays free of disk reads. `getSkillRegistry` rebuilds from disk when its cache expires (`.claude/hooks/infrastructure/skill-registry.ts:349-357`, with filesystem scanning at :106-122 and file reads at :276). Calling it from the decision function would make identical path/workspace inputs depend on filesystem and cache state.

Fix: explicitly pass registered log categories into the decision function as decision context. Load them at the `validateSpecPath` boundary and supply them from the live scan's already loaded registry too. Keep the sibling-folder lookup at that boundary. Name this interface change and its callers in design so the pure function does not use a filesystem-backed default argument or hidden global registry lookup.

## F4. The sibling advisory needs layout-aware folder selection

Evidence: `D/design.md:26` says the hook reads “the lane folder” and passes sibling names, but the supported layouts have different category parents: workspace deliverables use `.spec/workspaces/<workspace>/deliverables/<category>`, shared deliverables use `.spec/shared/deliverables/<category>`, and legacy root lanes use `.spec/<category>/deliverables/...` (`validate-spec-path.ts:160,275`; new shared shape at `D/brief.md:4`). Reading the immediate destination parent misses category siblings. Reading every directory under `.spec` for root lanes includes reserved namespaces such as `user` and `workspaces`, which are explicitly not categories. It can also suggest a folder belonging only to another root lane. Criterion 5 does not cover those false/missing hints.

Fix: specify category position, category parent and sibling eligibility for each supported layout. For legacy root lanes, exclude reserved namespaces and select sibling categories belonging to the same family. Check whether the destination category already exists before suggesting. Preserve any existing unmatched-path advisory. Add observable criteria for a root-lane typo, an unrelated/reserved sibling producing no hint, and isolation between workspace/shared category parents. The pure helper can receive the resulting category context and eligible sibling names. No static suggestion list is needed.
