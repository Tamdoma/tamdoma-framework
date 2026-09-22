# Round 1: framework machinery update

## Territory map (A + B merged, B rebuttal and research folded in)

Destination: one deterministic command replaces framework-owned machinery in a consumer with a pinned release, never reads or writes `.spec` or workspace folders, leaves one commit naming the release SHA, and is measured in seconds (target, not promise).

Evidence that reshaped the map:
- F1 (B, verified by A) All American Carpet Cleaning carried 6 real machinery fixes committed locally on 2026-07-28 (deploy-core, repo-provision, deploy-core.test, lens-review-worker, settings.json, content-quality-core), never upstreamed. The 2026-09-21 `-X theirs` merge discarded them silently. The current updater already loses consumer work.
- F2 (A) No consumer adds root deps or root config. The custom-looking `.mcp.json` in clinique-la-roya is an old framework blob (in framework history). Root `package.json`/`bun.lock` changed only from the upstream side.
- F3 (A) Consumers have merged `tamdomasource/main` by hand in July. Ancestry is arbitrary. Any mechanism relying on shared history is fragile.
- F4 (both) Time today: 19 min wall for one update, five prompts, a 13-schema halt with no decision, reconciliation repaired 0. No script-only timing exists.
- F5 (B research, primary docs) Claude plugin channel: skills become `/tamdoma:skill-name`, plugin settings carry only two keys (no permissions/env), `CLAUDE.md` in the plugin root is not loaded, dependency install failures do not block loading. Hooks already use `$CLAUDE_PROJECT_DIR` (12 commands), but 48 skill scripts and 36 hook files address `.claude/`, `integrations/`, `shared/` from the project root, and skill discovery scans `.claude/skills`. Functionality does not stay unchanged.
- F6 (B research) Every mature upstream-to-consumer tool has the same four parts: recorded upstream ref, ownership list, overwrite or 3-way apply, and a separate migration step. None merges whole histories and reconciles runtime state in one command.
- F7 (B rebuttal) A printed overwrite list after mutation only documents loss. Adoption of the July 28 kind of edits must be decided before the first replacement.

Ranked architectures (B research, A agrees): C10 owned snapshot at existing paths via git, then C7a package-as-transport with the same ownership contract, then C1 plugin only after a bounded prototype proves function parity, then submodule/subtree/copier/cruft/PR-sync as non-fits for this destination.

## Questions

Q1 Architecture. Research: B research C1 to C10 (primary docs for each tool), plugin docs via claude-code-guide, git-checkout docs; tier primary docs + practitioner.
- A (recommended) Git-backed owned snapshot at the current paths: `git fetch <source> release`, `git checkout --no-overlay <sha> -- <owned set>`, one commit. No relocation, no merge, no shared history needed.
- B Plugin feasibility prototype first (one skill, one hook, one blueprint asset, one shared import), then decide. Costs a leaf before any consumer gets faster.
- C Package-as-transport (bunx-able CLI carrying the release payload). Same ownership contract as A, adds a publish pipeline. Only justified if git fetch cost is measured as the bottleneck.
- Pitfalls: plugin namespacing renames every `/skill` reference in orchestrator state; A leaves `.claude/settings.json` framework-owned, so consumer permission edits must live in `settings.local.json`.

