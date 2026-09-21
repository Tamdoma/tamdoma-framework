# Independent territory map B

## Destination restated

Update framework machinery from upstream with little operator effort, while leaving consumer state and project artifacts untouched. Priorities are simplicity, cost, speed, then quality understood as simplicity and clarity. Recommend choices here, do not treat them as operator decisions. The September 18 design is evidence, not a constraint.

Assumptions: “untouched” includes file bytes, deletions, staged project changes, ignored files, and update reports written into `.spec`. Git metadata necessary to fetch and record a machinery update is permitted. A successful machinery update does not imply that old workspace state has been migrated. Local framework customizations cannot silently become disposable merely because their paths start with `.claude`.

Inspection was read-only in the framework and all five named consumers. No update, fetch, fixture suite, reconciliation, or consumer command was executed. Only this requested map was written. Paths below are relative to `/home/ivan/Work/infra/tamdoma/framework` unless prefixed `AACC`, meaning `/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning`. Research date: 2026-09-21.

## Evidence that changes the map

- **F1:** The promise and implementation conflict. `.gitignore:2` and `.claude/docs/getting-started.md:109` promise no `.spec` writes. `scripts/reconcile.ts:1121` writes workspace state, and `scripts/run-factory-update.ts:149,673` puts update reports in `.spec`. Here and below, `scripts/` means `.claude/skills/admin-factory-update/scripts/`.
- **F2:** The AACC report confirms 4,534 changed files, 13 unbumped schemas, one minor schema, zero repairs, and two completed workspaces. Source: `AACC/.spec/administration/logs/admin-factory-update/2026-09-21-22c894bc986c-5234db466863.md:15-26`. Its reflog places `add issues` at 20:29:48 and the merge at 20:49:06. That is a 19m18s interval, not a measured 19m18s script execution. The report identifies main commit `5234db466`, so this is not proof that the normal release-only path ran unchanged.
- **F3:** I could not reproduce the intake's 57 whitespace-only files. Using `merge-base 22c894bc9 5234db466` produced `9e9c517a…`. The consumer-side `.claude` diff had 3,807 paths, and `git diff -w --stat` still showed six files with substantive differences, including settings, Lens, deployment, provisioning, and content-quality code. These may include shared work acquired through different ancestry. They are not automatically six consumer customizations. Current consumer `.claude` equals `5234db466` exactly. Do not infer authorization to discard customizations from the intake's count.
- **F4:** Consumer root configuration is already crossing the boundary: `AACC/akrogon.yaml:1` names `Tamdoma/tamdoma-framework`. The update commit added that file. The same diff changes `package.json` and `bun.lock`, but shows no changes under `website/`. This establishes a concrete ownership problem without claiming that project artifacts were damaged.
- **F5:** Read-only remote/root-tree inspection found the common framework root commit in all five consumers, with additional roots in clinique-la-roya and corporate-site. Three MDConsultingNY consumers lack `tamdomasource`. Several consumers track `.spec`, despite the current ignore rule. The cached release ref in tamdoma/website is 1,159 commits ahead of its HEAD. Existing clones therefore cannot be treated as identical fresh installs.

## Material forks

### 1. Q1: Is an update a merge of two evolving projects, or replacement of explicitly owned machinery?

Inspected evidence: `scripts/run-factory-update.ts:369-422` merges the whole upstream tree with `-X theirs`, then resolves conflicts and restores `issues`. `.github/workflows/release-branch.yml:30-38` publishes main minus `issues`, with both main and the previous release as parents. `.claude/docs/architecture.md:53-54` leaves unlisted root paths upstream-preferred.

