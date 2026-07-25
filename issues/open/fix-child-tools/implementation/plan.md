# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Restore usable repository-reading capabilities to read-only `tamdoma-subagents` children.
- **Execution outcome sought:** Implement the approved planning decision in the authoritative extension source and release it through the managed installer.
- **Why this implementation matters now:** Current read children start successfully but cannot perform their delegated work.
- **Constraints and exclusions:** Preserve least privilege, recursive-tool exclusions, lifecycle behavior, and the managed installation contract; do not edit the installed target directly.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Begin only after planning synthesis is approved and implementation consultation reaches `I-ready`.

## Implementation Scope

Pending planning approval. Expected surfaces are capability selection, child session activation, policy tests, real-host proof, lifecycle proof, and managed installation.

## Non-Goals

- No scheduler, UI, transcript, cancellation, or result-claim redesign.
- No broad permission framework or filesystem sandbox.
- No changes to the Tamdoma Framework Claude Agent lane.

## Deliverables

- Production capability fix.
- Regression tests and real-host proof.
- Verified managed installation.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- Accidentally broadening read children to write-capable tools.
- Fixing unit selection while leaving production spawn behavior untested.
- Editing the managed target instead of its authoritative source.

## Ordered Execution Structure

1. Resolve source ownership and inherit the approved capability contract.
2. Add failing regression coverage for mismatched parent/child namespaces.
3. Apply the smallest selector/session change.
4. Verify read/write separation and recursive exclusions.
5. Run unit, type, host, lifecycle, install, and smoke-test gates.

## Review Addendum

No implementation review findings yet.

## Regression Checklist

- [ ] Read child can inspect files.
- [ ] Read child cannot mutate files.
- [ ] Write child behavior remains approved and bounded.
- [ ] Parent-question flow remains functional.
- [ ] Recursive subagent inheritance remains blocked.
- [ ] Lifecycle and transcripts remain functional.

## Rollout Notes

Use the extension's managed installer and verify manifest hashes. Reload Pi before the final smoke test.

## Done Means

The approved fix is installed and the original smoke test passes without weakening child isolation.

## Grounding Anchors

- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md` - managed release and verification contract.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts` - expected primary implementation surface.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts` - production activation surface.

## Doc/Code Tensions

- Inherited from planning: the promised read-only built-in capability does not survive production exact-name intersection in the reproduced host environment.

## Addendum Log

- Initial implementation scaffold created; execution details await planning approval.
