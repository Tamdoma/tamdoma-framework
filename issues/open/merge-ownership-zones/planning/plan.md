# Planning Brief

Seed: `issues/open/merge-ownership-zones.md`
Issue root: `issues/open/merge-ownership-zones/`
Status: Synthesized — awaiting approval to begin implementation planning.

## User Intent Snapshot

- **Requested change:** Make the framework update merge (`admin-fetchmerge`, composed by `admin-factory-update`) stop silently discarding consumer-owned content from repo-root files that both the framework and the consumer legitimately write to.
- **Outcome sought:** A consumer can run the framework update repeatedly with zero manual repair of root manifests between runs; co-owned content either survives the merge or the merge halts and reports the collision — silent replacement never happens.
- **Why this matters now:** The defect recurs on every framework update. It has already broken a consumer's deployment pipeline twice (evicted `build` script, corrupted lockfile), each time silently, with damage surfacing later in a different system and repaired by hand.
- **Constraints and exclusions:** The consumer's local repair, its deployment provider, and the framework's own script inventory are out of scope. The pull-only `tamdomasource` remote invariant and upstream-preferred resolution for genuinely framework-owned files (`.claude/**`) must be preserved — this issue narrows that rule, never inverts it.
- **Decision trigger:** Planning must settle (a) the preservation semantic for co-owned files, (b) how co-owned files are identified, (c) how the merge mechanics prevent `-X theirs` from auto-resolving them, and (d) where the ownership contract is documented.

## Observed Symptom

The merge in `admin-fetchmerge` Step 2 (`git merge tamdomasource/main --allow-unrelated-histories -X theirs`) replaced the repo-root `package.json` with the upstream copy, evicting the consumer's `build` script. The merge reported success; the hosting provider's CI later failed to find the build command and kept serving the last successful deployment while returning HTTP 200. A previous framework update inflicted the same damage (commit message: "restore build script dropped by framework merge") and additionally corrupted the lockfile. Every repair has been manual and local, so the framework retains no trace of the recurrence.

## Expected Behavior

A framework update must not silently discard consumer-owned content from co-owned files. Either the merge preserves the consumer's entries, or it stops and reports the collision. The merge summary must surface protected-root-file resolutions as a distinct signal rather than folding them into the bulk changed-file list.

## Violated Intent

