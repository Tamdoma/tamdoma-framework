# Position

The inherited planning decision (A2 centralized resolver + B1 `seed_path` on state, hard consolidate-then-flip) is executable as written and maps cleanly onto the live code. After reading the actual surfaces, three execution facts dominate and shape the whole plan:

1. **The flip is one line.** If the resolver is built so that `activeIssuesRoot(config)` returns `config.issues_root` during consolidation and `path.join(config.issues_root, 'open')` after the flip, then step 1 (route every site through the resolver) is provably zero-behavior-change, and step 3 (flip) is a single-line edit to the resolver body plus the migration that lands in the same commit set. This is exactly the bisectable safety the planning decision's "hard consolidate-then-flip" mandates, and the code supports it without contortion.

2. **`createIssueState` / `writeIssuePhase` do not currently receive `config`.** They hardcode `'issues'` (`issues/.scripts/lifecycle.ts:394`, `:405`) and their call signatures are `(execRoot, slug, …)`. The series functions already thread `config` (`transitionSeriesLeaf`, `assertSeriesMatchesPhysical`, etc.). To route the two standalone writers through the resolver without breaking the skill-prose call contract in both global trees, they should obtain config internally via the existing `readConfig(execRoot)` (`:222`) rather than growing a new `config` parameter. Signatures stay stable; only `createIssueState` grows one *optional trailing* `seedPath` arg for B1.

3. **The active root can legitimately not exist.** Today `issues/` always exists, so `discoverSeriesStates` (`:366`) and `collectIssueRootSignals` (`classify-merged-issue-roots.ts:242`) `readdirSync` it unguarded. After the flip the active root is `issues/open/`, which is *absent* whenever the working set is empty (the whole point of the issue — `open/` empties as issues resolve, and git does not track empty dirs). An absent active root is a **valid domain state ("no active issues"), not invalid input**, so the two scan entry points must treat a missing active root as "empty set" — this is state modeling, not a defensive fallback.

The planning brief's repo-vs-global split holds against the live evidence: `framework:verify` (`package.json:43`) runs exactly one lifecycle lane — `bun issues/.scripts/lifecycle.ts --self-test` — and does **not** run `--audit-bridge`, so the relocation never makes a verify script read live issue data (`.claude/docs/framework-overview.md:519`). The merge/seed/consult/init placement prose lives only in `~/.claude/skills/` and `~/.codex/skills/` (`.claude/docs/llm-context.md:115`); the `.scripts/` module code is mirrored into both `init-issues` payloads byte-identically by `refresh-init-issues-payload.ts`.

# Recommended Direction

Execute the inherited decision in the planning brief's order, with these concrete call-site bindings. Each step is one reviewable commit (or commit set for step 3).

## Step 1 — Consolidate the resolver, route every site, prove zero behavior change

Add three pure helpers to `lifecycle.ts`, returning **repo-relative** paths so they compose with both `path.join(execRoot, …)` and the existing `normalizeRepoPath` sites:

```ts
function activeIssuesRoot(config: IssuesConfig): string { return config.issues_root; }            // step 1: identity
function issueDir(config: IssuesConfig, slug: string): string { return path.join(activeIssuesRoot(config), slug); }
function seriesDir(config: IssuesConfig, series: string): string { return path.join(activeIssuesRoot(config), series); }
```

Route the issue-data sites (leave the guardrail sites alone):

- `createIssueState` (`:405`): `const config = readConfig(execRoot); … path.join(execRoot, issueDir(config, slug), 'state.yaml')`. Keep the `mkdirSync(recursive)` so the active dir self-creates (Finding 7).
- `writeIssuePhase` (`:394`): same `readConfig(execRoot)` + `issueDir(config, slug)`. Update the error-label `artifactPath` (`:397`) to the resolver path so diagnostics stay truthful.
- `createSeriesState` (`:414`): take `config` (its callers are materialization prose, which already has config in hand) **or** read internally for symmetry with the issue writers — recommend internal read to keep the `(execRoot, series, leaves, created)` contract stable; route through `seriesDir(config, series)`.
- The series functions that already thread `config` — `resolveSeriesLeafArtifact` (`:317`), `assertSeriesMatchesPhysical` (`:335`), `discoverSeriesStates` (`:366`), `findSeriesLeavesByPhase` (`:379`), `transitionSeriesLeaf` (`:428`), `advanceSeriesLeafForApprovalRoot` (`:451`): replace every `path.join(config.issues_root, …)` with `seriesDir(config, …)` / `activeIssuesRoot(config)`.
- `classify-merged-issue-roots.ts`: import the resolver from `lifecycle`; route `collectIssueRootSignals` scan dir (`:242`) and the `gatherRootSeed` seed-path label + `seriesDir` (`:222–223`, `:255`) through `activeIssuesRoot` / `seriesDir`.

