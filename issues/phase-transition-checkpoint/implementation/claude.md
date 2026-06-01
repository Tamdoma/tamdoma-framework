# Position

The approved planning brief is execution-ready and the host already hands us almost the entire shape. The only existing CLI write path that touches two checkouts — `advanceSeriesLeafForApproval`, which writes the main root and then resolves the managed worktree by name and repeats the write (`issues/.scripts/lifecycle.ts:508`) — is the exact precedent the new `transition` verb should be modeled on. The verb plugs into `runCli` immediately after the `advance` block (`issues/.scripts/lifecycle.ts:730`), reuses `writeIssuePhase` / `transitionSeriesLeaf` for the guarded write, `resolveManagedWorktree` for checkout targeting, and the arg-array git surface already in the module. The genuinely new code is small: two tiny git helpers (commit-in-checkout, push-worktree) and a push-status classifier. The risk in this issue is not architecture; it is three under-specified execution details that will silently break the change if missed.

**The verb must own both state writes, and the skill prose must stop doing its own write — not stack a second one.** Today the lifecycle skills apply the durable state transition through the module writer in both the main checkout and the active worktree copy. `writeIssuePhase` and `transitionSeriesLeaf` both call `isAllowedTransition(current.phase, to)` and throw on an illegal move (`issues/.scripts/lifecycle.ts:396`, `:434`). `isAllowedTransition('I-draft','I-draft')` is `false`, so if the verb writes state *and* the skill also writes it, whichever runs second sees `from === to` and throws `Illegal issue transition`. The Workstream-2 prose edit must therefore *replace* the skill's existing dual module-writer call with a single `transition` verb call, not add the verb on top of it. The "write in both checkouts" rule is preserved because the verb performs both writes internally, exactly as `advanceSeriesLeafForApproval` does (`issues/.scripts/lifecycle.ts:508`).

**The self-test is the first time the lifecycle module commits inside a fixture, and the fixture has no git identity for non-initial commits.** `createFixtureRepo` sets `GIT_AUTHOR_*` / `GIT_COMMITTER_*` only via per-call env on the *initial* `commit` (`issues/.scripts/lifecycle.ts:586`); it never runs `git config user.*`. Every prior self-test mutates `state.yaml` by writing YAML directly and never commits. The moment the `transition` self-test drives `git commit` through the module's own commit path, that commit fails with "Author identity unknown" unless identity is configured in the fixture repo. This is the single easiest way to make the whole self-test lane red.

**The loud-failure contract cannot reuse `execGit` as-is.** `execGit` runs with `stdio: 'ignore'` (`issues/.scripts/lifecycle.ts:520`), so a failed commit throws an error with no captured git output. The brief requires the mandatory local commit to fail with full context including git output. The commit helper must capture stderr/stdout (not ignore it) and re-throw with target, phase, checkout path, and the captured git text.

# Recommended Direction

Implement in this order, applied byte-identically to the `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` and `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts` payload copies. Do not edit this consuming repo's `issues/.scripts/lifecycle.ts` as part of the fix; it is a stamped consumer mirror re-stamped through the normal framework-update path (`issues/phase-transition-checkpoint/planning/plan.md` Scope + Rollout Notes).

1. **Two shared git helpers inside `lifecycle.ts`, beside `execGit`/`execGitText`.**
   - `commitInCheckout(root, addArgs, message)` — runs `execFileSync('git', ['-C', root, 'add', ...addArgs])` then a captured `git -C root commit -m message`. On non-zero exit it throws an `Error` whose message embeds the checkout root, the target+phase, and the captured git output. No `stdio: 'ignore'` here; capture is required for the loud-failure contract.
   - `pushManagedWorktree(root, branch)` — returns one of `'pushed' | 'blocked' | 'unavailable' | 'no remote configured'`. First check `git -C root remote`; empty ⇒ `no remote configured`. Otherwise attempt a captured `git -C root push` and classify: success ⇒ `pushed`; stderr matching rejection markers (`[rejected]`, `non-fast-forward`, `protected`, `denied`, `failed to push`) ⇒ `blocked`; stderr matching transport markers (`could not resolve host`, `unable to access`, `connection`, `timed out`) ⇒ `unavailable`. Mirror the four-status vocabulary from `merge-issue`'s `## Automatic Actions` (`~/.claude/skills/merge-issue/SKILL.md:80`).
