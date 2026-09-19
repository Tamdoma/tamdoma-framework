# Implementation report: impeccable-run-dir

Base: 819b4bc6f29fd3080161a20baa854c0e7fc02811
Head: 66e50b4446588cac63c5ddadb082b383cd219f88 (branch `impeccable-run-dir`)

## Changed files and reasons

- `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts` (new) — mints `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/`: lists same-prefix directories for today's UTC date, picks lowest unused attempt, reserves with exclusive mkdir (EEXIST advances). D2.
- `.claude/skills/test-audit-design-impeccable/scripts/resolve-run-dir.ts` (new) — requires both `impeccable-audit.json` and `impeccable-audit.md` in the recorded run directory; `MISSING_INPUT: <filename>` exit 2 otherwise; never scans siblings. D3.
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` — 10 new cases: allocate (empty→1, gap→2, precreated→next, failed-run counts, concurrent distinct, other-phase ignored) and resolve (missing pair with complete sibling, other-phase dir, other-run dir, complete pair). D7.
- `.claude/skills/test-audit-design-impeccable/SKILL.md` — `run_root` removed from frontmatter/table; startup resolves `deliverable_dir`, `log_path`, top-level `phase` (null/absent → `MISSING_INPUT: phase`) and mints the run directory via the helper; output table uses `<run_dir>/`; log carries `Run directory:` and DONE footer prints it; blocked artifact write → `VALIDATION_BLOCKED: anti-ai-design-smell: <reason>`, never `VALIDATION_OK` with embedded JSON. D4.
- `.claude/skills/test-audit-design-impeccable/kit/quickref.md` — output root is `outputs.deliverable_dir` + run-directory rule; `run_root` gone. D5.
- `.claude/skills/test-audit-design-impeccable/kit/handoff.example.json` (new) — canonical blueprint handoff: parent `deliverable_dir`, top-level `phase`, no `run_root`. D6.
- `.claude/hooks/tests/validate-spec-path.test.ts` — run-directory pair allowed in workspace and root scope; traversal under run dir still blocked; afterAll require.cache bust fixes a pre-existing cross-file temp-root leak exposed by running both files in one `bun test` invocation. D8.
- `.claude/hooks/tests/declared-output-window.test.ts` — pair writes allowed under declared parent root; sibling skill dir, no-window, and cross-workspace target blocked. D8.
- `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md` — step 8 + checklist: run-directory convention, resolve-from-record, `MISSING_INPUT` halt, no newest-scan. D9.
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` — same for step 6 + checklist. D9.

## Commands run

- `bun run test:audit-design-impeccable` — 25 PASS, 0 fail (10 new helper cases red before scripts, green after).
- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/declared-output-window.test.ts` — 29 pass, 0 fail.
- `AKROGON_BASE=819b4bc… bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing backlink-portfolio warnings only).
- `bun run hooks:selftest` — 1500 pass, 0 fail across 101 files.
- `grep -rn "run_root" .claude/skills/test-audit-design-impeccable/` — no matches.

## Real-harness gate runs (criterion 5, R18)

Harness: `claude -p --dangerously-skip-permissions` in a temp project (`/tmp/impeccable-harness-HS0ZBQ`) with the worktree `.claude` copied in, `integrations/` symlinked, git init, and `.spec` scaffolded (workspace `website`, blueprint `local-business-website`, `current_phase_index: 14` = `mockups-impeccable-audit`, phase handoff + audit handoff under `.spec/workspaces/website/orchestrator/handoffs/`).

Run A (success): dispatched `test-audit-design-impeccable` with `outputs.deliverable_dir` = skill parent. Result `VALIDATION_OK`. Artifacts written at `.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable/mockups-impeccable-audit-2026-09-18-1/`: `impeccable-audit.json`, `impeccable-audit.md`, plus 1440px/390px evidence PNGs. Execution log `.spec/.../logs/testing/test-audit-design-impeccable/2026-09-18-mockups-audit.md` carries `Run directory: /.spec/.../mockups-impeccable-audit-2026-09-18-1`.

Run B (blocked write): same dispatch with the deliverable parent chmod 555. `allocate-run-dir.ts` exited 1 (EACCES on mkdir of `…-2026-09-18-2`); the run ended `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: run directory not writable (EACCES)`. Log `2026-09-18-mockups-audit-blocked.md` records the reason and embeds no audit JSON; no run directory was created.

## Known limitations

- Direct-mode handoffs carry `phase: null`, so the gate halts `MISSING_INPUT: phase` outside blueprint dispatch; the run-directory convention operates under blueprint mode only (recorded in plan).
- Blueprint skill-assignment tables still show `deliverables/testing/impeccable/`; design fixes the parent at `deliverables/testing/test-audit-design-impeccable/` and blueprint edits were out of scope (plan note for review).
- New scripts are not in the `skills:typecheck` file list (unchanged; out of scope).
- Cross-workspace window test asserts the target is denied while a website-rooted window is open; denial is by window scope, which is the criterion's intent.

## Unverified criteria

None.

## Repair round 1

- Before: `66e50b444` — F1: `handoff.example.json` `phase_handoff_path` used `…/handoffs/mockups.json`, a shape the spec-path lane rejects (`orchestrator/handoffs/` required).
- After: `56e76685e` — path corrected to `…/orchestrator/handoffs/mockups.json`; SKILL.md startup step 5 clarified `phase` is top-level (A's N2).
- Checks after repair: `hooks:parity` 17 pass, `contracts:verify` ok, `test:audit-design-impeccable` 25 PASS.
