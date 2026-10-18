# Worker brief 6: live run — planted page variant (U6)

## 1. Goal

Run the live capture for the planted-page variant and commit its recording (plan wave 2, criterion 4).

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-capture-u6` (detached at committed lane HEAD `a9346c534`). Commit only `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/` (and `ecommerce/README.md` only if its recapture block drifted — otherwise untouched).

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact` exits 0 and writes `ecommerce/omit-fact/` with the good-case layout plus `review/planted-page.json` listing the written path `.../product-pages/pantry-pack.md`.
2. `ecommerce/omit-fact/review/before/product-pages/pantry-pack.md` is byte-identical to the fixture `ecommerce/pages/omit-fact/pantry-pack.md` (the planted page replaced the written page before the review record).
3. A `NN-review` session exists with its transcript/handoff; `review/{after,log.md,check.json,diff.txt}` present.
4. `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'planted page variant'` passes on your worktree after the recording lands.
5. Real `claude -p` sessions (prep/writes Sonnet 5.5 high, review Opus 5.5 medium) — sanctioned by the leaf's recorded proofs.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages/omit-fact/pantry-pack.md` — the planted variant.
- `skill-file: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `ecommerce/omit-fact/` (+ `ecommerce/README.md` only for a needed recapture-command fix).

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` FIRST.
- The driver refuses a dirty tree: no code edits; a blocking defect is a mismatch with the failure evidence path.
- One slow live run — run once, foreground, wait for exit; on failure report the printed evidence root.
- Then `git add ecommerce/omit-fact` and commit.

## 5. Do-not, reasons and exceptions

- Do NOT edit code, tests or fixture inputs — a defect is a mismatch back to A.
- Do NOT run other cases or flags — sibling workers own them.
- Do NOT stop processes by name/pattern; `akrogon stop-run <id>` only.
- Do NOT commit outside `ecommerce/omit-fact/` (plus README only if drifted).
- Reasons: proof integrity; exceptions only via a revised brief from A.

## 6. Ordered steps

1. `bun install` under the lock.
2. Run the variant case once; inspect per criteria 1-3.
3. Commit `ecommerce/omit-fact/`.
4. `bun test -t 'planted page variant'`.
5. Report.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact`
- `diff .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages/omit-fact/pantry-pack.md .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/review/before/product-pages/pantry-pack.md`
- `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'planted page variant'`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- `ecommerce/omit-fact/` committed (id returned); targeted test green.
- Report with the four fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
