# Intake: rerun-promotion

## Scope

Destination: framework. Re-running a phase whose deliverable was already promoted to .spec/shared/ leaves the stale shared copy and strands the new output in the workspace with no warning (#541).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#541
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#541

# Re-running a phase whose deliverable was already promoted leaves the stale copy in .spec/shared/ and the new output stranded in the workspace, with no warning

Source: Tamdoma/tamdoma-framework#541
URL: https://github.com/Tamdoma/tamdoma-framework/issues/541

Origin repo: MDConsultingNY/face-med-store

Unverified intake.

## Observation

Phase `full-crawl-analysis` (skill `test-audit-technical-seo`, route `analysis`, direct mode) ran on 2026-11-03 and its pack (`findings.json`, `remediation-plan.md`) was promoted to `.spec/shared/deliverables/seo/technical-seo-audit/facemedstore-com/`. The workspace root kept only `promoted-to.txt`.

After new page-speed data arrived, the same phase was re-run with a new handoff (`2026-11-03T14-18-00Z__full-crawl-analysis-rerank.json`, same `deliverable_dir`). The re-run wrote a new pack (6,867 findings, up from 5,134) to `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/facemedstore-com/`. The PostToolUse hook reported the skill as passed with no promotion warning. `.spec/shared/` still held the old pack. The new pack stayed in the workspace until the operator moved it by hand.

## Location

`.claude/hooks/infrastructure/shared-promotion.ts` `promoteSharedDeliverableForHandoff` (lines 323-374 in release 2b0ad8e45457ba5224cc7efc555d29a84f352805), called from `.claude/hooks/posttool/posttool-core.ts:254-271`.

## Reproduction

1. Run a phase whose output is shared-owned (here `test-audit-technical-seo` analysis) and let it promote.
2. Re-run the same phase with a new handoff that writes to the same `deliverable_dir`.
3. Compare `.spec/shared/deliverables/...` with the workspace deliverable folder.

Seen once (1 re-run).

## Expected behavior

After a passing re-run, `.spec/shared/` holds the new output, or the hook says visibly that the shared copy is now stale.

## Urgency

Downstream consumers read the shared copy (the skill manifest says the pack is consumed by the `technical-seo-fix` blueprint), so they silently work from outdated findings after any re-run. Workaround: move the workspace pack over the shared root by hand and write `promotion.yaml` and `promoted-to.txt` yourself.

## Suspected cause

Supported hypothesis (code reading): when the shared root already exists and its `promotion.yaml` names the same origin, the function checks the required artifacts against the shared root, writes `promoted-to.txt` into the local root and returns `alreadyPromoted: true`. It never compares or moves the newer local files. `posttool-core.ts` treats `alreadyPromoted` as success (`finalize-ready`), so nothing is reported. `ensureSharedPromotion` also refuses an existing shared root outright, so no code path replaces a promoted deliverable.
Evidence gap: in this instance the old shared root had no `promotion.yaml` (only the two pack files), which should have sent the hook down the "exists without a readable promotion record" error path. Yet no `shared-promotion-failed` warning appeared. Why the record was missing, and which branch actually ran, was not established.
View: agent.
Files read: `.claude/hooks/infrastructure/shared-promotion.ts` (lines 212-420), `.claude/hooks/posttool/posttool-core.ts` (lines 240-275), `.claude/workflow/orchestrator/handoff-schema.md` (Shared-Owned Output), `.claude/workflow/orchestrator/verification.md` (step 6). These are the consumer's framework release copies, not the destination source.
Not inspected: hook event logs for the re-run, the destination source tree, whether a re-run with an intact `promotion.yaml` behaves the same.
Related reports: Tamdoma/tamdoma-framework#217 (shared promotion fails on gitignored `.spec/`, a different failure in the same function). Searched Tamdoma/tamdoma-framework, all states, limit 10 each: "shared promotion", "alreadyPromoted", "promoted-to", "shared deliverable stale", "promotion.yaml", plus @me since 2026-11-01.

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
