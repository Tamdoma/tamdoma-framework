# Brief 3: U3 — delete verify-content-specimen, its proof-script lines, and the doc-reading self-test case

## 1. Goal

Land plan D5 + D6 (brief criterion 5): `verify-content-specimen.js` and every live reference to it outside `.claude/hooks/tests/fixtures/` recordings are deleted; the `verify-astro-architecture.js` self-test case `doc-postbuild-command-carries-dist-root` that reads a `whole-skill-default.md` command another unit deletes is removed.

## 2. Acceptance criteria

1. `git rm .claude/skills/dev-build-astro/scripts/verify-content-specimen.js` — file gone from the tree.
2. `run-internal-gate-function-proof.ts` contains no `comp-rich-text`, no `content-specimen`, and no `Specimen` string; `bun test ./.claude/hooks/tests/internal-gate-function.test.ts ./.claude/hooks/tests/internal-gate-proof-resume.test.ts` passes (replays committed recordings; the imported helpers `runStageValid`, `runVerdict`, `sessionLogStatus` are untouched).
3. `verify-astro-architecture.js` contains no `doc-postbuild-command-carries-dist-root`; `bun run test:sb-arch-source-checks` passes (the deleted case reads `whole-skill-default.md`, whose command stays until wave 2 — your run happens while the doc still has it, so a red run here means your deletion or another case broke, return a mismatch only if a *different* case fails).
4. `bun run hooks:typecheck` exits 0.
5. Nothing else under `.claude/` gains or loses a `verify-content-specimen` reference — the replay test and the md prose are another unit's commit; leave them exactly as they are.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/one-gate-path/one-gate-path/plan.md` — D5, D6 and the C5 row.
- `.claude/workflow/scripts/run-internal-gate-function-proof.ts` lines ~252-264 (`LIBRARY_HTML` comp-rich-text specimen divs), ~289-293 (`COMPONENT_MAP` `'comp-rich-text'` entry), ~704 (`batch` array entry), plus the comment at line ~252 mentioning the specimen check.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` lines ~1075-1090 — the `doc-postbuild-command-carries-dist-root` block: it reads `whole-skill-default.md`, finds the `--strict` command line, asserts `--dist-root`, and replays it.
- `.claude/hooks/tests/one-gate-path.test.ts` — the committed C5 spec (do not run it; its `rg` scan goes green only after wave-2 prose lands, so its red now is expected and is not your failure).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Delete `.claude/skills/dev-build-astro/scripts/verify-content-specimen.js` with `git rm`.
- In `run-internal-gate-function-proof.ts`: delete the `comp-rich-text` div block inside `LIBRARY_HTML` (the `<div id="comp-rich-text">` … `</div>` including its nested `content-specimen` div, keeping the surrounding `<section id="comp-section-services">` and `</body></html>`); delete the `'comp-rich-text'` entry inside `COMPONENT_MAP`; delete `'comp-rich-text'` from the fidelity `batch` array (~line 704, leaving `['comp-section-hero', 'comp-section-services']`); delete or reword the comment at line ~252 that says the specimen satisfies the gate's specimen check. Keep `LIBRARY_HTML` a valid joined string array.
- In `verify-astro-architecture.js`: delete the whole `{ ... }` block that ends in `report('doc-postbuild-command-carries-dist-root', ...)` — from its leading comment `// Criterion 4: the documented post-build command...` through the closing `}` before `// The generated default 404...`.
- Creation commit: `5b27f02476` (lane HEAD at wave-1 launch).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file: planned tests are committed; a red one is a mismatch returned to A.
- Do not touch `.claude/hooks/tests/fixtures/` — recordings keep their history by design (criterion 5's exclusion).
- Do not touch `post-build-gate.md`, `whole-skill-default.md`, `fidelity-gate.md`, `build-verify.md`, `verification-gates.json`, `gate-route-binding-replay.test.ts`, `run-verification-gates.ts`, or `verification-gates.ts` — other units own them.
- Do not run `one-gate-path.test.ts` or `gate-route-binding-replay.test.ts` as your evidence — the first goes green only in wave 2; the second's committed edit is A's.
- Never run `git stash` (shared across all worktrees); to set work aside, commit it and `git reset --soft 5b27f02476` before your final single commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `git rm .claude/skills/dev-build-astro/scripts/verify-content-specimen.js` (criterion 1).
2. Edit `run-internal-gate-function-proof.ts` per section 4 (criterion 2).
3. Edit `verify-astro-architecture.js` per section 4 (criterion 3).
4. Run `bun install --frozen-lockfile --backend=copyfile` once, then section-7 commands (criteria 2–4).
5. Commit once; return the report.

Advisory size: ~3 files, under 15 turns.

## 7. Commands

Run each through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/one-gate-path/one-gate-path --name <label> -- <cmd>` from your worktree root, citing the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --leaf <leaf> --name u3-internal-gate -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts ./.claude/hooks/tests/internal-gate-proof-resume.test.ts`
- `akrogon run-check --leaf <leaf> --name u3-arch-selftest -- bun run test:sb-arch-source-checks`
- `akrogon run-check --leaf <leaf> --name u3-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Criteria 1–5 with pasted check lines and the commit id. Fill in below and return the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