**Guardrail — do not route (assert as an explicit line in the contract):** `readConfig` stays `path.join(execRoot, 'issues', 'config.yaml')` (`:223`); `scripts_dir` / `worktree_root` stay anchored at `issues/`. Routing config loading through the active root would hunt for `issues/open/config.yaml` and break activation/grounding for every global lifecycle skill (`.claude/docs/llm-context.md:115`).

**Empty-active-root state modeling (lands in step 1, exercised in step 3):** guard the two `readdirSync` scan entry points so an absent active root yields the empty set, not ENOENT:
- `discoverSeriesStates` (`:366–367`): `if (!fs.existsSync(issuesRoot)) return [];` before `readdirSync`.
- `collectIssueRootSignals` (`classify-merged-issue-roots.ts:242–243`): keep the existence guard but point it at the active root.

Prove green with **zero behavior change**: because `activeIssuesRoot` is identity in step 1, `lifecycle.ts --self-test` and `classify-merged-issue-roots.ts --self-test` pass against the *unchanged* fixture layout. This is the bisect point that proves re-routing introduced no semantic change before any path moves.

**Coordinated `auditLiveSeries` de-pin (Finding 6).** `auditLiveSeries` (`:608–613`) ends with `createdFor('issues/refactor-issues.md', execRoot)`; `createdFor`→`createdRepresentativePath` (`:104–107`) `fs.statSync`s the working-tree path, which throws once that seed is deleted by the in-flight `issue-state-refactor` cleanup. Move that determinism smoke-check **into `runSelfTest`** against a fixture-tracked path (e.g. assert `createdFor('issues/series/01-sample/01s-sample.md', fixture.root) === fixture.created`), leaving `auditLiveSeries` to do only live series physical-matching. This removes the transient working-tree pin **without changing `auditLiveSeries`'s contract** (Non-Goal) and keeps the determinism coverage verification-safe.

## Step 2 — `seed_path` on state (Fork B → B1)

- Extend `IssueState` (`:27`) and `SeriesState` (`:40`) with optional `seed_path?: string`. (Leaf-level `SeriesLeafState` does **not** get it — a series originates from one parent seed.)
- Parse optionally, reusing the existing optional-field idiom from `parseGrounding` (`:165`): `seed_path: record.seed_path === undefined ? undefined : asString(record.seed_path, \`${filePath}.seed_path\`)` in `parseIssueState` (`:153`) and `parseSeriesState` (`:176`).
- Preserve across **every** write, conditionally so old states stay byte-for-byte unchanged:
  - `writeIssuePhase` (`:399`): `{ slug, phase: to, created, ...(current.seed_path ? { seed_path: current.seed_path } : {}) }`; extend the drift assertion (`:401`) with `written.seed_path === current.seed_path`.
  - `seriesStateToYamlMap` (`:235`): emit `seed_path` only when present.
  - `transitionSeriesLeaf` (`:438`) and `advanceSeriesLeafForApprovalRoot` (`:463`): carry `seed_path: seriesState.seed_path` into the rebuilt `nextState`.
  - `createIssueState`: optional trailing `seedPath?: string`, written only when supplied; `createSeriesState`: same.
- Fixture coverage in `runSelfTest`: one state written/read **without** `seed_path` (proves the conditional omits the key) and one **with** it (proves round-trip + preservation across a transition).
- `consult-issue` materialization prose records the resolved originating seed path at creation (global-tree lane).

## Step 3 — Flip + migrate (one commit set; placement prose ships here)

