# Map A: framework machinery updates from upstream, consumer state untouched

Destination: a consumer runs one command, machinery becomes identical to the chosen release, consumer state is never read or written, and the operation takes seconds.

## Where the time goes today (inspected)

Source: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (928 lines) plus risk-scan.ts, root-artifact-merge.ts (938), reconcile.ts (1199), delta-scan.ts, schema-version-check.ts. Live consumer: All American Carpet Cleaning, one update = ~20 min wall (reflog), 4534 changed files, five prompts, a 13-schema "unbumped" halt that carried no decision, reconciliation repaired 0.

Stages: remotes repair → fetch → resolve release → risk-scan (dirty, NOT_DETERMINED, mutable-overlap, AT_RISK confirm pair) → `git merge --allow-unrelated-histories -X theirs --no-commit` → unmerged partition (ours for spec/issues, theirs elsewhere) → issues restore via `--no-overlay` → structured JSON merge of package.json/tsconfig.* → bun.lock regen → temp commit → delta-scan → schema-version-check halts → reconcile plan over workspace state → apply → commit → report + logs under the consumer's spec administration logs.

Every stage after "fetch" exists because a **merge** was chosen. A merge has to reason about three trees (base, ours, theirs). Overlay has one tree (theirs) and one list (which paths are machinery). Almost all 8286 lines are the cost of the merge decision.

## Practitioner survey (tier: primary docs / practitioner)

- **copier** (`copier update`): records the template commit in `.copier-answers.yml`, regenerates old and new template, applies the 3-way diff; `_skip_if_exists` lists project-owned files. Source: copier docs "Updating a project".
- **cruft**: `.cruft.json` stores template hash; `cruft update`, `cruft diff`, `cruft check`; `skip` list for project-owned files. Source: cruft README.
- **actions-template-sync** (AndreasAugustin): scheduled action, `git merge -X theirs --allow-unrelated-histories` of the template into a PR branch, `.templatesyncignore` for consumer-owned paths, PAT required when workflows change. Source: action README.
- **ahmadnassri/action-template-repository-sync**: `.github/template-sync.yml` with include/exclude globs, creates/overwrites files, opens a PR, dry-run. Source: action README.
- **David Calvert** (practitioner post on template repo sync): weekly PR-based sync, ignore file, self-sync guard.
- **shadcn `diff`**: 3-way (local, original, upstream) with conflict markers, per component, opt-in.
- **Rails `app:update`**: interactive per-file overwrite prompts (y/n/a/q/d), `new_framework_defaults` file for behavioral changes, then the app runs its own tests.
- **nx migrate**: two phases, package versions first, then versioned codemods listed in migrations.json, run separately.
- **Claude Code plugins**: skills/agents/hooks/MCP shipped as a plugin from a marketplace, `claude plugin update`, auto-update at session start, `version` pin, project scope via `.claude/settings.json` `enabledPlugins`/`extraKnownMarketplaces`, `${CLAUDE_PLUGIN_ROOT}` for paths, hooks get `CLAUDE_PROJECT_DIR`; plugins cannot write project files. Source: Claude Code plugin docs.
- **git-subtree**: needs `--prefix=<subdir>`; machinery at repo root cannot be a subtree without moving it (local `git subtree -h`). Submodule is explicit but every consumer command is two steps and hooks would need `.claude` to be a submodule root.
- **git checkout --no-overlay <tree-ish> -- <paths>** (git 2.55 docs): makes the paths match the tree-ish exactly, including removing files absent there; overwrites unstaged local edits under those paths.

Common pattern across every mature tool: (1) a **recorded upstream ref** in the consumer, (2) an **ownership list** of paths (ignore/skip/include), (3) overwrite or 3-way, (4) **a separate, optional migration step** for behavioral changes (nx codemods, Rails framework_defaults). Nobody merges full unrelated histories in one shot and then reconciles runtime state in the same command.

## Forks

