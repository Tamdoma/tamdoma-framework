# Position

Codex recommends approving read-cutover as a real source-of-truth flip for lifecycle state reads, not merely a prose rewrite. The implementation should keep the leaf-01 placement (`issues/.scripts/lifecycle.ts`) and make that module the one lifecycle law for phase parsing, transition validation, branch derivation, YAML state parsing, bridge writes, and bridge invariant checks.

The load-bearing planning decision is Decision Gate 1. I would resolve it by narrowing the framework verification boundary, not by adding a second framework-owned lifecycle-law copy. `issues/.scripts/lifecycle.ts` and `issues/config.yaml` are already registered in `.claude/docs/reference-index.md` as durable Root Artifacts, and leaf 01 intentionally created them as tool-neutral framework plumbing. They should be treated differently from mutable issue roots, leaf seeds, and series folders. `framework:verify`-wired scripts may import the pure lifecycle module and exercise fixture data, but they must not source live issue folders, live `state.yaml` files, or `SERIES.md` rows as canonical verification fixtures.

That gives the framework one law without violating the intent of `.claude/docs/framework-overview.md`: verification remains deterministic, while the issue working surface can still mutate. The implementation should update that documentation boundary explicitly so future maintainers do not rediscover the same ambiguity.

For Decision Gate 2, I recommend moving every lifecycle-state value read to `state.yaml` now and also replacing only the discovery predicates that currently ask the prefix-state question. This is not a general issue-discovery redesign. It is the minimum needed so leaf 03 can stop renaming without leaving merge/check/read tools unable to find `D-merge`, `C-ready`, or `I-ready` artifacts. Legacy prefix parsing should stay in the module only as a bridge parser for physical artifact matching, duplicate-state guard compatibility, and name==field assertions until leaf 04 retires it.

For Decision Gate 3, the writer belongs in `issues/.scripts/lifecycle.ts` and should enforce `allowedTransitions` on every state-changing write. Illegal lifecycle jumps should be unrepresentable at the write API, with errors naming the artifact, current phase, requested phase, and state file path. The writer should preserve `created`, preserve unrelated series leaf records, write LF plus a trailing newline, and expose separate operations for standalone issue state and series leaf state. For series leaves, the module should also own the `SERIES.md` State-cell update helper or a single high-level transition helper, so the YAML and table update do not become two hand-rolled parsers in skill prose.

For Decision Gate 4, the three global `merge-issue` skill-local scripts should resolve the project-local module from the running repository, not from the skill installation path. The scripts should derive the repo root with `git rev-parse --show-toplevel`, read `issues/config.yaml`, parse it through the module/config parser once loaded, and dynamically import `repoRoot + config.scripts_dir + lifecycle.ts`. If the config or module is absent, fail loudly with the repo root, expected config path, expected module path, and invoked script name. Do not add fallback branch derivation or legacy prefix parsing in these scripts; leaf 06 can later replace this fail-loud path with the user-facing `init-issues` precondition.

For Decision Gate 5, bridge consistency should be enforced in two places: synchronously after every transition write and deterministically in verification. The transition path should run the invariant after the legacy rename, `state.yaml` edit, and series table edit have all happened. The verification path should include fixture coverage in `framework:verify` and a live audit command used by the issue implementation/check workflow. The fixture lane proves the parser/writer/invariant law without depending on mutable issue data; the live audit proves this checkout's bridge records agree before the issue is checked or merged.

The core recommendation is therefore:

- Amend the verification-boundary docs to permit pure imports from durable issue lifecycle root artifacts while still forbidding live issue data as framework verification source material.
- Extend `issues/.scripts/lifecycle.ts` rather than introducing an adapter or duplicate lifecycle-law file.
- Cut state-value reads to `state.yaml` in both global skill trees and all named scripts in one implementation, keeping Claude and Codex copies behavior-equivalent.
- Keep legacy renames and all existing defenses intact, but make each transition dual-write the YAML/table state and then assert bridge agreement.
- Replace prefix-state discovery where it would otherwise prevent leaf 03 from freezing names; leave broad prefix-strip cleanup and defense retirement to leaf 04.

# Recommended Direction

Proceed with a narrow but complete read-cutover:

1. **Document the durable-artifact exception.** Update `.claude/docs/framework-overview.md` so `issues/.scripts/` and `issues/config.yaml` are explicitly durable lifecycle infrastructure, while mutable issue roots, root seeds, series folders, `SERIES.md`, and live `state.yaml` records remain excluded as canonical `framework:verify` data sources.
2. **Keep one lifecycle module.** Extend `issues/.scripts/lifecycle.ts` with writer and invariant exports instead of adding a second `.claude/` lifecycle law. Existing pure helpers (`ISSUE_PHASES`, `IssuePhase`, `allowedTransitions`, `parseIssueRootName`, `branchForSlug`, YAML parsers) are the right primitive.
3. **Make writes transition-aware.** Add transition writers that read current state, enforce `isAllowedTransition(from, to)`, preserve non-changing fields, write YAML/table updates, and produce specific errors on illegal transitions or malformed files.
4. **Cut reads in lockstep.** Update `~/.claude/skills` and `~/.codex/skills` together, plus both copies of the three `merge-issue/scripts/*.ts`, so no tree remains on name-derived lifecycle state after the other has moved.
5. **Treat discovery as a narrow dependency.** Replace `D-merge`/phase candidate discovery that currently depends on prefix state with `state.yaml`-backed discovery now. Keep prefix parsing only for bridge compatibility and physical-name parity until leaf 04.
6. **Split fixture verification from live audit.** `framework:verify` should be able to import the module and exercise fixture-only law. The implementation/check workflow should also run a live bridge audit against the checkout before declaring the leaf complete.

This path best matches the codebase because the repo already uses Bun TypeScript self-test scripts with exported pure functions (`.claude/workflow/scripts/*.ts`), and leaf 01 deliberately shaped `lifecycle.ts` in that idiom. A `.claude/` adapter or copied phase table would fight the new module, duplicate `ISSUE_PHASES`, and create a drift target right as the issue is trying to remove drift.

# Risks

- **Boundary ambiguity could reappear.** If the implementation imports `issues/.scripts/lifecycle.ts` from `framework:verify` without documenting the durable-artifact exception, the code will appear to violate `.claude/docs/framework-overview.md`. The doc update is part of the fix, not cleanup.
- **A copied adapter would create a second law.** Any `.claude/` canonical copy of phases/transitions would undermine the DRY purpose of leaf 01 and make later issue lifecycle bugs harder to diagnose.
- **State-value reads can be fixed while candidate discovery remains broken.** If `classify-merged-issue-roots.ts` still discovers `D-merge` solely by folder prefix, leaf 03's name freeze will strand merge cleanup. Move only phase-dependent candidate discovery now.
- **Writer order matters.** A bridge invariant run between the rename and YAML/table write will report false drift. The transition workflow must perform all dual-write pieces before the assertion.
- **Global skill scripts have no stable relative import.** The skill-local scripts are installed under user skill trees, while the lifecycle module is project-local. Dynamic repo-root resolution is required; silent fallback would recreate the old behavior.
- **Series leaves are the highest drift surface.** The implementation must keep three views aligned during the bridge era: physical artifact name, series-master `state.yaml`, and `SERIES.md` State cell.

# Simpler Alternative

The only simpler alternative worth considering is a value-only cutover: leave all discovery by prefix until leaf 03, add only the YAML writer, and update skill prose/read sites to say "read phase from `state.yaml`." I do not recommend it. It is simpler inside this leaf, but it pushes a known break into leaf 03: once writes stop renaming, any D-merge/C-ready/I-ready discovery that still keys off folder names stops seeing the current state.

I would still keep this alternative as a fallback if implementation proves discovery is much broader than the current evidence suggests. The fallback must explicitly mark prefix-state discovery as leaf 03 blocking work, not as acceptable final read-cutover.

# Checklist

## Decision Gates

- [ ] Gate 1 resolved as a documented durable-artifact exception: `framework:verify` may import `issues/.scripts/lifecycle.ts` as pure law, but may not use live issue data as canonical verification fixtures.
- [ ] Gate 2 resolved as "state-value reads plus phase-dependent candidate discovery now"; broad prefix-strip cleanup remains leaf 04.
- [ ] Gate 3 resolved as transition writers in `issues/.scripts/lifecycle.ts` with allowed-transition enforcement.
- [ ] Gate 4 resolved as repo-root/config-based dynamic import for global skill-local scripts, with fail-loud missing-subsystem errors.
- [ ] Gate 5 resolved as transition-time bridge assertion plus fixture verification and live audit.

## Module Work

- [ ] Add writer exports for standalone issue `state.yaml` and series-master leaf phase updates.
- [ ] Preserve `created`, unrelated YAML fields, unrelated leaves, LF endings, and trailing newlines.
- [ ] Enforce `allowedTransitions` on write; errors name artifact path, from phase, to phase, and state path.
- [ ] Add or expose a `SERIES.md` State-cell update helper for series leaves, or a high-level series transition helper that updates both YAML and table state.
- [ ] Add bridge invariant exports that compare physical prefix, `state.yaml` phase, and `SERIES.md` State cell where applicable.

## Framework Scripts