Q2 Ownership contract. Research: release-branch.yml:30-38, architecture.md:47-54, consumer evidence F2; tier primary code.
- A (recommended) Producer strips consumer-owned roots from the release: `issues/`, `akrogon.yaml`, `learnings/`, `CLAUDE.md`, `README.md`, `muse-audit.md`, `.github/`. Everything else in the release tree is machinery, including root `package.json`, `bun.lock`, `tsconfig.*`, `bunfig.toml`, `biome.json`, `.claude/settings.json`, `.mcp.json`, `.gitignore`, `.gitattributes`. The release's own file list is the ownership list. Consumer extension points: `.claude/settings.local.json`, `.git/info/exclude`, workspace-folder `package.json`.
- B Per-file ownership table (B's proposal): root integration files (`.mcp.json`, `.gitignore`, `.github`) preserved by default, decided individually. Two lists to maintain, JSON handling returns for any co-owned file.
- Pitfalls: upstream must state the rule "machinery fixes go upstream, never downstream"; a root newly added upstream becomes machinery automatically under A (acceptable, ownership transfer of a stripped root is a producer change plus one release note).

Q3 Committed local machinery edits. Research: F1, F7, git-checkout docs; tier primary.
- A (recommended) The updater records the installed release SHA in a one-line tracked file inside the owned set. Each run diffs HEAD's owned paths against that installed tree. Any committed local difference stops the run with the file list and exit 2. `--overwrite` accepts the loss and prints the list into the commit body. First adoption on old consumers uses the same path: no recorded SHA means diff against the fetched release, list, stop.
- B Always overwrite and print the list into the commit body. Faster, and repeats the July 28 loss by design.
- Pitfalls: the marker file is written by the updater, not the producer, so the producer never ships it; deleting the marker resets to adoption mode, which is the intended escape.

Q4 Hard failures and prompts. Research: run-factory-update.ts:551-566, merge-candidate.fixtures.ts:53-82, B4; tier primary code.
- A (recommended) Zero prompts. Deterministic exits only: uncommitted changes under owned paths, non-empty index, unfinished git operation (merge/rebase in progress), release ref missing, untracked or ignored file colliding with an incoming path, source remote pointing elsewhere than the canonical URL. Unrelated unstaged project work is allowed and untouched. Never stash, reset or clean.
- B Keep one interactive confirm showing the overwrite list before writing. One prompt per run, forever.
- Pitfalls: ignored collisions need a check because `--no-overlay` overwrites them silently; a same-named remote with another URL is an error, not a repair.

Q5 Spec tree and reconciliation. Research: reconcile.ts:1121, run-factory-update.ts:149,673, skill-registry.ts:360-366 (returns null on unresolved skill, so "fails loudly" is unverified), B6; tier primary code.
- A (recommended) The update never reads or writes `.spec`. No report, no reconcile log. Old-workspace compatibility is a resume-time concern and is verified once in the leaf's e2e (T5) by resuming one old workspace after the update and recording the behaviour, not fixed here.
- B Same, plus a separate read-only `doctor` leaf that reports stale skill names in workspace state.
- Pitfalls: bytes preserved does not mean the old workspace runs; the leaf must state the observed resume outcome.

Q6 Old-consumer transition. Research: B5, F3, consumer remotes (three MDConsultingNY consumers have only `origin`); tier primary.
- A (recommended) The updater is a single dependency-free bun script (git + bun builtins only). Bootstrap for any old consumer is one documented line that fetches the release by canonical URL and runs the script straight from the fetched object without touching the working tree, and the script then does the adoption run of Q3. The three forward skills are deleted. Old runner never sees a stripped release because the release strip (Q2) ships in the same release as the new script, and the doc line is the entry.
- B Two-release sequence: release N ships the new script under the old tree shape, N+1 strips. Ordering by hand, forwards kept one more cycle.
- Pitfalls: `git checkout <sha> -- package.json` as bootstrap stages files before any check (B5), so the bootstrap must not check out anything.

Q7 Measurement and end-to-end proof (your addition). Research: fixture-harness.ts (clones an older framework revision as a disposable consumer, no real-consumer path, no timing), hyperfine installed, B research T1 to T7; tier primary code.
- A (recommended) A local-only harness script in the leaf: `git clone --shared` of All American Carpet Cleaning at 22c894bc9 into scratch, synthetic `.spec` and ignored files added, sha256 inventory outside the write set before/after, baseline = old runner at that commit timed once, candidate = new updater; assert owned tree == release tree, inventory unchanged, one commit; hyperfine medians for cold, warm and no-op; failure cases from T6; the six July 28 edits used as the adoption case. Committed fixtures stay synthetic (no consumer data in the framework repo). Targets: zero prompts, zero model calls, no-op under 2 s, cached replace under 5 s excluding `bun install`. Improvement loop stays inside the leaf until targets pass.
- B Committed synthetic fixtures only, with timing. No real-consumer replay.
- Pitfalls: worktrees write the live repo's `.git`, so use standalone clones; never copy `.env`; reflog 19 min is not comparable to a stopwatch run, report both separately.

## Proposed split (one issue, one destination)
- L1 producer: release strip list, one-time eol normalization of framework files, release note rule. 
- L2 updater: dependency-free script, marker file, exits, `--check`, `--overwrite`, `bun install --frozen-lockfile` when `bun.lock` changed, thin `lane: script` SKILL.md, synthetic fixtures, bootstrap doc line, deletions (merge/partition/restore, risk-scan, root-artifact-merge, reconcile, delta-scan, schema-version-check, report writers, three forwards, old fixtures). Depends on L1's list only as data.
- L3 measurement harness (local, uncommitted script kept under the skill's test folder as a tool, consumer path passed as argument): T1 to T7.
L1 and L2 ship in the same release. L3 gates closure.

Reply key: `Q1A Q2A Q3A Q4A Q5A Q6A Q7A` or per-question letter, plus targets for Q7 if different, plus any free text.

Challenge check:
- "instant": treated as a measured target (no-op 2 s, replace 5 s), not a promise. Fetch over network is excluded from the local target.
- "state of the consumer project": defined as `.spec/**`, `issues/**`, workspace folders, `.env*`, `akrogon.yaml`, `CLAUDE.md`, `learnings/`, `README.md`, `.claude/settings.local.json`, plus anything untracked or ignored. Everything in the release tree is machinery.
- "functionality stays" (plugin condition): plugin fails it today on skill naming and settings scope, so Q1B is a prototype, not a candidate.
- Prior lock "forwards for one release" and foreclosed bootstrap line: reopened by you in this session, Q6 asks it again explicitly.