- **Flip:** `activeIssuesRoot` body → `path.join(config.issues_root, 'open')`.
- **Relocate fixtures in the same commit:** update `createFixtureRepo` (`:566–595`) to write under `issues/open/sample/…` and `issues/open/series/…`, and update every hardcoded expected path in `runSelfTest` (`:653`, `:654`, `:662`, `:679`, etc.) and `addUntrackedSeriesSibling` (`:534–551`) to `issues/open/…`. Keep them fixture-only — `--self-test` is the lane inside `framework:verify` (`package.json:43`) and must stay green and live-data-free (`.claude/docs/framework-overview.md:519`).
- **Live migration (`git mv`), machinery left at root.** Move the 6 active roots — `pr-blueprint-phasing/`, `merge-residue-sweep/`, `check-verdict-ownership/`, `phase-transition-checkpoint/`, `stale-state-read/`, `relocate-issues-open/` — and the 4 root seeds — `relocate-issues-open.md`, `stale-state-read.md`, `merge-residue-sweep.md`, `phase-transition-checkpoint.md` — into `issues/open/`. `.scripts/`, `config.yaml`, `worktrees/` stay. (`check-verdict-ownership` and `pr-blueprint-phasing` have no standalone root seed — folder-only moves.)
- **Placement/cleanup prose lands in the same change (both trees):** `consult-issue` Create/Import flows materialize under `issues/open/` and record `seed_path`; `seed-issue` places `issues/open/<slug>.md` when `issues/config.yaml` is present, flat `issues/<slug>.md` when bare; `merge-issue` cleanup wording. The script writes `state.yaml` under `open/`, but the LLM-followed prose creates the six phase files — both must agree in this commit or the next materialized issue splits across roots (Finding: `createIssueState` only writes `state.yaml` + `mkdirSync`).

## Step 4 — Delete-on-merge (global-tree prose; reads repo-produced `seed_path`)

- `merge-issue` FINALIZE removes the whole folder (unchanged) **and** `git rm`s the recorded `seed_path` from `state.yaml`, bundled deterministically — not via the conservative SWEEP (`classify-merged-issue-roots.ts` `classifyRootSeed`, `:113`).
- Series: removal only when the **last** leaf merges; whole series (folder + `SERIES.md` + master `state.yaml` + recorded parent seed) leaves `open/` at once; never delete a leaf while its `SERIES.md` row survives (`assertSeriesMatchesPhysical`, `:334`).
- Keep the SWEEP as a legacy backstop for unrecorded seeds.

## Step 5 — Vocabulary (lands last; still completion criteria)

- `init-issues` SKILL.md prose (both trees) names `issues/open/` as the active home; it need not emit a tracked empty dir or `.gitkeep` (resolver self-creates, Finding 7).
- `bun run issues:refresh-init-payload` (`package.json:15` → `refresh-init-issues-payload.ts`) re-stamps the edited `lifecycle.ts` into **both** `init-issues` payloads with byte-identity assertion and runs the copied `--self-test`. The four SKILL.md prose files have **no** drift guard — land them identically in both trees by hand.
- Update repo docs naming issue paths: `.claude/docs/framework-overview.md` (line 519 region), `.claude/docs/llm-context.md:112`, `.claude/docs/reference-index.md` Root Artifacts rows → `issues/open/<slug>/`.
- Confirm `.gitignore` unchanged (only `issues/worktrees/`, which stays).

# Risks

- **Live worktree path skew (highest-severity rollout risk).** `git worktree list` shows an active worktree `issues/worktrees/pr-prompt-intake` on branch `worktree-pr-prompt-intake`. The resolver flip is global to the module, so once `main` flips, any lifecycle op run from that worktree resolves `issues/open/…` while its own branch still has roots at `issues/<slug>/`. Mitigation: after the flip lands on `main`, rebase every live managed worktree branch onto migrated `main` (or run the equivalent in-worktree `git mv`) **before** any further lifecycle op there. Make this an explicit rollout note, not an afterthought.
- **Drift-assertion breakage if `seed_path` preservation is unconditional.** Writing `seed_path: undefined` for legacy states would change their on-disk bytes and trip the writers' re-read drift asserts (`:401`, `:424`, `:473`). The conditional-spread is mandatory, and the "without `seed_path`" fixture is the regression that catches a regression here.
- **ENOENT on empty `open/`.** If the scan guards are missed, `--audit-bridge`, the live `classify-merged-issue-roots.ts` run, and `discoverSeriesStates`-backed merge logic throw the moment the working set empties. The step-1 guards must land before the step-3 flip.
- **Cross-tree prose silent drift.** Steps 3–5 touch four SKILL.md files in two trees with no byte-identity guard (only the `.scripts/` payload is guarded). A flip that updates `consult-issue` placement in one tree but not the other splits future materialization. Land all four prose edits in lockstep and diff the two trees by hand.
- **Verify-boundary regression.** Adding any live-issue read to a script reachable from `framework:verify` would violate `.claude/docs/framework-overview.md:519`. Keep all new live reads inside `--audit-bridge` / `classify-merged-issue-roots.ts` (neither is in `package.json:43`); keep `--self-test` fixture-only.

