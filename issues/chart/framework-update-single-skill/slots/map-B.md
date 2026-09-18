# Independent map B: one framework-update skill

Inspected 2026-09-18 at `11f7bf66a1430b6d3857c19c3a834f228a81f1c0`. Read the intake, all five skill contracts, relevant implementations/tests, release publisher and external references. Did not read map-A. No repo edits, update execution, fixture execution or secret reads.

Grounding: **O** operator intake; **R** inspected code/docs, **D** primary Git documentation (R/D = better-than-training); **M** engineering judgment derived from those sources. No independent practitioner incident source is claimed. Paths below abbreviate `.claude/skills/` unless otherwise specified.

## Conclusion and scope

**F1 [O/R/M]. Keep one public `admin-factory-update`, with internal modules and inline reasoning.** The scope chooses that existing spelling despite the operator's initial `admin-update-factory` suggestion. Retire the four helper SKILL.md entrypoints, not their tested functions. Keep the existing script lane and positional no-argument entry. Eliminate nested Skill dispatch, the reconciliation handoff ceremony and duplicate reports. One skill does not require one large script or deterministic guesses about semantic renames.

**F2 [R]. This is more than moving files.** `admin-fetchmerge/SKILL.md:57–59` commits before factory delta/schema/reconciliation checks. `admin-factory-update/SKILL.md:59–87` depends on a committed post-ref. The new intake says halts leave the merge uncommitted. That is a changed transaction boundary which must be designed explicitly.

**F3 [R]. The helpers have non-skill consumers.** `package.json:58–62,88` invokes their tests, producer gate and typechecks. `admin-schema-sync/scripts/run-producer-gate.ts:93–105` checks local main/HEAD plus index/worktree snapshots. It is not a disposable consumer-update step. “Nothing else calls the helper skills” does not mean their programs can be deleted.

## Material forks

### Q1. How much judgment stays with the single skill versus moving into code?

Research [R]: `admin-apply-framework-update/SKILL.md:90–142` builds semantic skill/phase rename maps and resolves workspace blueprints; `scripts/run-reconcile.ts:217–257` performs deterministic body substitution. `admin-fetchmerge/scripts/run-root-artifact-merge.ts:692–720` already separates a resolution plan from application.

- **A, recommended:** one model wrapper invokes retained deterministic modules, reads their compact results, supplies only ambiguous semantic decisions and operator confirmations, then emits one report. Model work runs only for a relevant delta.
- **B:** rewrite the whole process as an automatic CLI, guessing renames and migrations. Faster only by discarding judgment or adding brittle rules.

Reason [M]: remove dispatch/context overhead without losing existing mechanical evidence or inventing an orchestration framework. Keep parsing, ownership, protected fields and write application deterministic. Do not spend this consolidation replacing the mature root-artifact merger.

### Q2. Do all update gates pass before the one merge commit, or may schema/state gates fail after commit?

Research [R]: fetchmerge `SKILL.md:57–59` commits first; factory `SKILL.md:72–87` then gates. `run-version-check.ts:110–111,161–172` requires commit objects. Reconciliation uses a pre/post SHA pair for deletion analysis and report identity (`run-reconcile.ts:307–320,407–438`). [D] Git supports a paused merge and a fully resolved index tree [D1/D2].

- **A, recommended to satisfy intake:** resolve the candidate merge, capture its exact tree, run schema and full-set reconciliation planning against that candidate, collect required decisions, then apply approved runtime edits and make one commit. Refactor internal analyzers to accept typed tree endpoints where needed; do not mislabel the upstream commit as the merged result.
- **B:** preserve today's commit-then-check behavior and explicitly narrow “uncommitted halt” to merge/root-artifact failures. This requires changing the requested guarantee.

Pitfalls [R/M]: merely moving `git commit` down breaks the schema check's `^{commit}` input. A two-tree diff must describe the *resolved consumer merge*, not `pre..upstream`. Git and ignored `.spec` files are not one atomic store: plan every workspace before writing, verify inputs are unchanged, and define restoration of updater-owned state edits if a later write/commit fails. Do not promise that `git merge --abort` restores ignored state. Avoid dummy branch commits merely to satisfy the old function signature.

