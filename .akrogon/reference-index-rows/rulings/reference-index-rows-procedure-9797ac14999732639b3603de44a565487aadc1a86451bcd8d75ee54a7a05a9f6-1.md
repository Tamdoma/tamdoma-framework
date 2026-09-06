disposition: resume

# Ruling: merge refused by a second lifecycle control root

record: `issues/open/reference-index-rows/failures/005-attempts-exhausted.yaml` (control root `/home/ivan/Work/infra/akrogon`)
item: reference-index-rows
repo: framework
step: procedure-9797ac14999732639b3603de44a565487aadc1a86451bcd8d75ee54a7a05a9f6--advice
seat: framework-consultant-0, attempt 1
date: 2026-09-06

## Answer

Resume the merge. The park is a procedural blocker in the control repository's environment, not a
defect in this item's work, its plan, or its proof. One correction unblocks it, and it is made in the
akrogon control repository rather than on this branch:

Preferred, non-destructive:

```
git -C /home/ivan/Work/infra/akrogon worktree move \
  /home/ivan/Work/infra/akrogon-procedural-recovery \
  /home/ivan/Work/infra/akrogon/issues/worktrees/helper-procedural-recovery
```

The checkout, its files and its branch survive intact. `resolveControlRoot`
(`issues/.scripts/lifecycle/repository-discovery.ts:408-419`) drops every worktree whose path sits
under the managed root, so the entry stops being a control-root candidate and exactly one candidate
remains. The moved checkout does not become a lane: `listManagedWorktrees`
(`repository-discovery.ts:430-441`) additionally requires the branch to start with `branch_prefix`
`worktree-`, and `helper/procedural-recovery` does not. Every consumer of the managed root goes
through that function; nothing in `issues/.scripts` scans the directory.

Equivalent, if the helper lane is finished with the checkout:

```
git -C /home/ivan/Work/infra/akrogon worktree remove /home/ivan/Work/infra/akrogon-procedural-recovery
```

Branch `helper/procedural-recovery` (`a61945c6d4e21e262b129972556ad13ce710e234`) and its nine commits
not on `main` survive removal, and `git worktree add` recreates the checkout.

Either form leaves the merge row to run on its own. No lifecycle state is edited by this ruling and no
resume was run by this seat.

## Diagnosis

**F1. One root cause, in the control repository's worktree registration.** The merge resolves this
item's artifact ownership before it touches the framework checkout: `merge-branch.ts:352` calls
`resolveIssueArtifactOwnership(leafRoot, worktreeName)`, which calls `resolveControlRoot` on the leaf
root at `lifecycle/lifecycle-repository.ts:50`. The leaf root is the akrogon control root, which is
why the refusal names akrogon paths for an item whose repo is `framework`. `resolveControlRoot`
derives the control root by elimination — every registered worktree that is not under
`issues/worktrees/` — and throws unless exactly one remains. Two remain:

```
$ git -C /home/ivan/Work/infra/akrogon worktree list --porcelain \
    | awk '/^worktree /{p=$2} /^branch /{print p, $2}' \
    | grep -v "/home/ivan/Work/infra/akrogon/issues/worktrees/"
/home/ivan/Work/infra/akrogon                     refs/heads/main
/home/ivan/Work/infra/akrogon-procedural-recovery refs/heads/helper/procedural-recovery
```

These are the two candidates named verbatim in the park record. The three detached-HEAD entries
(`issues/run/runtime/versions/*`, `/tmp/broadcast-e2e-*`) carry no branch line and are dropped by
`parseWorktreePorcelain` before the filter.

**F2. The blocker predates the attempts and is unrelated to this item.** The second registration was
created at `2026-09-06 10:22:52 +02:00` (`stat` on
`/home/ivan/Work/infra/akrogon/.git/worktrees/akrogon-procedural-recovery/gitdir`). The three merge
attempts ran at `12:35:00.800Z`, `12:35:45.809Z` and `12:36:30.801Z`
(`issues/open/reference-index-rows/attempts/01{7,8,9}-merge-reconciler.yaml`), each carrying the
identical signature and each naming the same `required_proof`. Attempt 3 exhausted the cap and parked
as `005-attempts-exhausted.yaml`. Nothing in the three attempts varies, and nothing on this branch
influences the refusal.

**F3. Both lines under `missing` in the dispatch are downstream of F1, not separate deficiencies.**
`worktree-reference-index-rows is not an ancestor of the repo's default branch` is the merge itself,
which never ran. `missing issues/open/reference-index-rows/verification-summary.md` is the engine's own
artifact: `MERGE_SUMMARY_FILE` (`reconciler/step-table.ts:82`) is written by `commitSummary`
(`reconciler/merge-run.ts:150-165`) into the item's leaf folder in the control repository, after the
merge computes and before the finalize chain archives the evidence it summarises. No seat writes it,
and it cannot exist while the merge refuses. Both clear when the merge lands.

**F4. The item side is merge-ready and nothing about the proof needs redoing.** The round-8 verdict
(`.akrogon/reference-index-rows/judge/round-8/verdict.md`) is clean: eight findings, zero `accept`,
zero `reject`. Its commit `dcc7fedf` is the branch tip, which is the first gate `cleanVerdictCurrent`
applies (`reconciler/judge-proofs.ts:227-244`, `head !== verdict.commit`). The implementation surface
`.claude/docs/reference-index.md` has not moved since `760dd95ae7c1b0de159b3e43ea40c0a69092b4fe`, and
its four contract commands were re-run green in round 8 with the two discriminating checks red against
both `587b98de` and the merge base `97f9481e`.

