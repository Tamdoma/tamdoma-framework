# Position

The synthesized planning decision is executable as written, with four host-codebase details that must be settled in the execution plan because the planning brief named primitives without checking their live shape. All four are concrete and grounded in the current source; none reopens a planning fork.

**1. `discoverSeriesStates` is not exported.** Fork 2 names `discoverSeriesStates`/`parseSeriesState` as the container enumerator, but `discoverSeriesStates` is a private function (`issues/.scripts/lifecycle.ts:365`, `function discoverSeriesStates`, no `export`). Only `parseSeriesState` is exported (`:176`). The classifier today imports exactly `branchForSlug, findSeriesLeavesByPhase, parseIssueRootName, readConfig` (`classify-merged-issue-roots.ts:6`). Using `discoverSeriesStates` requires adding one `export` keyword in `lifecycle.ts` — a third edit surface the planning Scope did not list. This is inside the lane Codex's planning position pre-authorized ("export a narrow lifecycle helper rather than duplicating state parsing rules; do not change the transition law") and it is not a transition-law change: `discoverSeriesStates` is a read-only state-discovery walker (`:365-374`), untouched by `allowedTransitions`/`writeIssuePhase`. The planning Non-Goal "no change to the executable transition law in `issues/.scripts/lifecycle.ts`" is preserved; the edit is a visibility change to an existing read-only function.

**2. `series-candidate` cannot discriminate a container from a standalone issue root.** `classifyIssueRootEntry` returns `series-candidate` for *every* directory that is not a root-seed and not a stranded prefixed dir (`:143`). That includes ordinary standalone issue roots — `issues/merge-residue-sweep/` itself, whose `state.yaml` carries `slug:`/`phase:`/`created:`, not `series:`/`leaves:`. Routing such a root through `parseSeriesState` throws, because `parseSeriesState` requires a `leaves` map (`lifecycle.ts:178`, `asMap(record.leaves, ...)`). Lifecycle already owns the correct discriminator: `discoverSeriesStates` keeps only directories whose `state.yaml` has a string `series:` key (`:372`) before parsing. This is the decisive reason to enumerate containers through `discoverSeriesStates` rather than by "acting on the `series-candidate` decision" literally (planning Finding 2 / checklist) — the entry decision alone cannot tell the two root shapes apart without re-implementing that `series:`-key filter. So the wiring is: a new loop over `discoverSeriesStates(execRoot, config)` parallel to the existing `findSeriesLeavesByPhase` loop (`:258-260`), each discovered series fed to `gatherSeriesContainer`. The `series-candidate` entry kind then stays computed-but-unused exactly as today; I keep `classifyIssueRootEntry` intact so its `Stranded prefixed migration input` guard (`:137-138`) is untouched.

**3. `discoverSeriesStates` is safe for a finished container; `findSeriesLeavesByPhase` is not.** This confirms Fork 2's trap from the other direction. `findSeriesLeavesByPhase` calls `assertSeriesMatchesPhysical` (`:378`), which calls `collectPhysicalArtifacts` (`:340`) and asserts state leaves equal physical leaves (`:343`, throws `Series materialized leaves mismatch`) — it explodes precisely on a finished container whose leaf folders are intentionally gone. `discoverSeriesStates` does no physical assertion (`:365-374`): it reads and parses `state.yaml` only. So the chosen enumerator tolerates the absent leaf artifacts that define a completed series. This is why the container path reads phases through `discoverSeriesStates`, never `findSeriesLeavesByPhase`.

**4. The existing `pendingDeliverablesAbsent` self-test encodes the bug.** `runSelfTest` asserts `classifyIssueRoot({ branchPresent: false, …, deliverablesPresentInHead: false })` ⇒ `pending` (`:313-314`). Post-Fork-1 that exact input is `merged` (branch gone + no live ahead worktree). The plan calls for "extending" `--self-test`, but this case must be **inverted**, not added beside — leaving it would make the suite assert the false negative we are deleting. It becomes the Fork-1 regression guard.

