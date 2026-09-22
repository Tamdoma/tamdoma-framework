# Brief 6: forwards, skill entries, docs

## 1. Goal

Replace legacy forwards with superseded notices, thin the factory skill entry, and rewrite the three human doc sections. Covers plan D11 and checklist steps 7-14.

## 2. Numbered acceptance criteria

1. `admin-fetchmerge/scripts/run-root-artifact-merge.ts` spawns the new runner path and on exit 0 prints `Framework update complete. Every remaining step of this legacy skill is superseded; stop here.` Other exits propagate without that line.
2. `admin-schema-sync/SKILL.md` and `admin-apply-framework-update/SKILL.md` are one-line superseded notices pointing at `admin-factory-update`.
3. `admin-factory-update/SKILL.md` is a thin `lane: script` entry running `bun run framework:update`, with exit-code halts only and no prompts, stages, or report paths.
4. `.claude/docs/commands.md`, `getting-started.md`, `architecture.md` describe one command, `--check`, `--overwrite`, the seed-issue rule, exit codes, and the one-time last old run. Architecture protected-root section is the one-line never-edit rule.
5. `bun run skills:scan`, `bun run contracts:verify`, and `bun run test:factory-update` pass.

## 3. Read-first list

- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (current forward)
- `.claude/skills/admin-factory-update/SKILL.md` (current entry to thin)
- `.claude/skills/admin-schema-sync/SKILL.md` and `.claude/skills/admin-apply-framework-update/SKILL.md` (current forwards)
- `.claude/docs/commands.md`, `.claude/docs/getting-started.md`, `.claude/docs/architecture.md` (sections named in the plan)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: a thin `lane: script` SKILL.md elsewhere in the repo (short frontmatter plus one command block). Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Edit `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`: resolve `../../admin-factory-update/scripts/run-factory-update.ts`, spawn `bun` with inherited stdio, pass through extra args, on status 0 print the exact completion line to stdout, exit with the child status. Keep the file dependency-free.
- Replace `.claude/skills/admin-schema-sync/SKILL.md`: keep valid skill frontmatter (same name, `lane: script`), body is one superseded notice naming `admin-factory-update` as the replacement. Same for `.claude/skills/admin-apply-framework-update/SKILL.md`.
- Rewrite `.claude/skills/admin-factory-update/SKILL.md`: frontmatter `lane: script`, `user-invocable: true`, argument hint `[--check] [--overwrite] [<release-ref>]`; body runs `bun run framework:update [--check] [--overwrite] [<release-ref>]`, default ref `tamdomasource/release`, exits 0 done or no-op, 2 stopped with seed-issue list, 1 error. No prompts, no stages, no report paths, no reconcile rehearsal.
- Edit `.claude/docs/commands.md` `/admin-factory-update` section: one command, flags, exit codes, transition note that schema-sync, apply, and fetchmerge entries are superseded and this is the last release carrying them.
- Edit `.claude/docs/getting-started.md` update section: install repair via tamdomasource, `bun run framework:update`, `--check` preview, `--overwrite` with seed-issue rule, no manual `bun install` step (the script installs when needed).
- Edit `.claude/docs/architecture.md` protected-root section: replace the five-file merge rules with the one-line rule that framework paths are never edited in a consumer and fixes travel through `/seed-issue`.

## 5. Do-not, reasons and exceptions

- Do not edit the runner, harness, fixtures, or `package.json`. Reason: owned by briefs 1-5 and already landed. Exception: none.
- Do not leave staged old wording (merge, delta, reconcile, report, prompts, confirm flags) in any touched doc or skill entry. Reason: stale authoring guidance regenerates the defect. Exception: the one-time last-old-run transition note.
- Do not invent new flags, exits, or steps beyond the runner interface. Reason: docs follow code. Exception: none.
- Do not change locked scope or interfaces; return a mismatch with evidence to the plan author instead of changing scope or an interface. Reason: briefs are contracts. Exception: a revised brief from B authorizing that change.
- Restated: six files, docs follow the landed runner exactly; scope changes need a revised brief from B.

## 6. Ordered steps

1. Read the forward, the three skill entries, and the three doc sections (criteria 1-4).
2. Edit the forward script and verify with a direct `bun` run that exit 0 prints the line and a failing child does not (criterion 1).
3. Replace the two superseded SKILL.md files and rewrite the factory SKILL.md (criteria 2-3).
4. Rewrite the three doc sections (criterion 4). Grep touched files for `reconcile`, `delta-scan`, `risk-scan`, `--confirm-`, `MERGE_HEAD` to confirm only the transition note remains.
5. Run `bun run skills:scan`, `bun run contracts:verify`, `bun run test:factory-update` (criterion 5).

Advisory size: 6 files, under 14 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=5234db4668636cd438d31e14199d17a2cd65e601 bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted checks: `bun run skills:scan`, `bun run contracts:verify`, `bun run test:factory-update`.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted forward runs, grep output, and the three check runs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