2. **A `transition` block in `runCli` after the `advance` block** (`issues/.scripts/lifecycle.ts:730`). Parse `transition issue <slug> <to-phase> --message <msg>` and `transition series <series> <leaf> <to-phase> --message <msg>`; reject missing target/phase/message with a `Usage:` throw, validating `isIssuePhase(toRaw)` the same way `advance` does (`issues/.scripts/lifecycle.ts:732`). Extract the message as the argv element after `--message` — arg arrays mean it round-trips verbatim with no shell interpolation.
3. **State write + checkpoint, gated on checkout type** (resolve the worktree with `resolveManagedWorktree(execRoot, config, slug-or-leaf)`):
   - **Worktree active:** `writeIssuePhase`/`transitionSeriesLeaf` against the worktree root, then `commitInCheckout(worktreeRoot, ['.'], message)` (broad stage — the one-`worktree-<slug>`-per-issue invariant makes every dirty file attributable, capturing implementation edits outside `issues/`); then `writeIssuePhase`/`transitionSeriesLeaf` against the main root, then `commitInCheckout(mainRoot, [<scoped lifecycle paths>], message)` (local mirror, never `.`); then `pushManagedWorktree(worktreeRoot, branch)`. Never push `main`.
   - **No worktree (standalone on main):** `writeIssuePhase`/`transitionSeriesLeaf` against the main root, then `commitInCheckout(mainRoot, [<scoped issue lifecycle paths>], message)` (local, path-scoped, never `.`). No push.
   - Scoped lifecycle paths: for a standalone issue, `issues/<slug>/`; for a series leaf, `issues/<series>/state.yaml` plus the resolved leaf artifact path. Path-scoping on every `main` commit is what keeps `merge-issue` NORMALIZE from later blocking on unattributable dirty `main` (`~/.claude/skills/merge-issue/SKILL.md`).
4. **Configure git identity in `createFixtureRepo`** (`issues/.scripts/lifecycle.ts:584`, right after `git init`): `git config user.email` + `git config user.name`, so the production commit path stays env-clean and the fixture can commit on the module's own code path.
5. **Extend `runSelfTest`** with the three-case staging matrix + message round-trip (detail in Checklist). Reuse the existing `git worktree add -b worktree-sample issues/worktrees/sample HEAD` pattern already used by the public-approval fixture (`issues/.scripts/lifecycle.ts:694`) to build the worktree-active cases.
6. **Workstream 2 prose**, in both trees: replace the dual module-writer transition step in `consult-issue` (the `P-draft→P-synth`, `P-synth→I-draft`, `I-draft→I-synth`, `I-synth→I-ready` advances), `implement-issue` (`I-ready→C-ready`), and `check-issue` (`C-ready⇄C-fix`) with a single `transition` verb call carrying a phase-meaningful message. Leave `merge-issue`'s terminal `→D-merge` approval-commit untouched.
7. **Parity/verification**: re-stamp the Codex payload byte-identical to the Claude payload, run `bun <payload>/issues/.scripts/lifecycle.ts --self-test` green, and diff-confirm both payload scripts and all three prose edits match across trees.

# Risks

