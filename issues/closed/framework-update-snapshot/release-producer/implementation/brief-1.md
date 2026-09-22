# Implementation brief 1: retire muse-audit.md, prove EOL clean

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/release-producer`. Edit only there. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-snapshot/release-producer/plan.md`.

## 1. Goal

Execute plan steps A1–A5 (decisions D1–D4): delete `muse-audit.md`, reword one history parenthetical so the literal `muse-audit` grep is empty, and produce evidenced EOL output (expected no-op; renormalize only on exact hits).

## 2. Numbered acceptance criteria

1. EOL before-output captured in full; it shows zero `i/crlf` or `i/mixed` index entries, or the exact hit paths are listed. (C1)
2. `muse-audit.md` is deleted from the tracked tree. (C2)
3. `learnings/history/2026-09-14-bun-spyon-fs-cross-module.md` line 5 reads `(muse audit fixes)`; no other line in that file changes. (C2)
4. `git grep -n muse-audit -- . ':(exclude)issues'` exits 1 with no output, and `muse-audit.md` is absent from `git ls-files` outside `issues/`. (C2)
5. If criterion 1 found hits only: exactly those paths were passed to `git add --renormalize`, left staged apart from the deletion, `git diff --cached -w --stat -- <paths>` is empty, and the EOL check re-runs clean. Otherwise no renormalization ran and the no-op is stated. (C1, C3)
6. The section 7 changed-test command passes.

No new test files: this is a tracked deletion plus a one-line reword (ponytail: trivial one-liners need no test). Criteria 1–5 verify via the plan's own commands, run before and after the edits.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The leaf `plan.md` above (contract; its Verification block is the exact command pattern to copy)
- Worktree `muse-audit.md` (confirm it is the brief's target, then delete)
- Worktree `learnings/history/2026-09-14-bun-spyon-fs-cross-module.md` (line 5 only)
- Worktree `.gitattributes` (context for the EOL check)

Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- `git rm muse-audit.md` (D1).
- One-line edit: `(muse-audit-fixes)` → `(muse audit fixes)` in the history file line 5 (D2).
- Conditional: `git add --renormalize -- <exact hit paths>` (D4).
- No new interfaces, signatures, or data shapes. Preceding-worker output: none (first unit).

## 5. Do-not, reasons and exceptions

- Do not touch `.github/workflows/release-branch.yml`: it defines the release set and is read-only for this leaf. Exception: none.
- Do not touch `.gitattributes`, `.claude/docs/architecture.md`, anything under `.claude/skills/admin-factory-update/`, `package.json`, any consumer repo, or anything under `issues/` or the spec tree: out of scope (D5); the worktree diff must stay code-only or handoff refuses it. Exception: a revised brief from B.
- Do not renormalize beyond the exact hit paths (never `-A`): unrelated blobs must not churn. Exception: none.
- Do not commit: B commits on the leaf branch. Exception: none.
- Do not open, print, or write `.env` or `.env.*`: forbidden; this leaf needs no credentials. Exception: none.
- On any scope conflict, interface mismatch, or work clearly beyond section 6, return a mismatch naming the conflict, the evidence, and the smallest brief correction instead of improvising. Exception: a revised brief from B authorizing the change.

Reasons restated: the release workflow and sibling-owned files stay untouched so parallel leaves do not collide; renormalization stays minimal so C3 stays verifiable; B owns commits so handoff gates see one clean diff; mismatches go back to B because only B may change scope.

## 6. Ordered steps

1. (Criterion 1) Run the EOL before-check exactly as `git ls-files --eol -z -- . ':(exclude)issues'`, render readable via `tr '\0' '\n'`, save the full output for the report. Expect 4,418 `i/lf` + 19 `i/none` (empty `.gitkeep`/`attended` files, accepted) and zero `i/crlf`/`i/mixed`.
2. (Criterion 2) `git rm muse-audit.md`.
3. (Criterion 3) Reword only the line-5 parenthetical in the history file.
4. (Criterion 4) Run both C2 proof commands; both must return nothing.
5. (Criterion 5) Only if step 1 found hits: renormalize exactly those paths, verify the cached `-w` stat is empty, re-run the EOL check clean, leave the renormalized paths staged and everything else unstaged. Otherwise state the no-op.
6. (Criterion 6) Run the section 7 command from the worktree.

Advisory size: about 2 files and under 8 turns (each file costs a read, an edit, and a test run). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree, with this exact base:

```sh
AKROGON_BASE=5234db4668636cd438d31e14199d17a2cd65e601; export AKROGON_BASE; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite the worker runs. B runs the full checks separately.

## 8. Done-when, evidence and report

Done when criteria 1–6 hold, the worktree diff touches only `muse-audit.md` (deleted), the history file (one line), and any renormalized paths, and nothing is committed. Paste the full EOL before-output (and after-output if renormalization ran), both C2 proof results, and the section 7 result. State limitations and unverified criteria explicitly; there is no end-to-end artifact beyond the worktree diff.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
