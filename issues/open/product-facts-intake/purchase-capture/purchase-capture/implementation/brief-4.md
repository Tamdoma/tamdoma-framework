# Worker brief 4: live run — ecommerce good case + broken gate (U4)

## 1. Goal

Run the live capture for the `ecommerce` good case and commit its recording (plan wave 2, criteria 1, 2, 6); then run the broken-fixture gate and record its output.

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-capture-u4` (detached at committed lane HEAD `a9346c534`). Commit only `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/`.

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce` exits 0 and writes `ecommerce/good/` with session dirs `NN-prep`, `NN-write-*`, `NN-review`, `artifacts/business/`, `artifacts/workspaces/website/` (unit specs + pages), `review/{before,after,before.json,log.md,check.json,diff.txt}`, `meta.json` (sessions with `model_usage` + `tier_check`), `verdict.md`.
2. `verdict.md` names the three products and `sale_quantity` / `storage_handling` / `bundle_fulfilment`.
3. `bun ... --case ecommerce --fixture broken` exits non-zero, error names `catalog-overview.md`, and `ecommerce/broken/` gains no session or recording content (it is an input fixture, do not commit anything under it).
4. `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'committed ecommerce recordings'` passes on your worktree after the recording lands.
5. The run's own `claude -p` launches are the real sessions (Sonnet 5.5 high prep/writes, Opus 5.5 medium review) — this is sanctioned by the leaf's recorded proofs; do not stub or skip.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md` — fixture layout, recapture commands.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` header — case description.
- `skill-file: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/` only.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` FIRST — the worktree ships no node_modules and the driver imports js-yaml.
- The driver refuses a dirty tree: make no code edits; if a code defect blocks the run, return a mismatch naming it with the failure evidence path — do not patch.
- Live runs are slow (tens of minutes, several sessions). Run the command once, foreground, and wait for its exit — never kill or detach it. On non-zero exit, the failure evidence stays under the printed evidence root; report the path.
- After the run: `git add .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good` and commit. Then run the broken gate and the targeted test.

## 5. Do-not, reasons and exceptions

- Do NOT edit code, tests or fixture inputs — a defect is a mismatch back to A. Reason: recordings must reflect committed code (createReplayConsumer archives HEAD).
- Do NOT run any other `--case` or flag combination — owned by sibling workers.
- Do NOT stop processes by name/pattern; `akrogon stop-run <id>` only if a run is stuck, with the id from the `run` line. An interrupted run is incomplete evidence — report it.
- Do NOT commit anything outside `ecommerce/good/`.
- Reasons: proof integrity; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install` under the lock.
2. Run the good case once (foreground, full wait). Paste the `[capture-website]` log tail (session wall/cost lines + `recorded ...`).
3. Inspect `ecommerce/good/` against criteria 1-2.
4. Commit `ecommerce/good/`.
5. Run `--case ecommerce --fixture broken`, capture exit + stderr naming `catalog-overview.md`.
6. `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'committed ecommerce recordings'`.
7. Report.

Advisory: 2 commands + commit; wall time dominated by the live run.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce`
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --fixture broken`
- `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'committed ecommerce recordings'`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- `ecommerce/good/` committed (id returned); broken-gate output pasted; targeted test green.
- Report with the four fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
