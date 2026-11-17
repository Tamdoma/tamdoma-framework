# Re-recorded source files can change pinned hashes

Date: 2026-10-07
Case: internal-gate-function re-check at `cdaeaf0fc`.

Evidence: the new live fidelity recording added a filename comment to `project/src/utils/inner-content-styles.ts`. Its SHA-256 changed from the value still pinned in `.claude/hooks/checksums.json`, although the replay suite passed. Replay does not execute this helper, and no rejecting runtime consumer was identified, so this was recorded as Nit N5.

Learning: a live recording can replace source files discovered by the hook checksum generator, even when the only behavioral work was in a gate prompt. Compare the re-recorded tracked files against their existing checksum entries and update affected entries surgically when required by the active integrity contract.

Applied 2026-11-17 by 70cb76dfcc: removed the hooks checksums manifest and its generator