### Q3. Does “ours” mean only resolving conflicts, or preserving the complete consumer-owned trees?

Research [R]: fetchmerge `SKILL.md:48–52` handles only paths reported unmerged. `.github/workflows/release-branch.yml:30–38` removes `issues/` from the release tree while including main as a parent. A consumer previously tracking unchanged main issue files can receive **clean deletions**, never appearing in the conflict list. `.gitignore:2–3,10–17` ignores runtime state, secrets and local settings. Risk scan `run-risk-scan.ts:284–308` sees only `.claude/`, excluding ignored files. [D1] Git's default merge behavior can overwrite ignored files.

- **A, recommended:** make consumer ownership a merge-result invariant, independent of conflicts. Preserve the pre-update tracked `.spec/**` and `issues/**` tree content, reject upstream additions into those namespaces, and leave ignored/untracked local content untouched. Explicitly prevent overwriting ignored local files (`--no-overwrite-ignore` plus preflight checks appropriate to incoming paths).
- **B:** retain conflict-only ours handling. This permits clean upstream deletions/additions in consumer-owned namespaces and does not meet the preservation claim.

Reason [M]: one path-ownership rule removes the whole class. Restoring tracked paths after a merge cannot recover an ignored file already overwritten. Never force-add `.spec`, `.env` or local settings merely to preserve them. Keep the boundary clear: the merge preserves `.spec`; the later approved reconciler may update its narrowly owned state files.

### Q4. Which mutable checkout changes can coexist with an update?

Research [R]: risk scan `:284–308` inventories `.claude/` only. The root merger reads `package.json` and tsconfigs from Git objects (`run-root-artifact-merge.ts:857–878`) then writes to the working tree (`:770–779`); its test at `test/run-fixtures.ts:700` intentionally demonstrates ignoring poisoned working-tree package contents. Those bytes could instead be legitimate uncommitted consumer work. Fetchmerge currently recommends `git reset --hard <pre>` on failure (`SKILL.md:59`).

- **A, recommended:** retain the specific committed-divergence confirmation policy, and require a clean index plus no mutable changes in paths the updater can overwrite, including protected roots. Allow untouched consumer runtime files and unrelated worktree paths only when preservation is established. Never auto-stash or discard.
- **B:** snapshot and merge arbitrary dirty tracked files as additional ownership inputs. This expands the transaction substantially.

Pitfalls [D1/M]: checking HEAD alone does not detect edits made after risk analysis. Recheck the relevant index/worktree and planned state-file inputs before applying. A blanket hard-reset instruction can discard unrelated work allowed by the preflight. Prefer an explicit abort/recovery instruction tied to this transaction, and never claim abort is guaranteed to reconstruct pre-existing mutable changes.

### Q5. Which reconciliation contract is authoritative where prose and code disagree?

Research [R]: `admin-apply-framework-update/SKILL.md:175–178` says protected frontmatter is preserved, but `:180–210` asks the model to update timestamps and reset/revision blocks. `run-reconcile.ts:229–232` declares a workspace clean solely from stale *skill-name body* references; `:260–278` does not execute the phase-table algorithm. A blueprint-only renumbering can therefore trigger factory reconciliation without causing any core repair. The CLI writes repaired workspaces even when other buckets contain hard blocks/manual attention (`:592–606`).

- **A, recommended:** make a complete set-wide reconciliation plan for every structurally affected non-completed workspace. Preserve phase/index/active-agent/checkpoint authority; include remaining-phase tables, annotations, reset/revision validation and approved metadata in an explicit field-level plan. Apply nothing until required decisions and set-wide blockers are resolved.
- **B:** preserve the present core's body-renames-only behavior and exclude the wrapper's additional responsibilities. This sacrifices promised functionality and needs operator approval.

Reason [M]: moving only the script would silently drop work. The model may propose unambiguous mappings, but scripts should enforce the permitted fields and produce the sole applied result/report. Do not guess phase positions from similarity. If blueprint changes make protected current-phase fields inconsistent, surface manual attention instead of rewriting authority. Explicitly settle timestamp/reset-field exceptions to the frontmatter rule before handoff.

### Q6. How does a halted update retry without forgetting the original range or repeating mutations?

