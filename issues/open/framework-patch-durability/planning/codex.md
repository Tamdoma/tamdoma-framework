# Position

Both core defects should be fixed together, but the planning brief assigns one contract to the wrong owner. The narrow `/.spec/learnings/patches/*.patch` lane is missing from `buildRootControlPatterns`, while `learnings` is protected and unmatched paths in that family are blocked; at the same time, `admin-pre-update-check` examines only `git status .claude/` and therefore cannot see committed divergence. (`.claude/hooks/validation/validate-spec-path.ts`; `.claude/skills/admin-pre-update-check/SKILL.md`)

The committed-risk comparison must run after the update remote has been fetched and against immutable local/upstream SHAs. Today `admin-factory-update` captures only `pre_merge_sha`; `admin-fetchmerge` owns remote repair, fetches `tamdomasource`, captures `upstream_sha`, and then performs the merge. The brief's finding that factory-update already fetches and owns `upstream_sha` does not match the live process. (`.claude/skills/admin-factory-update/SKILL.md`, `## Process`; `.claude/skills/admin-fetchmerge/SKILL.md`, `### 2. Fetch and Merge`)

Therefore, keep `admin-pre-update-check` as the named policy owner and give it a deterministic analyzer, but invoke that analyzer inside `admin-fetchmerge` immediately after fetch/immutable-SHA capture and before the merge begins. `admin-factory-update` should treat that preflight result as blocking: it may continue only on a determined result and may cross an at-risk result only after one explicit aggregate operator confirmation. This preserves one remote/fetch owner, keeps the merge strategy unchanged, protects direct `admin-fetchmerge` use as well as the factory path, and avoids a fetch/check/refetch time-of-check-to-time-of-use gap. (`.claude/skills/admin-fetchmerge/SKILL.md`, `### 1. Check/Repair Remotes` and `### 2. Fetch and Merge`; `.claude/skills/admin-factory-update/SKILL.md`, `### 3. Fetch and merge`)

One imported tension should be corrected during synthesis: the claim that the skill's `.spec/` gitignore statements are false is itself incorrect. The repository ignores `.spec/`, architecture calls it root-owned mutable state, and fetchmerge additionally preserves `.spec/**` if such paths participate in a merge. Gitignored state and consumer-preferred merge handling are compatible contracts. The defect is that sanctioned Write/Edit and classified Bash writes cannot currently reach the documented patches subdirectory. (`.gitignore`; `.claude/docs/architecture.md`, `## Ownership Model`; `.claude/skills/admin-fetchmerge/SKILL.md`, `**Why this ownership rule:**`; `.claude/hooks/validation/validate-spec-path.ts`, `protectedCoreViolation`)

# Recommended Direction

