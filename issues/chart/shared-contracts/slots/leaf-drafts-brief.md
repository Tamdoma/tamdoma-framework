# shared-contracts: leaf draft review (B and C)

The operator approved the handoff review on 2026-10-16 with "1a | 2a | 3a | 4a | 5a". The answers mean:
- 1a: hand off 3 leaves now. The Pages wiring (pages-replay) moved to satellite-deploy-truth, because with real answers every non-dry Pages preflight halts on `whoami --json` until that chart fixes the account check.
- 2a: recording-replay criterion 5 keeps one live run of the shipped capture command. Its grant is recorded in recording-replay `readiness.yaml`.
- 3a: the Workers go-live custom-domain attach has no recording and keeps a labelled typed answer.
- 4a: lifecycle route, debate no.
- 5a: capture logs deleted, plus 2 reports filed separately (Tamdoma/tamdoma-framework#274 and #275).

The door also set one rule without a question, and the operator saw it: a hand-typed Wrangler answer stays only where no recording can produce it, labelled in its test with the real step or failure it stands for. Criterion 5 of workers-replay and fleet-replay names the kept ones.

## Drafts to review

Folder: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/aaf66f7eeeb652c4e/sc-leaves/shared-contracts/`
- `ISSUE.md`
- `recording-replay/` (brief.md, design.md, readiness.yaml, state.yaml)
- `workers-replay/` (same files, blocked-by recording-replay)
- `fleet-replay/` (same files, blocked-by recording-replay)

## Context you may read

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/CHART.md` and its `forks/stub-recordings.md` and `forks/capture-plan.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/capture-run-report.md`
- The recordings under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/recordings/`
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`
- The framework code the drafts name

Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`.

## What to check

Read each draft as the implementer who must deliver it:
1. Can each done-criterion be met within the leaf's owned surfaces and its blocked-by, with the machinery that exists on main or that recording-replay delivers?
2. Does each criterion state an observable result? It must not name a test file, an assertion or a test count, and must not claim repo health outside the leaf.
3. Does every promise one leaf makes to another have a matching owner? Does each dependent's brief say what it consumes from recording-replay?
4. Does any binding decision from stub recordings or capture plan lack a home in these 3 leaves? Do not count the Pages wiring, which now lives in satellite-deploy-truth.
5. Does the recording-replay grant cover every operation criterion 5 needs, including cleanup and read-back, and nothing more?
6. Is any argv a Workers or fleet production path calls missing from the recordings, but not named as a kept typed answer?

## Return

Write disagreements only. Give each one evidence (path:line) and a concrete change to the draft text. If you have none, write "No change." Return file:
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/leaf-drafts-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/leaf-drafts-C.md`