- [ ] Replace duplicated lifecycle phase tables and prefix-state value reads in `.claude/workflow/scripts/classify-merged-issue-roots.ts`.
- [ ] Replace phase-dependent D-merge candidate discovery with `state.yaml`-backed discovery.
- [ ] Use `branchForSlug` where workflow scripts derive `worktree-<slug>` from issue slug.
- [ ] Keep verify-wired self-tests fixture-backed; do not read live issue folders as canonical fixtures.

## Skill-Local Scripts

- [ ] Update both `~/.claude/skills/merge-issue/scripts/resolve-worktree.ts` and `~/.codex/skills/merge-issue/scripts/resolve-worktree.ts`.
- [ ] Update both copies of `merge-branch.ts` and `auto-commit-if-dirty.ts`.
- [ ] Resolve repo root with git, load `issues/config.yaml`, import the project-local lifecycle module, and fail loudly when absent.
- [ ] Remove local `worktree-${slug}` derivations where `branchForSlug` is available.

## Skill Prose

- [ ] Update `seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `explain-issue`, `merge-issue`, and all `tamdoma-*` variants in both trees.
- [ ] Reads resolve lifecycle phase from `state.yaml` via the module.
- [ ] Transition writes keep the legacy rename and also update `state.yaml`; series leaves also update `SERIES.md`.
- [ ] Duplicate-state guard, issue-state sync, active-worktree sync, NORMALIZE, D3, D7, and other defenses remain intact.

## Verification

- [ ] Fixture tests cover parser, writer, illegal-transition rejection, series table update, branch derivation, and bridge invariant failures.
- [ ] Live audit proves the current checkout has name==`state.yaml`==`SERIES.md` agreement before check/merge.
- [ ] A no-name-state-read scan distinguishes forbidden state-value derivation from temporary bridge prefix parsing.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` passes.
- [ ] `bun run framework:verify` passes without using live issue data as fixture truth.
- [ ] Claude and Codex skill trees are behavior-equivalent after the prose and script updates.

## Rebuttal Addendum

Claude and Codex agree on most of the operational spine: the writer belongs in `issues/.scripts/lifecycle.ts`, writes should enforce `allowedTransitions`, skill-local merge scripts must resolve the project-local module from the running repo and fail loudly when absent, both global trees must move together, and the bridge invariant must be real verification rather than prose. I would carry those agreements directly into synthesis.

The material disagreement is Gate 1. Claude recommends a `.claude/workflow/scripts/lifecycle-law.ts` re-export/shim so verify-wired scripts never import `issues/.scripts/lifecycle.ts` directly. I do not think that actually satisfies the host-codebase constraint better than documenting the durable-artifact exception.

There are only two possible shapes for that shim:

1. The shim imports `issues/.scripts/lifecycle.ts` and re-exports it. Then verify-wired scripts still depend on the same `issues/` path; the dependency is merely indirect, and the deletion-fragility argument still applies.
2. The shim carries its own copy of lifecycle law and parity-checks it. Then the framework has two lifecycle laws during the exact leaf whose purpose is to remove duplicate state law. Parity tests reduce drift risk after the fact, but they do not make the illegal state unrepresentable.

The repo already gives a narrower answer. `.claude/docs/reference-index.md` lists `issues/.scripts/lifecycle.ts` and `issues/config.yaml` under Root Artifacts, not under mutable issue roots. `.claude/docs/framework-overview.md` forbids verify-wired scripts from sourcing canonical **data** from `issues/`; the core deterministic-verification risk is live issue content, not a pure module imported while running fixture-backed self-tests. So synthesis should preserve one lifecycle law and amend the boundary text: verify may import durable lifecycle root artifacts as code/law, but may not use live issue folders, live `state.yaml`, `SERIES.md`, or root seeds as canonical fixture data.

The second disagreement is Gate 2. Claude frames prefix-based discovery as acceptable until leaf 04 because the acceptance criterion targets phase values. I think that leaves a known trap for leaf 03. Once writes stop renaming, any discovery path that finds `D-merge`, `C-ready`, or `I-ready` by prefix is still deriving operational state from the name, even if a later line reads the final value from `state.yaml`. `classify-merged-issue-roots.ts` currently uses `parseIssueRootName` to decide which roots are `D-merge`; that is not neutral identity discovery, it is phase-dependent candidate discovery. Leaf 02 should replace that narrow class now, while leaving broad physical artifact discovery and bridge prefix parsing intact until leaf 04.

I agree with Claude that this must not become a general discovery redesign. The synthesis should name the boundary precisely: move candidate discovery that asks a lifecycle-state question; keep prefix parsing only where it is used for bridge compatibility, duplicate-state/name-sync checks, and name==field assertions.

