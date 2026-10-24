# Split: slot B

## 1. Pick, reason and cost

**D1 — Four standalone issues, one leaf each.** Each report describes a separately reproducible failure with its own complete fix. None requires another fix to be implemented or verified. This keeps completion ownership clear and lets each fix land independently. Cost: four small lifecycle runs instead of three, without an epic index or cross-leaf delivery contract.

| Leaf | Outcome | Sole completion owner and leaf `sources` identity |
| --- | --- | --- |
| L1 `satellite-review-pinned-modules` | #360: reviewer receives each site's pinned module table, instructions use that table, verifier rejects unavailable proposals | Standalone issue owning `Tamdoma/tamdoma-framework#360` |
| L2 `satellite-upgrade-seed-release` | #365: selected upgrade seed targets can release duplicate pairs and profiles while untouched/review/fixture holders remain protected | Standalone issue owning `Tamdoma/tamdoma-framework#365` |
| L3 `satellite-pinned-favicons` | #370: one minimum-version predicate governs favicon planning and photo-gate checks for supported pinned renderers | Standalone issue owning `Tamdoma/tamdoma-framework#370` |
| L4 `satellite-upgrade-recovery` | #374: explicit upgrades recover third-version assignments, and assignment/favicon preflight halts record failed network-build receipts | Standalone issue owning `Tamdoma/tamdoma-framework#374` |

These are proposed slugs, subject to the door's existing-name check. Each leaf has `blocked-by: []`. L4 owns logging around `planFavicons`; L3 owns favicon eligibility inside that function. They exchange no new interface or produced artifact.

## 2. Rejected shapes

- **O1 — Three issues combining #365 and #374:** both touch `ensureNetworkAssignments`, but one changes duplicate protection and the other changes version acceptance plus failure receipts in `renderSites`. Neither supplies a prerequisite to the other. Combining them saves one lifecycle run but couples independently deliverable repairs without removing an implementation mechanism.
- **O2 — One epic:** a broad pinned-renderer theme is not a shared deliverable requiring grouped completion. An epic adds indexing and, if made completion owner for every report, spreads every source identity across unrelated leaves.
- **O3 — More leaves or dependency chains:** splitting reviewer preparation from verifier validation risks closing #360 before the full proposal path works. Splitting #374 logging from recovery similarly divides its reported outcome. Shared files alone do not justify ordering.

## 3. Evidence

All inspected evidence is dated **2026-10-23**.

- **F1 — Better-than-training, inspected code:** `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts::ensureNetworkAssignments` separates version planning, target validation, duplicate protection and writes. #374 changes target version acceptance; #365 changes release eligibility. Existing target validation and spread functions serve either fix independently.
- **F2 — Better-than-training, inspected code:** `.claude/skills/dev-render-satellite/scripts/render-sites.ts::renderSites` calls `planFavicons` and `ensureNetworkAssignments` before rendering and final phase logging. A typed preflight halt can be logged independently of favicon eligibility changes.
- **F3 — Better-than-training, inspected code:** `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts::applyReviewRepair` resolves the pinned renderer, validates repair slots, writes a reviewed assignment and calls `renderSites` without upgrade intent. #360 can be verified using distinct valid assignments without needing #365's legacy duplicate recovery.
- **F4 — Binding supplied scope:** `issues/chart/satellite-version-pins/forks/upgrade-recovery.md`, section `Taken`, assigns preflight receipts to #374 and leaves non-target grouping unchanged. The split brief supplies the settled #360 and #370 mechanisms. No reconsideration of those picks is needed here.
- **F5 — Process evidence:** `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, sections `Handoff tree` and `Leaf files`, permits independent outcomes despite file overlap and requires one completion owner per report, with its identity on every owned leaf. Process text has no runtime function.

## 4. Pitfalls and removal

- **R1 — Integration fixtures accidentally require another report's fix:** use distinct assignments for L1, valid version alignment for L2, collision-free assignments for L3, and non-conflicting holders for L4. Each done-criterion proves its own failure and observable recovery. A combined legacy-network probe can supplement these without creating a dependency.
- **R2 — Shared-file edits conflict:** keep ownership at the named behavior and reconcile diffs during normal integration. Do not encode merge convenience as `blocked-by`. L3 must retain L4's original-halt propagation contract.
- **R3 — Completion closes a partially fixed report:** keep all #360 proposal-path changes in L1 and both #374 recovery/accounting changes in L4. Every leaf's design names exclusions and their owners. Check source ownership and proposed slug availability before writing handoffs.
- **R4 — Reopening the settled non-target dispute:** L4 explicitly preserves that branch under the locked pick. My earlier dissent remains recorded, but is not extra implementation scope.

## 5. Additional question

None needed to choose the shape. All four outcomes are bounded and independently checkable. No actual `blocked-by` dependency exists.
