# Brief 4: regenerate checksums and run the reference sweep

## 1. Goal

Regenerate `.claude/hooks/checksums.json` after the source removals and prove no live reference to the removed names remains. Plan decision D11 tail + DC3. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-guard-removal-u4` (you are in it; it is based on the lane commit containing U1+U2+U3).

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/scripts/generate-checksums.ts` exits 0 and `checksums.json` lists no entry for `pretool/pretool-bash-astro-init.ts`, `validation/classify-spec-bash-mutation.ts`, `rules/variant-builder-no-browser.ts`, `rules/integration-write-non-canonical.ts`, or the deleted test files, and lists `pretool/pretool-bash-lease.ts` plus the new test file.
2. `git grep -n "pretool-bash-astro-init\|classify-spec-bash-mutation\|classifySpecBashMutation\|variant-builder-no-browser\|integration-write-non-canonical\|classifyBrowserCommand" .claude/ package.json integrations/` returns nothing outside `learnings/` history lines.
3. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
4. `bun run hooks:selftest` still exits 0 (regression guard; report failures, do not fix source).

## 3. Read-first list

- `.claude/hooks/scripts/generate-checksums.ts` — the generator (run it, don't hand-edit).
- `ponytail.md` in the implement-issue skill folder (read it).

## 4. Change list

Regenerate `.claude/hooks/checksums.json` only. If the sweep (criterion 2) finds a live reference, that is a mismatch — report path:line verbatim; do not edit other units' files.

Owned path: `.claude/hooks/checksums.json` only.

## 5. Do-not, reasons and exceptions

- Do not hand-edit checksums.json — it is generated; hand edits mask drift.
- Do not fix any red test or reference — U1-U3 own those; a failure is a mismatch report with the pasted output.
- Do not touch `learnings/` — history references are expected and exempt.

Restated: this unit is regenerate + verify only; every found defect is reported, not repaired.

## 6. Ordered steps

1. `bun install` if `node_modules` absent.
2. Run the generator; inspect the diff (criterion 1).
3. Run the grep sweeps (criterion 2).
4. Run `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` (criteria 3-4).

Advisory size: 1 file, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062`, plus the commands in step 4.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with pasted outputs. One commit on this detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
