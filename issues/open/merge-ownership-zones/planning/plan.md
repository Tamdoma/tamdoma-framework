# Planning Brief

Seed: `issues/open/merge-ownership-zones.md`
Issue root: `issues/open/merge-ownership-zones/`

## User Intent Snapshot

- **Requested change:** Make the framework update merge (`admin-fetchmerge`, composed by `admin-factory-update`) stop silently discarding consumer-owned content from repo-root files that both the framework and the consumer legitimately write to.
- **Outcome sought:** A consumer can run the framework update repeatedly with zero manual repair of root manifests between runs; co-owned content either survives the merge or the merge halts and reports the collision — silent replacement never happens.
- **Why this matters now:** The defect recurs on every framework update. It has already broken a consumer's deployment pipeline twice (evicted `build` script, corrupted lockfile), each time silently, with damage surfacing later in a different system and repaired by hand.
- **Constraints and exclusions:** The consumer's local repair, its deployment provider, and the framework's own script inventory are out of scope. The pull-only `tamdomasource` remote invariant and upstream-preferred resolution for genuinely framework-owned files (`.claude/**`) must be preserved — this issue narrows that rule, never inverts it.
- **Decision trigger:** Planning must settle (a) the preservation semantic for co-owned files, (b) how co-owned files are identified, (c) how the merge mechanics prevent `-X theirs` from auto-resolving them, and (d) where the ownership contract is documented.

## Observed Symptom

The merge in `admin-fetchmerge` Step 2 (`git merge tamdomasource/main --allow-unrelated-histories -X theirs`) replaced the repo-root `package.json` with the upstream copy, evicting the consumer's `build` script. The merge reported success; the hosting provider's CI later failed to find the build command and kept serving the last successful deployment while returning HTTP 200. A previous framework update inflicted the same damage (commit message: "restore build script dropped by framework merge") and additionally corrupted the lockfile. Every repair has been manual and local, so the framework retains no trace of the recurrence.

## Expected Behavior

A framework update must not silently discard consumer-owned content from co-owned files. Either the merge preserves the consumer's entries, or it stops and reports the collision. The merge summary must surface co-owned-file resolutions as a distinct signal rather than folding them into the bulk changed-file list.

## Violated Intent

