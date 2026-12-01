# Worker brief fix-2 — U2 emission repair (F4, F6 wiring)

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-fix2 (filled at wave creation)
Creation commit: 6c007541cb

## 1. Goal

Repair emission for review-B findings F4 and F6: the import file must carry the skill signature on the emitted Google Ads tags (F4), and the `default`/`plan` routes must actually execute `output/security-hints` before `output/write-deliverables` (F6).

## 2. Acceptance criteria

1. The reproduction test `the serialized import signs the emitted Google Ads tags` in `test/declined-import.test.ts` passes: the serialized import carries `notes: "Created by arch-create-analytics-config"` on every `dest_aw`/`awct`/`gclidw` tag, and the verifier still passes the file.
2. The contract test `the SKILL routes wire output/security-hints before output/write-deliverables` passes: `SKILL.md` frontmatter `routes.default` and `routes.plan` both list `output/security-hints` before `output/write-deliverables`.
3. `generate-desired-state.md`'s native step and the templates tell one consistent story about where the signature comes from; `declined-import.md`'s caveat text stays accurate (it already says tags are signed — now true). Read it; do not edit it (another worker owns it).
4. All pre-existing tests in `test/declined-import.test.ts` and the contract suite stay green. Tests are locked — never edit them; a red or wrong test returns as a mismatch.
5. `bun run lint` exits 0.

## 3. Read-first list

- `kit/gtm-templates/google-ads-config-tag.json`, `google-ads-conversion-tag.json`, `google-ads-linker-tag.json` — the templates.
- `kit/gtm-templates/clarity-tag.json` — the template pattern; note its `_notes` key is stripped by the serializer (INTERNAL_KEYS), which is why the signature cannot live there.
- `scripts/serialize-gtm-import.js` — `stripInternalFields` and enum normalization; confirm a plain `notes` field passes through unmodified.
- `scripts/apply-gtm-api.ts` line ~159 — `toApiResource` sets `notes: SIGNATURE`; the import file should carry the same string so the file, the console import and the API path agree.
- `test/declined-import.test.ts` — the locked reproduction at the top of the test list (the signing test).
- `SKILL.md` frontmatter routes and the Phase 6 narrative.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/kit/gtm-templates/google-ads-config-tag.json`, `google-ads-conversion-tag.json`, `google-ads-linker-tag.json`, `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`, `.claude/skills/arch-create-analytics-config/SKILL.md`. No other file.

Guidance:

- Signing: put `notes: "Created by arch-create-analytics-config"` directly on the three tag objects in the templates (a real import-format field, not `_notes` — `_notes` is stripped as internal). Update the template `_notes` documentation to say so. The serializer already passes plain fields through; verify with the reproduction test rather than assuming. The `generate-desired-state.md` native step should state that the emitted tags carry the signature in `notes` so the API apply owns them after either path.
- Wiring: in `SKILL.md` frontmatter, `routes.default` and `routes.plan` gain `output/security-hints` immediately before `output/write-deliverables`. The Phase 6 narrative already documents this order — the routes were missing it. Check whether any other route needs it: `execute` and `preflight` do not (they do not write deliverables).
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong test returns as a mismatch. Exception: none.
- Do not edit `scripts/serialize-gtm-import.js` unless the serializer provably drops plain `notes` — first confirm with the reproduction test; if it passes unchanged, the serializer needs nothing. Exception: none.
- Do not edit `declined-import.md`, `execute-run.md`, `security-hints.md` or `kit/contracts.md` — other workers own them or they need no change. Exception: a revised brief from A.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: locked tests as the contract, parallel-worker path collisions, shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Templates + generate-desired-state step text. Criterion 1, 3.
3. SKILL.md routes. Criterion 2.
4. Run both test commands in §7; iterate until green.
5. Run `bun run lint`.
6. Commit one commit with all work.

Advisory size: 4-5 files, under 22 turns.

## 7. Commands

```
bun test --isolate ./.claude/skills/arch-create-analytics-config/test/declined-import.test.ts
bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts
```

All tests in both files must pass in single runs. Keep output through `akrogon run-check --name fix2-declined-tests -- <cmd>` and `akrogon run-check --name fix2-contract-tests -- <cmd>` and cite the printed `check ...: <exit> <path>` lines. Run no other suite.

## 8. Done-when, evidence and report

Both suites green, lint clean, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log paths>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