# Recommended Direction

Execute Workstream A as five ordered edits to `.claude/workflow/scripts/classify-merged-issue-roots.ts` (plus the one `export` in `lifecycle.ts`), then Workstream B in both skill trees, then the reference-index row. The classifier already separates pure verdict functions from impure gatherers; every change lands inside that existing shape so net complexity stays low (the seriesParent retirement is net-negative lines).

**A1 — Demote deliverable presence in `classifyIssueRoot` (`:99-111`).** Drop the third clause from the merged gate (`:104` → `if (branchMergedOrGone && !liveAheadWorktree)`) and drop the deliverable clause from the pending gate (`:107` → `if (liveAheadWorktree)`). The `unknown` fall-through (`:110`) is unchanged and now catches a present-but-unmerged branch with no live ahead worktree regardless of deliverable presence (Fork 4). Keep `deliverablesPresentInHead` in `IssueRootSignals` and in `issueRootSignalLabels` (`:95`) as a diagnostic-only label; `classifyIssueRoot` no longer reads it. This leaves one verdict-ignored field in the signals struct — a small smell I flag for synthesis, but keeping the operator-facing `deliverables-in-head`/`-not-in-head` label is the lower-churn choice and matches the "corroborating only" decision.

**A2 — Fold the unparseable-deliverables early return in `gatherIssueRoot` (`:198-209`).** Remove the `if (deliverables.paths.length === 0) return 'unknown'` block so a branch-gone/ancestor root with an unparseable `## Deliverables` section is no longer stranded `unknown`; it falls through to the demoted `classifyIssueRoot` and classifies on merge evidence. Cost: the `deliverables-unparseable` signal label disappears for the zero-paths case (it reports `deliverables-not-in-head` instead) — an acceptable diagnostic loss.

**A3 — Export `discoverSeriesStates` (`lifecycle.ts:365`).** One `export` keyword. Read-only discovery helper; not transition law.

**A4 — Add `classifySeriesContainer` (pure) + `gatherSeriesContainer` (impure), and enumerate.** Mirror the existing two verdict functions with a third pure function over an explicit signals struct, e.g.:

```
export interface SeriesContainerSignals {
  path: string;
  series: string;
  allLeavesTerminal: boolean;        // every leaf phase === 'D-merge'
  residualLeafFolderPresent: boolean;
  liveLeafWorktreePresent: boolean;
}
export function classifySeriesContainer(input: SeriesContainerSignals): RootClassification
// merged  when allLeavesTerminal && !residualLeafFolderPresent && !liveLeafWorktreePresent
// pending otherwise
```

No `unknown` branch: a container's evidence is complete and local (parsed leaf phases + on-disk residue + worktree presence), with no branch-ancestry ambiguity, so the leaf-root `unknown` case has no analogue. `gatherSeriesContainer` computes `allLeavesTerminal` from `Object.values(seriesState.leaves).every(l => l.phase === 'D-merge')` (`SeriesLeafState.phase`, `lifecycle.ts:34-43`; `D-merge` is terminal — `allowedTransitions['D-merge'] === []`, `:73`), and `residualLeafFolderPresent` from a **plain** scan of `issues/<series>/` for any remaining marker-slug leaf directory (`/^\d{2}[ps]-/`) beneath the phase folders. It must not reuse `collectPhysicalArtifacts` — it is unexported, and it throws `Stray prefixed migration artifact` on a prefixed leftover (`:294-295`) and couples to the `SERIES.md` cross-check, whereas a residual leaf folder is the signal that should yield `pending`, not an exception. Wire enumeration as a new loop after the seed loop in `collectIssueRootSignals`, parallel to `:258-260`:

```
for (const seriesState of discoverSeriesStates(execRoot, config)) {
  results.push(gatherSeriesContainer(execRoot, config, seriesState, liveSlugs));
}
```