1. **(High) Push-status classification is stderr-string heuristics.** `blocked` vs `unavailable` is inferred from git's human-readable stderr, which is locale- and transport-dependent. Mitigation: keep the marker lists explicit and commented; deterministically fixture `no remote configured`, `pushed`, and `blocked` against local bare repos; treat `unavailable` as a documented best-effort match rather than a fixtured guarantee. Never let an unclassifiable push failure fail the transition — the local commit already succeeded.
2. **(High) Fixture commit identity.** Without `git config user.*` in `createFixtureRepo`, the first module-driven commit throws "Author identity unknown" and the entire self-test lane fails. Easy to miss because no existing self-test commits through the module.
3. **(High) Double-write hard error.** If the skill prose adds the `transition` call without removing its existing in-both-checkouts module-writer write, the second writer hits `from === to` and throws `Illegal issue transition`. The prose edit must replace, not stack.
4. **(Med) Loud-failure needs captured output.** Reusing `execGit` (`stdio: 'ignore'`) for the mandatory commit yields a context-free throw, violating the "fail loudly with git output" constraint. The commit helper must capture, not ignore.
5. **(Med) No-worktree path-scope drops out-of-`issues/` code — including this issue's own dogfooding.** `phase-transition-checkpoint` is being worked on `main` with no worktree, so once shipped, its own `I-ready→C-ready` transition would checkpoint `issues/phase-transition-checkpoint/` only and not the `lifecycle.ts`/SKILL.md edits. This is the approved tradeoff (the managed worktree is the implementation-backup surface; the main-direct escape hatch is explicitly out of scope per `planning/plan.md`), but it must be visible to anyone working an implementation directly on `main`.
6. **(Med) Cross-tree / mirror drift.** Three failure modes: the two payload scripts diverging, the three prose edits diverging, and accidentally editing this repo's consumer-mirror `issues/.scripts/lifecycle.ts` as if it were the fix surface. Verify byte-identity explicitly and leave the consumer mirror to framework-update.
7. **(Low) Empty-commit safety.** A legal transition always changes `state.yaml`, so the scoped main commit is never empty; broad worktree `add .` always has the state change. No `--allow-empty` needed, and an empty commit would correctly surface as a loud failure rather than be masked.

# Simpler Alternative

Keep the new surface as thin as possible and accept a slightly less complete fixture lane:

- **Generalize the existing dual-write shape instead of inventing a parallel one.** `advanceSeriesLeafForApprovalRoot` already encodes "guarded write in one root" (`issues/.scripts/lifecycle.ts:450`); the verb is that, called once per checkout, plus a commit. Resist adding configuration, flags, or a push-policy abstraction — the verb is one straight-line function.
- **Fixture only the deterministic push statuses.** Cover `no remote configured` (the fixture is already remoteless), and add `pushed` + `blocked` against throwaway local bare repos. Do *not* try to simulate `unavailable` (network/DNS failure) in the fixture lane — string-matching a simulated transport error is flaky and low-value. Document `unavailable` as covered by the classifier's marker list, asserted by a direct unit check on the classifier function rather than a live push.

This still satisfies every acceptance criterion (four-status vocabulary present and reported; commit behavior proven without a real remote) while keeping the test lane deterministic and the diff minimal. I do not recommend going further and collapsing the four statuses to two (`pushed` / `not pushed`): the brief locked the four-status mirror of `merge-issue` (Fork B), and divergence would re-introduce the very doc/code vocabulary tension the planning phase resolved.

# Checklist

### Payload `lifecycle.ts` (both trees, byte-identical)

- [ ] Add `commitInCheckout(root, addArgs, message)` beside `execGit`/`execGitText` (`issues/.scripts/lifecycle.ts:520`); capture git output; on failure throw with checkout root + target + phase + git output.
- [ ] Add `pushManagedWorktree(root, branch)` returning `'pushed' | 'blocked' | 'unavailable' | 'no remote configured'`; `git remote` empty ⇒ `no remote configured`; classify push stderr for `blocked` vs `unavailable`; success ⇒ `pushed`.
- [ ] Add a `transition` block in `runCli` after the `advance` block (`issues/.scripts/lifecycle.ts:738`); parse `issue <slug> <to> --message <msg>` and `series <series> <leaf> <to> --message <msg>`; `Usage:` throw on missing args; validate `isIssuePhase`.
- [ ] Extract `--message` as the argv element after `--message`; reject a missing/empty message.
- [ ] Resolve the worktree via `resolveManagedWorktree(execRoot, config, slug | leaf)`.
- [ ] Worktree-active branch: write worktree state → `commitInCheckout(worktreeRoot, ['.'], msg)` → write main state → `commitInCheckout(mainRoot, [scopedPaths], msg)` (local) → `pushManagedWorktree(worktreeRoot, branch)`.
- [ ] No-worktree branch: write main state → `commitInCheckout(mainRoot, [scopedPaths], msg)` (local, no push).
- [ ] Scoped paths: standalone ⇒ `issues/<slug>/`; series leaf ⇒ `issues/<series>/state.yaml` + resolved leaf artifact repo path (via `resolveSeriesLeafArtifact`).
- [ ] Never `git add .` on a `main` commit; never push from a `main` checkout.
- [ ] Report the push status from the verb's `log()` output without failing the transition on a non-`pushed` result.

