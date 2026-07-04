# Position

Codex agrees with the brief's core direction: this leaf should restore the lifecycle contracts before doing prose polish, and the restoration direction should be repo-to-payload, then payload-to-Codex mirror, then payload-to-repo sync. The repo script is the live authority for current lifecycle behavior: it exposes the mandatory `phase` CLI, reads control-root state from worktrees, stores per-leaf `created`, and self-tests those contracts, while the global payload lacks the `phase` lane and still has older series-state behavior (`issues/.scripts/lifecycle.ts`).

The implementation plan needs three planning corrections before approval:

1. The "issues:pull-init-payload in report mode" step is not live. `package.json` wires `issues:pull-init-payload` to `.claude/workflow/scripts/pull-init-issues-payload.ts`, and that script delegates straight to `~/.claude/skills/init-issues/scripts/sync-payload.ts --into <repo-root>` with no dry-run or report flag (`package.json`, `.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`). Baseline comparison should therefore use read-only hash/diff commands, or the plan must explicitly authorize adding a report mode to the sync script as a scoped contract change.
2. The mirror-parity acceptance language should distinguish source/prose parity from secret-store parity. The skill prose differences I checked are role/path swaps, but `broadcast-issue/.env` differs and contains secret values, so a raw whole-folder byte diff is not a valid mirror parity gate for secrets (`~/.claude/skills/broadcast-issue/.env`, `~/.codex/skills/broadcast-issue/.env`). Treat `.env` as classified secret state, not as role-swap prose.
3. The `createdRepresentativePath` defect is a real lifecycle-law repair, not ordinary polish. The current repo still derives a directory leaf's `created` timestamp from the lexicographically first tracked file under the directory, so later-added files that sort before the scaffold can change the derived value and break `assertSeriesMatchesPhysical` (`issues/.scripts/lifecycle.ts`). The plan should name this as an allowed invariant repair despite the general "no lifecycle semantics changes" exclusion.

# Recommended Direction

Approve the brief after tightening those three points. The safest execution order is:

1. Run read-only baselines first: role-swap-aware skill/prose diffs, source payload-vs-repo diffs, and secret-file classification. Do not call `bun run issues:pull-init-payload` until the payload has caught up, because the live sync lane copies the `.claude` payload into both `.codex` and the repo (`.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`).
2. Port the three lagging payload files from repo to payload as contract restoration: `lifecycle.ts`, `prune-worktree.ts`, and `classify-merged-issue-roots.ts`. The repo `prune-worktree.ts` has a real self-test lane; the payload script treated `--self-test` as a worktree name when checked, which confirms the payload is not a safe source for the repo yet (`issues/.scripts/prune-worktree.ts`, `~/.claude/skills/init-issues/payload/issues/.scripts/prune-worktree.ts`).
3. Add `prune-worktree.ts` to `SELF_TEST_FILES` in `sync-payload.ts` before using the sync lane, because the global sync script currently copies that file but does not self-test it (`~/.claude/skills/init-issues/scripts/sync-payload.ts`).
4. Repair the `createdRepresentativePath` invariant with the smallest lifecycle change that preserves the intended state contract, then prove it with a fixture that reproduces the "later file sorts before scaffold" failure (`issues/.scripts/lifecycle.ts`).
5. Only after those contract repairs, do the Part II prose polish across the eight skill pairs, preserving locked templates and role swaps.

# Risks

- A premature sync is destructive in practice: the live sync lane copies the stale global payload over the repo scripts, so running it before the port would regress the repo's newer lifecycle behavior (`.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`).
- The plan's current baseline step references a report mode that does not exist, which creates an avoidable operator-footgun unless implementation replaces it with read-only diff/hash commands or explicitly adds the mode (`package.json`, `.claude/workflow/scripts/pull-init-issues-payload.ts`).
- Treating all mirror differences as byte-parity failures would rope secret values into the polish scope. That should stay out of the lifecycle mirror contract and be classified separately (`~/.claude/skills/broadcast-issue/.env`, `~/.codex/skills/broadcast-issue/.env`).
- The `createdRepresentativePath` repair can look like a semantic change if the plan does not frame it as restoring the invariant that `state.yaml` remains stable after normal leaf implementation commits (`issues/.scripts/lifecycle.ts`).
- Locked template blocks and emitted footer labels are machine-adjacent surfaces. Prose polish must preserve them byte-for-byte unless the plan names a specific unlocked fragment (`.claude/docs/quality-standards.md`, `~/.codex/skills/consult-issue/SKILL.md`).

