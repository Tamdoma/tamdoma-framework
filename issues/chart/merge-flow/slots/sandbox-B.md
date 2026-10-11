# Sandbox blind notes: slot B

## Q1. Sweep reset callers, refuse unsandboxed test hooks, or both?

### Pick, reason and cost

**D1 Both, with a narrower sweep and a shared refusal boundary.** Repair callers that discard the prior sandbox. Preserve `resetTestSpecRoot` as an explicit removal operation, rather than changing it into an implicit stack pop. Restore the saved override in cleanup, including workspace-cache reset. In explicitly marked test execution, shared spec-root resolution must refuse an absent or empty override before returning the production `.spec` path. That protects in-process users and hook subprocesses, rather than only `index.ts`. Propagate the existing `TAMDOMA_TEST_MODE=true` through the preload and test subprocesses. Deliberate production-root tests run against an owned disposable project outside that marked sandbox execution.

Cost: audit the actual calls and direct env deletion/restoration paths, repair unsafe cleanup, add the shared refusal and verify subprocess marker propagation. Do not mechanically change every matching line or invent a nesting stack. Local d78282a71 is already part of the base and must be retained.

### Rejected options

- **O1 Sweep only:** fixes known callers but permits the next missing override to resolve to the caller checkout.
- **O2 Hook refusal only:** `index.ts` is not the only reader/writer of spec state. In-process fixture helpers resolve paths directly. It also leaves known callers broken until expensive aggregate checks discover them.
- **O3 Replace every reset with restore:** reset has an explicit, tested removal meaning. Some callers already save and restore correctly. A global semantic change could restore the wrong nested root or break deliberate production-resolution checks.

### Evidence, tier, source and date

Primary repository code, inspected 2026-10-11:

- `.claude/hooks/infrastructure/paths.ts:314–322`: setter updates the override and workspace cache. Reset deletes the override. `.claude/skills/_shared/libraries/repo-paths/index.ts:108–114`: missing/empty override resolves to production `.spec`.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts:6–10`: installs a temporary spec root but does not mark test mode. `harness/run-hook.ts:104–113` already supplies `TAMDOMA_TEST_MODE=true` to its children.
- `validation-profile.test.ts:141–175,193–200`: the later subprocess uses the parent's environment with the real source project dir. d78282a71 restores the prior root before that subprocess. `index.ts:237–239` initializes spec state before reading stdin.
- `session-lease-held.test.ts:41–45` and `deliverable-verification.test.ts:365–370` already restore saved roots. `frontmatter-fence-closure.test.ts:135–140` and `context-paging-walk.test.ts:341–344` unconditionally clear them. `slot-render-fit.test.ts:105–107` restores env, then clears the restored root again.
- `spec-sandbox-paths.test.ts:93–103` deliberately tests deletion/production resolution, then restores its sandbox. Current search finds reset calls in seven test files, including the patched validation-profile file. The merged plan's “nine other callers” is not a verified count.
- `harness/temp-project-root.ts` already saves and restores both project and spec variables. Reuse it when the test needs a whole temporary project, rather than duplicating its ownership mechanism.

### Pitfalls and what removes them

- **R1 Refusal still becomes success:** report a nonzero execution error before spec initialization, not an allow/block policy result that a test could mistake for its expected validation outcome. Prove missing-root failure leaves the checkout sentinel absent and existing bytes unchanged.
- **R2 Missing marker bypasses refusal:** preload and subprocess helpers must establish the marker independently of the override. Deleting the override must not delete the marker. Ordinary production hooks retain production resolution.
- **R3 An explicit override can still name the checkout:** this refusal removes fallback after root loss, not every unsafe path. Retain owned-root fixtures and the independent sensor. Prove nested temporary overrides restore the previous root on success and throw.

### Unasked question

**Q3 Is the invariant limited to spec state or all fixture writes?** An explicit spec sandbox does not isolate `.claude` writes. check-scratch's `harness/scratch-repo.ts:20` symlinks the real `.claude`; writing a generated worker through that link still edits the source tree. Mutable skill fixtures need copied owned paths, not that symlink.

## Q2. Broader sensor inside check-scratch, or a following leaf?

### Pick, reason and cost

**D2 A separate leaf after check-scratch, extending the same wrapper.** Leave the merge-ready leaf's contract intact. The following leaf depends on its landed sensor, reuses its ignored-path traversal and adds tracked preservation. Start with the existing selftest boundary. Enabling new-ignored detection around full verification requires resolving its legitimate output writers first, because that scope was explicitly excluded by check-scratch.

Cost: one ordered leaf and one wrapper implementation, plus verification of tracked content/mode/index preservation, newly untracked paths and existing ignored-path traversal. This is not a second competing sensor or a new service. Changed checkout state must be named and fail even when the child succeeds. Preserve the child's failure information too.

### Rejected options

- **O4 Add to check-scratch now:** expands reviewed, merge-ready acceptance and can reopen its long repair cycle. Shared file ownership is an integration dependency, not a reason to widen that leaf.
- **O5 Compare status strings and call it “any write”:** unchanged ` M file` status can hide different bytes. A write restored before exit is invisible. A new nonignored file is not an ignored-entry change. Define this sensor as persistent checkout change detection, not prevention of every write.
- **O6 Enable across framework:verify immediately:** check-scratch explicitly allows other lanes to write consumer outputs. New enforcement would create another baseline failure before those writers have owners and fixes.

### Evidence, tier, source and date

Primary repository code and binding plan, inspected 2026-10-11:

- `issues/open/worktree-isolation/check-scratch/plan.md`, D1/D2/D8: ignored-entry detection is opt-in, scoped to selftest, with writers moved before enforcement. Full verification remains outside that sensor scope.
- Live check-scratch worktree `.claude/hooks/scripts/run-with-root-state-guard.ts:54–86,122–128`: snapshots ignored path names, walks children, compares additions. It does not compare tracked state or existing ignored-file bytes. `:48–51` excludes node_modules and pi command logs.
- That worktree's `package.json:8,167`: selftest enables the sensor. Full verification wraps the stages without enabling it.
- Git's installed `status -h` documents porcelain and NUL-terminated output. Status is a change classification, so use structured paths and a content/index baseline rather than treating identical classifications as identical files.
- d78282a71 deletes `.claude/skills/test-bsf-scripts-batch/SKILL.md` as well as repairing validation-profile. The former tracked fixture incident is fixed by removing the accidental tracked fixture, not by repeatedly restoring it.

### Pitfalls and what removes them

- **R4 Existing dirt creates false blame:** preserve the initial worktree bytes/modes and staged state. Fail on additional changes, including changes to already-dirty files. Never restore caller data as cleanup.
- **R5 Failed Git inspection becomes green:** check-scratch currently returns an empty snapshot on Git failure (`:56–59`). The following contract must distinguish explicitly supported non-Git fixtures from failure to inspect the actual checkout. An inspection error there is an error, not an empty result.
- **R6 Exceptions swallow writes:** retain only the existing named exclusions unless the operator settles new output ownership. Do not broadly exempt `.spec`, `.claude` or `.temp`. Measure traversal overhead once against the existing wrapper, rather than adding a second full traversal.

### Unasked question

**Q4 Which command boundary must preserve the checkout?** Recommend selftest first, then full verification only after its output inventory is settled. “Any tracked or new ignored change” also needs an explicit choice about newly untracked nonignored paths. Recommend including them because otherwise a generated source fixture can evade the sensor.

No peer notes or sandbox Findings were read. Only this return file was written. Evidence is read-only code inspection, not a new execution proof.
