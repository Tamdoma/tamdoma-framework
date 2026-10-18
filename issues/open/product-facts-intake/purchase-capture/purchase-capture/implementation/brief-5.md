# Worker brief 5: live runs — prep-only record variants (U5)

## 1. Goal

Run the two live prep-only variant captures and commit their recordings (plan wave 2, criterion 3).

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-capture-u5` (detached at committed lane HEAD `a9346c534`). Commit only `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/missing-record/` and `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/missing-fact/`.

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-record --prep-only` exits 0 and writes `ecommerce/missing-record/` holding one session dir `01-prep` (handoff, session.json argv, transcript, claude-result, return.txt), `artifacts/business/products/` = the variant tree (no `pantry-pack.md` record), `artifacts/workspaces/website/` prep outputs, `meta.json`, `scripts.json`. No `02-*` session, no `review/`, no `verdict.md`.
2. `bun ... --case ecommerce --records missing-fact --prep-only` exits 0 and writes `ecommerce/missing-fact/` same layout, with `artifacts/business/products/sample-products/pantry-pack.md` lacking `sale_quantity` inside `purchase_facts`.
3. `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'prep-only'` passes on your worktree after both land.
4. The `claude -p` prep sessions are real (Sonnet 5.5 high) — sanctioned by the leaf's recorded proofs.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/records/` — variant trees.
- `skill-file: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `ecommerce/missing-record/`, `ecommerce/missing-fact/`.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` FIRST.
- The driver refuses a dirty tree: no code edits; a blocking defect is a mismatch with the failure evidence path.
- Each run is one slow live session — run once, foreground, wait for exit; on failure the evidence root is printed; report it.
- After each run `git add` its case dir; commit both at the end.

## 5. Do-not, reasons and exceptions

- Do NOT edit code, tests or fixture inputs — a defect is a mismatch back to A.
- Do NOT run the good case, `--page-variant` or `--fixture` — sibling workers own them.
- Do NOT stop processes by name/pattern; `akrogon stop-run <id>` only.
- Do NOT commit anything outside the two case dirs.
- Reasons: proof integrity; exceptions only via a revised brief from A.

## 6. Ordered steps

1. `bun install` under the lock.
2. Run missing-record; inspect the recording per criterion 1.
3. Run missing-fact; inspect per criterion 2.
4. Commit both case dirs.
5. `bun test -t 'prep-only'`.
6. Report.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-record --prep-only`
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-fact --prep-only`
- `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts -t 'prep-only'`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- Both case dirs committed (id returned); targeted test green.
- Report with the four fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