Research [R]: fetchmerge short-circuits when upstream is an ancestor (`SKILL.md:36–37`). Factory captures current HEAD at every invocation (`SKILL.md:35–40`). Today a committed merge followed by reconciliation failure can be retried as an empty delta and incorrectly reported no-op. Reconciliation already has range-based log collision checks and no-mutations identities (`run-reconcile.ts:319–381,616–626`).

- **A, recommended:** with Q2-A, leave blockers as one paused, inspectable transaction; recovery explicitly aborts/restores the updater's changes and starts a fresh preflight/confirmation. Do not introduce resumable orchestration state merely to save a small scan.
- **B:** resumable transactions with durable phase/evidence records and revalidation of every recorded input. More complexity, useful only if restarting is demonstrably costly.

Pitfalls [M]: distinguish “merge not started,” “paused merge,” and “committed but final reporting failed.” Detect an existing merge before starting another. Old logs remain evidence, not an authorization token. A routine no-op is valid only when no unfinished transaction or known reconciliation obligation remains. Final report/log identity must be derived consistently from the analyzed candidate and actual committed result.

### Q7. How is the updater itself kept executable while its old directories disappear?

Research [R]: factory `SKILL.md:87–149` invokes old helper locations *after* merge. The proposed consolidation removes those paths. A consumer running the old factory contract while merging this change can lose its next command halfway through. Root-artifact execution itself is also located inside a directory being removed.

- **A, recommended:** pin one coherent execution implementation before mutating the checkout, and test the old-layout → consolidated-layout adoption explicitly. Provide an explicit bootstrap/restart procedure if the already-installed old wrapper cannot perform that first transition safely. Once adopted, retain the running implementation and its dependencies for the duration of each transaction.
- **B:** temporary forwarding skills at old names. Easier initial compatibility but retains the multi-skill surface the operator asked to remove; requires a bounded removal plan.

Reason [M]: self-update correctness is part of “works,” not a cosmetic rename. An in-memory runner or scoped temporary runtime may solve the future case, but must include dependencies and be cleaned up. It does not retroactively change the old wrapper currently running in consumers. Do not claim one cold invocation works until a fixture proves the transition.

## Additional pitfalls and practitioner questions

- **P1 — release adoption [R/M].** Root-merger fixtures still merge `tamdomasource/main` (`admin-fetchmerge/test/run-fixtures.ts:642,710,787`). Replace the fixture topology with the actual release publisher ancestry, including a prior-main consumer, not merely a ref rename. Release excludes issues from its *tree*, not history: main remains a parent (`release-branch.yml:38`). Do not describe it as a history scrub. Missing release must halt, never fall back to main.
- **P2 — remote repair [R/M].** `admin-fetchmerge/SKILL.md:21–30` protects push URLs and current branch tracking, but an existing wrong `tamdomasource` fetch URL is not explicitly repaired. Confirm the canonical fetch identity before trusting `release`; report mismatches rather than fetching an arbitrary remote under a trusted name. Preserve the project origin and no-origin skip behavior. The consolidated report should not suggest pushing `main` while updating a different branch.
- **P3 — unrelated histories [R].** `run-risk-scan.ts:270–278` returns NOT_DETERMINED without a merge base, while root-artifact tests support unrelated histories. `--allow-unrelated-histories` is therefore not proof the full update supports first-time unrelated adoption. Preserve the blocking policy unless onboarding is explicitly added. Ask whether that case belongs here or to project initialization.
- **P4 — schema “sync” [R/M].** `run-version-check.ts:161–172` analyzes versions; it does not implement arbitrary data migrations. Preserve patch/minor/major and unbumped-change decision gates from `admin-schema-sync/SKILL.md:40–62`. Ask what concrete runtime updates a confirmed schema change requires, and which operator decision authorizes them. Do not interpret every major bump as permission to rewrite `.spec` broadly.
- **P5 — live state [R/M].** A workspace can become active between analysis and write. Capture and recheck state-file bytes/liveness. Ask whether operators run this while other agents are working; parked-workspace discipline may be simpler than a new lock service. A missing workspaces root currently halts (`run-reconcile.ts:441–445`); decide how a genuinely uninitialized consumer is distinguished from a broken initialized layout, rather than silently converting all missing roots into success.
- **P6 — preserving logs [R/M].** Existing legacy-log moves, dry-run semantics and exclusive log creation are tested responsibilities, not extra skills. `run-reconcile.ts:304,341–353,593–626` binds them to the old skill identity. Define new consolidated report identity while retaining old logs and avoiding duplicate migrations. One report should include root-file preservation/collisions, risk evidence, decisions, schema outcomes and every workspace outcome, not only a final DONE.
- **P7 — speed [R/M].** Current delta classification marks any `.claude/skills/**` edit structural (`run-delta-scan.ts:40–56`). Consolidation alone removes fork overhead but will still invoke reasoning for unrelated skill documentation changes. First reuse parsed diffs and scan once, stop on genuine no-op, and do not regenerate the lockfile twice. Keep conservative classification initially; narrowing it requires tests for blueprint-only/schema-only changes. Ask for measured fetch/install/model time before promising a runtime budget.