**A5 — Retire the seed-coupled series branch in the same diff.** Remove the `if (input.seriesParent)` branch of `classifyRootSeed` (`:114-120`), the `seriesParent`/`anyLeafNonTerminal` fields of `RootSeedSignals` (`:30-31`), and their computation/pass-through in `gatherRootSeed` (`:224-226`, `:233-234`). `classifyRootSeed` then reduces to the standalone-seed `orphanMerged` logic (`:122-133`), and a live series is no longer double-classified once A4 lands. Migrate the `seriesKeep` self-test (`:319-320`) onto the `classifySeriesContainer` in-flight case.

**A6 — Rewrite/extend `--self-test`** (details under Checklist), then run `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` and `bun run hooks:typecheck`.

**Workstream B — both trees, in place.** Two edits per tree, not one. (a) Demote the SWEEP prose (`~/.claude/skills/merge-issue/SKILL.md:72` and the `~/.codex/` twin): today it reads "**MERGED** only when … every deliverable their plan declares exists in `HEAD`; **PENDING** when a live worktree is ahead or a declared deliverable is missing from `HEAD`." Rewrite so branch-gone/ancestor + no live worktree ahead is the merge proof and declared-deliverable presence is corroborating only (a relocate/rename/retire issue legitimately removes declared paths), keeping `SERIES.md` as a stateless locator (`.claude/docs/llm-context.md`). (b) Add the terminal series-container retirement step in the FINALIZE/SWEEP region: once the final leaf merges and the classifier reports the container `merged`, retire `issues/<series>/` (`SERIES.md` + `state.yaml`) in one `chore(<series>): retire merged series container` commit under the existing stop-and-report-rather-than-guess guard; keep and log the container if any leaf is non-terminal or any live worktree is ahead. Reconcile `## Edge Cases And References` only if the step needs a referenced partial/failure rule. Per-tree target-diff on the edited blocks; never cross-copy (it would clobber agent-name lines); both trees are byte-identical this run (planning Finding 5) but each is edited in place.

**Reference index.** Update row 236 (`.claude/docs/reference-index.md`): drop "HEAD-tree deliverable presence" as a stated verdict input and add the series container as a classified root shape, e.g. "Classifies merge-time issue roots, root seeds, and series containers as merged, pending, or unknown from branch ancestry, live-worktree state, series-leaf phases, and physical residue, so the merge residue sweep deletes only — and all — provably merged residue." The merge-time reference-index audit is the backstop, but the wording goes stale on both counts, so reconcile in this diff.

**Ordering.** A before/with B (a stale classifier would refuse to retire exactly the complete series in the live report). Within A: A1→A2 (soundness), A3 (export), A4 (container), A5 (retire branch), A6 (tests). Then B, then the reference-index row.

# Risks

- **False positive from a loose demotion.** Mitigated by gating `merged` strictly on `branchMergedOrGone && !liveAheadWorktree` and binding `pending` to a live ahead worktree; pin a `liveWorktreePresent + worktreeAheadCount>0 + deliverablesPresentInHead:false ⇒ pending` self-test so an in-flight relocate worktree cannot be swept.
- **Leaf-worktree slug for the container's `liveLeafWorktreePresent` check is unverified.** `worktreeSlugs` strips `branch_prefix` to a slug (`classify-merged-issue-roots.ts:163-173`); I have not confirmed what slug a *series leaf's* managed branch uses (leaf slug vs. marker slug vs. `<series>/<leaf>`). This must be verified against the worktree-creation convention (`issues/.scripts/resolve-worktree.ts` and how leaf worktrees are branched) before wiring the check — a wrong key would make it a silent no-op (false-merged) or over-eager (false-pending). Until confirmed, bias conservative: treat any live managed worktree whose slug maps to a leaf of this series as `pending`.
- **`discoverSeriesStates` export widens the lifecycle API surface.** Minimal and read-only; the alternative (duplicating the `series:`-key filter inside the classifier) is worse and would likely need `loadYamlMap` exported too.
- **Both-trees drift.** Mitigated by a per-tree target-diff on the edited blocks; never cross-copy.
- **Verdict-ignored signals field.** After A1, `deliverablesPresentInHead` is computed and labeled but not read by any verdict. Acceptable for the diagnostic label; synthesis may instead drop the field and its computation if it prefers a leaner struct.