# Simpler Alternative

If the full 8-skill polish is too large for one implementation pass, split the execution after contract restoration: first port and verify the payload, add the missing `prune-worktree.ts` self-test coverage, fix the `createdRepresentativePath` invariant, and sync the repo. Then treat prose polish as a follow-up under the same planning decision. This would not satisfy the whole leaf by itself, but it would repair the fresh-stamp breakage and reduce the riskiest self-modifying surface first.

# Checklist

- [ ] Replace the non-existent `issues:pull-init-payload` report-mode baseline with read-only hash/diff commands, or explicitly add a scoped report mode before any sync.
- [ ] Classify mirror diffs into role/path swaps, source-code parity failures, and excluded secret-store differences.
- [ ] Confirm the eight `SKILL.md` pairs are identical after role normalization, with `consult-issue` and tool-name differences treated as intentional mirror swaps.
- [ ] Port repo `issues/.scripts/lifecycle.ts` to both init-issues payload mirrors, preserving the live `phase` CLI, per-leaf `created`, control-root phase reads, and transition checkpoint behavior.
- [ ] Port repo `issues/.scripts/prune-worktree.ts` to both init-issues payload mirrors and add it to `SELF_TEST_FILES`.
- [ ] Port repo `issues/.scripts/classify-merged-issue-roots.ts` to both payload mirrors, preserving the current series-container retirement contract.
- [ ] Add or preserve a fixture that catches a directory leaf whose later committed artifact sorts before the materialization scaffold, then fix `createdRepresentativePath` or its caller so `assertSeriesMatchesPhysical` remains stable.
- [ ] Run payload self-tests, repo self-tests, mirror parity checks, `docs:check-merge-recipe-coverage`, and the final `framework:verify` gate after the sync.

## Rebuttal Addendum

Claude's independent position strengthens the same main conclusion Codex reached: the live repo scripts are the authoritative, newer lifecycle behavior; the payload must catch up before the sanctioned sync lane is used; role-swap-normalized skill prose is the right mirror-parity model; and locked consult-issue templates, emitted labels, lifecycle phase names, and state fields must stay frozen. I agree with that core direction.

Three parts of Claude's recommendation should be incorporated into synthesis:

1. The Standard Review Sequence reorder and `AskUserQuestion`/`request_user_input` line should be classified as documented role-specific vocabulary, not normalized away. That is the right handling for mirrored skills whose first pass names the local agent first.
2. Scratch copies before global mirror edits are necessary working hygiene because the global skill roots are not under git. This is not a design preference; it is the only practical rollback lane for `~/.claude` and `~/.codex`.
3. `docs:check-merge-recipe-coverage` is a real acceptance gate for merge-issue prose and should remain in the plan as a fixture-backed guard, especially before reshaping the long NORMALIZE passage.

Two parts need tightening before the shared plan is safe enough to approve:

1. Claude still describes a baseline run of `issues:pull-init-payload` as a "byte-report as-is" step, but the live repo command has no report/dry-run mode. `package.json` maps it to `.claude/workflow/scripts/pull-init-issues-payload.ts`, which directly invokes `~/.claude/skills/init-issues/scripts/sync-payload.ts --into <repo-root>`, and that script writes copied payload files before verifying byte identity (`package.json`, `.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`). Synthesis should replace that baseline with read-only hash/diff commands unless it explicitly authorizes a scoped report mode first.
2. Claude's optional payload polish ideas should stay gated behind the payload manifest and behavior-preservation rules. A new shared `test-helpers.ts` may be reasonable only if `sync-payload.ts` is updated to copy and self-test it and the import graph proves fresh stamps still work; otherwise the plan should align duplicate helpers in place. A `runSelfTest` split is similarly polish, not a prerequisite for the contract repair (`~/.claude/skills/init-issues/scripts/sync-payload.ts`, `.claude/docs/quality-standards.md`).