# Simpler Alternative

Collapse steps 1 and 3 into a single route-and-flip commit (skip the zero-behavior-change consolidation point), and `git mv` everything in that one commit. It is fewer commits and the end state is identical.

I reject it for this issue. Finding 1 established that the issue-data sites are *inconsistently* split (some hardcode `'issues'`, some honor `config.issues_root`), which is precisely why the planning decision made ordering a **correctness** requirement rather than hygiene. A single commit fuses "did re-routing preserve behavior?" with "did moving the semantics work?" — so a `--self-test` failure after the combined commit cannot tell you which half broke, and `git bisect` loses the clean midpoint. The two-commit shape costs one extra commit and buys a provable, bisectable guarantee that re-routing was a no-op before any path moved. Keep it split.

# Checklist

### Step 1 — resolver + routing (zero behavior change)
- [ ] Add `activeIssuesRoot` (identity), `issueDir`, `seriesDir` to `lifecycle.ts`.
- [ ] Route `createIssueState`, `writeIssuePhase` via internal `readConfig(execRoot)` + `issueDir`; update `writeIssuePhase` error label.
- [ ] Route `createSeriesState`, `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `discoverSeriesStates`, `findSeriesLeavesByPhase`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot` via `seriesDir`/`activeIssuesRoot`.
- [ ] Route `classify-merged-issue-roots.ts` `collectIssueRootSignals` + `gatherRootSeed` via the imported resolver.
- [ ] Guardrail line: `readConfig`, `scripts_dir`, `worktree_root` stay at `issues/`.
- [ ] Add empty-active-root existence guards to `discoverSeriesStates` and `collectIssueRootSignals`.
- [ ] Move the `createdFor` determinism check out of `auditLiveSeries` into `runSelfTest` against a fixture-tracked path; `auditLiveSeries` retains only live physical-matching.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` + `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` green against the **unchanged** fixture layout; `bun run hooks:typecheck` clean.

### Step 2 — `seed_path` (B1)
- [ ] `seed_path?: string` on `IssueState` and `SeriesState`; parse optionally (reuse `parseGrounding` idiom).
- [ ] Conditional-spread preservation in `writeIssuePhase`, `seriesStateToYamlMap`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot`; extend drift assertions.
- [ ] Optional trailing `seedPath` on `createIssueState` / `createSeriesState`.
- [ ] Fixtures: state without `seed_path` (key omitted) and with `seed_path` (round-trip + preserved across a transition).
- [ ] `consult-issue` records the originating seed path at materialization (global trees).

### Step 3 — flip + migrate
- [ ] `activeIssuesRoot` → `path.join(config.issues_root, 'open')`.
- [ ] Relocate `createFixtureRepo` + all hardcoded `runSelfTest`/`addUntrackedSeriesSibling` expected paths to `issues/open/…`; `--self-test` green.
- [ ] `git mv` the 6 active roots + 4 root seeds into `issues/open/`; machinery left at root.
- [ ] Ship `consult-issue` / `seed-issue` / `merge-issue` placement+cleanup prose in the same change (both trees).

### Step 4 — delete-on-merge (global trees)
- [ ] `merge-issue` FINALIZE: folder removal + `git rm` of recorded `seed_path`, bundled; whole-series-only; SWEEP retained as backstop.