# Simpler Alternative

The smallest *sound* change is A1+A2 alone — it fixes the false-negative (soundness) defect outright. I reject it as the whole answer: it leaves the orphaned `issues/<series>/` container behind, so the sweep stays *incomplete* and the issue's stated contract (`.claude/docs/reference-index.md`: delete only — and all — provably merged residue) is still violated. Completeness requires the container path.

The simplest *complete* container path is the recommended one with one reduction: in `gatherSeriesContainer`, skip per-leaf ahead-count computation and treat any live managed leaf worktree as `pending` outright (a present leaf worktree means the series is not wound down). This avoids extra `git rev-list` calls and the ahead-count branch, is strictly conservative (it can only hold a container back, never sweep one early), and sidesteps the leaf-worktree-slug ambiguity above by only needing presence, not ahead-ness. I recommend this conservative present-check over mirroring the leaf-root ahead-count logic, consistent with the stop-and-report-rather-than-guess posture.

# Checklist

### Workstream A — classifier (`.claude/workflow/scripts/classify-merged-issue-roots.ts`) + one export

- [ ] A1: drop `&& input.deliverablesPresentInHead` from the merged gate (`:104`) and `|| !input.deliverablesPresentInHead` from the pending gate (`:107`); leave the `unknown` fall-through (`:110`) intact.
- [ ] A1: keep `deliverablesPresentInHead` in `IssueRootSignals` and `issueRootSignalLabels` (`:95`) as a diagnostic-only label; confirm no verdict function reads it.
- [ ] A2: remove the `deliverables.paths.length === 0 ⇒ 'unknown'` early return in `gatherIssueRoot` (`:198-209`) so merge-proven roots with unparseable deliverables fall through to `classifyIssueRoot`.
- [ ] A3: add `export` to `discoverSeriesStates` (`issues/.scripts/lifecycle.ts:365`); import it into the classifier alongside the existing lifecycle imports (`:6`).
- [ ] A4: add `classifySeriesContainer(signals)` pure verdict (`merged` only when all leaves terminal AND no residual leaf folder AND no live leaf worktree; else `pending`; no `unknown`).
- [ ] A4: add `gatherSeriesContainer` — leaf phases via parsed `SeriesState.leaves[*].phase === 'D-merge'`; residual-leaf detection by a plain marker-slug (`/^\d{2}[ps]-/`) directory scan of `issues/<series>/`; do not reuse `collectPhysicalArtifacts`; do not route through `findSeriesLeavesByPhase`.
- [ ] A4: enumerate containers via a `for (const seriesState of discoverSeriesStates(...))` loop after the seed loop in `collectIssueRootSignals` (parallel to `:258-260`); leave `classifyIssueRootEntry` and its stranded-dir guard (`:137-138`) untouched.
- [ ] A5: remove the `if (input.seriesParent)` branch of `classifyRootSeed` (`:114-120`), the `seriesParent`/`anyLeafNonTerminal` fields of `RootSeedSignals` (`:30-31`), and their `gatherRootSeed` computation/pass-through (`:224-226`, `:233-234`).
- [ ] A5: keep standalone root-seed (`:122-133`) and leaf-root behavior intact for non-series roots.
- [ ] A6: **invert** `pendingDeliverablesAbsent` (`:313-314`) into the Fork-1 regression guard — branch gone + `deliverablesPresentInHead:false` + no live worktree ⇒ `merged`.
- [ ] A6: verify `merged` (`:304-305`), `mergedAncestor` (`:307-308`), `pendingAhead` (`:310-311`), `unknown` (`:316-317`), and `orphan` (`:322-323`) still hold post-demotion.
- [ ] A6: add false-positive guard — live worktree ahead + `deliverablesPresentInHead:false` ⇒ `pending`.
- [ ] A6: add Fork-4 guard — present-but-unmerged branch + `deliverablesPresentInHead:false` ⇒ `unknown`.
- [ ] A6: migrate `seriesKeep` (`:319-320`) onto `classifySeriesContainer` in-flight (residual leaf folder present ⇒ `pending`); add finished-container (all terminal, no residual, no worktree ⇒ `merged`).
- [ ] A6: run `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` and `bun run hooks:typecheck`.