Research: **operator** · INTAKE.md, read fully · the requested result is machinery replacement without project-state changes. **better-than-training** · [Git checkout](https://git-scm.com/docs/git-checkout/2.51.0), [Git merge](https://git-scm.com/docs/git-merge), and inspected runner · path checkout can replace a selected file set, whereas merge integrates history and retains nonconflicting local changes. **Practitioner context** · Scott Chacon and Ben Straub's [Pro Git, Advanced Merging](https://git-scm.com/book/en/v2/Git-Tools-Advanced-Merging), a worked account by Git practitioners · subtree integration fits a separately located component, not an ownership split scattered across the root.

- **O1A (recommended):** Replace an explicit framework-owned file set from one pinned release SHA. Conceptually use `git checkout --no-overlay <sha> -- <owned-paths>`, with collision and deletion handling established before application. This removes merge ancestry from routine ownership decisions and makes the result checkable against the release.
- **O1B:** Keep plain merge plus protected paths. This supports intentional local framework forks, but retains conflicts, merge-base interpretation, and restoration logic. `-X theirs` does not make the resulting machinery identical to upstream.
- **O1C:** Vendor the machinery into one dedicated directory, optionally managed with subtree. This gives the strongest physical boundary, but current root-relative paths and hooks make relocation a larger project. Prefer it if eliminating shared root dependencies is accepted in Q2, not merely because subtree sounds simpler.

Pitfalls: `--no-overlay` deletes selected tracked files absent from the source. A directory-wide `.claude` selection can delete local extensions and nested tracked instructions. Selecting only incoming files misses upstream deletions. Use the previous and incoming ownership inventories for removal semantics, never “everything except `.spec` and `issues`.” A snapshot update must record source identity explicitly because upstream ancestry will no longer prove installation.

### 2. Q2: Which paths are exclusively framework-owned, and can shared root ownership be removed?

Inspected evidence: `.claude/docs/architecture.md:29-36,40-54`, `package.json:7-18,97`, `bunfig.toml:2`, `.claude/settings.json:36-38,52`, `CLAUDE.md:1-31`, `akrogon.yaml:1`, `.gitignore:10-18`, `docs/reference-index.md:13-15`. The present five protected roots exclude `CLAUDE.md`, `akrogon.yaml`, `.mcp.json`, and deployment configuration.

Research: **operator** · INTAKE.md · root workspace artifacts and `.spec` are explicitly protected. **better-than-training** · the cited ownership docs and actual configuration · root package and compiler configuration currently serve the machinery, while local settings and generated project configuration need separate ownership. This prevents recommending `.claude`-only copying as a complete update today.

- **O2A (recommended):** Make machinery dependencies/configuration self-contained, preserving consumer roots. Use a small explicit install interface where a root entrypoint is unavoidable. This removes recurring JSON merging and lockfile regeneration from updates.
- **O2B:** Keep co-owned root files and the current connector. Lower initial migration cost, but consumer state is no longer literally untouched and the hardest merge machinery remains.
- **O2C:** Declare the root package, lockfile, and all compiler configuration framework-owned because applications live in subdirectories. Simple only if that is an accepted contract for every existing consumer. Current heterogeneous clones do not establish it.

Proposed ownership contract for O2A, requiring adoption rather than silent enforcement:

| Path | Recommended treatment |
| --- | --- |
| `.spec/**` | Consumer-owned, tracked or ignored. No reads needed for ordinary installation and no writes, including logs. |
| `issues/**` | Consumer-owned. Never import framework issue files or restore this directory as an update step. |
| `website/**`, `seo/**`, `landing-pages/**`, other root workspace folders | Consumer-owned. Excluded by positive machinery selection. |
| `.env`, `.env.*`, `.claude/.env` | Consumer-owned secrets/configuration. Preserve without reading contents. |
| `wrangler.jsonc` and other deployment configuration | Consumer-owned. Being absent from upstream today is not a permanent protection rule. |
| `akrogon.yaml` | Consumer-owned issue destination. Never copy the framework's repository identity. |
| Root and nested `CLAUDE.md` | Preserve project instructions. Keep a stable framework entry reference where needed, with evolving instructions under owned machinery. The tracked root file is not protected by `**/CLAUDE.md` in gitignore. |
| Root `package.json`, `bun.lock` | Consumer-owned after machinery dependency isolation. Until then they remain a migration blocker, not files safe to omit or overwrite casually. |
| Root `tsconfig.*.json`, `bunfig.toml`, `biome.json` | Move machinery-specific responsibilities with the machinery. Preserve consumer root configuration. Do not keep adding special cases for newly introduced compiler files. |
| `.claude` shipped skills/hooks/schemas/workflow/workspace packages | Framework-owned published files. Inventory local tracked additions before adopting whole-directory replacement. |
| `.claude/settings.local.json`, ignored local material | Consumer-owned exceptions inside `.claude`. Preserve and detect incoming collisions. |
| `.claude/settings.json` | Framework hook wiring currently lives here. Separate local configuration through its existing local counterpart where applicable. Existing local edits require an explicit adoption decision. |
| `integrations/**`, `shared/**` | Shipped runtime source belongs to machinery. Consumer additions under these namespaces need adoption inventory, not automatic deletion. |
| `.mcp.json`, `.gitignore`, `.gitattributes`, `.github/**` | Root integration/configuration surfaces. Preserve consumer versions by default. Ship framework development workflows in the framework repo, not as consumer CI. |
| `README.md`, `docs/**`, `learnings/**`, `muse-audit.md`, `.env.example` | Not blanket replaceable roots. Put framework references/templates inside owned distribution paths. Preserve project documentation, lessons, and local templates. |

Pitfalls: Moving the dependency manifest is not sufficient by itself. Module resolution, hook execution, compiler paths, and integration commands must still work. `.claude/docs/extensions.md:16-21` explicitly permits generating definitions under `.claude/extensions`, so local additions there are plausible supported usage. The ownership transition is the key unresolved design work.

### 3. Q3: Should machinery installation reconcile live workspace state?

Inspected evidence: `scripts/run-factory-update.ts:529-542,568-580,790-795` plans, applies, and restores runtime writes. `scripts/reconcile.ts:1007-1025,1078-1086,1119-1121` skips completed workspaces, blocks some live workspaces, and rewrites repairable state. The AACC report records no repairs.

Research: **operator** · INTAKE.md · state must remain untouched. **better-than-training** · cited code and AACC report · reconciliation is a separate state migration with independent failure conditions, not required to copy machinery.

- **O3A (recommended):** Remove reconciliation from updates. If an old workspace cannot run under the new machinery, handle that at explicit workspace activation/resume with a clear compatibility error and a separate migration decision. The installer never rewrites `.spec`.
- **O3B:** Keep a read-only compatibility block before installation. This preserves bytes, but still makes every machinery update depend on the state of all old workspaces.
- **O3C:** Continue automatic reconciliation and redefine “untouched” to permit it. This contradicts the supplied destination unless the operator changes it.

Pitfalls: Preserving state bytes does not preserve the ability to run that state. Removing reconciliation requires deciding whether incompatible active work must finish before updating or pause until separately migrated. Do not promise transparent compatibility that inspected code has not established. Do not invent automatic on-resume migration as part of this installer task.

### 4. Q4: Which halts represent a real operator choice?

Inspected evidence: `.claude/skills/admin-factory-update/SKILL.md:28-48` lists five prompts. `scripts/run-factory-update.ts:503-520` pauses for unbumped, minor, and major schema changes. `scripts/analyze-schema-versions.ts:180-185,212-218` defines unbumped changes using raw bytes. `scripts/schema-producer-gate.ts:124-157` already provides a producer-side version gate.

Research: **operator** · INTAKE.md and AACC report · repeated update hassle matters more than preserving the previous five prompts. **better-than-training** · cited gates · schema version confirmation is currently a consumer acknowledgement of publisher changes, not a demonstrated migration or compatibility check.

- **O4A (recommended):** Routine update has zero confirmation prompts. Remove unbumped/minor acknowledgements and move release validity to publisher checks. A major migration decision belongs with migration, not installation. Remove project-origin setup from routine update. Preserve hard failures for an unsafe write set, wrong source, collisions, concurrent changes, and an unresolved prior Git operation. Resolve substantive local machinery customizations once at adoption, then use the explicit ownership contract.
- **O4B:** Retain all five prompts. This preserves the September contract but keeps operator work proportional to upstream churn.
- **O4C:** Offer “accept everything” around the existing runner. Small patch, but it retains the architecture, runtime writes, and all its failure states while hiding decisions.

Pitfalls: A publisher version bump is not proof of backward compatibility. A one-time adoption decision must show the actual overwritten/deleted paths. A flag confirming an overlap does not justify destroying uncommitted work. Do not remove collision checks just because the normal path is prompt-free.

### 5. Q5: Is the LLM part of the update mechanism, or only an optional entrypoint?

Inspected evidence: `.claude/skills/admin-factory-update/SKILL.md:3-7,21-24` already delegates to a Bun program. `scripts/run-factory-update.ts:751-824,830-876` implements normal, resume, and compatibility paths. `package.json:57` runs the fixture suite, and `test/run-fixtures.ts:10-13` executes each fixture process sequentially.

Research: **operator** · INTAKE.md · low hassle and cost favor deterministic execution. **better-than-training** · existing script lane and runner · no model judgment is required for fetching a SHA, checking a write set, copying files, or recording a commit. The intake's 16-second fixture measurement is not an update benchmark and was not rerun.

- **O5A (recommended):** A directly runnable deterministic command, with `/admin-factory-update` as a thin optional wrapper. Fetch a pinned release, validate ownership/collisions, apply, record the update, print the result. The model becomes useful only for actual adoption conflicts or a failed command.
- **O5B:** Keep the agent orchestrating reruns and diff interpretation. Useful for uncommon conflicts, expensive as the routine path.

Pitfalls: There is already a script, so “make it a script” alone solves nothing. Most simplification comes from deleting merge/reconciliation/confirmation responsibilities. Old consumers must be able to obtain the new updater without first completing the slow updater it replaces. An initial bootstrap command must be pinned and must not execute unreviewed fetched code implicitly.

### 6. Q6: How should a machinery update share a working tree with ongoing consumer work?

Inspected evidence: `scripts/risk-scan.ts:286-307` scopes local overlap inspection to `.claude`. `scripts/run-factory-update.ts:551-566` checks HEAD/index/runtime races after building the candidate, and `:791-796` commits and tries to restore runtime writes on failure. `test/merge-candidate.fixtures.ts:53-82` exercises ignored and untracked collision protection.

Research: **better-than-training** · cited tests and [Git checkout documentation](https://git-scm.com/docs/git-checkout/2.51.0) · path replacement changes both index and working tree and is not a transactional project-state safeguard. The existing tests demonstrate that ignored-path handling deserves concrete verification.

- **O6A (recommended):** Initially require an empty staged diff, no unfinished Git operation, and no dirty/colliding machinery paths. Allow unrelated unstaged project work and leave it untouched. Commit only the machinery update. Detect concurrent changes and give exact recovery instructions. This avoids auto-stashing or accidentally committing project work with minimal index machinery.
- **O6B:** Support unrelated staged changes through a separate index/commit path. Better convenience, but substantially more state handling. Choose only if refusing staged work is a frequent operational problem.
- **O6C:** Require the entire repository to be clean. Simplest check, but it forces unrelated project work into the update workflow.

Pitfalls: Do not run whole-repo reset/clean/stash to recover an update. File/directory collisions, symlinks, permissions, failed commits, and removed source paths must be covered by the replacement implementation. One final commit does not make multi-file working-tree writes atomic. Live hooks may run while machinery is partly replaced, so concurrent framework execution needs an explicit unsupported interval or coordination contract.

### 7. Q7: Should updating machinery also configure project remotes and publish repository history?

Inspected evidence: `scripts/run-factory-update.ts:245-290` renames/removes origin, configures source push blocking, asks for a project URL, and changes branch tracking. `:760-764` fetches then requires release. `.claude/docs/getting-started.md:15-20` installs by cloning the framework and delegates setup to update. `.github/workflows/release-branch.yml:30-38` removes issue content but retains main ancestry.

Research: **operator** · named consumers with missing source remotes. **better-than-training** · live remote inspection and cited source · fetching machinery needs a known source, not a project publishing destination. The release branch is a filtered tree, not a history-isolated distribution.

- **O7A (recommended):** Separate initial project setup from machinery update. Fetch only the required release ref from the canonical source, creating a dedicated pull source when absent or fetching by explicit URL. Leave existing project origin and branch tracking alone. Keep source push blocking when a source remote is used. Existing clones with framework origin need a separate one-time setup repair.
- **O7B:** Keep the present automatic remote repair and origin question. Helpful for fresh clones, unnecessary coupling for repeated updates.
- **O7C:** Publish a machinery-only artifact or history-independent distribution. This can reduce first-download history and sharpen the boundary, but adds a publishing surface. Do it for measured distribution cost or the accepted ownership redesign, not as an assumed prerequisite to fast local replacement.

Pitfalls: A same-named remote pointing elsewhere must not be silently trusted or rewritten. Removing `issues` from a release tree does not remove issue blobs from reachable main history. Do not substitute main when release is missing. Retaining the existing release producer is acceptable initially because positive selection can ignore its extra files.

### 8. Q8: What evidence should an update leave, and how should line-ending noise be handled?

Inspected evidence: `scripts/run-factory-update.ts:641-732,822-826` includes exclusive report writes, report regeneration, and a distinct committed-report-failed outcome. `scripts/analyze-schema-versions.ts:185,216-217` treats byte-only schema changes as unbumped. `.gitattributes:1` already requests LF, but read-only `git ls-files --eol CLAUDE.md` in AACC reports indexed and working-tree CRLF.

Research: **operator** · INTAKE.md · low ceremony and state preservation. **better-than-training** · cited report code, EOL inspection, and [Git attributes documentation](https://git-scm.com/docs/gitattributes) · attributes and previously committed blob contents are different concerns. Current declarations alone do not prove old blobs were normalized.

- **O8A (recommended):** Record the pinned upstream SHA in the machinery update commit and print a concise success/no-change summary. No required `.spec` report. Use a minimal machine-readable installed identity only if the snapshot design needs it across clones, placed with owned machinery. Fix framework normalization at the producer once, restricted to its own files. Drop consumer schema prompts based on byte changes.
- **O8B:** Keep a durable external report in Git-local metadata. This adds a separate artifact and does not travel with clones, but can preserve diagnostics without touching `.spec`.
- **O8C:** Keep current Markdown and reconcile logs. They retain report failure/retry states and violate literal state preservation.

Pitfalls: Never run repository-wide renormalization in consumers. `git diff -w` can hide meaningful whitespace in some languages and is diagnostic evidence, not a universal equivalence proof. Snapshot no-op detection should compare the owned content/identity, not require upstream ancestry or a report file. Success should not become failure because an optional human report could not be written.

## Practitioner questions for the operator round

These are open design questions for slot A to carry, not questions sent to the operator by this map.

- **P1:** Do teams intentionally create or patch machinery inside `.claude`, `integrations`, or `shared` in consumer repositories? Which are supported extensions versus changes that should go upstream? This decides whether replacement is safe and what the adoption inventory must show. Evidence: `.claude/docs/extensions.md:16-21` and F3.
- **P2:** Is “state untouched” literal installation-only behavior, with migration handled separately? The existing requirement favors yes, but running an old workspace after installation still needs a defined compatibility outcome. Evidence: Q3.
- **P3:** Can root package/configuration ownership move entirely to the consumer, with machinery dependencies relocated? If not, what exact fields are explicitly permitted to change during an update? Evidence: `.claude/docs/architecture.md:47-54`.
- **P4:** Are unrelated staged project changes common during updates? This decides whether separate-index complexity is justified. Start with an empty-index requirement unless real usage warrants more. Evidence: Q6.
- **P5:** Does anyone actually consume the update Markdown reports, or is the commit SHA plus terminal result sufficient? Evidence: Q8's dedicated retry logic and AACC's report showing zero state repairs.
- **P6:** What observed time matters: operator interaction, fetch, copying, dependency installation, or all of them? The supplied reflog interval cannot locate the bottleneck. Measure a cold update, a warm no-op, and an old-consumer adoption separately after choosing the ownership contract. Do not promise “instant” over a network.

Practitioner synthesis: Chacon/Straub explain why subtree belongs around an independently located component, while the Git maintainers' command documentation establishes the narrower mechanics of merge and replacement. Neither source supplies an ownership policy for this application. Here the operator's no-state-write requirement and the actual mixed root configuration favor explicit replacement, with dependency isolation as the decisive follow-on choice. Subtree becomes more attractive if the machinery is relocated and maintained as an independent component. There is no inspected practitioner case proving a specific runtime target for this repository.

## What could be deleted concretely

These are conditional deletions after the corresponding choices, not instructions to delete them now.

- **D1:** Under Q1/O1A, remove `stageMerge`, `partitionUnmerged`, `hasIssuesEntries`, the post-merge `issues` restoration, paused-merge resumption, candidate temporary merge commits, and upstream-ancestor installation detection from `run-factory-update.ts`. Replace them with ownership-scoped installation and source identity, retaining substantive collision/failure coverage.
- **D2:** Under Q3/O3A, remove the updater's `planReconciliation`, `applyReconciliationPlan`, legacy-log migration, state hashes/snapshots, and `finalizeReconcileLog` integration. `reconcile.ts` leaves the updater's dependency graph. Delete the file only if no separate migration use remains. Retire update-specific reconcile fixtures, preserving tests for any retained migration command.
- **D3:** Under Q4/O4A, remove `--confirm-unbumped`, `--confirm-minor`, and update-time `--major-decisions`, schema diff prompt construction, and related gate/resume-binding fixtures. Remove the installed-update use of `schema-version-check.ts` and `delta-scan.ts`. Keep schema analysis required by `schema-producer-gate.ts`, whose imports prove it is not all dead code.
- **D4:** Under Q2/O2A, delete `root-artifact-merge.ts` and its root-artifact merging fixtures after runtime dependency/configuration relocation is verified. Delete lockfile regeneration on every update, including `bun install --lockfile-only --ignore-scripts` at `root-artifact-merge.ts:664-666`. Actual changed machinery dependencies may still require installing from their shipped lockfile.
- **D5:** Under Q7/O7A, remove origin prompting, origin URL replacement, and project branch tracking edits from routine update. Retain or relocate the narrowly defined one-time clone setup repair.
- **D6:** Under Q8/O8A, remove `renderReport`, `writeReportExclusive`, `finalizeLogs`, `reportOnly`, report lookup as completion state, and `committed-report-failed`. Remove the skill's `.spec` paper-trail declaration. Preserve existing historical reports unchanged.
- **D7:** Remove `admin-fetchmerge/scripts/run-root-artifact-merge.ts`, `admin-schema-sync/SKILL.md`, and `admin-apply-framework-update/SKILL.md` only with an old-consumer entry path that works without them. The prior “one release” elapsed-time condition does not establish adoption by the known old consumers.
- **D8:** Do not delete `.github/workflows/release-branch.yml` merely because installation no longer merges. It still names the release channel. Replace it only if machinery-only publishing is explicitly selected.

## Risks and verification boundaries

- **R1:** Declaring an existing mixed directory disposable loses user work. Highest-value first verification is ownership adoption against all five named consumer shapes, including local additions, without modifying them.
- **R2:** Byte preservation can coexist with unusable old state. Verify the chosen compatibility behavior when resuming an old active workspace, and do not call a schema-version acknowledgement a migration.
- **R3:** Moving package/configuration files can break runtime imports and hook commands. Verify a real hook, a skill script, and an integration command in an isolated consumer fixture using the proposed layout before deleting the connector.
- **R4:** A bare checkout command is not the full safe updater. Verify upstream deletion, ignored/untracked collision, local tracked addition, dirty machinery, unrelated staged work, concurrent changes, and interrupted application. Never include project bytes in an update commit.
- **R5:** The currently installed updater cannot reliably bootstrap itself from an architecture it does not know. The old-consumer transition is part of the destination, not optional polish.
- **R6:** There is no validated runtime estimate yet. The main supported cost reduction is fewer operator decisions and removal of state/merge machinery. Measure actual update time after those changes rather than optimizing the fixture suite based on the intake's 16-second result.

The primary recommendation is explicit machinery ownership plus replacement, with no `.spec` reads/writes or migration as part of installation. The largest unresolved choice is how to remove shared root dependency/configuration ownership without breaking the machinery that currently depends on it.
