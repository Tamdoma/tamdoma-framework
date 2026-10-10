# Map rebuttal, slot C

Disagreements with map-merged.md only. All paths relative to /home/ivan/Work/infra/tamdoma/framework at abf845de2, read 2026-10-10.

## R1. Destination 1: "output_dir base" is not an open fork

Merged lists `output_dir base (A,B,C)` as a fork. The closed leaf already decided it.

- issues/closed/workers-subfolder-deploy/workers-subfolder-deploy/plan.md D3: `assets.directory` is `output_dir` made relative to `repo_subdirectory`; `output_dir` keeps its documented meaning, static-assets directory inside the connected repo clone; prep halts INVALID_CONFIG when `output_dir` escapes. D9 rules "any `output_dir` semantic change beyond the documented repo-clone-relative meaning" out of scope. Tier practitioner (leaf record).
- The #176 report is operator confusion about that base, not a missing decision. Residual is alignment of the surfaces that still name no base: .claude/skills/dev-cf-workers-deploy/kit/quickref.md:44 (`output_dir: dist`, no base stated), .claude/skills/dev-cf-workers-deploy/kit/emit-deploy-config.md:86-89 (description names no base). Blueprint intake seed already carries both fields (.claude/workspaces/website/blueprints/local-business-website.md:1056-1057). Tier practitioner.
- Consequence: chart 1 should carry a doc-alignment fix leaf under the existing lock, not reopen the fork. Reopening invites a second semantic for `output_dir` that D9 closed.

## R2. #192 is not settled by the inline-effort-block lock

Merged: "Fix direction set by that lock" and destination 8 "Settled by lock above". The lock settled registry pins, not the guard, and its guard premise is false.

- issues/closed/inline-effort-block/inline-effort-unpin/plan.md:21 D7: "Guard-side behavior is untouched (sibling-owned by effort-failure-heal): getSkillEffortPin, evaluateDispatch... out of scope". plan.md:63: "A manual `Skill` dispatch of an unpinned script-lane skill now hits the guard's `effort-pin-missing` block... The live path is unaffected because script-lane skills never dispatch via `Skill` (shape contract :75), and any guard-side handling belongs to effort-failure-heal." Tier practitioner (leaf record).
- effort-failure-heal did not take it: issues/closed/inline-effort-block/effort-failure-heal/plan.md:9,18-19,29,47 touch only `verification-gate-failure.ts` pin filtering. No change to `evaluateDispatch` or the `effort-pin-missing` block in .claude/hooks/pretool/effort-guard.ts:97-98 / pretool-skill.ts:181-229. Tier practitioner.
- The "never dispatch via Skill" premise is falsified: .claude/skills/admin-factory-update/SKILL.md:1-9 is `lane: script` and `user-invocable: true`, so `/admin-factory-update` is a Skill-tool dispatch by design, and seed #192 is that exact path blocking on a consumer. Tier operator (seed report) plus practitioner (frontmatter).
- fix-mechanism.md:13 enumerates 8 inline-pinned script skills; seed #192 lists 9 (dev-build-emdash missing from the lock). The lock's inventory is incomplete.
- Open fork remains: guard skips `lane: script` skills (pin is meaningless there, orchestrator effort applies) vs. restoring pins for user-invocable script skills (contradicts fix-mechanism). Recommend the first. Second option re-invites the stuck-failures class the lock's second fork closed.

## R3. Destination 3 trailing-slash fork omits an option

Merged: "drop-trailing-slash scoped to satellite caller vs slash URLs". Third option: emit `/about.html` files and keep Workers default `auto-trailing-slash`, which 302s `/about.html` to `/about` and serves `/about` directly. Anchors from map-C: render-page.ts:462,492,495 and site-dist.ts:355,358,870 (file-name emission points). Tier model-knowledge for Workers `html_handling` semantics, 2026-10; probe before choosing. Consequence of omission: the two listed options both change URL shape or Workers config, while this one changes neither.

## Withdrawn

- #195 item 3: C withdraws. .claude/skills/_shared/libraries/repo-paths/index.ts:140-156 `rootedArtifactDir` resolves `/website/` repo-relative when the top-level dir exists. Merged status correct. Tier practitioner, read 2026-10-10.
- #208 "scanner tolerates ENOENT (B)": confirmed at .claude/skills/test-audit-satellite-network/test/transient-fs.ts:27-34 (`readFileTolerant` returns null on ENOENT) via run-fixtures.ts:36,205. No disagreement.