### Self-test (`runSelfTest`)

- [ ] Add `git config user.email` + `git config user.name` to `createFixtureRepo` after `git init` (`issues/.scripts/lifecycle.ts:584`).
- [ ] Case (a): managed-worktree transition commit **includes** a representative non-`issues/` file written into the worktree before the transition; assert it is in the worktree HEAD commit.
- [ ] Case (b): worktree-active main-mirror commit **excludes** an unrelated dirty `main` file while still committing the scoped lifecycle paths; assert the unrelated file stays unstaged/uncommitted on main.
- [ ] Case (c): no-worktree standalone transition commits the issue change but **excludes** an unrelated dirty `main` file.
- [ ] Assert `created` is preserved across the transition commit (re-parse state.yaml).
- [ ] Assert a message containing quotes / `$` / backticks round-trips intact via `git log -1 --format=%B`.
- [ ] Assert the remoteless fixture push resolves to `no remote configured` (or is skipped) without erroring; add `pushed` + `blocked` against local bare repos.
- [ ] `bun <payload>/issues/.scripts/lifecycle.ts --self-test` passes.

### Skill prose (both trees)

- [ ] `consult-issue`: replace the dual module-writer transition step with a single `transition` verb call for `P-draft→P-synth`, `P-synth→I-draft`, `I-draft→I-synth`, `I-synth→I-ready`; keep the "both checkouts" semantics (now satisfied by the verb).
- [ ] `implement-issue`: route `I-ready→C-ready` through the verb.
- [ ] `check-issue`: route `C-ready→C-fix` and `C-fix→C-ready` through the verb; leave terminal `→D-merge` untouched.
- [ ] Apply identical prose to each skill's copy in both trees.

### Parity / preservation

- [ ] Codex payload `lifecycle.ts` byte-identical to the Claude payload.
- [ ] Three prose edits present and parallel across both trees.
- [ ] Do not edit this repo's consumer-mirror `issues/.scripts/lifecycle.ts`.
- [ ] Illegal-transition guard, `created` preservation, series-vs-physical assertions unchanged.
- [ ] `merge-issue` commit/push and `auto-commit-if-dirty.ts` untouched; no `main` auto-push; no real-remote push in fixtures.

## Rebuttal Addendum

Codex's independent position is built on the same host scan and lands on the same architecture I did: a `transition` verb beside `advance` in the payload `lifecycle.ts`, the existing guarded writers as the only phase-mutation authority, checkout-type-conditioned staging, the four-status push vocabulary from live `merge-issue`, loud-and-contextual mandatory commits, `auto-commit-if-dirty.ts` left untouched, and byte-identical edits across both trees. I take all of that as settled. Four points sharpen or correct Codex's independent position; they are ordered by execution risk.

1. **(Agree, amplify) The stale `implementation/plan.md` is the real `I-ready` blocker, and I under-weighted it.** Codex is right that the execution brief still reads "pending planning synthesis" with placeholder Ordered Execution / Done Means sections (`issues/phase-transition-checkpoint/implementation/plan.md`), and that this blocks `I-ready` even though planning is resolved. My independent position focused on the `lifecycle.ts` mechanics and did not flag this. I concede the point and add the precision: rewriting that brief is the *implementation synthesis* pass's job (synthesis rewrites `plan.md` into the execution contract), not this consultant pass and not implement-issue. It is a deliverable of the next-but-one step, not a code change.

