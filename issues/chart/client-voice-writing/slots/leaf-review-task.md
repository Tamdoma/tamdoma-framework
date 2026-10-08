# Leaf review task, 2026-10-07

The operator approved the tree and asked to hand off and park ("you can hand it off and park it?"). Before anything is written to issues/open, review every leaf draft as the implementer who must deliver it.

Drafts: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/scratchpad/handoff/client-voice-writing
- EPIC.md, four ISSUE.md files, and per leaf brief.md, design.md, readiness.yaml, state.yaml.draft. arch.md is A's working file and is already folded into design.md.
- Contract rules: /home/ivan/Work/infra/akrogon/skills/chart-issues/assets/shapes.md and assets/standing-design.md.
- Binding decisions: the six fork files in /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/forks/ and CHART.md.

Check each leaf for:
1. A done-criterion you could not satisfy within the leaf's owned surfaces and dependencies, or one that names a test file, assertion or test count.
2. A binding decision with no home, two homes, or a home that contradicts the Taken text.
3. A wrong path, line range, skill or phase name. Verify against the repo.
4. A missing or extra blocked-by, a cycle, or a dependent brief that does not name the output it consumes.
5. A collision with the open locks: composition-contract hero-role-fields owns write-content kit/contracts.md:254-256, units/service-page.md:184-198, prep/extract-unit-specs.md:200-226, kit/templates.md:310-357. analytics-setup privacy-context-record owns units/legal-page.md and extract-unit-specs.md:593. repair-owners gate-run-receipts is open.
6. A grant, fixture, cleanup or proof that is wrong or missing for an outside operation the leaf runs.

A flags these deviations from the approved tree for your view:
- copy-review-step blocked by the four writing-brief leaves, because it reads their briefs.
- local-area-facts blocked by copy-review-step, because it adds review inputs.
- copy-gates-cleanup blocked by copy-review-step as well as gate-run-receipts.
- selected-page-rewrite has no dependency. Area-fact allocation survival is proven in local-area-facts to avoid a cycle.

Return disagreements only, each with leaf, file, the line you dispute, evidence (file:line or Taken text) and the fix. No agreement lines, and no edits to the drafts.