1. Add exactly one root-scoped `learnings` pattern to `buildRootControlPatterns`: `learnings/patches/[a-z0-9-]+\.patch`, with the catalog display `.spec/learnings/patches/[name].patch`. Do not widen unmatched `learnings` handling and do not add a workspace-scoped equivalent. (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootControlPatterns` and `FRAMEWORK_OWNED_FAMILIES`)

2. Add a deterministic analyzer under `admin-pre-update-check/scripts/` with one job: classify local `.claude/` divergence between an explicit local commit SHA and an explicit upstream commit SHA. It should:
   - resolve both refs and their merge base;
   - collect committed local and upstream path sets with NUL-delimited `git diff --name-only -z --no-renames`, so both sides of a rename remain visible;
   - union staged, unstaged, and untracked `.claude/` paths into the local set;
   - return sorted `at_risk_paths` (local/upstream intersection), `local_only_paths`, the resolved SHAs/base, and `confirmation_required`;
   - raise structured Git diagnostics containing argv, status, stdout, and stderr instead of guessing when refs or a merge base cannot be resolved.

   The bounded relevant surfaces contain a post-merge factory delta scanner, a schema-specific two-ref checker, and a protected-root resolver, but no reusable primitive that classifies committed plus working-tree `.claude/` divergence before a merge. A focused pre-update analyzer is therefore warranted; it should follow the typed Git-adapter and fixture style already used by the schema and protected-root scripts rather than importing schema-specific logic. (`.claude/docs/reference-index.md`, partial `## Skills` and `## Root Artifacts`; `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`; `.claude/skills/admin-schema-sync/scripts/run-version-check.ts`; `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`)

3. Use four exact verdicts:
   - `VERIFIED_CLEAR`: upstream was resolved and no committed or working-tree local `.claude/` divergence exists.
   - `LOCAL_DIVERGENCE`: local paths exist, but none overlap the fetched upstream change set. Report them as non-overlapping for this exact upstream SHA; never call the state safe in general.
   - `AT_RISK`: at least one local path also changed upstream. This sets `confirmation_required: true`.
   - `NOT_DETERMINED`: refs, merge base, or Git evidence could not be established. Factory-update and fetchmerge halt; this outcome cannot be acknowledged into success.

   This vocabulary makes `SAFE` unnecessary and satisfies the requirement that any committed divergence makes `SAFE` unreachable without incorrectly labeling every local-only change as an imminent overwrite.

4. Reuse the existing aggregate-confirmation shape instead of inventing a new gate system: show the complete sorted at-risk set and exact resolved SHAs, ask once, and halt if the operator declines. `admin-schema-sync` already uses a deterministic `confirmation_required` result followed by one aggregate confirmation before application. The merge owner must then merge the exact analyzed `upstream_sha`; if either SHA changes, rerun the analyzer rather than accepting stale confirmation. (`.claude/skills/admin-schema-sync/SKILL.md`, `### 2. Gate unbumped content changes`; `.claude/skills/admin-fetchmerge/SKILL.md`, `### 2. Fetch and Merge`)

5. Keep standalone `admin-pre-update-check` useful without making it guess. With an explicit upstream ref it resolves immutable SHAs and reports one of the four verdicts. Without an upstream ref it reports `NOT_DETERMINED`, still lists working-tree `.claude/` changes, and never emits `VERIFIED_CLEAR`. The factory/fetchmerge composition supplies the exact fetched SHA.

6. Use the already-authorized root user lane for the one-time bootstrap. Before the lane-authorizing framework update is installed, write the patch through sanctioned tools to `/.spec/user/framework-patch-bootstrap.patch`; after the update lands, move it to `/.spec/learnings/patches/<name>.patch`. The root user lane is cataloged, unmatched freeform material is explicitly steered there, and `.spec/` is ignored consumer state that framework updates preserve. (`.claude/hooks/validation/validate-spec-path.ts`, `buildRuntimePatterns`; `.claude/docs/validation.md`, `## Write-Lane Enforcement`; `.gitignore`; `.claude/skills/admin-fetchmerge/SKILL.md`, `**Why this ownership rule:**`)

7. Keep patch applicability validation out of this issue. This change guarantees writable archival plus explicit pre-merge risk disclosure; determining whether every archived patch still applies after arbitrary future updates is a separate patch-maintenance lifecycle with different acceptance criteria.

# Risks

- A path-intersection implementation that follows rename detection and keeps only the destination name can miss old-path overlap. Use `--no-renames` for the risk footprint, or equivalently include both old and new names, and fixture the rename/delete cases.
- A check run before fetch, or a merge performed against a moving branch ref after confirmation, can make correct evidence stale. The same immutable `upstream_sha` must drive both classification and merge.
- `LOCAL_DIVERGENCE` is not a permanent safety promise; it means only that the local set does not overlap the analyzed upstream SHA. The consolidated report must retain that qualifier.
- Requiring confirmation for every local-only committed path would exceed the operator-locked decision and train users to approve routine prompts. Gate only `AT_RISK`; report `LOCAL_DIVERGENCE` without using `SAFE`.
- Treating `NOT_DETERMINED` as a warning would recreate the original false assurance. It must block the gated update with the full structured failure context.
- Automatically applying or refreshing archived patches would expand this issue from preservation into patch lifecycle management. Do not add that behavior.

# Simpler Alternative

The smallest acceptable version keeps the analyzer and the four verdicts but uses the existing in-session aggregate confirmation pattern, not a persisted acknowledgement token or new state file. A digest/resume protocol adds machinery that is unnecessary if fetchmerge analyzes immutable SHAs and merges that same upstream SHA in one paused transaction. (`.claude/skills/admin-schema-sync/SKILL.md`, `### 2. Gate unbumped content changes`; `.claude/skills/admin-fetchmerge/SKILL.md`, `### 2. Fetch and Merge`)

Do not accept either tempting partial fix: adding only the patch allowlist leaves committed inline changes invisible, while changing only the check leaves the documented archive unreachable through sanctioned writes.

# Checklist

- [ ] Add the single root `learnings/patches/[name].patch` catalog pattern; keep all other malformed `learnings` paths blocked.
- [ ] Extend `test-write-lane-reachability.ts` with positive `.patch`, nested/invalid-extension/invalid-name negatives, root-vs-workspace scope, and lane-catalog assertions. This test is already wired through `hooks:selftest` into `framework:verify`. (`.claude/hooks/tests/test-write-lane-reachability.ts`; `package.json`, `hooks:selftest` and `framework:verify`)
- [ ] Add a documentation-drift assertion in that existing test surface: the pre-update skill's promised patch path must materialize to an allowed live path. Avoid a parallel fixture framework.
- [ ] Implement a pure risk classifier plus one Git adapter/CLI with strict typed output and structured failures.
- [ ] Fixture verified-clear, committed local-only, committed overlap, staged overlap, unstaged overlap, untracked overlap, rename/delete overlap, absent upstream ref, no merge base, and Git launch/fatal failures.
- [ ] Include a many-revisions-stale temporary consumer repository whose local patch overlaps a later upstream change, plus a near-current one-file case.
- [ ] Invoke the analyzer after fetch and before merge in `admin-fetchmerge`; merge the analyzed immutable upstream SHA.
- [ ] Make factory-update's pre-update contract blocking on `AT_RISK` confirmation and on every `NOT_DETERMINED` result; preserve its later delta-scan and reconciliation behavior.
- [ ] Report exact SHAs, sorted path classes, confirmation outcome, archive paths if supplied, or an explicit `no archive supplied` statement in the consolidated report.
- [ ] Update `admin-pre-update-check`, `admin-factory-update`, `admin-fetchmerge`, `reference-index.md`, and the relevant architecture/validation wording without removing the accurate `.spec/` gitignore contract.
- [ ] Document and test the sanctioned `.spec/user/` bootstrap-to-patches move.
- [ ] Run focused analyzer fixtures, `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-write-lane-reachability.ts`, the fetchmerge fixtures, and `bun run framework:verify`.

## Rebuttal Addendum

Claude and I agree on the main shape: add one narrow root-only patch lane, replace prose-only Git inspection with a deterministic typed analyzer, retire `SAFE`, reuse the existing write-lane regression surface, and keep post-update patch applicability out of scope. Those agreements should carry directly into synthesis. (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootControlPatterns`; `.claude/skills/admin-pre-update-check/SKILL.md`; `.claude/hooks/tests/test-write-lane-reachability.ts`)

I disagree with five mechanics, in severity order:

1. **Do not duplicate fetch ownership in factory-update.** Claude proposes a new `git fetch tamdomasource` in factory step 2 while leaving fetchmerge's fetch intact. The live composition contract says factory must not extract or reimplement fetchmerge's remote repair or merge logic, and fetchmerge—not factory—repairs remotes, fetches, and captures `upstream_sha`; factory currently captures only `pre_merge_sha`. A second fetch also leaves a moving-ref gap between analysis and the later fetch/merge, and it leaves direct `admin-fetchmerge` invocation outside the new protection. The smallest coherent fix is to have fetchmerge call the pre-update analyzer after its existing fetch and immutable SHA capture but before starting the merge, then merge that exact analyzed SHA; factory treats the composed result as blocking and reports it. (`.claude/skills/admin-factory-update/SKILL.md`, `### 1. Capture the pre-merge ref (BLOCKING)` and `### 3. Fetch and merge (connector-owned transaction)`; `.claude/skills/admin-fetchmerge/SKILL.md`, `### 1. Check/Repair Remotes` and `### 2. Fetch and Merge`)

2. **`UNDETERMINED` must not be acknowledgeable.** Claude's proposal groups `AT_RISK` and `UNDETERMINED` under the same "acknowledge then proceed" gate. A missing ref, merge base, or Git evidence means the guard did not establish the overwrite risk at all; letting an acknowledgement convert that absence into a merge recreates the original false-assurance defect. Reuse the existing aggregate-confirmation idiom only for a complete sorted `AT_RISK` result. Any undetermined result halts with structured Git context until evidence can be recomputed. (`.claude/skills/admin-schema-sync/SKILL.md`, `### 1. Verify schema evidence (BLOCKING)` and `### 2. Gate unbumped content changes (BLOCKING)`; `.claude/skills/admin-schema-sync/scripts/run-version-check.ts`, `formatKnownError`)

3. **Keep local-only divergence visible as its own verdict.** Claude's three-verdict vocabulary makes `CLEAR` mean "no overlap," even when committed or working-tree local divergence exists. That is defensible for one exact upstream SHA but too easy to read as a generally clean state, especially in the issue whose root failure is an overbroad safety label. Split it into `VERIFIED_CLEAR` only when no local divergence exists and `LOCAL_DIVERGENCE` when local paths exist but do not overlap this analyzed upstream SHA; reserve `AT_RISK` for overlap and `NOT_DETERMINED` for missing evidence. This preserves Claude's useful three-set analysis while making the report's time-bound meaning explicit.

4. **Do not "correct" the accurate gitignore contract.** Claude repeats the brief's claim that `/.spec/` being gitignored is false because fetchmerge describes `.spec/**` as consumer-preferred. The repository explicitly ignores `.spec/`, and architecture explicitly calls it gitignored root-owned mutable state. Fetchmerge's ownership rule is compatible: it says how `.spec/**` is resolved if such paths participate in a consumer merge; it does not make this framework repository track `.spec/`. Synthesis should remove this false tension and preserve the accurate gitignore wording while correcting the real defect—the sanctioned patch subdirectory is blocked by the protected learnings-family catalog. (`.gitignore`; `.claude/docs/architecture.md`, `## Ownership Model`; `.claude/skills/admin-fetchmerge/SKILL.md`, `**Why this ownership rule:**`; `.claude/hooks/validation/validate-spec-path.ts`, `protectedCoreViolation`)

5. **Give the bootstrap export a sanctioned destination.** Claude's "one-time manual export" does not name a writable pre-update archive and risks sending the operator back to the blocked path or to the excluded shell-bypass class. The existing root user lane already accepts freeform material, so the documented bootstrap can write `/.spec/user/framework-patch-bootstrap.patch` through sanctioned tools, install the lane-authorizing update, then move the archive to `/.spec/learnings/patches/<name>.patch`. This uses an existing catalog primitive and requires no bootstrap subsystem. (`.claude/hooks/validation/validate-spec-path.ts`, `buildRuntimePatterns` and `renderLaneCatalog`; `.claude/docs/validation.md`, `## Write-Lane Enforcement`)

One smaller synthesis cleanup: the direct doc/guard assertion belongs in `test-write-lane-reachability.ts`, which already imports `decideSpecPath` and is already chained through `hooks:selftest` into `framework:verify`; `docs:audit-drift` need not gain a parallel patch-lane fixture. (`.claude/hooks/tests/test-write-lane-reachability.ts`; `package.json`, `hooks:selftest`, `hooks:verify`, and `framework:verify`)

## Addendum Log

- 2026-07-17: Scaffold created at issue import.
- 2026-07-17: Independent Codex planning position grounded against the live update, merge, write-lane, verification, and Git ownership surfaces.
- 2026-07-17: Planning rebuttal round 1 accepted the shared narrow-lane/analyzer direction and resolved ownership, fail-closed, verdict, gitignore, bootstrap, and fixture disagreements against live framework contracts.