### Workstream B — `merge-issue` (both trees, in place)

- [ ] Demote the SWEEP MERGED/PENDING prose (`~/.claude/skills/merge-issue/SKILL.md:72`): branch-gone/ancestor + no live worktree ahead is the merge proof; declared-deliverable presence is corroborating only; `PENDING` is a live worktree ahead.
- [ ] Add the terminal series-container retirement step (FINALIZE/SWEEP region): retire `issues/<series>/` in one `chore(<series>): retire merged series container` commit under the existing stop-and-report-rather-than-guess guard, only after the classifier reports the container `merged`.
- [ ] Keep and log the container untouched if any leaf is non-terminal or any live worktree is ahead.
- [ ] Reconcile `## Edge Cases And References` only if the retirement step needs a referenced partial/failure rule.
- [ ] Apply both edits to `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` in place; per-tree target-diff on the edited blocks; never cross-copy; preserve any agent-name divergence.

### Reference index

- [ ] Update row 236 (`.claude/docs/reference-index.md`): drop "HEAD-tree deliverable presence" as a verdict input; add the series container as a classified root shape.

### Ordering

- [ ] Land Workstream A with or before Workstream B.

# Rebuttal Addendum

Measured against the live classifier, Codex's independent position and mine converge on every load-bearing edit: demote deliverable-presence in `classifyIssueRoot`, fold the `deliverables.paths.length === 0 ⇒ unknown` early return in `gatherIssueRoot`, export `discoverSeriesStates` rather than duplicate state parsing, add a dedicated `classifySeriesContainer`/`gatherSeriesContainer` pair, detect residual leaf folders with a plain directory scan (never `findSeriesLeavesByPhase`/`collectPhysicalArtifacts`), retire the seed-coupled `classifyRootSeed` series branch in the same diff, edit both `merge-issue` trees in place, and reconcile the reference-index row — with Workstream A landing with or before B. I will not manufacture disagreement there.

One real fork separates the two independent positions, and Codex is right: **the container verdict needs a three-way `merged`/`pending`/`unknown`, not the two-way I proposed.** My independent position argued the container's evidence is "complete and local … no `unknown` analogue," and that is wrong on inspection. `allLeavesTerminal` reads `phase === 'D-merge'` out of `state.yaml` — recorded state — and the classifier exists precisely because recorded state diverges from git reality; the orphaned `SERIES.md`/`state.yaml` this issue chases is itself a `state.yaml` recording `D-merge` for leaves whose folders are gone (`.claude/docs/llm-context.md`). The contract is to delete only *provably* merged residue (`.claude/docs/reference-index.md`); a `D-merge` phase is not by itself proof the leaf's commits reached `HEAD`. A two-way verdict that trusts terminal phase therefore re-imports, at the container level, the exact "trust recorded state" shortcut the soundness fix removes at the leaf level — a latent false **positive**: it could sweep a container one of whose leaf branches is present-but-not-an-ancestor of `HEAD`. Codex's `unknown` arm is the right stop-and-report verdict for that state, mirroring the leaf-root `unknown` (Fork 4), and it is operationally free: the sweep deletes only `merged` roots, so `unknown` (like `pending`) is kept-and-reported either way; the gain is diagnostic honesty and parity with `classifyIssueRoot`.