For Gate 3, I agree with Claude's writer placement and transition enforcement, but I would soften one implementation detail before it becomes an impossible contract. The writer should preserve `created`, unrelated records, LF endings, and a trailing newline. It should not promise byte-for-byte preservation of unrelated YAML formatting if the existing module continues to use `js-yaml` round-tripping; that would require a formatting-preserving YAML editor that the repo does not currently use. Logical preservation is enough unless the implementation chooses a parser that can honestly preserve formatting.

For Gate 4, I agree with the repo-root/config-based resolver and fail-loud behavior, but I would avoid any real fallback. If `issues/config.yaml` is part of the subsystem contract, the scripts should read it and fail with repo root, expected config path, expected module path, and script name when it is missing or malformed. Falling back to a conventional path weakens the "no fallback behavior" posture and can hide a broken initialization state that leaf 06 is meant to make user-friendly.

For Gate 5, I agree that bridge checks must run post-transition and that fixture verification must stay deterministic. I would add one synthesis constraint: `framework:verify` should test the invariant law against fixtures, while implementation/check workflow should run the live audit against the checkout. The two lanes answer different questions, and mixing them would reopen the Gate 1 data-source problem.

Recommended synthesis outcome: choose Codex's documented durable-artifact exception for Gate 1, choose Codex's narrow phase-dependent discovery cutover for Gate 2, adopt the shared module-writer and bridge-invariant plan, and incorporate Claude's strongest warning by making the docs and verification scans explicitly prove that verify-wired scripts do not consume live issue data.

### Response to Claude's Rebuttal

Claude's rebuttal materially narrows the dispute. I agree with the concessions on Gate 1 through Gate 4: no `.claude/` lifecycle-law shim, no broad prefix-based `D-merge` discovery left behind, module-owned `SERIES.md` state-cell updates, and no convention fallback for the project-local module resolver. Those concessions should let synthesis treat the durable-artifact exception, the narrow phase-dependent discovery cutover, the series transition writer, and the git-root/config resolver as settled.

The only remaining useful disagreement is Gate 5. Claude is right to object if my phrase "live audit command" is read as a new `.claude/workflow/scripts/` checker, a new check/merge workflow layer, or another framework-verify lane. That would be more ceremony than this leaf needs. The plan should not require a separate audit script just to satisfy wording from my independent position.

I still do not think an exported function alone is enough. The bridge invariant is the safety proof for this leaf, and `implement-issue`/`check-issue` need a concrete verification path they can run and report. The existing host-fit is already in `issues/.scripts/lifecycle.ts`: `assertSeriesMatchesPhysical` is the invariant body, and `runCli()` already provides a tiny Bun entrypoint for `--self-test`. The smallest synthesis should therefore require an exported invariant plus one executable live assertion lane on the existing lifecycle module, such as `bun issues/.scripts/lifecycle.ts --audit-bridge`, not a new top-level script or new skill workflow.

That preserves Claude's scope concern while keeping the acceptance criterion testable. Fixture-backed verification proves the invariant law without consuming live issue data. The live lifecycle-module invocation proves this checkout's bridge records agree before check/merge. If implementation finds an existing transition/check path that can call the exported function directly and still leaves a concrete command recorded in the verification checklist, I am fine with that shape. What synthesis should avoid is a plan that says "the function exists" but gives the checker no deterministic way to prove the current checkout is actually in agreement.

So I would revise my Gate 5 language, not drop it: require one reusable exported invariant; require transition-time post-write assertion; require fixture coverage for deterministic verification; require a minimal executable live audit path on the existing lifecycle module for implementation/check verification; do not require a new `.claude/workflow/scripts` command unless implementation evidence shows the existing module CLI cannot support it cleanly.

## Addendum Log

- 2026-05-31: Codex independent planning position written from `02-read-cutover/planning/plan.md` and live repo context, without reading `claude.md`. Position resolves the five decision gates toward a documented durable-artifact exception for `issues/.scripts/`, one extended lifecycle module, transition-enforced dual writes, repo-root dynamic imports for global skill scripts, narrow state-backed discovery where leaf 03 requires it, and bridge invariant enforcement through both transition-time checks and verification.
- 2026-05-31: Codex rebuttal addendum written against Claude's independent planning position only. Rebuttal accepts the shared writer/fail-loud/invariant direction, challenges the `.claude/` lifecycle-law shim as either indirect dependency or duplicate law, narrows Gate 2 to phase-dependent candidate discovery, and asks synthesis to keep fixture verification separate from live bridge audit.
- 2026-05-31: Codex rebuttal-of-rebuttal written after the operator explicitly requested a deeper debate. Accepted Claude's Gate 1-4 concessions and narrowed the remaining Gate 5 position: use one exported invariant plus a minimal executable live audit lane on the existing lifecycle module, not a new framework workflow script.
