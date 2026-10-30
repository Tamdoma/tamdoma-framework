# Leaf review, slot C: satellite-package-seams

Reviewed as the implementer against live source on 2026-10-29. Findings per leaf; draft lines are the draft files' own line numbers.

## menu-photo-release

### F1. Brief criterion 4 (brief.md line 15) names test files, which the audit refuses

The criterion names four test files and their order as the criterion itself. `shapes.md` Leaf files and Preflight both bar a done-criterion naming a test file, assertion or test count, and the audit refuses it. The #494 invocation belongs in the design as the bug's reproduction proof, not in the criterion. As written the criterion also claims the passing of three other suites wholesale, which is health outside this leaf's two spawns.

Evidence: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` sections Leaf files and Preflight and validation, read 2026-10-29.

Exact replacement for criterion 4:

"4. When the renderer release check runs in the same `bun test` invocation after test files that change into and delete the process working directory, it still reports every earlier frozen renderer directory as matching its committed bytes; on the base, that same invocation reports them all changed."

And in design.md line 16, replace "criterion 4 is the bug's own reproduction, red on the base first" with:

"criterion 4 is the bug's own reproduction, red on the base first: `bun test` over `site-package-render.test.ts`, `package-freeze.test.ts`, `renderer-pair-release.test.ts` and `render-pinned-runtime.test.ts` (in that order, one invocation, under `.claude/skills/dev-render-satellite/test/`)"

### F2. Design line 14 states no test compares source to the frozen bundle; one does, and it runs at merge

"`record-expectations.ts` `verifySourceDrift` renders the fixture sites through current source `renderSiteDist` and throws "source output drifted from frozen <version> (bump RENDERER_VERSION)" when the produced hashes differ from the frozen version's expectations. It runs as `test:renderer-expectations`, which `framework:verify:rest-d` includes, so merge verify runs it even though `cheap` does not. The ordering conclusion (neither source-only leaf orders against the freeze) survives only because neither leaf changes rendered output, which no design states as the condition. Without that condition recorded, an output-affecting tweak in either leaf merges into a red drift check with no owner.

Evidence: `.claude/skills/dev-render-satellite/test/record-expectations.ts` `verifySourceDrift` and its registration as "current source reproduces frozen <RENDERER_VERSION>"; `package.json` scripts `test:renderer-expectations` and `framework:verify:rest-d`; `site-dist.ts` imports neither `favicon-assign.ts` nor `photo-gate.ts`, read 2026-10-29.

Exact replacement for the second sentence of design line 14:

"Neither source-only leaf changes rendered dist output (package-era-gates changes no input to `renderSiteDist`; rendered-reachability changes only save-check violations), so neither invalidates the frozen 1.13.1 expectations that `test:renderer-expectations` compares current source against (`record-expectations.ts` `verifySourceDrift`, in `framework:verify:rest-d`); any change that would alter rendered output belongs to this leaf and its freeze."

## package-era-gates

### F3. Design line 21 claims `hasHomepageDesign` has no other live caller; it has one

`homepageDesignFamilies` in the same library calls `hasHomepageDesign`. The load-bearing fact for this leaf is narrower: `homepageDesignFamilies` itself has no caller anywhere under `.claude/` outside its own file, so the pre-pass is the only live path. As written, an implementer who greps finds a caller the design says does not exist and has to re-derive whether it matters.

Evidence: `.claude/skills/_shared/libraries/homepage-design.ts` `hasHomepageDesign` and `homepageDesignFamilies` (its caller); grep for `homepageDesignFamilies` over `.claude/` returns only that file, 2026-10-29.

Exact replacement for the last clause of design line 21:

"`hasHomepageDesign`'s only other caller, `homepageDesignFamilies` in the same library, has no caller in live source, so the `renderSites` pre-pass is its only live consumer (C)"

## rendered-reachability

### F4. Design line 11's no-ordering claim omits the condition that makes it true

"The evaluator runs from source in the save check and audit, never from a frozen bundle, so this leaf does not order against the 1.13.1 freeze." Where the evaluator runs is not what orders leaves against a freeze. `test:renderer-expectations` (`verifySourceDrift`, in `framework:verify:rest-d` at merge) fails whenever current source rendered output drifts from the frozen version's expectations. This leaf edits `site-package-render.ts`, which is in the `renderSiteDist` output path, so the no-ordering claim holds only while its edit changes no rendered page, tokens or manifest bytes. The design should record that boundary so the plan cannot, for example, route the rule through page emission and silently break the frozen expectations after menu-photo-release has merged.

Evidence: `.claude/skills/dev-render-satellite/test/record-expectations.ts` `verifySourceDrift` (renders through `site-dist.ts` `renderSiteDist`, compares `dist_tree_hash`, tokens and manifest hashes to the frozen expectations); `package.json` `framework:verify:rest-d` includes `test:renderer-expectations`, read 2026-10-29.

Exact replacement for design line 11's second sentence:

"The evaluator runs from source in the save check and audit, never from a frozen bundle, and this leaf changes no rendered page, tokens or manifest output, so current source still reproduces the frozen expectations under `test:renderer-expectations` (`verifySourceDrift`) whether it merges before or after menu-photo-release; any rendered-output change is excluded to that leaf."
