# Position

The approved planning decision (all five gates) is sound and host-fit; this is an execution position, not a re-litigation. Judged against the live module and scripts, the work is concrete and small, but three planning *contracts* under-specify an execution seam, and two live couplings are sequencing hazards that will silently break `--self-test` if taken in the wrong order. This position pins concrete signatures, takes a stance on the three open seams, and orders the work so the module is correct before anything imports it.

Grounding (read this pass, peer file not read): `issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `.claude/workflow/scripts/classify-merged-issue-roots.ts`, `.claude/docs/framework-overview.md:515-519`, `package.json:11-14`, `~/.claude/skills/merge-issue/scripts/resolve-worktree.ts`.

Three execution-level seams the gates leave open, with my stance:

1. **Who owns the physical rename in a series transition.** Gate 3 (approved) puts the `state.yaml` write and the `SERIES.md` State-cell write inside a module writer, and leaves the existing rename in skill prose. I will honor that boundary, but I recommend the writer take the **clean-name as an argument and write `SERIES.md`'s File-path column from the post-rename physical name**, so the module never computes a name and never disagrees with the rename. The rename stays a prose/git action that runs *before* the writer; the writer reads the now-current physical artifact and makes the two text files match it. (Folding the rename itself into the module is a stronger no-drift guarantee but exceeds the approved Gate-3 boundary — raised in Risks, not adopted unilaterally.)

2. **Scope of the `=== 'D-merge'` discovery move (Gate 2).** Gate 2 says move the phase-value discovery to `state.yaml` "now." Live reality (`classify-merged-issue-roots.ts:241-250`): the only D-merge roots discovered today are **series leaves** (the walk recurses through the unprefixed series folder and matches `D-merge-NNs-…` leaf files); series leaves have a readable master `state.yaml`. Standalone `issues/D-merge-<slug>/` roots have **no per-issue `state.yaml`** in the bridge era and would need a backfill to be discoverable by field — and a backfill is leaf-04 migration scope (Non-Goals). I recommend **moving the D-merge value read to `state.yaml` for series-leaf roots this leaf, and keeping the bridge prefix parser for standalone-root D-merge discovery**, recording the per-issue-`state.yaml` backfill as an explicit leaf-04 dependency. This satisfies "no read derives *operational state* from a name" for every root that has a field to read, without dragging migration forward. Flagged for synthesis because it narrows Gate 2's "now."

3. **`yaml.dump` fidelity (Gate 3).** The module is `yaml.load`-only today (`:6,94-96`); the writer adds the first `yaml.dump`. Live `state.yaml` uses inline-flow leaf maps (`read-cutover: { phase: …, created: … }`); default `yaml.dump` re-emits **block** style and may re-quote the ISO `created`. Logical preservation (approved) permits this, but a plain round-trip will reformat the whole file. I recommend passing `yaml.dump` options to keep the leaf maps in flow style and force-quote `created`, so the only diff at a transition is the one changed phase token. This keeps the bridge invariant's diffs reviewable and avoids a parse hazard (see Risk R2).

# Recommended Direction

Ordered so each step's dependency already exists when it runs. Both skill trees land together per surface (parity is a hard constraint, `planning/plan.md` Findings).

**Step 1 — Module writer + audit lane + self-test (`issues/.scripts/lifecycle.ts`).** Do this first; Steps 4–6 import it.
- Add `writeIssuePhase(execRoot, slug, to)`: read `issues/<slug>/state.yaml`, `parseIssueState`, assert `isAllowedTransition(current.phase, to)`, re-dump with `phase: to`, preserve `slug` and `created` byte-identically as values, LF + trailing newline. Throw on illegal transition naming `{artifactPath, from, to, stateFilePath}` — no success-shaped return.
- Add `transitionSeriesLeaf(execRoot, config, series, leaf, to)`: read `issues/<series>/state.yaml`, `parseSeriesState`, assert `isAllowedTransition(leaves[leaf].phase, to)`, then write **both**: `leaves[leaf].phase = to` in the master `state.yaml`, and the matching `SERIES.md` row's State cell + File-path column (the module owns the table edit — reuse the existing `parseSeriesRows` shape at `:202-224`; do not hand-roll a second table parser in prose). Validate everything before the first write; surface that the two-file write is sequential, not atomic, and is covered post-hoc by the invariant (Risk R3).
- Add `--audit-bridge` to `runCli` (`:358-364`): extract the live-series loop currently inlined in `runSelfTest` (`:345-351`) into `auditLiveSeries(execRoot)` and call it from both `--self-test` and `--audit-bridge`. Replace the hardcoded `['issue-state-refactor','pr-blueprint-phasing']` with dynamic discovery of `issues/*/state.yaml` files carrying a `series:` key, so the lane audits whatever series exist. Zero new files.
- Extend `runSelfTest` (`:321-356`): write→read round-trip for both writers; illegal-transition rejection; series-table update reflected in both `state.yaml` and `SERIES.md`; `created` re-emits as a quoted string that `asString` re-reads (R2); `assertSeriesMatchesPhysical` still green on both live series after a simulated transition+revert on a temp fixture.

**Step 2 — Gate-1 boundary amendment (`.claude/docs/framework-overview.md:519`).** Amend the one-sentence boundary to carve out exactly the two registered Root Artifacts: verify-wired scripts MAY `import` `issues/.scripts/lifecycle.ts` and `issues/config.yaml` as pure law/code, but MUST NOT source live `issues/<slug>/state.yaml`, live issue folders, `SERIES.md` rows, or root seeds as canonical fixtures. Name only those two paths as import-permitted. No `.claude/workflow/scripts/lifecycle-law.ts` shim.

**Step 3 — Framework scripts (`.claude/workflow/scripts/`).**
- In `classify-merged-issue-roots.ts`: delete the local `ISSUE_STATE_PREFIXES` (`:41-43`), `parseIssueRootName` (`:51-59`), and the literal `worktree-${slug}` (`:187`); import `parseIssueRootName`, `ISSUE_PHASES`, `branchForSlug` from the module.
- **Coupling hazard (must be in this step):** `lifecycle.ts:276-289` `assertLegacyParserParity` `require()`s `classify-merged-issue-roots.ts`'s `parseIssueRootName`. Once Workstream B deletes that export, the module self-test throws on a missing function. Resolve by removing `assertLegacyParserParity` and its call (`:344`) in the same change — its job (proving the duplicate matched) is complete the moment the duplicate is gone.
- Move the **phase-value** read (`named.state === 'D-merge'`, `:247`) to a `state.yaml`-backed phase resolution for series-leaf roots; keep `parseIssueRootName` as the **identity/shape** parser for the `named === null` recursion (`:245-246`) and the seed-scan (`:260-262`). Keep standalone-root D-merge on the bridge parser (Position §2); record the leaf-04 hand-off.
- In the four verify-wired scripts (`contracts-verify.ts`, `audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, per `package.json:11-14`): import the module's law where they re-derive lifecycle facts; touch only what re-implements the law.
- Add the "no verify-wired script reads live issue *data*" scan (law-import allowed, data-read forbidden) proving the amended Gate-1 boundary.

**Step 4 — Skill-local scripts, both trees (`merge-issue/scripts/`).** Add the Gate-4 resolver once and reuse it across the three scripts: `git rev-parse --show-toplevel` → read `<root>/issues/config.yaml` via `parseIssuesConfig` → `await import(<root>/<scripts_dir>/lifecycle.ts)`. Fail loud (repo root, expected config path, expected module path, invoking script) on any miss; no convention-path fallback, no legacy prefix-parser fallback. Rewire `merge-branch.ts`/`auto-commit-if-dirty.ts` to use `branchForSlug` for any `worktree-${slug}` derivation. `resolve-worktree.ts` is the lightest: replace the hardcoded `.claude/worktrees/` (`:36,62`) and `worktree-` strip with `config.worktree_root` / `config.branch_prefix`; it derives branch from the worktree list, not the slug, so it needs the config, not `branchForSlug`. Land Claude-tree and Codex-tree copies behavior-equivalent in one change.

**Step 5 — Skill prose, both trees (six verbs + `tamdoma-*`).** Rewrite every read instruction that derives phase from a name prefix to "resolve phase from `state.yaml` via the module." Update every transition write to perform the existing rename **and** call the module writer (`writeIssuePhase` / `transitionSeriesLeaf`) — never remove a rename. Leave variant merge, defenses, migration, worktree home, and init-precondition untouched (later leaves).

**Step 6 — Verification sweep.** `bun issues/.scripts/lifecycle.ts --self-test`; `bun run framework:verify` (green + no verify-wired live-data read); `bun issues/.scripts/lifecycle.ts --audit-bridge`; skill-local self-tests; the no-name-read value scan. Record results in the Review Addendum.

# Risks

- **R1 (high) — self-test coupling breaks mid-cutover.** `lifecycle.ts:277` `require()`s the legacy duplicate this leaf deletes. If Step 3 removes the duplicate without removing `assertLegacyParserParity`, `--self-test` throws on a missing export and every downstream verification is red. Mitigation: bundle the parity-check removal with the duplicate removal (Step 3); verify `--self-test` between Step 3 and Step 4.
- **R2 (high) — `created` re-parsed as a Date on the next read.** `parseSeriesLeaf`/`parseIssueState` read `created` via `asString` (`:103-106,118-124,126-133`). If `yaml.dump` emits the ISO `created` unquoted, the next `yaml.load` yields a JS `Date`, and `asString` throws — a transition would corrupt every subsequent read. Mitigation: force-quote `created` on dump and assert string-round-trip in the self-test (Step 1).
- **R3 (medium) — two-file series write is not atomic.** `transitionSeriesLeaf` writes `state.yaml` then `SERIES.md`; a crash between them leaves drift. This is inherent to two text files. Mitigation: validate the full transition before any write; run `assertSeriesMatchesPhysical` post-transition (Gate 5) so any drift is caught immediately rather than read as truth. Folding both writes + the rename into one module function would close this but exceeds the approved Gate-3 boundary; offered as a synthesis option, not adopted here.
- **R4 (medium) — Gate-2 "now" vs migration scope.** Moving standalone-root D-merge discovery to `state.yaml` requires a per-issue `state.yaml` backfill (leaf-04 migration, Non-Goals). Mitigation: scope the field-based D-merge read to series leaves this leaf (Position §2); record the standalone backfill as a leaf-04 dependency. Needs synthesis sign-off as a narrowing of Gate 2.
- **R5 (medium) — verify boundary slips on dynamic import.** Step 4's `await import()` and Step 3's module import must import *law*, never read live `issues/<slug>/state.yaml` from a verify-wired path. Mitigation: the no-live-data scan (Step 3) polices exactly this; `classify-merged-issue-roots.ts` is runtime-only (`package.json` chain excludes it) so its live reads are allowed.
- **R6 (low) — typecheck blind spot (inherited).** `tsconfig.hooks.json` does not see `issues/.scripts/`; a `.claude/` script importing the module may escape `hooks:typecheck` coverage. Mitigation: confirm the import path type-checks under the framework tsconfig that *does* cover `.claude/workflow/scripts/`; note if a path/config tweak is needed.
- **R7 (low) — `yaml.dump` reformat churn.** Default block-style re-emit reformats inline leaf maps, enlarging every transition diff. Mitigation: dump leaf maps in flow style (Position §3).

# Simpler Alternative

Smallest-diff variant if synthesis wants minimum surface this leaf:
- Accept default `yaml.dump` block-style reformat (drop the flow-style/quoting tuning) — still logical-preservation-correct, just a one-time noisier diff. Keep only the `created` force-quote from R2 (that one is correctness, not cosmetics).
- Keep D-merge discovery entirely on the bridge prefix parser this leaf (no field-based D-merge at all), and move *only* the skill/script state-*value* reads. This fully satisfies "no read derives state from a name" for the value reads while deferring the discovery-predicate move to leaf 04 with the name-freeze. Trades strict Gate-2 literalness for a materially smaller, lower-risk change.
- Single resolver, no standalone/series branching, because discovery stays prefix-based.

This is genuinely simpler (no `resolvePhaseForRoot`, no standalone/series split, no dump tuning) at the cost of leaving one approved Gate-2 item for leaf 04. I lead with the Recommended Direction; this is the fallback if the debate favors minimum footprint.

# Checklist

### Workstream A — module writer (`issues/.scripts/lifecycle.ts`)
- [ ] `writeIssuePhase(execRoot, slug, to)`: read+parse per-issue `state.yaml`, assert `isAllowedTransition`, write phase, preserve `slug`/`created` values, LF + trailing newline.
- [ ] `transitionSeriesLeaf(execRoot, config, series, leaf, to)`: assert transition, write master `state.yaml` leaf phase AND `SERIES.md` State cell + File-path column (module owns the table edit; reuse `parseSeriesRows` `:202-224`).
- [ ] Throw on illegal transition naming `{artifactPath, from, to, stateFilePath}`; no fallback, no success-shaped return.
- [ ] Force-quote `created`; emit leaf maps in flow style; never derive/rewrite `created` or store `branch` (leaf-01 invariants).
- [ ] `auditLiveSeries(execRoot)` extracted from `runSelfTest:345-351`; called by `--self-test` and a new `--audit-bridge` arm in `runCli:358`; series discovered dynamically (no hardcoded list).
- [ ] Extend `--self-test`: write→read round-trip (both writers), illegal-transition rejection, series-table dual update, `created` string round-trip (R2), invariant green post-simulated-transition.

### Workstream B — framework scripts (`.claude/workflow/scripts/`)
- [ ] Amend `framework-overview.md:519` with the two-path durable-artifact carve-out (Step 2).
- [ ] `classify-merged-issue-roots.ts`: delete local `ISSUE_STATE_PREFIXES:41-43`, `parseIssueRootName:51-59`, `worktree-${slug}:187`; import from the module.
- [ ] Remove `assertLegacyParserParity` + its call (`lifecycle.ts:276-289,344`) in the SAME change as the duplicate removal (R1).
- [ ] Move `=== 'D-merge'` value read (`:247`) to `state.yaml` for series-leaf roots; keep `parseIssueRootName` as identity/shape parser (`:245-246,260-262`); keep standalone-root D-merge on the bridge parser; record leaf-04 hand-off.
- [ ] Import the module's law in the four verify-wired scripts where they re-derive lifecycle facts (`package.json:11-14`); no `.claude/` re-export shim.
- [ ] Add the "no verify-wired script reads live issue *data*" scan.

### Workstream C — skill-local scripts (both trees)
- [ ] One Gate-4 resolver: `git rev-parse --show-toplevel` → `issues/config.yaml` via `parseIssuesConfig` → dynamic `import` of `<root>/<scripts_dir>/lifecycle.ts`; fail loud (repo root, config path, module path, invoking script); no fallback of any kind.
- [ ] Rewire `merge-branch.ts`/`auto-commit-if-dirty.ts` to `branchForSlug`; rewire `resolve-worktree.ts` to `config.worktree_root`/`config.branch_prefix` (`:36,62`).
- [ ] Claude-tree and Codex-tree copies behavior-equivalent in one change.

### Workstream D — skill prose (both trees, six verbs + `tamdoma-*`)
- [ ] Read instructions → "resolve phase from `state.yaml` via the module."
- [ ] Transition writes → existing rename **and** module writer call; remove no rename.
- [ ] Variant merge, defenses, migration, worktrees, init-precondition untouched.
- [ ] Claude-tree and Codex-tree prose behavior-equivalent per verb.

### Workstream E — verification
- [ ] `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] `bun run framework:verify` green + no verify-wired live-data read.
- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge` on the live checkout.
- [ ] Skill-local self-tests; no-name-read value scan distinguishing forbidden value-derivation from temporary bridge identity parsing.
- [ ] Confirm module import type-checks under the framework tsconfig (R6).

### Preservation constraints (must not regress)
- [ ] Every legacy rename still happens; no write stops renaming.
- [ ] No defense removed; no variant merged; no prefix stripped; no worktree moved.
- [ ] `created` semantics, `branch`-derived-not-stored, clean-slug master keying preserved.
- [ ] Both trees behavior-equivalent (no mixed-representation install).

## Rebuttal Addendum

Measured against Codex's independent implementation position (its rebuttal is still pending, so only its position is answered) and re-checked against the live tree. This is a high-convergence round: we landed independently on the same module-first order, the same headline hazard, and the same Gate-1/Gate-4/Gate-5 execution shape. That independent agreement on the `assertLegacyParserParity` coupling raises my confidence it is the real sequencing trap — both of us found it cold. Two places Codex is sharper than my position; three places mine holds something Codex's omits. No real fork; the two merge cleanly.

**Two concessions — Codex is sharper, adopt it.**

1. **The second edit site is `audit-reference-index-drift.ts`, named specifically — concede.** My position swept "the four verify-wired scripts… touch only what re-implements the law." Codex named the actual site: `audit-reference-index-drift.ts` derives `worktree-` branch names from slugs. Verified — `audit-reference-index-drift.ts:232` `WORKTREE_BRANCH_PREFIX = 'worktree-'`, with slug→`worktree-<slug>` head-ref + `merge-base` derivation exercised at `:404-405`; `branchForSlug` (`lifecycle.ts:81-83`) covers it exactly. A token grep across `.claude/workflow/scripts/` confirms only `classify-merged-issue-roots.ts` and `audit-reference-index-drift.ts` carry any lifecycle/branch tokens; `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, and `contracts-verify.ts` carry none. So Codex's "two real sites (classify = state-value read, audit-drift = branch derivation), three audit-only" is the correct targeting and supersedes my looser five-script framing. Adopt it: audit all five, edit exactly those two, and prove the other three are no-ops rather than importing into them for symmetry.

2. **A module-owned series-leaf discovery helper beats a classifier-side resolver — concede.** My §2 proposed resolving each discovered root's phase inside the classifier. Codex's "narrow module helper that finds series leaves in a target phase from `state.yaml` and still returns the physical artifact path" is better-factored: the module already owns `collectPhysicalArtifacts`, `parseSeriesRows`, and `resolvePhysicalArtifact` (`lifecycle.ts:202-246`), so a phase-filtered discovery export reuses them instead of re-implementing SERIES.md parsing and artifact matching in the classifier. This keeps "one lifecycle law" intact. Adopt the module helper. (One KISS nudge: scope it to the D-merge candidate the classifier actually needs; only generalize the phase filter if `check-issue`/`merge-issue` truly consume it — YAGNI.)

**Three refinements Codex's position omits — hold these.**

1. **"Preserve `created`" is necessary but not sufficient — the serialization path is the hazard.** Codex's writer checklist says preserve `created` values, but does not address *how* the first `yaml.dump` behaves. The module is `yaml.load`-only today (`lifecycle.ts:6,94-96`); the writer introduces the first dump. If the ISO `created` re-emits unquoted, the next `yaml.load` yields a JS `Date`, and `asString` (`lifecycle.ts:103-106`) throws — a single transition then corrupts every later read of that file. So "preserve `created`" must be enforced by a concrete self-test (write→read where `created` re-reads as a string), not assumed. My R2 stands as a required assertion; my R7 (default block-style reformat churn) stands as a reviewability concern, not a correctness one.

2. **The series writer must update the SERIES.md File-path column, not only the State cell.** Codex says the module updates "the matching `SERIES.md` State cell." A transition renames the seed file, and the File column embeds the prefixed path (e.g. `02-read-cutover/I-draft-02s-read-cutover.md`). `assertSeriesMatchesPhysical` asserts `artifact.repoPath === expectedRepoPath`, where `expectedRepoPath` derives from the row's File column (`lifecycle.ts:306-307`). Update the State cell alone and the invariant fails the instant the rename lands. The writer must rewrite both columns of the row to match the post-rename physical name. This sharpens Codex's "State cell" wording into the contract the invariant actually checks.

3. **Standalone-root D-merge needs the bridge parser this leaf — Codex's helper leaves the gap.** Codex's discovery helper covers series leaves; its risk note correctly says leaves keep phase in `issues/<series>/state.yaml`. But `walkDMergeRoots` also discovers standalone `issues/D-merge-<slug>/` roots, which have *no* `state.yaml` in the bridge era — Codex's position does not address them. My §2 closes the gap: field-based D-merge discovery for series leaves now (Codex's helper), bridge identity parser retained for standalone-root D-merge, per-issue `state.yaml` backfill recorded as a leaf-04 dependency (backfill is migration scope, a Non-Goal). Live reality makes this safe: every D-merge root discoverable today is a series leaf, so the helper covers 100% of the current set and the standalone path is forward-compat only.

**On the points of pure agreement** (no rebuttal needed, recorded so synthesis can treat them as settled): module-first ordering; remove the `assertLegacyParserParity` self-test dependency *before* the classifier imports the module; `--audit-bridge` as one flag on the existing `runCli()` with no new file; make `assertSeriesMatchesPhysical` public; Gate-1 amendment verbatim with no shim; one fail-loud Gate-4 resolver reused across the three skill-local scripts with no fallback; both trees lockstep; the no-name-read scan must target state-*value* reads and not flag bridge identity parsing; run the invariant strictly post-transition. Codex's two-commit split (module commit, then consumers+prose) is sensible and orthogonal to my scope-reduction Simpler Alternative — both can hold.

**Net for synthesis:** adopt Codex's order and its two-real-sites targeting and its module-owned discovery helper; layer in my `created` string-round-trip self-test, the SERIES.md File-column update, and the standalone-root scoping. Nothing here requires a user decision.

## Addendum Log

- 2026-05-31: Claude independent implementation position written for `02-read-cutover`. Grounded in the live module, the duplicate-bearing classifier, the verify-boundary prose, the verify chain, and a skill-local script (peer `codex.md` not read). Concretized the five approved gates into a six-step execution order; staked three execution-seam positions (writer reads the post-rename name and owns only the two text files; D-merge field-discovery scoped to series leaves with the standalone backfill deferred to leaf 04; `yaml.dump` flow-style + `created` force-quote for reviewable diffs); flagged two live couplings as sequencing hazards (the `assertLegacyParserParity` self-test `require` of the to-be-deleted duplicate; `created` re-parse-as-Date). Leaf stays `I-draft` pending Codex's independent position and one rebuttal round each.
- 2026-05-31: Claude rebuttal addendum written against Codex's independent implementation position (its rebuttal still pending; not read). Re-verified Codex's claims against the tree: confirmed `audit-reference-index-drift.ts:232,404-405` derives `worktree-<slug>` branches (conceded as the named second edit site) and that only it and `classify-merged-issue-roots.ts` carry lifecycle/branch tokens (conceded Codex's two-real-sites-plus-three-audit-only targeting); conceded Codex's module-owned series-leaf discovery helper over my classifier-side resolver. Held three host-grounded refinements Codex omits: the `created` string-round-trip self-test (the `yaml.dump` hazard behind "preserve created"), the SERIES.md File-column update (not just the State cell, per `lifecycle.ts:306-307`), and standalone-root D-merge staying on the bridge parser. No real fork. Leaf stays `I-draft` until Codex's rebuttal lands.
