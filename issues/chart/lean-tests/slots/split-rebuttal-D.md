# Slot D: split disagreements

**R1 · M1 is a prerequisite, not just a pitfall.** If accepted, put operator release approval before the **first merge that deletes a shipped file**, including a spine trim if it lands before the class cut. P2 notes the risk but the split has no such hold. `gh run list --workflow release-branch.yml` showed run `47291565964` succeeded for this main commit. A later approval cannot stop publication.

**R2 · X3 preserves the PNGs, but the spine criteria still forbid identical copies.** If D3 is accepted, exempt required replay paths from “no byte-identical copies.” Four manifests have 470 PNG **entries**; the replay resolves each by path and verifies its bytes. In a read-only mount, hiding only nav-wrap’s `404-1440.png` changed its snapshot case from pass to fail. Identical bytes elsewhere do not satisfy a missing path. Delete only copies whose removal the protected replay survives.

**R3 · X2 holds capture drivers, but the collapse can still reject them.** If D4 is accepted, the `cheap` criterion must pass with the retained capture commands present and fail on an unrelated planted `run-*-proof.ts`. Stage 7’s `meta.json` names `run-excluded-worker-proof.ts` as its capture command. An unconditional filename ban either fails every leaf or forces deletion of the driver X2 retained.

**R4 · T1 is missing from the split’s acceptance evidence.** If accepted, assign the post-cut merge-rate comparison to the epic close, not the collapse leaf’s single timing run. Use the same population and comparable windows as `lean-scoreboard/baseline/fix-loop.md`: first-run red, final red, and red rescued by retry. With no comparable post-cut window yet, report the outcome as unmeasured. Fewer rescues alone can mean more failures stayed red.
