# Leaf re-check, slot B

- F1: resolved. Criterion 1 distinguishes state-exclusive inputs from shared inputs and refreshes every affected state.
- F2: resolved. Criterion 3 requires measured totals below both 4.01 min and the leaf's base, with a stop condition. The new verify-lane-balance dependency supplies that baseline.
- F3: resolved. Chromium revision is a key entry for every state, and criterion 5 requires a real capture to clear revision drift.
- F4: resolved. Moving the existing fixture-network script into cheap reuses the actual replay and repaired-state execution rather than introducing another input projection.

## New defect

F5. Partial capture still leaves its per-site routing mechanism and ownership unresolved. The design requires one network render to replay matching sites while running live collection for changed sites, but also acknowledges that `render-sites.ts` maps `audit_evidence_dir` to recording paths for every site. Giving a changed site no recording must refuse on the existing replay path, not select live collection. The plan is left to invent that distinction, and the owned surfaces omit the `render-sites.ts` evidence-routing consumer. Choose the capture-only routing approach and name the surface that implements it before handoff, preserving missing-recording refusal in merge replay.

Evidence tier: revised draft and handed-off dependency contract. Sources: draft `design.md`, Owned surfaces and Unit of partial capture; `issues/open/merge-verify-time/chain-recorded-audit/design.md`, Standing design and Consumers of the changed state. Date: 2026-10-28.
