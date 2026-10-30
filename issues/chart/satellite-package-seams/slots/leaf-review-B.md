# Leaf review, Slot B

Evidence date: 2026-10-29. Reviewed all three drafts, their readiness/state files, the parent index, Taken and Correction. The Correction's changed mechanisms have homes in the drafts. No pick reopened.

## menu-photo-release

### B-L1. Done-criterion names test files

**Line:** `menu-photo-release/brief.md:16`, criterion 4.

**Finding:** The criterion specifies four test files and their invocation order. The required brief audit explicitly refuses a done-criterion naming test files, even when the command is useful reproduction evidence. Move that exact invocation into the design's proof instructions and retain the observable behavior in the criterion.

**Evidence:** `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, “Preflight and validation”, implementer audit paragraph. Live defect: `dev-render-satellite/test/renderer-pair-release.test.ts`, historical-byte check and `runBundle`, spawn without explicit cwd. Intake #494 records the failing combined invocation.

**Exact replacement criterion:** “4. Renderer release verification correctly recognizes unchanged historical frozen artifacts and starts frozen bundles after a preceding renderer run has deleted the inherited working directory. The before-fix reproduction falsely reports unchanged historical artifacts as changed; the repaired run accepts them.”

**Exact addition to the design's proof paragraph:** “Reproduce criterion 4 with `bun test ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts ./.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` in that order and one invocation, recording the before-fix byte-identity failure and repaired result.”

### B-L2. Source/frozen comparison claim is false

**Line:** `menu-photo-release/design.md:14`, “no test compares source to the latest frozen bundle”.

**Finding:** Such a check exists. Independence from the other leaves must rest on their runtime boundaries, not the absence of a guard that actually runs.

**Evidence:** `dev-render-satellite/test/record-expectations.ts::verifySourceDrift` renders current source and compares its dist-tree, token and manifest hashes with the selected frozen expectations. `main` registers “current source reproduces frozen ${RENDERER_VERSION}”. `package.json` exposes it as `test:renderer-expectations`. Separately, `render-bundle-entry.ts::main` enters `site-dist.ts`; the other proposed leaves change host gates and the save/audit path rather than emitted renderer output.

**Exact replacement paragraph:** “Excluded binding decisions: Q3 and #489 (package-era-gates), Q4 (rendered-reachability). No ordering dependency is required because those leaves change host-side gates and save/audit evaluation, not `renderSiteDist` output. `test:renderer-expectations` does compare current source output with the latest frozen expectations through `verifySourceDrift`; preserve that check. This leaf owns the output changes and their matching 1.13.1 freeze.”

## package-era-gates

no findings

## rendered-reachability

### B-L3. Before-fix proof wording contradicts the regression requirement

**Line:** `rendered-reachability/design.md:13`, “criterion 1 is the bug's reproduction, passing on the base first”.

**Finding:** Criterion 1 requires rejection of the unreachable contact. The base incorrectly accepts it, so the regression proof must fail before the fix. Calling the proof passing conflates the faulty CLI success with a successful regression check.

**Evidence:** `rendered-reachability/brief.md`, criterion 1, explicitly says the unreachable case passes on base. Live `dev-render-satellite/scripts/site-package-render.ts::checkPackagePagesRender` currently checks carriers and client-link payload without general reachability. `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` requires a bug fix's test to fail before and pass after.

**Exact replacement clause:** “criterion 1 reproduces the base's erroneous acceptance of an unreachable contact: the regression proof fails before the fix and passes after it, including the valid footer-link case.”
