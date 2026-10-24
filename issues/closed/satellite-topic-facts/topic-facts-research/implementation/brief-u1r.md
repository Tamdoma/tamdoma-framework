# Worker brief U1r — finish U1 (resumed worktree)

## 1. Goal

A previous worker died mid-U1 with nearly all edits already in the tree, uncommitted. Your job is the remainder only: verify what is written, fix anything broken inside your owned paths, run the check commands, and commit.

Worktree: `/home/ivan/.akrogon/worktrees/framework/topic-facts-research-u1` (your cwd, detached HEAD `cc30e94fb` = lane base + the frozen fixture-citations fix).

The original brief is `implementation/brief-1.md` in the same folder — it is your contract for scope and interfaces; this brief only changes the procedure.

## 2. Acceptance criteria

Same as brief-1.md section 2: `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` green (all six tests, including C3's `build-pools --check` exit-4 verdicts — note: C3's `runPools` calls exercise `build-pools.ts` from *this* worktree, which does NOT carry the U2 parityGate extension yet, so a `runPools --check` that expects exit 4 on the facts verdict may fail because the gate is absent; if C3 fails ONLY on `runPools` calls with stderr/stdout showing eligibility `OK` instead of facts verdicts, do NOT "fix" build-pools.ts — report it as U2-dependent).

## 3. Read-first

- `implementation/brief-1.md` (scope, interfaces, do-not) in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research/`
- The plan: `…/topic-facts-research/plan.md` D1–D9, D12–D13
- Already-written code: `git status` in your worktree shows modified `artifact-contract.ts`, `SKILL.md`, `quickref.md`, `fit-helpers.ts` and untracked `scripts/topic-facts.ts`, `schemas/topic-facts.schema.json`

## 4. Change list and needed interfaces

Unchanged from brief-1.md. New in this resumed tree:

- `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/citations.json` is already upgraded to the frozen schema on your HEAD (`cc30e94fb`). It is NOT yours to commit again — it is committed. Do not touch it.

## 5. Do-not

- Do not edit or add tests.
- Do not touch `build-pools.ts`, `run-fixture-network.ts`, fixture data, or the snapshot.
- Do not widen scope.
- Reasons and exceptions: unchanged from brief-1.md §5.

## 6. Ordered steps

1. `git status` + `git diff` the modified files; read `scripts/topic-facts.ts` fully and confirm it matches brief-1.md's export list and the plan's D1–D9 semantics (halt order, excerpt verify, binding axes).
2. Install deps if needed: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
3. Run the commands in §7; fix failures inside your owned paths.
4. Commit everything you own in ONE commit: `scripts/topic-facts.ts`, `schemas/topic-facts.schema.json`, `artifact-contract.ts`, `fit-helpers.ts`, `SKILL.md`, `kit/quickref.md`. Do NOT commit `fixture-network/00-network/citations.json` (already committed). A commit touching `fit-helpers.ts` (a test-matched path) needs the `Test-Change: .claude/skills/arch-discover-providers/test/fit-helpers.ts plan D8: writeAllEligible seeds a bound topic-facts.json for the build-pools check gate` trailer; the planned-test files themselves are unchanged.

## 7. Commands

- `akrogon run-check --name u1r-facts -- bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts`
- `akrogon run-check --name u1r-dilutor -- bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts`
- `akrogon run-check --name u1r-pools -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `akrogon run-check --name u1r-route -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts -t 'route'`
- `akrogon run-check --name u1r-tsc -- bun run hooks:typecheck`

Cite each `check <label>: <exit> <path>` line in the report.

## 8. Done-when, evidence, report

All own-scope commands exit 0 (or a C3 `runPools` red explained by the missing U2 gate), one commit on the detached HEAD containing all and only your owned paths. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
