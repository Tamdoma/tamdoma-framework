# Install-sharing rebuttal, slot B, 2026-10-10

Disagreements only. Read sharing-merged.md and cited sources. All probe writes were confined to a new scratch directory, deleted with absence verified. No real cache or checkout permissions changed.

## R1: Chmod, including the combination, does not enforce the selected ownership boundary

“The cache cannot be poisoned through old links” is false for the proposed combination. The owner can chmod a linked file writable and edit it between setup scans. Re-closing permissions on the next setup does not undo the changed bytes. Writable cache directories also let that owner replace a cache entry, which future copyfile installs can consume. This is the same unresolved outside-writer inflow, with a useful accidental-write guard added.

**Correction:** Treat chmod as protection against direct writes while permissions remain closed, not enforced immutability. Copyfile plus chmod is not a complete replacement for cache ownership. To promise outside-checkout independence, use a verified cache owned by the worktree or an actually immutable shared source whose publication and writers are controlled. Do not claim periodic chmod supplies that control.

**Evidence:** T3, `sharing-C.md:21,46` describes owner-controlled chmod after setup and acknowledges reopening; `sharing-merged.md` Combination asserts the stronger guarantee. New scratch-only probe, 2026-10-10: create cache file and peer hardlink, chmod 0444, append fails with PermissionError, chmod owner-write through peer, append changes cache, chmod 0444 again leaves changed bytes. Scratch deleted. No global inputs were used. Ownership recommendation is T4 judgment.

## R2: The combination contradicts its promised local-write behavior

C's W8 says copyfile copies inherit mode 0444. Combining those copies with a chmod-closed cache therefore does not give the promised ordinary writable package files. Writable directories permit newly generated files, but not an in-place rewrite of a shipped 0444 file. Trusted scripts which rewrite shipped files may also run before the proposed *after-install* chmod pass, so that pass cannot prevent their first write into a newly extracted writable shared inode. W7/W8 success is not proof that all trusted lifecycle behavior remains valid.

**Correction:** Specify the legitimate write contract and prove it with scripts enabled. Independent installed files should permit legitimate local writes without changing the cache. Do not turn a legitimate package-local postinstall mutation into a mandated error simply because the chosen backend made it shared. Avoid the shared inode instead. If selecting the combination, resolve inherited permissions and cache-publication timing before claiming it works.

**Evidence:** T3, `sharing-C.md:3,21,32-33` records scripts-disabled installs and inherited read-only modes; `:48` declares shipped-file mutation failure correct. `sharing-A.md:8` and the merged F4a option promise local package writes. `/home/ivan/Work/infra/akrogon/src/config.ts:259-260`, cited by C, runs setup before the check, not an immutable publication transaction. Checked 2026-10-10. The first-write timing consequence is T4 inference from the proposed ordering.

## R3: Chmod does not migrate installs to independent bytes, and it changes unrelated projects

The “existing installs” alternatives have different outcomes. Chmod preserves every hardlink. Recreating an install under copyfile detaches its writable bytes. The former cannot satisfy the latter's guarantee just by covering all links in place. C's proposed global scan also changes files in unrelated personal repositories and other registered projects. That is a host-wide behavior change, not a worktree-local migration step.

**Correction:** If choosing independent writable installs, recreate the affected existing installs during coordinated migration. Do not substitute chmod as proof of conversion. If a host-wide permission policy is considered, present its unrelated-project effects as an explicit scope decision. “Same stock, same protection” does not make those effects disappear or establish that those projects accept the write restrictions.

**Evidence:** T3, `sharing-C.md:8,21,49` identifies shared links in seven personal repositories and the global effect. `sharing-B.md:33` proves hardlink consumers share one inode whereas copyfile consumers have separate inodes. Checked 2026-10-10. Scope and migration recommendation is T4 judgment.

## R4: Per-leaf cache is not necessarily a copy of the entire 5.3 GB user cache