**F5. The correction is safe and reversible, which is why this is a resume and not a hold.** The
helper checkout is clean (`git -C /home/ivan/Work/infra/akrogon-procedural-recovery status
--porcelain` → empty, `0` lines), carries no `locked` marker in its admin directory, and no running
process holds it as a working directory (`/proc/*/cwd` scan → no match). Its nine unmerged commits
live on the branch, not in the checkout, so neither form of the correction can lose work, and both
are undone by one command.

## The required machinery path the plan omits

`issues/open/reference-index-rows/verification-summary.md` must be written. Read literally, the locked
plan forbids it: `chunk-01.md` `## Owned paths` grants `write: .claude/docs/reference-index.md only`,
`## Must not change` forbids "any file outside the owned write path", and `design.md` `### Exclusions`
says "No path outside `.claude/docs/reference-index.md` is written."

That literal reading is a plan defect, not a bar on the path. The plan's owned-paths list describes
what a seat may implement; it does not and cannot govern the machinery carriers the engine contract
grants — the chunk file, `qa/`, `rulings/`, `questions/`, `verification.md` and the judge paths, all of
which this item has already used and committed under the same locked text, plus the merge summary the
merge run writes in the control repository. The plan is defective in omitting them, and the omission
is recorded here rather than read as a prohibition.

Two consequences follow, and neither costs the item anything. The summary is written by
`commitSummary`, not by hand: no seat should create it, and its absence today is a symptom of the
refusal rather than work anyone owes. And it lands in the akrogon control repository, not on this
branch, so it cannot disturb the pathset acceptance the item is measured on — `chunk-01.md` A7 and the
`## Verification` diff command both range over the framework branch against its merge base.

## Plan text it follows from

- `.akrogon/reference-index-rows/chunk-01.md` `## Owned paths`: "write: `.claude/docs/reference-index.md` only, for these five row edits" — the write scope this ruling leaves untouched.
- `.akrogon/reference-index-rows/chunk-01.md` `## Must not change`: "Do not change runtime code, the three tests, the verifier, the gate configuration, any other index row, or any file outside the owned write path" — the sentence that, read literally, omits every machinery carrier, named above as a plan defect.
- `.akrogon/reference-index-rows/chunk-01.md` `## Acceptance criteria` A7: "The implementation diff against its merge base contains `.claude/docs/reference-index.md` and no other implementation path" — satisfied on this branch and unaffected by a summary committed in the control repository.
- `.akrogon/reference-index-rows/design.md` `## Binding decisions, verbatim`: "Ownership: `agent-owned`. No step physically requires the operator." — the merge blocker is a worktree registration, so nothing here becomes operator-owned.
- `.akrogon/reference-index-rows/design.md` `### Rollout and risk`: "No runtime effect and no rollback concern." — the merge carries no staged rollout that a delay or a retry could disturb.
- `.akrogon/reference-index-rows/brief.md` `## Done-criteria` 1-7 — all seven were measured green in the round-8 verdict; the park does not reopen any of them.

## What to expect on the retry, and what is not a new failure

This ruling is committed on the item branch, so the branch tip moves off the round-8 verdict commit.
`mergeReadyVerdict` will then return `voided` with "the verdict is no longer the item branch tip"
(`merge-run.ts:110-111`) and the row will route the item back to the judge entry step
(`merge-run.ts:412-419`, reached at `merge-run.ts:521-522`) before it ever reaches the control-root
resolution. That routing is the engine working as written, not a second blocker: it produces a round-9
verdict over an implementation surface that has not changed since `760dd95a`, and the merge is retried
after it. The control-root correction is required either way, because the retry reaches the same
refusal without it.

## Retry scope

This grants one retry cycle for this unchanged proof snapshot — the round-9 verdict the tip move
forces, followed by one merge attempt sequence under the row's own attempt cap. It is not a standing
grant. If the merge refuses again on the same control-root signature, the correction was not applied
and the right response is a new record naming that fact, not another retry. If it refuses on a
different signature, that is a new question.

## Latent risk recorded, not routed

The framework repository carries the same shape: `/home/ivan/Work/infra/framework-liveness-repair`
on `helper/liveness-entry-repair` is a second non-managed worktree there. It does not affect this
merge — the reconciler passes the leaf root explicitly and no call in the merge path resolves a
control root from the framework checkout — but any lifecycle verb invoked by hand from the framework
checkout that resolves its own root, `merge-finalize.ts:51-54` among them, refuses identically. The
durable question, whether `resolveControlRoot` should read `repos.<name>.path` from `issues/config.yaml`
instead of deriving the root by elimination, belongs to a separate akrogon item and is outside this
item's locked plan.

spend: total=6445135 tokens (input=146, cache-write=189806, cache-read=6201172, output=54011), harness=Claude Code, field=`message.usage` summed over the 73 usage-bearing assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/0566e16b-dc34-444b-80e8-2176104f409c.jsonl`. The harness records no cost field for this session, so no USD figure exists to report — `grep -c '"costUSD"' <transcript>` → `0`. Model `claude-opus-5[1m]`, session `0566e16b-dc34-444b-80e8-2176104f409c`, role=advice, seat=framework-consultant-0, attempt 1, measured immediately before this artifact's commit.