### F1 Mechanism: merge vs overlay vs plugin distribution
- O1 **Overlay** (recommended): `git fetch tamdomasource release && git checkout --no-overlay tamdomasource/release -- <top-level machinery paths> && git commit`. Consumer history keeps one commit per update whose message names the release SHA. Deletes: merge, unmerged partition, issues restore, structured JSON merge, temp commit, delta-scan. Precision: machinery == release tree byte for byte. Speed: fetch + checkout of ~4000 files is seconds.
- O2 **Keep merge**, trim stages. Keeps 3-way reasoning and every conflict class (eol-only diffs produced 57 conflicts today).
- O3 **Claude Code plugin** (machinery shipped as plugin, consumer keeps only spec and workspace). Most elegant end state, but 443 files / 1526 literal `.claude/...` root-relative paths in hooks/skills/workflow, and plugins cannot write project files. This is a rewrite of the framework, not of the updater. Name it as later horizon, not this issue.
- Pitfall: overlay overwrites consumer edits to machinery paths silently. Evidence says those edits are whitespace-only today, but the check must be a dirty-tree gate plus a printed list, not silence.

### F2 Path ownership: what is "machinery"
Today the release tree = main minus `issues/`. It still ships `akrogon.yaml`, `learnings/`, `CLAUDE.md`, `README.md`, `.github/`, `muse-audit.md`, `.env.example`, which are per-repo or framework-repo-only.
- O1 (recommended) **Release tree is exactly the machinery**: the release workflow strips everything a consumer owns (issues/, akrogon.yaml, learnings/, CLAUDE.md, README.md, muse-audit.md, .github/). The ownership list then lives in one place (release-branch.yml) and the consumer command is `git ls-tree --name-only tamdomasource/release` as its path list. No consumer-side ignore file.
- O2 Consumer-side ignore list (templatesyncignore style). Two lists drift.
- Q: `package.json`/`bun.lock`: today co-owned via JSON merge (root-artifact-merge.ts). Recommend framework-owned; consumer deps live in workspace folder package.json (website/ already has its own). Needs confirmation that no consumer adds root deps. Evidence: All American root package.json diff vs release = ? (to verify at handoff).
- Q: `.claude/settings.json` and `.mcp.json`: framework-owned today (tracked). Consumer-local overrides go to `.claude/settings.local.json` (Claude Code documented, gitignored).
- Q: `.gitignore`, `.gitattributes`, `biome.json`, `tsconfig.*`, `bunfig.toml`: framework-owned. Consumer with extra ignore needs goes to `.git/info/exclude`.

### F3 Prompts and gates
Today five prompts: origin remote, dirty tree, AT_RISK confirm, schema unbumped/minor/major halts, reconcile MANUAL ATTENTION.
- Recommended: keep exactly one gate, dirty tree under machinery paths (abort with the list). Delete origin prompt (no consumer decision, remotes repair is a one-line doc), AT_RISK pair (overlay makes "at risk" = "will be overwritten", print it), schema version halts (13 of 14 flagged with zero consumer action possible), reconcile prompt (F4).
- Pitfall: a consumer without `tamdomasource` remote (MDConsultingNY consumers). The command adds it if absent, one line, no prompt.