`framework-overview.md` documents a three-zone ownership model: `.claude/` (the factory), `.spec/` (the filing cabinet), root folders (the final shipped product — the consumer's). The merge honors consumer ownership for `.spec/` and violates it for the shipped-product zone.

## Broken Systemic Contract

Two compounding defects:

1. **Binary rule over a three-zone model.** `admin-fetchmerge` Step 3 resolves conflicts as: `.spec/**` keeps local, everything else takes upstream. That reclassifies the entire consumer root as framework property. The upstream tree really does carry root files (`package.json`, `bun.lock`, `package-lock.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`), so every one collides with the consumer's root on merge.
2. **The ownership rule is unreachable where it matters.** Step 2's `-X theirs` auto-resolves conflicting hunks in upstream's favor before any conflict is reported. Step 3 only fires on conflicts that survive the strategy, so a co-owned file like the root manifest never reaches it. Extending Step 3 alone cannot fix this; the strategy option must also change.

Severity comes from silence (the consumer is never told co-owned content was discarded) and latency (damage detonates at deploy time, in a different system, attributed to the wrong cause).

## Scope

- The ownership contract in `architecture.md` `## Ownership Model` — must name the **protected root-artifact set** and its per-file treatment classes explicitly.
- The merge mechanics in `.claude/skills/admin-fetchmerge/SKILL.md` Steps 2–3 — the `-X theirs` strategy, the pre-commit transaction, and the ownership resolution.
- The merge reporting in `admin-fetchmerge` Step 3 (Summary) — protected-root-file resolution as a distinct signal.
- The two-zone framing propagated by `.claude/docs/reference-index.md`'s `admin-fetchmerge` row and the three-zone vocabulary in `framework-overview.md` / `llm-context.md`.
- A new deterministic connector and fixture suite under `.claude/skills/admin-fetchmerge/` following the established `run-delta-scan.ts` pure-core/thin-CLI pattern.
- Regression coverage for a consumer whose root manifest carries entries absent upstream.

## Non-Goals

- The consumer's local repair (restoring its script entry, redeploying).
- The consumer's deployment provider, build configuration, or CI behavior.
- The framework's own script inventory (`hooks:*` / `test:*` / `validators:*` families remain upstream-owned).
- Any weakening of upstream-preferred resolution for `.claude/**` or of the pull-only remote invariant.
- Changes to `admin-factory-update`'s gate logic beyond what the inherited merge step requires.
- Changing which lockfiles the repository tracks (a consumer wanting to drop one upstream-tracked lockfile is a separate ownership-contract decision).

## Deliverables

- Updated `architecture.md` `## Ownership Model`: the protected root-artifact set (six files), three treatment classes, the manifest ownership law, and the upstream-preferred default for unlisted root paths.
- Short co-ownership pointers in `framework-overview.md` and `llm-context.md` (no duplicated list).
- Rewritten `admin-fetchmerge/SKILL.md` frontmatter and Steps 2–3: pre-commit merge transaction, connector invocation, lockfile regeneration, halt path with `git merge --abort`, extended summary.
- New connector `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (pure resolution core, thin Git/filesystem CLI).
- New fixture runner `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` wired as `test:fetchmerge-root-artifacts` into `framework:verify`.
- Updated `reference-index.md`: rewritten `admin-fetchmerge` row plus new connector and fixture-runner rows.
- Refreshed inherited wording in `admin-factory-update/SKILL.md` (prose only; gate, delta scan, schema sync untouched).

## Inputs Reviewed

- Seed report: `issues/open/merge-ownership-zones.md` (imported; this brief's source).
- `.claude/skills/admin-fetchmerge/SKILL.md` — Steps 1–3 read live; Step 2 carries `-X theirs`, Step 3 the two-zone rule.
- `.claude/skills/admin-factory-update/SKILL.md` — the gated entrypoint composing `admin-fetchmerge` unmodified.
- `.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`, `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md` — ownership vocabulary and index surfaces.
- Repo-root `package.json`, `bun.lock`, `package-lock.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json` — the live collision set; `tsconfig.tests.json` confirmed JSONC (trailing comma); `typescript` confirmed in `devDependencies`.
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` and `test/run-fixtures.ts` — the established connector and fixture pattern.
- Consultant debate: `planning/claude.md` and `planning/codex.md`, each with an independent position plus two rebuttal rounds (operator-requested deeper debate).

## Findings

- The upstream root-artifact collision set is concrete and small: one manifest, two lockfiles, three tsconfigs. Enumerating it is tractable.
- A two-tree union (pre-merge consumer vs. new upstream) is structurally defective from the second update on: after the first merge, the consumer tree carries previous upstream values, so every routine upstream key change reads as a collision. Resolution must be base-aware (three inputs: consumer pre-merge tree, current upstream tree, previous upstream merge base).
- `git merge -X theirs` auto-commits on success, so any post-commit restore design leaves a window in which a merge commit with clobbered files exists. Only a paused merge (`--no-commit --no-ff`) makes preserve-or-halt genuinely atomic.
- The three tsconfigs compile only `.claude/**` sources (framework-facing) but live at the root inside the enumerated protected set; both consultants converged on resolving them by provenance rather than silently taking upstream.
- Upstream tracks both `bun.lock` and `package-lock.json`, so both arrive via the merge regardless of the consumer's pre-merge state; presence-keyed regeneration has no reachable branch.
- `tsconfig.tests.json` is JSONC (trailing comma), and the installed TypeScript parser handles it; no new dependency is needed.
- The manifest's consumer-identity scalars (`name`, `version`, `description`, `private`) carry framework values a consumer legitimately replaces; any law that halts on them false-halts every consumer repo.
- The brief's Non-Goals keep the framework script inventory upstream-owned, so change-state alone (who edited last) cannot substitute for ownership when deciding whether a local-only edit survives.

## Judge Synthesis

Both consultants accepted the four operator-settled decisions and converged over two rebuttal rounds on the transaction shape, the connector pattern, the vocabulary, and the lockfile rule. Concessions across the rounds (recorded here so implementation planning does not re-litigate them):

- Claude withdrew the two-tree union (defective on repeat updates), the follow-up restore commit (leaves a silent-damage window), the tsconfigs-take-upstream class (silently clobbers local edits), and presence-keyed lockfile regeneration (unreachable branch).
- Codex withdrew the unqualified "local edit to a framework-owned leaf halts" rule (would permanently halt every consumer on identity scalars), the blanket-scalar framing (replaced by an explicit identity allowlist), and its round-1 reversal on tsconfigs (restored to provenance resolution).
- The one fork surviving into synthesis — whether a local-only change (upstream unchanged relative to base) universally keeps local (Claude round 2) or is gated by ownership policy (Codex round 2) — is resolved for Codex's rule. The brief's Non-Goals explicitly keep the framework script inventory upstream-owned; a universal keep-local would silently bless a consumer's edit to a framework verifier or framework dependency pin whenever upstream happened not to touch it that release. Ownership policy decides: consumer-owned leaves keep local with a report; framework-owned leaves halt with evidence. The accepted tradeoff: a consumer who deliberately diverges a framework-owned manifest leaf sees a repeated, evidenced halt until they revert or the contract is explicitly changed — noisy, never silent, and consistent with "preserve or halt, never silently replace."

## Decision

Inherited operator-settled decisions (planning grill, 2026-07-13) — not re-opened: union-with-halt preservation semantic, explicit enumerated file list, protect-and-restore mechanics keeping `-X theirs`, and deterministic script + fixture enforcement. The synthesis below is the binding interpretation of those decisions.

### D1. Vocabulary and treatment classes

The six enumerated files form the **protected root-artifact set**; *co-owned* is reserved for content that genuinely accepts contributions from both sides. Treatment classes:

- **`co-owned`** — `package.json`: base-aware per-leaf structural resolution (D2).
- **`regenerate`** — `bun.lock`, `package-lock.json`: never structurally merged; always regenerated from the resolved manifest. Strict-with-report: both upstream-tracked lockfiles are regenerated even if one was absent locally pre-merge; deliberate removal of a tracked lockfile is a separate contract decision, not an inferred branch.
- **`provenance-resolved`** — `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`: three-way resolution; an unchanged local file advances with upstream, a local-only change survives and is reported, equal changes pass, divergent two-sided changes halt.

Root paths outside the set keep the upstream-preferred default; extending the set is an explicit contract change. `.claude/**` stays upstream-preferred; `.spec/**` stays local-preferred; Step 1 remote repair and the pull-only `tamdomasource` invariant stay untouched.

### D2. Manifest ownership law (`package.json`)

Leaf model: arrays and scalars are atomic leaves; objects recurse by key. Leaf ownership:

- **Consumer-owned:** the consumer-identity allowlist (`name`, `version`, `description`, `private`) and any leaf absent from both the previous and current upstream trees.
- **Framework-owned:** every other upstream-present leaf (including the `hooks:*`/`test:*`/`validators:*` script families, framework dependency pins, `engines`).

Three-way change matrix against the previous upstream merge base:

| Local vs base | Upstream vs base | Outcome |
| --- | --- | --- |
| unchanged | changed | take upstream |
| changed | unchanged | consumer-owned leaf: keep local, report; framework-owned leaf: **halt** (framework-contract drift) |
| changed to same value | changed to same value | accept |
| changed | changed (divergent) | **halt** with base/local/upstream evidence |
| unchanged | unchanged | keep |

Framework deletion of a leaf is accepted only when the consumer left it unchanged from base; otherwise halt. No-base fallback (first unrelated-histories merge): identity-allowlist leaves keep local; consumer-only and upstream-only leaves union; equal overlaps pass; unequal non-identity overlaps halt. Whole-file deletion or rename of any enumerated path halts for an explicit contract update.

### D3. Merge transaction

- Capture `pre_merge_sha`; resolve `upstream_sha` from fetched `tamdomasource/main`; take an explicit no-op path when upstream is already contained in `HEAD`.
- Merge with `git merge tamdomasource/main --allow-unrelated-histories -X theirs --no-commit --no-ff`; resolve surviving `.spec/**` conflicts with the existing local-preferred rule.
- Invoke `bun .claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts <pre_merge_sha> <upstream_sha>`. The connector reads all three tree versions via argument-array Git calls, parses once at the boundary (JSON for the manifest, TypeScript's JSONC parser for tsconfigs), calculates all file outcomes in memory, and writes only when the collision set is empty. Any collision produces zero protected-file writes and a specific typed error (file, JSON pointer or file-level operation, base/local/upstream values, input refs) — never a success-shaped report.
- After clean structured resolution: regenerate both lockfiles (`bun install --lockfile-only --ignore-scripts`; `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`), each retried once with a structured warning then raised with full subprocess context.
- Stage the resolved protected paths plus normal conflict resolutions and commit exactly once. No step interleaves between merge, connector, regeneration, staging, and commit.
- Every halt leaves the merge uncommitted and names `git merge --abort` as the wholesale escape, plus the exact collision evidence; the skill must not emit its success-path reminders after a halt.
- Deterministic serialization: upstream key order first, consumer-only keys appended in local order, two-space indent, trailing newline — a second identical run produces byte-stable output.

### D4. Reporting

The connector emits a typed JSON result (`base_ref`, `local_ref`, `upstream_ref`, per-file `action` ∈ {`merged`, `regenerated`, `unchanged`, `local-kept`, `halted`}, `preserved` pointers, `collisions`). `admin-fetchmerge` renders it as a distinct `Protected root files` summary section before the bulk changed-file list, on success and on halt alike.

### D5. Documentation and enforcement placement

Full contract in `architecture.md` `## Ownership Model`; one-line pointers in `framework-overview.md` and `llm-context.md`; `admin-fetchmerge` frontmatter and Steps 2–3 rewritten; `admin-factory-update` prose refreshed only where it inherits the old two-zone wording; `reference-index.md` rows updated/added. The connector exports the protected-set constant; a fixture asserts the documented list matches the exported constant (drift guard).

## Detailed Checklist

### Workstream A — Ownership contract (docs)

- [ ] `architecture.md` `## Ownership Model`: protected root-artifact set, three treatment classes, manifest ownership law (identity allowlist, three-way matrix, no-base rule, deletion rules), upstream-preferred default for unlisted root paths.
- [ ] `framework-overview.md` and `llm-context.md`: one short co-ownership pointer each; no duplicated file list.
- [ ] `reference-index.md`: rewrite `admin-fetchmerge` row to the protected-root transaction; add rows for `run-root-artifact-merge.ts` and the fetchmerge fixture runner per the `run-delta-scan.ts` row convention.
- [ ] Grep `.claude/docs/` for remaining two-zone/`.spec/**`-only preservation phrasing; refresh any stale restatement.

### Workstream B — Connector (`run-root-artifact-merge.ts`)

- [ ] Export the six-path protected-set constant with per-path treatment class.
- [ ] Strict types: discriminated present/absent file states; recursive JSON value type; no `any`/untyped dictionaries.
- [ ] Boundary parsing: manifest as JSON; tsconfigs via TypeScript's JSONC parser; malformed input raises a typed parse error with path and ref.
- [ ] Implement the D2 ownership law: identity allowlist, base-aware three-way matrix with ownership-gated local-only branch, no-base fallback, deletion rules, atomic arrays/scalars, recursive objects.
- [ ] Implement provenance resolution for the three tsconfigs.
- [ ] Calculate every outcome before writing anything; zero writes on any collision.
- [ ] Emit the D4 typed result; collisions as JSON pointers with base/local/upstream evidence.
- [ ] Pure resolution core with thin Git/filesystem CLI, matching `run-delta-scan.ts`.

### Workstream C — Merge mechanics (`admin-fetchmerge/SKILL.md`)

- [ ] Capture `pre_merge_sha` / `upstream_sha`; explicit already-up-to-date path.
- [ ] Switch Step 2 to `--no-commit --no-ff -X theirs --allow-unrelated-histories`; preserve `.spec/**` local-preferred and Step 1 remote repair unchanged.
- [ ] Connector invocation before any commit; both lockfile regenerations after clean resolution; single staged commit; no interleaved steps.
- [ ] Halt path: uncommitted merge, `git merge --abort` named, collision evidence shown, success-path reminders suppressed.
- [ ] Rewrite frontmatter description and Step 3 rationale to the three-class contract.
- [ ] Render the `Protected root files` summary section distinct from the changed-file list.

### Workstream D — Regression coverage (`test/run-fixtures.ts`, `test:fetchmerge-root-artifacts`)

- [ ] Consumer-only `scripts.build` survives the first unrelated-histories merge while upstream framework keys arrive.
- [ ] Consumer-renamed `name` (identity allowlist) survives the first merge and repeated updates with upstream unchanged — no halt.
- [ ] Repeated update: upstream framework-key change advances when local equals the prior upstream value.
- [ ] Consumer-only key edited after a previous merge stays consumer-owned (absent from both upstream refs).
- [ ] Local edit to a framework-owned leaf (e.g. a `hooks:*` script or framework dependency pin) halts with base/local/upstream evidence, even when upstream is unchanged.
- [ ] Both sides adding the same leaf: equal values pass, divergent values halt.
- [ ] Upstream deletion with local unchanged passes; locally modified deleted leaf halts.
- [ ] Nested object recursion, atomic arrays, `null`, scalar changes.
- [ ] JSONC/trailing-comma tsconfig input parses; consumer local-only tsconfig edit survives and is reported; divergent tsconfig edits halt.
- [ ] Malformed structured input produces a typed parse error with path and ref.
- [ ] Collision in the last calculated file proves write-none atomicity for all earlier files.
- [ ] Both lockfile commands requested; no lifecycle scripts executed; pre-merge absence of one lockfile still yields both regenerated from the resolved manifest.
- [ ] Documented protected-set list matches the exported constant (doc-drift guard).
- [ ] End-to-end temporary two-repository fixture: merge pauses pre-commit, resolves, commits once; `git merge --abort` restores the pre-merge tree on a forced halt; second identical update needs zero repair and produces byte-stable protected files.
- [ ] Summary distinguishes `merged`, `regenerated`, `unchanged`, `local-kept`, `halted`.
- [ ] Fixtures live under `.claude/`, read no live `issues/open/` state, and wire into `framework:verify` beside the factory-update entry.

### Workstream E — Verification

- [ ] `bun run framework:verify` clean after all changes.
- [ ] Double-run acceptance: updated merge flow on a consumer-shaped fixture repo twice consecutively, zero manual repair.
- [ ] Verify `admin-factory-update` prose (delta-scan seam note, inherited merge wording) is true post-rework; gate logic untouched.
- [ ] Confirm `.claude/**` upstream-preferred, `.spec/**` local-preferred, remote repair, push reminder, and direct `admin-fetchmerge` invocation contracts unchanged.

## Acceptance Criteria

- [ ] The ownership model explicitly names the protected root-artifact set, its three treatment classes, and the manifest ownership law.
- [ ] A framework update that changes a protected root file preserves the consumer's entries, or halts and reports the collision with evidence. It never silently replaces them.
- [ ] The merge strategy cannot auto-resolve a protected file ahead of the ownership rule, and no merge commit exists until resolution and regeneration succeed.
- [ ] A consumer-renamed `name` (and other identity leaves) passes silently on the first and every subsequent update.
- [ ] A consumer edit to a framework-owned manifest leaf halts with evidence rather than passing silently or being discarded.
- [ ] The merge summary distinguishes protected-root-file resolutions from ordinary framework-file churn.
- [ ] A consumer can run the framework update twice in a row with no manual repair of root manifests between runs.
- [ ] Regression coverage exercises consumer-carried root-manifest entries surviving the merge and every halt branch of the ownership law.

## Done Means

A framework update never silently evicts consumer entries from protected root files: the ownership docs name the protected set and its law, the merge is a single pre-commit transaction that preserves or halts, the summary says exactly what happened to each protected file, and a fixture suite wired into `framework:verify` proves it stays that way.

## Grounding Anchors

- `.claude/docs/reference-index.md` - index lookup surface; `admin-fetchmerge`, `admin-factory-update`, `run-delta-scan.ts` rows consulted.
- `.claude/docs/framework-overview.md` - vocabulary source for the three-zone ownership model and verification rules.
- `.claude/docs/architecture.md` - live `## Ownership Model` contract this issue extends.
- `.claude/docs/llm-context.md` - three-zone vocabulary surface receiving a pointer.
- `.claude/skills/admin-fetchmerge/SKILL.md` - live merge mechanics (Step 2 `-X theirs`, Step 3 two-zone rule) this issue changes.
- `.claude/skills/admin-factory-update/SKILL.md` and `scripts/run-delta-scan.ts` - composition contract and the connector/fixture pattern the new script follows.
- `package.json` (repo root) - live collision surface, identity scalars, script families, `devDependencies.typescript`, `framework:verify` / `test:*` wiring pattern.
- `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json` - live protected tsconfigs; `tsconfig.tests.json` confirmed JSONC (trailing comma); includes confirmed `.claude/**`-only.
- `bun.lock`, `package-lock.json` - both tracked upstream; regenerate-class evidence.
- `issues/.scripts/lifecycle.ts` - lifecycle state surface used by this issue.

## Doc/Code Tensions

- **Three documented zones, two implemented** — confirmed live: `framework-overview.md` Branch 1 assigns root folders to the consumer; `admin-fetchmerge/SKILL.md` Step 3 treats every non-`.spec/**` conflict as upstream-owned.
- **Ownership model silent at the collision point** — confirmed live: `architecture.md` `## Ownership Model` enumerates `/.claude/`, `/.spec/`, `<workspace>/` and never assigns co-owned repo-root artifacts.
- **Step 3's rule unreachable for co-owned files** — confirmed live: Step 2's `-X theirs` resolves conflicting hunks before Step 3's conflict resolution can fire.
- **Reference index propagates the two-zone framing** — confirmed live: the `admin-fetchmerge` row describes `.spec/**` preservation as the whole of consumer ownership.
- **Vocabulary resolution** — the issue's original "co-owned files" language is narrowed by this synthesis: the umbrella term is *protected root-artifact set*; *co-owned* applies only to `package.json`.

## Addendum Log

- 2026-07-13: Issue imported from portable seed `issues/open/merge-ownership-zones.md`; all seed anchors re-resolved against live surfaces, no divergence.
- 2026-07-13: Planning grill round 1 — operator settled preservation semantic, co-owned identification, merge mechanics, and enforcement form; decisions integrated into Decision Framing and checklist.
- 2026-07-13: Planning synthesis after two rebuttal rounds (operator-requested deeper debate) — brief rewritten into the binding decision: protected root-artifact set with three treatment classes, ownership-gated three-way manifest law with identity allowlist, single pre-commit merge transaction, dual lockfile regeneration, typed protected-root summary, and the merged fixture matrix.