`framework-overview.md` documents a three-zone ownership model: `.claude/` (the factory), `.spec/` (the filing cabinet), root folders (the final shipped product — the consumer's). The merge honors consumer ownership for `.spec/` and violates it for the shipped-product zone.

## Broken Systemic Contract

Two compounding defects:

1. **Binary rule over a three-zone model.** `admin-fetchmerge` Step 3 resolves conflicts as: `.spec/**` keeps local, everything else takes upstream. That reclassifies the entire consumer root as framework property. The upstream tree really does carry root files (`package.json`, `bun.lock`, `package-lock.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`), so every one collides with the consumer's root on merge.
2. **The ownership rule is unreachable where it matters.** Step 2's `-X theirs` auto-resolves conflicting hunks in upstream's favor before any conflict is reported. Step 3 only fires on conflicts that survive the strategy, so a co-owned file like the root manifest never reaches it. Extending Step 3 alone cannot fix this; the strategy option must also change.

Severity comes from silence (the consumer is never told co-owned content was discarded) and latency (damage detonates at deploy time, in a different system, attributed to the wrong cause).

## Scope

- The ownership contract in `architecture.md` `## Ownership Model` — currently silent on co-owned repo-root artifacts; must name the third zone and co-ownership explicitly.
- The merge mechanics in `.claude/skills/admin-fetchmerge/SKILL.md` Steps 2–3 — the `-X theirs` strategy and the two-zone ownership resolution.
- The merge reporting in `admin-fetchmerge` Step 3 (Summary) — co-owned-file resolution as a distinct signal.
- The two-zone framing propagated by `.claude/docs/reference-index.md`'s `admin-fetchmerge` row.
- The co-owned collision set: repo-root files upstream ships that a consumer also writes (root manifest, lockfiles, tsconfigs at minimum) — currently enumerated nowhere.
- Regression coverage for a consumer whose root manifest carries entries absent upstream.

## Non-Goals

- The consumer's local repair (restoring its script entry, redeploying).
- The consumer's deployment provider, build configuration, or CI behavior.
- The framework's own script inventory (`hooks:*` / `test:*` / `validators:*` families remain upstream-owned).
- Any weakening of upstream-preferred resolution for `.claude/**` or of the pull-only remote invariant.
- Changes to `admin-factory-update`'s gate logic beyond what the inherited merge step requires.

## Deliverables

- Updated `architecture.md` `## Ownership Model` naming repo-root ownership and co-owned-file treatment.
- Updated `admin-fetchmerge/SKILL.md` merge mechanics such that co-owned files reach an explicit ownership decision instead of being auto-resolved by `-X theirs`.
- A defined preservation semantic for co-owned manifests (see Decision Framing).
- Merge summary reporting that distinguishes co-owned-file resolutions from framework-file churn.
- Updated `reference-index.md` row for `admin-fetchmerge` reflecting the three-zone rule.
- Regression coverage exercising consumer-carried root-manifest entries surviving the merge.

## Inputs Reviewed

- Seed report: `issues/open/merge-ownership-zones.md` (imported; this brief's source).
- `.claude/skills/admin-fetchmerge/SKILL.md` — Steps 1–3 read live; Step 2 line 32 carries `-X theirs`, Step 3 lines 33–39 carry the two-zone rule, line 42 the rationale.
- `.claude/skills/admin-factory-update/SKILL.md` — confirmed as the gated entrypoint composing `admin-fetchmerge` unmodified (per reference-index row and seed anchor).
- `.claude/docs/framework-overview.md` — three-zone model (Branch 1, Quick Reference table).
- `.claude/docs/architecture.md` — `## Ownership Model` lines 26–35; silent on repo-root co-owned artifacts.
- `.claude/docs/reference-index.md` — `admin-fetchmerge` row (line 20) restating the two-zone framing.
- Repo-root `package.json` — live evidence: framework-owned script families and dependency blocks that structurally collide with consumer roots.
- Repo root listing — upstream ships `package.json`, `bun.lock`, `package-lock.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`.

## Findings

- The seed's every codebase-contract claim confirmed against live surfaces; no divergence found (see `## Doc/Code Tensions`).
- The upstream root-artifact collision set is concrete and small: one manifest, two lockfiles, three tsconfigs. Enumerating it is tractable.
- `admin-fetchmerge` is prose-only (no scripts directory); sibling admin skills (`admin-factory-update`, `admin-apply-framework-update`) carry deterministic `scripts/*.ts` connectors with fixture tests wired into `framework:verify` — an established pattern available if the fix needs determinism.
- The `scripts` map families are disjoint in practice (framework: `hooks:*`, `test:*`, `validators:*`, `docs:*`, etc.; consumer: `build` and similar), which is what makes a key-level union semantic plausible for the manifest.
- Lockfiles are not key-unionable; they are generated artifacts. Their preservation semantic necessarily differs from the manifest's.

## Decision Framing

Settled by operator during the planning grill (2026-07-13):

1. **Preservation semantic for the root manifest** — **Union with halt on key overlap.** Framework keys taken from upstream, consumer keys preserved; if the same key exists in both with different values, halt and report rather than silently picking a side.
2. **Identification of co-owned files** — **Explicit enumerated list.** The ownership contract names the exact co-owned root files (manifest, lockfiles, tsconfigs). A root file not on the list follows a documented default; the list lives in the ownership contract.
3. **Merge mechanics** — **Protect-and-restore.** Keep `-X theirs` for framework files; snapshot co-owned files before the merge and apply the preservation semantic after, so co-owned files never depend on surviving the strategy. Lockfile treatment: regenerate after manifest resolution (the union result is the source of truth; `bun install` rebuilds the lockfile deterministically).
4. **Enforcement form** — **Deterministic script + fixture test.** The preservation semantic lives in a `scripts/*.ts` connector under `admin-fetchmerge` (following the `run-delta-scan.ts` pattern), with fixture tests wired into `framework:verify`. Skill prose orchestrates; the script decides.

All four forks are settled; consultant positions argue mechanics, sequencing, and risk within these decisions, not against them.

## Detailed Checklist

### Workstream A — Ownership contract (docs)

- [ ] Extend `architecture.md` `## Ownership Model` with repo-root ownership: root folders are consumer-owned product; enumerate the co-owned root files and their merge treatment.
- [ ] Align `framework-overview.md` if its three-zone table needs a co-ownership note (verify; may already suffice as vocabulary source).
- [ ] Update `reference-index.md`'s `admin-fetchmerge` row to describe three-zone resolution, not `.spec/**`-only preservation.
- [ ] Verify no other doc restates the two-zone rule (`grep` for `.spec/**`-preservation phrasing across `.claude/docs/`).

### Workstream B — Merge mechanics (`admin-fetchmerge`)

- [ ] Implement the protect-and-restore mechanics: snapshot enumerated co-owned files pre-merge, run the merge, apply the preservation semantic post-merge before the merge commit is finalized.
- [ ] Implement the union-with-halt semantic for the root manifest as a deterministic script under `.claude/skills/admin-fetchmerge/scripts/`.
- [ ] Handle the halt path: on key overlap with differing values, stop before committing, report the colliding keys, and leave the operator a clear repair instruction.
- [ ] Regenerate lockfiles from the resolved manifest (`bun install`) rather than merging or unioning them; report the regeneration.
- [ ] Preserve upstream-preferred resolution for `.claude/**` and local-preferred for `.spec/**` unchanged.
- [ ] Keep the remote-repair Step 1 untouched.

### Workstream C — Reporting

- [ ] Extend the Step 3 Summary: a distinct co-owned-files section reporting, per file, what happened to consumer entries (preserved / unioned / halted).
- [ ] Ensure the changed-file bulk list no longer buries co-owned files indistinguishably.

### Workstream D — Regression coverage

- [ ] Fixture test: a consumer-shaped root manifest carrying entries absent upstream survives the union with all consumer keys intact and all framework keys updated.
- [ ] Fixture test: key overlap with differing values produces the halt, not a silent pick.
- [ ] Fixture test: lockfile regeneration path is exercised or its trigger asserted.
- [ ] Wire fixtures into `framework:verify` per the established `test:*` script pattern in root `package.json`.
- [ ] Verify the fixtures do not source live `issues/open/` data (per `framework-overview.md` Verification rules).

### Workstream E — Verification

- [ ] Run `bun run framework:verify` clean after changes.
- [ ] Dry-run the updated merge flow against a consumer-shaped fixture repo twice consecutively — second run requires zero manual repair (acceptance criterion 5).
- [ ] Confirm the merge summary output distinguishes co-owned resolutions.

## Acceptance Criteria

- [ ] The framework's ownership model explicitly states who owns repo-root artifacts and how co-owned files are treated on merge.
- [ ] A framework update that changes a co-owned root manifest preserves the consumer's entries, or halts and reports the collision. It never silently replaces them.
- [ ] The merge strategy cannot auto-resolve a co-owned file ahead of the ownership rule.
- [ ] The merge summary distinguishes co-owned-file resolutions from ordinary framework-file churn.
- [ ] A consumer can run the framework update twice in a row with no manual repair of root manifests between runs.
- [ ] Regression coverage exercises a consumer whose root manifest carries entries absent upstream, and asserts they survive the merge.

## Done Means

A framework update never silently evicts consumer entries from co-owned root files: the ownership docs name the third zone, the merge preserves or halts, the summary says what happened, and a fixture test proves it stays that way.

## Grounding Anchors

- `.claude/docs/reference-index.md` - index lookup surface; `admin-fetchmerge` and `admin-factory-update` rows consulted.
- `.claude/docs/framework-overview.md` - vocabulary source for the three-zone ownership model and verification rules.
- `.claude/docs/architecture.md` - live `## Ownership Model` contract this issue extends.
- `.claude/skills/admin-fetchmerge/SKILL.md` - live merge mechanics (Step 2 `-X theirs`, Step 3 two-zone rule) this issue changes.
- `package.json` (repo root) - live evidence of the co-owned collision surface and the `framework:verify` / `test:*` wiring pattern.
- `issues/.scripts/lifecycle.ts` - lifecycle state creation surface used to materialize this issue.

## Doc/Code Tensions

- **Three documented zones, two implemented** — confirmed live: `framework-overview.md` Branch 1 assigns root folders to the consumer; `admin-fetchmerge/SKILL.md` Step 3 treats every non-`.spec/**` conflict as upstream-owned.
- **Ownership model silent at the collision point** — confirmed live: `architecture.md` `## Ownership Model` enumerates `/.claude/`, `/.spec/`, `<workspace>/` and never assigns co-owned repo-root artifacts.
- **Step 3's rule unreachable for co-owned files** — confirmed live: Step 2's `-X theirs` resolves conflicting hunks before Step 3's conflict resolution can fire.
- **Reference index propagates the two-zone framing** — confirmed live: the `admin-fetchmerge` row describes `.spec/**` preservation as the whole of consumer ownership.

## Addendum Log

- 2026-07-13: Issue imported from portable seed `issues/open/merge-ownership-zones.md`; all seed anchors re-resolved against live surfaces, no divergence.
- 2026-07-13: Planning grill round 1 — operator settled preservation semantic, co-owned identification, merge mechanics, and enforcement form; decisions integrated into Decision Framing and checklist.