### F4 Reconciliation of workspace runtime state
reconcile.ts (1199 lines) rewrites the consumer's spec workspace state after skill renames. Observed: repaired 0 in the live log, while ~20 skill renames/deletions happened in 90 days.
- O1 (recommended) **Out of the update.** Update never reads or writes the spec tree (the operator's stated intent). A separate read-only `doctor` command (or the existing orchestrator validation hooks) reports stale skill references when a workspace resumes. nx/Rails pattern: migrations are a separate phase.
- O2 Keep reconciliation but as a separate command run on demand.
- O3 Keep it inside the update (today).
- Q: does anything in the framework already fail loudly on a stale skill name at resume time? If yes, reconciliation is pure duplication. To check: `.claude/hooks/validation` skill-reference checks.

### F5 Execution surface: script vs skill vs LLM
- Recommended: one `bun` script exposed as `bun run framework:update [ref]` in package.json (framework-owned, so it updates itself). SKILL.md becomes a thin `lane: script` wrapper for people who type `/admin-factory-update`. Zero model tokens. Cost = 0 tokens, speed = git.
- Delete: forwards admin-schema-sync, admin-apply-framework-update, admin-fetchmerge (one release passed or not, operator decides), fixture suite of 14 files (replace with 2 or 3 fixtures: clean overlay, dirty abort, missing remote).
- Q: keep skill name `admin-factory-update` or rename to say what it does (`admin-upstream-update`)? Renames cost every doc reference.

### F6 Report and log
Today: markdown report + reconcile log under the consumer's spec administration logs.
- Recommended: no files. The commit message is the record: `framework: update to release <sha> (<n> files)`. `--check` prints fetch + `git diff --stat HEAD tamdomasource/release -- <paths>`. Reason: writing into spec is exactly what the operator wants removed.

### F7 Line endings / formatter noise
57 whitespace-only consumer diffs came from eol or editor normalization under integrations/tests. `.gitattributes` has `* text=auto eol=lf`. Overlay makes this moot (theirs wins, no conflict), but the dirty-tree gate would list them. Recommended: gate runs `git diff --quiet -w`? No, keep it byte exact and let the operator see the list once; after the first overlay the noise is gone.

### F8 Transition from today's runner to the new one
Danger: old runner on an old consumer merging a stripped release (F2 O1) with `-X theirs` hits modify/delete on akrogon.yaml, CLAUDE.md, learnings and could delete them.
- O1 (recommended) **Bootstrap line**: docs say "on a consumer older than release X run: `git fetch tamdomasource release && git checkout tamdomasource/release -- .claude/skills/admin-factory-update package.json && bun run framework:update`". One release, no forwards.
- O2 Two-release sequence: release N ships new runner with old release shape, release N+1 strips. Slower, two publishes, operator-managed ordering.
- Note: prior lock foreclosed the two-line bootstrap; operator reopened architecture, so ask again explicitly.

### F9 Dependencies after update
If bun.lock changed, run `bun install --frozen-lockfile` at the end. One conditional line. Rails/nx both do this.

### F10 Dry run
`--check`: fetch, print diff stat and the list of consumer-modified machinery files that would be overwritten. No commit. Replaces risk-scan.

## Pitfalls list (grounded)
- P1 `git checkout --no-overlay` with a path list that includes a directory the consumer deleted on purpose: it comes back. Acceptable, machinery is not consumer-owned.
- P2 Consumer commits on machinery paths (real ones, not eol): overlay discards them at the next update with no trace except the printed list. Recommended stance: machinery is not editable downstream; `.claude/settings.local.json`, `.git/info/exclude`, workspace folders are the extension points.
- P3 Hooks running during the checkout: PreToolUse hooks fire on Bash, not on git internals; `git checkout` does not trigger them. Post-checkout git hooks are not used by the framework (to verify: `.git/hooks` untouched).
- P4 Untracked machinery-path files on the consumer (e.g. `.claude/skills/x/scratch.md`): `--no-overlay` removes only tracked-in-target-tree differences; untracked files stay. Fine, but document.
- P5 Consumers behind by 1000+ commits (tamdoma/website): overlay is the same cost regardless of distance. Merge cost grows with distance.
- P6 `release` branch history: commit-tree with parent main sha means consumers today have main's commit as merge parent. After overlay, no shared history is needed at all; `--allow-unrelated-histories` goes away.

## What gets deleted (concrete)
run-factory-update.ts stages 1, 4, 5, 6, 7, 8, 10, 11, 12, 13; risk-scan.ts; root-artifact-merge.ts; reconcile.ts; delta-scan.ts; schema-version-check.ts; analyze-schema-versions.ts; three forward skills; 11 of 14 fixtures; the report and reconcile log writers. Remaining: ~80 to 120 lines.