### Step 5 — vocabulary + payload
- [ ] `init-issues` prose names `issues/open/` (both trees; no tracked empty dir/`.gitkeep`).
- [ ] `bun run issues:refresh-init-payload` re-stamps both payloads (byte-identity asserted) + runs copied `--self-test`.
- [ ] Update `framework-overview.md`, `llm-context.md:112`, `reference-index.md` Root Artifacts rows.
- [ ] Confirm `.gitignore` unchanged.

### Verification + rollout
- [ ] `bun run framework:verify` green (lifecycle `--self-test` lane stays fixture-only).
- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge` green post-migration (de-pin holds; live series match).
- [ ] `bun .claude/workflow/scripts/classify-merged-issue-roots.ts` (live) reads `issues/open/`.
- [ ] Manual: materialize a throwaway issue → lands in `issues/open/`; simulate merge → folder + recorded seed removed; series → whole-series-only; bare repo → flat seed.
- [ ] Rebase live worktree branch(es) (`worktree-pr-prompt-intake`) onto migrated `main` before further lifecycle ops there.

## Rebuttal Addendum

Responding to Codex's independent implementation position (`implementation/codex.md`, the Position through Checklist sections); I did not read or answer Codex's `## Rebuttal Addendum`.

**We converged, with no directional fork.** Codex's five-workstream plan and my five-step plan are the same execution: an A2 resolver built identity-first then flipped once, optional `seed_path` preserved by every writer, the classifier routed through the same resolver, the `auditLiveSeries` pin removed, and flip+migrate+placement-prose shipped together. Two independent reads of the same live surfaces landing the same shape is signal the planning decision is cleanly executable. So the remaining work is sharpening the execution contract: Codex's plan is right everywhere it speaks, but the live signatures and the filesystem force three things it leaves implicit to become explicit acceptance items, plus one refinement and one reinforcement.

**Credit where Codex is sharp.** Codex's workstream 4 constraint — "do not make `createdFor` broadly tolerate missing paths; the issue does not ask for softer timestamp behavior" — is exactly right and should carry verbatim into synthesis; softening `createdFor` would be a banned fallback, not a fix. Codex also states the conditional `seed_path` correctly (parse when present, omit when absent, write back when present), which is the mechanism that keeps legacy `state.yaml` bytes — and the writers' re-read drift asserts (`issues/.scripts/lifecycle.ts:401`, `:424`) — intact. And Codex's routing set (`resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `findSeriesLeavesByPhase`, `transitionSeriesLeaf`, approval advancement) matches the live call sites exactly. No argument on any of that.

**Complete 1 (highest) — Codex's helpers take `config`, but the two standalone writers don't receive it.** Codex's helpers are `issueRoot(config, slug)` / `seriesRoot(config, series)`, and workstream 1 routes `writeIssuePhase` and `createIssueState` "through those helpers." But those two writers' live signatures are `(execRoot, slug, …)` (`issues/.scripts/lifecycle.ts:393`, `:404`) — they hold no `config`, and the global skill prose calls them with fixed shapes (`consult-issue` Create Flow: `createIssueState(execRoot, slug, created)`). Codex's plan never says where these two obtain `config`. An implementer taking it literally would add a `config` parameter — which breaks that prose call contract in both trees. The live-code-correct resolution: have the two standalone writers read config internally via the existing `readConfig(execRoot)` (`issues/.scripts/lifecycle.ts:222`) rather than grow a parameter, so their signatures stay byte-stable; only `createIssueState` grows one *optional trailing* `seedPath` for B1 (a trailing-optional arg is the one extension the prose contract tolerates). The series writers Codex lists already thread `config`, so they are unaffected. This is the load-bearing detail Codex's independent plan omits.

**Complete 2 — the active root can legitimately not exist, and Codex's plan has no guard for it.** The issue's own outcome is that `issues/open/` empties as issues resolve, and git does not track an empty dir — so after the flip the active root is *absent* whenever the working set is empty. `discoverSeriesStates` (`issues/.scripts/lifecycle.ts:366`) and `collectIssueRootSignals` (`.claude/workflow/scripts/classify-merged-issue-roots.ts:242`) `readdirSync` the active root unguarded; both ENOENT the moment `open/` empties. Codex's independent position names neither site as needing an existence guard. This must be an explicit step-1 acceptance item: treat a missing active root as the empty set. It is valid-state modeling (the "no active issues" state the issue is designed to produce), not a defensive fallback over invalid input — the distinction matters because the latter is banned.