## Ownership and proposed leaves

**G1 [M]. Prefer one issue and one cohesive implementation leaf after forks settle.** The transaction, entrypoint retirement and path migration are mutually dependent. Internal work units can preserve modules for risk, root ownership, schema analysis, delta classification and reconciliation. A separate leaf is warranted only for an independently defined release-producer defect; the already-added publisher is otherwise fixture input, not a rewrite target.

**G2 [R]. Required owned surfaces:** five existing skill directories consolidated under admin-factory-update; package scripts/typecheck inputs; `.claude/workflow/scripts/contracts-verify.ts:259–268`; hook fixtures in `engine.test.ts:124`, `scan-skill-shape.test.ts:466–480`, `write-lane-reachability.test.ts:451–464`, and `validate-handoff-schema.test.ts:1701–1707`; `.claude/workflow/orchestrator.md:128`; command/getting-started/llm-context/architecture docs; generated context-loading coverage if its generator requires refresh. Preserve the producer schema gate as a script and update its callers. Do not rewrite historical issue records merely to remove old names. Existing operator/runtime modifications under issues are not implementation work.

**G3 [M]. Acceptance should exercise the composed command, not only pure helpers.** Keep existing fixture behavior, then add disposable-consumer transaction cases:

1. Clean update and already-current repeat: one fetch, no nested Skill calls, one commit/report only when needed.
2. Exact analyzed SHA remains the merge target when the remote moves; changed HEAD/index/relevant worktree/state inputs invalidate the plan.
3. Committed-only overlap asks once; mutable overlap and indeterminate risk halt before merge.
4. Protected roots preserve consumer fields; lock regeneration uses `--ignore-scripts` (`run-root-artifact-merge.ts:661–666`); failure leaves no commit.
5. Prior-main → release clean issue deletion, issue conflicts/additions, ignored `.spec`/`.env`/local-settings collisions: consumer content preserved and secrets never staged or printed.
6. Schema decline and live/manual-attention workspace cause no committed update and no partial runtime repair; blueprint-only changes are not mistaken for clean state.
7. Completed workspace unchanged; dormant deterministic repairs and permitted phase-table updates; ambiguous mapping, invalid state and invalid reset/revision remain explicit blockers.
8. Old updater → new updater adoption, halted retry, missing release, no-origin branch, and report collision behavior.

No tests run in this read-only map. A test plan must not call the updater on this working repository.

## Research sources and limits

- **O:** supplied intake, including release-only and preservation locks.
- **R:** cited HEAD files and fixture assertions. Existing local `issues/` changes were observed and left untouched.
- **D1:** [Git merge documentation](https://git-scm.com/docs/git-merge), read 2026-09-18: paused merges, ignored-file overwrite behavior and limits of abort with dirty trees.
- **D2:** [Git write-tree documentation](https://git-scm.com/docs/git-write-tree), read 2026-09-18: captures a fully resolved index as a tree, without moving the branch.
- **D3:** [Git checkout documentation](https://git-scm.com/docs/git-checkout), read 2026-09-18: ours/theirs are index-stage selections for unmerged paths, not whole-directory preservation policy.

No named practitioner testimony was found or needed to establish these repository mechanisms. Practitioner questions above are engineering judgments with explicit code evidence, not reports of measured incidents. No remote state, release availability or consumer migration was independently tested.