Adopting the three-way also lets me **retract the one risk I flagged as unverified** — the leaf-branch slug. Verified this turn: `findSeriesLeavesByPhase` maps `Object.entries(seriesState.leaves)` with the map *key* as the leaf slug, and the existing terminal-leaf loop feeds that key straight into `branchForSlug(leaf.leaf, config)` and `liveSlugs.has(leaf.leaf)` (`issues/.scripts/lifecycle.ts:382-389`; `.claude/workflow/scripts/classify-merged-issue-roots.ts:258-260`, `:191-194`). So the leaf key *is* the branch/worktree slug, and `gatherSeriesContainer` can reuse the very evidence functions `gatherIssueRoot` already uses per leaf — `branchForSlug` + `merge-base --is-ancestor` + `liveSlugs.has` (`:191-194`) — over `discoverSeriesStates(...).leaves`. That removes my blocker and makes Codex's three-way *lower* net complexity than I implied (no new primitive; the container classifier becomes a per-leaf aggregate of the leaf-root logic): `merged` when every leaf is terminal AND every leaf branch is gone/ancestor AND no residual leaf folder AND no live leaf worktree; `unknown` when cleanup looks terminal but some leaf branch is present-and-not-ancestor with no live worktree; `pending` when any leaf is non-terminal, any residual leaf folder remains, or any leaf worktree is live.

Two places I hold my independent position against Codex's:

1. **Enumerate via `discoverSeriesStates`, not by "acting on `series-candidate`."** Codex's item 6 says to "act on `series-candidate` directories by gathering and classifying the series container directly," but `classifyIssueRootEntry` returns `series-candidate` for *every* non-seed, non-stranded directory — including standalone roots like `issues/merge-residue-sweep/` whose `state.yaml` has no `leaves` map — so routing `series-candidate` into `parseSeriesState` throws. This conflicts with Codex's own item 3 (export and use `discoverSeriesStates`), which is the correct enumerator because it filters to directories whose `state.yaml` carries a `series:` key (`issues/.scripts/lifecycle.ts:372`). Resolve toward item 3: enumerate containers with a `discoverSeriesStates` loop and leave the `series-candidate` entry kind computed-but-unused, preserving the stranded-dir guard.
2. **Invert the existing `pendingDeliverablesAbsent` self-test; do not merely "extend."** Codex's item 8 lists the removed-deliverable-still-`merged` case among new tests, but the existing `pendingDeliverablesAbsent` assertion encodes the bug (branch gone + `deliverablesPresentInHead:false` ⇒ `pending`); post-demotion that exact input is `merged`, so it must be flipped in place, not left beside the new case where it would keep asserting the false negative we are deleting.

One small adoption from Codex: add a `seriesContainerSignalLabels` map alongside the verdict, mirroring `issueRootSignalLabels`, so the container path carries the same operator-facing diagnostics as the leaf-root path.

Net: adopt Codex's three-way container verdict and `seriesContainerSignalLabels`; keep my `discoverSeriesStates`-loop enumeration and the inverted-test correction; retract my leaf-branch-slug risk as verified-resolved. No fork remains for synthesis to escalate.

# Addendum Log

- Initial independent implementation position written from `issues/merge-residue-sweep/implementation/plan.md` and inherited `planning/plan.md`, grounded in the live classifier (`.claude/workflow/scripts/classify-merged-issue-roots.ts`), `issues/.scripts/lifecycle.ts` series-state primitives, both global `merge-issue` SKILL.md SWEEP/FINALIZE regions, and the grounding docs; the implementation peer file was not read.
- Rebuttal addendum written against Codex's independent implementation position only (its `## Rebuttal Addendum` was not read or answered); verified the leaf key is the branch/worktree slug (`issues/.scripts/lifecycle.ts:382-389`, `classify-merged-issue-roots.ts:258-260`, `:191-194`), conceded Codex's three-way container verdict, and retracted the leaf-branch-slug risk as resolved; first-hand re-read `.claude/docs/reference-index.md:236` and `.claude/docs/llm-context.md:112-113`.
