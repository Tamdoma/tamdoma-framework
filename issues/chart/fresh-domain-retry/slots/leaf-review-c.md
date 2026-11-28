# Slot C Leaf Review: fresh-domain-retry

## Disagreements

1. **File:** `transient-5xx-retry/readiness.yaml` (`proofs[0]`)
   - **Fact:** Two defects in the recorded baseline proof:
     - `brief.md` Done-criterion 5 relies on a pre-existing key part — *"dev-cf-pages-deploy's existing skill-contract test"* — which lives in `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (`"skill contract preserves deploy-mode implementation fields"`). `readiness.yaml` describes `proofs[0]` as `"baselines of the suites the leaf edits or keeps green"`, but the executed command only ran `liveness.test.ts`, `url-smoke.test.ts`, and `redeploy-reconcile.test.ts`, omitting `deploy-core.test.ts`.
     - `proofs[0].command` keeps the literal placeholder `--holder <chart>/direct` instead of `issues/chart/fresh-domain-retry/direct` (while `result` records the real log path `issues/chart/fresh-domain-retry/direct/...`).
   - **Evidence:** `transient-5xx-retry/brief.md` Done-criterion 5; `transient-5xx-retry/readiness.yaml` `proofs[0]`; `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (`"skill contract preserves deploy-mode implementation fields"`); `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` `## Preflight and validation` (every pre-existing key part of a done-criterion must be reached by a recorded proof or charting observation).
   - **Consequence if built as written:** The handoff audit under `shapes.md` refuses Criterion 5's pre-existing key part as unreached by baseline proof (and any pre-existing break in `deploy-core.test.ts` would be discovered only during leaf verify). Replaying `proofs[0].command` literally also fails on `<chart>`.

2. **File:** `transient-5xx-retry/design.md` (`## Binding decisions, verbatim` → `### Session signposts`)
   - **Fact:** The signpost citation points to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-landing-services/forks/signposts.md` instead of this chart's own copy `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/forks/signposts.md`.
   - **Evidence:** `transient-5xx-retry/design.md` `### Session signposts`; `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/forks/signposts.md` exists on disk as this chart's signpost record.
   - **Consequence if built as written:** The leaf design's provenance link depends on an unrelated chart directory; if `issues/chart/local-landing-services/` is later moved or removed, the reference breaks even though `issues/chart/fresh-domain-retry/forks/signposts.md` is still present.

## Other drafts

`ISSUE.md`, `transient-5xx-retry/brief.md`, `transient-5xx-retry/state.yaml.draft`, and the remainder of `transient-5xx-retry/design.md`: no disagreement.