2. **(Disagree, grounded) Codex's Risk 3 wants the verb to tolerate a "nothing to commit" no-op; with the chosen writers that case cannot legitimately occur, and tolerating it would mask a real failure.** Codex posits transitions that "only change the worktree copy while the main mirror is already clean, or vice versa after reruns." But the verb reuses `writeIssuePhase` / `transitionSeriesLeaf`, and unlike the approval path — which deliberately early-returns on `current.phase === to` (`issues/.scripts/lifecycle.ts:461`) — those writers *throw* on `from === to` because `isAllowedTransition(to, to)` is `false` (`issues/.scripts/lifecycle.ts:396`, `:434`). So a rerun of an already-applied transition fails loudly at the write, never reaching a commit. And in the verb-owns-both-writes ordering, each checkout's `state.yaml` is mutated immediately before that checkout is committed, so the staged set is never empty. The correct design therefore makes the no-op *impossible by construction* rather than *handled*: if a commit ever finds nothing staged, that is a writer that silently did not take, which must fail loudly under the no-success-shaped-error rule — not be reported as a clean skip. Keep Codex's three-outcome clarity (committed / failed / nothing), but resolve "nothing" to a raised error, not a tolerated path.

3. **(Gap in Codex) Codex's self-test items will not pass as written until fixture git identity is configured.** Codex lists managed-worktree, main-mirror, no-worktree, and message-round-trip fixtures, but its plan never addresses that `createFixtureRepo` sets author identity only via per-call env on the *initial* commit (`issues/.scripts/lifecycle.ts:586`) and never runs `git config user.*`. The `transition` self-test is the first time the module commits through its own code path inside a fixture; without identity in the fixture repo it dies with "Author identity unknown" and takes the whole lane red. Smallest safe fix: add `git config user.email` / `user.name` to `createFixtureRepo` right after `git init` (`issues/.scripts/lifecycle.ts:584`) so the production commit path stays env-clean.

4. **(Gap in Codex) "Route the advance through `transition`" must mean *replace* the skill's existing write, not stack a second one.** Codex's prose items ("route `P-draft -> P-synth` … through `transition`") are correct in direction but do not name the hazard: today the skills apply the transition through the module writer in *both* checkouts, so if the verb also writes and the old module-writer step is left in the prose, whichever runs second hits `from === to` and throws `Illegal issue transition` (`issues/.scripts/lifecycle.ts:396`). The prose edit has to delete the old dual module-writer step and leave the single verb call as the sole writer; the "write in both checkouts" semantics survive because the verb performs both writes internally, exactly as `advanceSeriesLeafForApproval` does (`issues/.scripts/lifecycle.ts:508`).

One minor note: Codex leaves the door open to restamping this repo's consumer-mirror `issues/.scripts/lifecycle.ts` "during verification." That is fine as a verification convenience, but it is not the fix surface — byte-identity must be asserted between the two payload copies, and the consumer mirror should otherwise ride the normal framework-update path (`issues/phase-transition-checkpoint/planning/plan.md` Scope).

## Addendum Log

- Wrote Claude's independent implementation position after reading the approved `planning/plan.md`, the live `issues/.scripts/lifecycle.ts` (module writers, `advance`/`advanceSeriesLeafForApproval` dual-checkout precedent, `runCli`, `execGit`/`execGitText`, `createFixtureRepo`/`runSelfTest`), `auto-commit-if-dirty.ts`, the `merge-issue` four-status push posture, and confirming no payload script already implements push classification.
- Added Claude's implementation rebuttal after re-reading the live `state.yaml`, Codex's independent implementation position, and the cited `lifecycle.ts` writer/approval/fixture surfaces; did not read Codex's pending rebuttal addendum.
