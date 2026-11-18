# Review A: main-session-writes

Base `5dd899868d`, reviewed head `7381cd8bb4` (4 commits: test + U1 + U2 + U3).

## Evidence

- Full diff `5dd899868d..HEAD` inspected (10 files, +179/-28).
- Product diffs re-read against plan D1–D4: `declaredOutputWindowKeysForPath` shares the prune scan with `anyLiveDeclaredOutputWindow`; admission splits worker (any live covering window) vs main (every covering window's dispatch `isInlineSkill`, unresolved record refuses); `materializeMappingDecisions` branches absent→`{version:'1.0.0',decisions:[]}` before the unchanged normalize/validate/write pipeline; blueprint text matches the contract.
- Kept green runs on head: `check u1-window-tests: 0`, `check u2-propose-fixtures: 0`, `check u3-blueprint-docs: 0`, `check c4-verdict-final: 0`; `akrogon verify` receipt green on `7381cd8bb4`.
- Planned reds verified at planning: c1/c2/c3/c4-doc/c5 logs in `plan.md`; deliberate breaks reverted.
- Criterion-condition spot check: `isInlineSkill('dev-build-redirects')` → true (no `context: fork`), so the real #661 scenario (main writes `mapping-decisions.yaml` inside its own window) is admitted; `test-audit-journey-strategy` `context: fork` stays refused; the `.covering` forked window dominates `every`, and worker admission is untouched.
- Doc/index sweep: `.claude/hooks/AREA.md` names no window-admission contract (only `gate_runs` `window_key`, unrelated); `.claude/skills/AREA.md` untouched; `grep deliverables/seo/technical-seo-fix` over `.claude/` returns nothing outside test fixtures; `consumer-design-notes.md` matches the new root-record wording; `remediation-coverage.md`/`apply-change.md` read `execution_plan_path` from the handoff and break nothing.
- `shared-promotion.ts` still seeds `consumers: []` per the design exclusion — untouched.
- No grants, no paid/live operations; report's command table and cited logs match the leaf folder's `check-*.log` files.

## Findings

- The `consumption-finalize` rewrite names the consumer artifact dir `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/` consistent with the new plan path; intro prose naming `.../technical-seo-audit/<site-slug>/` is correct (the site pack really lives there as a subtree of the pack root). No stale claim.
- No Fix, no Nit worth a lesson: the two recorded plan limitations (stale canonical JSON regenerated; fixture suite runs whole) are design-consistent and documented.

## Verdict

`ready`
