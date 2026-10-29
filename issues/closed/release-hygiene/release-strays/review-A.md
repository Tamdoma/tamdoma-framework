# Review A: release-strays

Base `867f672f9` (AKROGON_BASE = origin/main); reviewed head `d8e87b6e5`. Branch diff `867f672f9...HEAD`: `.gitignore` (+3: comment plus `/*/scratchpad/`, `__pycache__/` inside the `# >>> tamdoma-framework >>>` block, generated-output section), deletions of `773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt` and `.claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc`, and the new `.claude/skills/admin-factory-update/test/release-strays.fixtures.ts`.

## Verification evidence

- `check release-strays-fixture: 0 implementation/check-release-strays-fixture-1793221944919-1975208.log` — `PASS strays-untracked`, `PASS block-ignores`, `PASS export-tool-runs` on `d8e87b6e5`.
- `akrogon verify` → "verify leaf d8e87b6e56799d66c21f714588507c7f00f9f3b4: green".
- Planning-era red recorded in `plan.md` (check 1793221739394): both failing sections red for the missing behavior, `export-tool-runs` green.
- Live spot checks this pass: `git ls-files` count of scratchpad/`__pycache__` paths is 0; worktree clean after the green run (fixture removes its probe dirs in `finally`).
- `Test-Change:` trailer on `d8e87b6e5` cites real `check-ignore -v` output and the `execFileSync` maxBuffer overflow — both real sources; the change narrows nothing: `cat-file -e <sha>:<path>` asserts absence on the same built tree `buildReleaseCommit` produces.

## Judgment

- Criteria 1–3 each have a planned proof section green on the reviewed head; the proofs exercise the real boundaries (real index, real `buildReleaseCommit`, real git ignore engine on real files, real python3 process), no mocks of the unit under test.
- Diff matches plan D1–D8: two literal `git rm` deletions, two rules inside the marker block in the named section, one fixture file globbed into `test:factory-update`, no doc changes needed (verified: `admin-factory-update/SKILL.md` carries no fixture inventory).
- Fixture internals fixed mid-implementation (`cat-file -e` for the whole-tree `ls-tree` that overflowed maxBuffer; `check-ignore` pattern at field 2). The proof command did not change, so this is not a proof-command correction; expectations unchanged.
- Residual check: a fixture run writes one dangling commit object into the live object store (plan D4, accepted); probe dirs are cleaned in `finally` — the green run left `git status` clean, confirmed above.

No documented behavior changed; no `AREA.md` touched.

## Verdict

`ready` — no Fixes, no Nits, no operator actions.