One omission matters enough to become a synthesis requirement: Claude's independent position does not call out the `createdRepresentativePath` instability, while the phase brief records it as a live lifecycle defect. The synthesized plan should explicitly authorize that fix as invariant restoration: a directory leaf's `created` value must not change just because a later implementation commit adds a tracked file that sorts before the original scaffold. Without that, the general "no lifecycle semantics changes" exclusion could cause an implementer to defer the very repair this lifecycle-law leaf needs (`issues/.scripts/lifecycle.ts`).

Net: Claude's position is compatible with Codex's position. Synthesis should merge Claude's richer prose-polish inventory and role-swap classification with Codex's stricter pre-sync safety gates: no write-mode sync during baseline, secret `.env` values excluded from byte-parity acceptance, and `createdRepresentativePath` named as an allowed lifecycle invariant repair.

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal of Codex's corrections mostly sharpens routing rather than changing the decision. I agree with the key ownership correction: the `createdRepresentativePath` repair should be authored in the init-issues payload after the repo-to-payload port, then delivered back to repo `issues/.scripts/lifecycle.ts` through the sanctioned sync lane, not by directly editing the repo script first. The live repo script is still the evidence source for the current defect: directory leaves choose the lexicographically first tracked file as the representative path, which makes `created` unstable when a later tracked file sorts before the scaffold (`issues/.scripts/lifecycle.ts`). The live sync lane is also exactly the lane Claude identifies: `pull-init-issues-payload.ts` invokes `sync-payload.ts --into <repo-root>`, while `sync-payload.ts` copies from the `.claude` payload into the `.codex` mirror and any `--into` target before running its configured self-tests (`.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`).

That means synthesis should revise one phrase in Codex's earlier framing: after the payload-side invariant fix, the final repo sync is not a byte restore to the old repo bytes. It is a sanctioned propagation of the repaired payload bytes, with `assertByteIdentity` proving target identity after copy. The important safety property remains the same: no write-mode repo sync during the baseline, because the same script has no report mode and copies files unconditionally (`.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`).

Claude's concession on report mode should become the synthesis rule without adding a new feature. A one-off read-only hash/diff baseline satisfies the planning need; adding a dry-run or report flag to `sync-payload.ts` would create new behavior in the tool under polish, and the quality standard explicitly prefers avoiding multi-mode behavior and YAGNI abstractions when an existing primitive covers the need (`.claude/docs/quality-standards.md`). If implementation later discovers that a persistent report mode is required, that should be an explicit scoped change, not an implied baseline prerequisite.

Claude's secret-store refinement is also right, with one boundary: the plan should exclude `.env` contents from parity notes, diff artifacts, and issue artifacts, and scratch-copy staging should not turn secrets into recorded evidence. If rollback hygiene touches secret files at all, it must remain local-only and unreported; mirror acceptance should classify those files as operator secret state rather than lifecycle prose or source parity.

On Claude's "thinner checklist" critique, the synthesis should keep the disciplines but preserve their priority. Scratch copies, the documented role-swap normalizer list, `docs:check-merge-recipe-coverage`, and transition/phase benchmarks are real safeguards and should remain. The optional Workstream C ideas stay as gated polish, not contract prerequisites: a shared `test-helpers.ts` is only acceptable if `PAYLOAD_FILES` and `SELF_TEST_FILES`/import paths prove fresh stamps still work, while a `runSelfTest` split should not delay the repo-to-payload catch-up, missing `prune-worktree.ts` self-test registration, or `createdRepresentativePath` invariant fixture (`~/.claude/skills/init-issues/scripts/sync-payload.ts`, `.claude/docs/quality-standards.md`).

Finally, Claude is right that `.codex` payload parity does not need a manual copy if the existing sync script is used with no `--into` arguments. The synthesis can name that as the mirror instrument, provided it remains after payload origin self-tests and never substitutes for the read-only baseline. No operator fork remains: the merged plan should take Claude's routing correction and Codex's safety gates together.

## Addendum Log

- Codex independent planning position written from `planning/plan.md`, configured grounding docs, live lifecycle scripts, package sync wiring, and global mirror/payload spot checks; peer consultant file not read.
- Codex rebuttal addendum written from `planning/plan.md`, Codex's position, Claude's independent planning position only, and the live sync/lifecycle grounding surfaces; Claude's rebuttal addendum was not read.
- Codex rebuttal-of-rebuttal addendum written from `planning/plan.md`, both consultant files including Claude's rebuttal addendum by explicit operator request, and live sync/lifecycle grounding surfaces.