The rejection “cold downloads and 5 GB per leaf” treats a multi-project, multi-version cache as the required closure of one leaf. It is not a measured per-leaf cost. A verified worktree-owned cache can retain its warm state for that worktree's lifetime. Only its required packages need provisioning. Reusable verified archives or supported CoW copies from a trusted source could further reduce provisioning cost, but those mechanisms need proof, not an assumed saving. Copying the mutable global extracted cache without verification still leaves R1's inflow open.

**Correction:** Compare the actual dependency closure, initial verified provisioning cost, warm reuse and cleanup. Keep D2's cache-ownership option open until that comparison is measured. Do not reject it using the size of every user's cached package/version. These notes do not claim its initial downloads are free.

**Evidence:** T3, `sharing-C.md:6` reports 5.3 GB across 6069 cache entries, while `:29` assigns 5 GB to every leaf. `sharing-B.md:32` copied only the CSP closure's 209 entries, 210,791,453 logical bytes. That probe measures a closure size and warm install, not trusted provisioning. Checked 2026-10-10. Ownership/provisioning options are T4 proposals.

## R5: The timing and disk claims exceed the measurements

My +55.6 ms result was on /tmp using a private cache on the same filesystem as the installs. It is not a btrfs measurement. The scratch hardlink proof genuinely shared inodes because cache and installs were both in that scratch filesystem. C's /tmp install with a *home-filesystem* cache crossing devices is a different experiment. Do not merge these as a single btrfs cost range.

A's small disk delta is useful evidence of likely CoW sharing for that fixture, but does not establish universally “near zero disk.” CoW storage grows as copies are written. It also does not measure the full framework install or every fixture. A and B used different runtime/package counts.

**Correction:** Keep A's 67-79 versus 111-116 ms and +17 MiB result labeled as A's btrfs fixture probe. Keep B's 19-21 versus 74-77 ms labeled as the separate private-cache /tmp probe. Record shared extents as an optimization, independent inodes as the functional guarantee, and written-byte growth as a storage flow.

**Evidence:** T3 reported measurements, `sharing-A.md:5-9`, `sharing-B.md:18,32-33,53`, `sharing-C.md:3,9,33`. Date 2026-10-10. CoW lifetime cost is T4 inference, not measured here.

## R6: Pinning the declared cache is different from passing both environment values through

“Akrogon must pass XDG_CACHE_HOME and BUN_INSTALL_CACHE_DIR through” is not the only valid policy. If selecting worktree ownership, the runner should set the chosen cache path deliberately rather than inherit a user's global cache. Even for a shared-cache design, explicit cache selection is clearer than relying on the effective precedence of inherited variables. The cache used by installs, any permission pass and child installers must be the same declared source.

**Correction:** Make cache identity explicit and enforce that identity at every installing entry point. Decide whether it is owned or shared first. Environment pass-through is an implementation option, not a requirement imposed by discovery of an orphan cache. Keep that decision with outside-inputs.

**Evidence:** T3, `sharing-C.md:10,47` reports the two effective cache locations. `sharing-B.md:32` successfully selected its own cache through `--cache-dir` and BUN_INSTALL_CACHE_DIR. The cited Bun global-cache documentation supports explicit cache configuration. Checked 2026-10-10. Policy correction is T4 judgment.

## R7: “No check can see a corrupted byte” is too absolute

Identical corrupted package copies defeat comparison *between those copies*. They do not make all behavioral checks incapable of detecting corruption. A changed function can produce a failing expected result. Conversely, passing behavioral checks does not prove all installed bytes are clean. The existing install fast path and ancestor guard provide no complete installed-byte audit, which is the narrower supported conclusion.

**Correction:** Say there is no demonstrated complete integrity sensor for the extracted shared stock. Do not claim every possible corruption is invisible to every check, or that independent copies alone make all corruption detectable. Independence limits propagation, it is not a coverage guarantee.

**Evidence:** T3, `sharing-C.md:13,32` W3 shows reinstall reporting no changes, not an exhaustive behavioral check. `sharing-B.md:37` explicitly distinguishes behavioral detection from complete byte integrity. The cited [Bun global-cache documentation](https://bun.com/docs/pm/global-cache) describes the package-name/version existing-install fast path. Checked 2026-10-10. Detection-limit correction is T4 inference.