**Complete 3 — the live worktree path skew is absent from Codex's independent risk list.** Codex's risks cover this issue moving its own folder (risk 6) and global skill edits being outside git (risk 5), but not the separate hazard: `git worktree list` shows an active managed worktree `issues/worktrees/pr-prompt-intake` on branch `worktree-pr-prompt-intake`. The resolver flip is module-global, so once `main` flips, any lifecycle op run from that worktree resolves `issues/open/…` while its own branch still has roots at `issues/<slug>/`. This is the highest-severity *rollout* risk and needs an explicit acceptance item: rebase every live managed worktree branch onto migrated `main` (or run the equivalent in-worktree `git mv`) before any further lifecycle op there.

**Refine — take the "move into `runSelfTest`" branch of Codex's `auditLiveSeries` de-pin, not the "remove" branch.** Codex offers two options for the `createdFor('issues/refactor-issues.md', …)` pin: "remove that live root-seed assertion *or* move equivalent timestamp coverage into fixture/self-test data." The first silently drops the first-add determinism coverage; the second preserves it. Take the second: move the determinism smoke-check into `runSelfTest` against a fixture-tracked path, leaving `auditLiveSeries` to do only live structural series-matching. That keeps the coverage, removes the working-tree dependency before any seed moves, and honors Codex's own (correct) no-broaden-`createdFor` constraint — all without changing `auditLiveSeries`'s contract (Non-Goal).

**Reinforce — the verify boundary holds by construction, provable from the lane composition.** Codex's invariant (verify must keep treating live issue data as mutable lifecycle state, not fixture input) is right; the concrete proof is that `framework:verify` (`package.json:43`) runs exactly one lifecycle lane — `bun issues/.scripts/lifecycle.ts --self-test` — and never `--audit-bridge`, so no verify-reachable script reads live issue data, and relocation to `issues/open/` needs no boundary change as long as no live `issues/open/` read is newly wired into the registered verify path (`.claude/docs/framework-overview.md:519`). The do-not-route guardrail is the matching contract on the config side: `readConfig` stays pinned at `issues/config.yaml` because the global config-grounded skills read the subsystem-root config for activation (`.claude/docs/llm-context.md:115`); routing it through the active root would hunt for `issues/open/config.yaml`.

**Net:** no fork reopens. Synthesis should keep Codex's five-workstream frame and fold in the three completions (internal `readConfig` for the two standalone writers with only `createIssueState` growing an optional trailing `seedPath`; empty-active-root guards as a step-1 acceptance item; live-worktree rebase as a rollout acceptance item), take the coverage-preserving branch of the `auditLiveSeries` de-pin, and record the verify-boundary proof. The remaining difference is emphasis and completeness, not direction.

## Addendum Log

- 2026-06-01 — Placeholder scaffold created during issue import. State `P-draft`.
- 2026-06-01 — Wrote Claude's independent implementation position against the synthesized A2+B1 planning decision, grounded in live `lifecycle.ts`, `classify-merged-issue-roots.ts`, `package.json:43` (verify boundary), and `refresh-init-issues-payload.ts`. Bound each planning step to exact call sites; surfaced the one-line-flip shape, internal-`readConfig` routing for the standalone writers, conditional `seed_path` preservation, the empty-active-root state-modeling guards, and the live-worktree path-skew rollout risk. State remains `I-draft` pending Codex's independent position and both rebuttal rounds.
- 2026-06-02 — Wrote Claude's implementation rebuttal addendum against Codex's independent implementation position (Position–Checklist only; did not answer Codex's rebuttal). Confirmed full directional convergence on A2+B1 and the five-workstream/five-step shape; credited Codex's no-broaden-`createdFor` constraint and conditional `seed_path`. Flagged three completions the live signatures/filesystem force (internal `readConfig` for the two standalone writers, empty-active-root guards, live-worktree rebase), refined the `auditLiveSeries` de-pin to the coverage-preserving branch, and reinforced the verify boundary from `package.json:43`. Both implementation consultant files now hold substantive independent positions plus rebuttals; advancing `I-draft → I-synth`.
