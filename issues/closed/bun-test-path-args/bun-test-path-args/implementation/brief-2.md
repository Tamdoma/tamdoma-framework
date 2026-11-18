# Sub-brief 2: add ./ to 5 live bun-test instruction lines under .claude/

## 1. Goal

Implement plan decision D6 for leaf `bun-test-path-args` criterion 2: 5 live instruction lines under `.claude/` tell a session to run `bun test .<dir>/...` without `./`; insert the `./` prefix so Bun does not read them as name filters.

## 2. Numbered acceptance criteria

1. Each of the 5 named lines reads `bun test ... ./.claude/...` after the edit (the `./` is inserted before the bare `.claude/` arg; everything else on the line is byte-identical).
2. The exempt files are untouched: the 3 `recording/` READMEs and the 2 `client-voice-spine` `meta.json` files stay byte-identical.
3. `grep -rnE 'bun test[^&#|;]*? \.[^/.[:space:]]' .claude/ | grep -v node_modules` returns exactly the 5 exempt lines (3 recording READMEs and 2 meta.json proofs).

## 3. Read-first list

- The 6 files in section 4, at the named lines.
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Exact edits (current line text at HEAD `5d09c678d0`):

- `.claude/hooks/tests/satellite-review-spine.test.ts:23` — ` * Run: bun test --timeout=60000 .claude/hooks/tests/satellite-review-spine.test.ts` → ` * Run: bun test --timeout=60000 ./.claude/hooks/tests/satellite-review-spine.test.ts`
- `.claude/skills/arch-define-entity/test/business-name.test.ts:10` — `//   bun test .claude/skills/arch-define-entity/test/business-name.test.ts` → `//   bun test ./.claude/skills/arch-define-entity/test/business-name.test.ts`
- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts:7` — same edit pattern.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts:22` — ` * Run: bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` → ` * Run: bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`
- `.claude/hooks/tests/fixtures/unit-outcome/extraction-review/README.md:38` — `` `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` `` → `` `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` ``
- `.claude/hooks/tests/fixtures/unit-outcome/satellite-update/README.md:38` — same edit.

Do NOT touch (exempt per plan D6, recorded text):
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{distinct-15,nav-wrap,stub}/recording/README.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json`

Owns: the 6 files above. No chunks must land first; no shared test resource. Worker worktree created at leaf HEAD `5d09c678d0`.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test logic — these are comment/README text edits only; the files happen to be test-matched so the commit needs `Test-Change:` trailers. Reason: tests are locked after planning. Exception: a revised brief from A.
- Do not touch any exempt file — recording artifacts stay as recorded by the brief. Exception: none.
- Do not edit `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` — owned by `client-skill-verify`; it already has no bare form on this base. Exception: none.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside, commit it as a WIP commit, then before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Do not stop processes by command-line pattern (`pkill -f`, `killall`).

Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Make the 6 edits in section 4 (criterion 1).
2. Run the grep in section 7 and confirm exactly the 5 exempt lines remain (criteria 2, 3).

Advisory size: 6 files, one line each, under 12 turns.

## 7. Commands

- `akrogon run-check --name u2-grep -- sh -c "grep -rnE 'bun test[^&#|;]*? \.[^/.[:space:]]' .claude/ | grep -v node_modules"` — expected exit 1 is wrong; grep exits 0 when lines match. Expected: exit 0 with exactly the 5 exempt lines.

## 8. Done-when, evidence and report

One commit changing only the 6 named files, with a `Test-Change:` trailer per changed test-matched file (final trailer block, one line each):

```
Test-Change: .claude/hooks/tests/satellite-review-spine.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
Test-Change: .claude/skills/arch-define-entity/test/business-name.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
```

(The two fixture READMEs are not test-matched files; no trailer needed for them.)

Return the commit ID, the `check u2-grep:` line and the grep output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
