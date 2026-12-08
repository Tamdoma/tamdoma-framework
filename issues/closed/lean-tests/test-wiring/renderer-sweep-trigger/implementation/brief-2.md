# Unit brief U2: verify wiring for the gated sweep

## 1. Goal

Route merge verify through the new gate: replace the `test:renderer-expectations` token in `framework:verify:rest-d` with the new `test:renderer-sweep-gate` script token, add the gate's package script line, and put `record-expectations.ts` on the on-demand list — plan decisions D1 and D6. The gate script itself already exists on this worktree's HEAD (`.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts`); do not touch it.

## 2. Numbered acceptance criteria

1. `package.json` gains exactly this script line: `"test:renderer-sweep-gate": "bun .claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts"` placed adjacent to the `test:renderer-expectations` line.
2. In `framework:verify:rest-d`, the token `test:renderer-expectations` is replaced by `test:renderer-sweep-gate` at the same list position (between `test:lighthouse-floor` and `test:committed-site-env`). The `test:renderer-expectations` script definition line itself is unchanged.
3. `.claude/hooks/tests/verify-on-demand.txt` gains a comment line naming this leaf and the entry `.claude/skills/dev-render-satellite/test/record-expectations.ts` as its final lines, matching the file's existing comment style.
4. `bun run test:wiring-checks` passes in the worktree (the on-demand move is exactly what verify-pin-unlock's excuse covers — this must exit 0 with no other edits).
5. `node -e`/`bun` JSON parse of `package.json` confirms valid JSON and the diff of the file is exactly the two changes (script line + token).

## 3. Read-first list

- `package.json` lines ~175 and ~231-240 — the `test:wiring-checks`, `test:renderer-expectations` and `framework:verify:rest-d` lines.
- `.claude/hooks/tests/verify-on-demand.txt` — current content (5 lines, one cf-pages entry).
- `.claude/hooks/tests/verify-aliases.test.ts` — only if the wiring check fails: the `onDemandExcused` and missingNames logic around line 383-650.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Files owned: `package.json`, `.claude/hooks/tests/verify-on-demand.txt`. Nothing else.

- `package.json` edits must preserve the file's exact formatting style (2-space indent, existing line structure). Use a text edit, not a JSON rewrite — a full re-serialization reformats the whole file and destroys the diff.
- The on-demand entry's comment per pin-unlock convention: `# renderer-sweep-trigger: frozen renderer sweep moved behind the gate script` then the path line.

Landed-first chunks: U1's gate script is already on your HEAD. Shared test resources: none. Worker worktree created at commit `6eb95318d8d7a7e767813a138833e8175c59e92e`; `node_modules` is symlinked already.

## 5. Do-not, reasons and exceptions

- Do NOT edit the gate script or `site-address-binding.test.ts` — other units own them; editing them collides at cherry-pick.
- Do NOT rewrite `package.json` wholesale — a JSON re-serialization hides the real change inside a formatting diff.
- Do NOT remove or alter the `test:renderer-expectations` script definition — freeze-renderer and manual reruns keep it; only its rest-d membership moves.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 6eb95318d8d7a7e767813a138833e8175c59e92e` and make the unit's one returned commit.
- You run commands unattended: no command that waits on a human, no poll or sleep loop, slow commands once in the foreground with the timeout above their expected run time, waiting on exit inside your turn. Re-express a harness denial inside the same grant and identity; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. Reason: no human answers a seat's command; there is no exception.

Restating: cherry-pick collisions lose work, wholesale rewrites hide diffs, and the script definition line must survive because the gate itself spawns the file directly and humans rerun it. The only exception is a revised brief from A.

## 6. Ordered steps

1. Edit `package.json` (criteria 1, 2). Edit `verify-on-demand.txt` (criterion 3).
2. Validate JSON and diff shape (criterion 5).
3. Run `cd /home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger-u2 && env AKROGON_BASE=HEAD bun run test:wiring-checks` (the wiring file compares worktree state; `AKROGON_BASE=HEAD` is the correct scratch-free invocation). Expect exit 0, ~372 pass. Keep the output through `akrogon run-check --name u2-wiring -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger-u2 && env AKROGON_BASE=HEAD bun run test:wiring-checks'` run from `/home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger` and cite the printed `check u2-wiring: <exit> <path>` line. If it fails, read the failing test output and fix within your two files; if the failure is outside your scope, return a mismatch with the output.
4. Commit both files in ONE commit: `feat(renderer-sweep-trigger): route merge verify through the renderer sweep gate` with body naming D1/D6. `package.json` is not a test file; `verify-on-demand.txt` is test data — end the commit message with the trailer line:
   `Test-Change: .claude/hooks/tests/verify-on-demand.txt renderer-sweep-trigger leaf (design D6): on-demand list gains record-expectations.ts so the sweep script can leave verify while its file stays invocable; no existing expectation changed`
5. Return the commit id and the report lines.

Advisory size: 2 files, under 6 turns.

## 7. Commands

- `node_modules/.bin/tsc` is NOT needed (no TS changes).
- The step-3 wiring command exactly as written.
- No other test commands; A runs criterion proofs separately.

## 8. Done-when, evidence and report

Done when: the diff shows exactly the three edits, `bun run test:wiring-checks` exits 0 in the worktree, and the commit carries the trailer. Report with the `check u2-wiring:` citation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
