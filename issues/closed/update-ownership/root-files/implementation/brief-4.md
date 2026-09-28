# Brief-4: check/meta fixtures, existing migrations, repo files

## 1. Goal

Finish leaf `root-files`: A14-A16 fixtures, D10 migration of five existing fixture files off pre-leaf triggers, and the four repo-file changes (plan steps 8-10). Briefs 1-3 landed core, wiring, registry, all behavior fixtures and R2-R4; this unit makes the whole `test:factory-update` suite green without changing frozen interfaces.

## 2. Numbered acceptance criteria

1. `root-check.fixtures.ts` green: A16 `--check` names block replaced/adopted/removed, seed created/skipped, package keys taken/kept/removed, lock kept/incoming/rebuilt; exit-2 key stops print under `--check` with exit 0 (N4), exit-1 stops print `refusal:` lines with exit 1; every `--check` leaves tree, index and marker unchanged with zero new commits.
2. `root-meta.fixtures.ts` green: A14 root `.gitignore` carries both marker lines with framework content between and the six `check-ignore` probes match recorded statuses; A15 `admin-project-init` Step 2 greps pass (new `print-framework-block` instruction present, old between-the-markers sentence absent) and the script run against a local release returns the release block byte-exact, exiting 1 when the release lacks a block.
3. Migrated `install.fixtures.ts` green: `genPair` uses `root-registry.ts` (no `file:` specs, no vendor dirs); lock-change case keeps its asserts; overwrite-lock case rewritten (consumer lock edit ignored, exit 0, incoming lock wins, install runs); install-failure case unchanged in shape.
4. Migrated `marker-atomicity`, `recovery`, `markerless-failed-adoption` green: post-checkout install failure triggered by a `PATH` `bun` shim exiting 1 (`chmod 0o755`, passed via `runRunner` env opt), keeping all marker/recovery asserts; `stillStaged` lists drop `package.json` where the package no longer changes.
5. `check-output.fixtures.ts` exact match extended with the actual `shared:` unchanged lines in observed order (run, do not assume).
6. Repo files: root `.gitignore` wrapped (middle bytes identical to pre-wrap, proven by diff), `admin-project-init` Step 2 reworded per §4, `admin-factory-update/SKILL.md` `--check` flag line extended with `shared:` outcomes.
7. No regressions: every `root-*` fixture plus all five migrated files plus `lifecycle-edits`, `lifecycle-clean`, `check-mode` pass; `bun run skills:typecheck` and the §7 command pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/plan.md` (D8-D10, A14-A17)
- `.claude/skills/admin-factory-update/test/check-output.fixtures.ts` (exact-match pattern)
- `.claude/skills/admin-factory-update/test/root-registry.ts` and one `root-package-*.fixtures.ts` (registry use pattern)
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` (migration target)
- `.claude/skills/admin-factory-update/test/marker-atomicity.fixtures.ts` (shim migration target; note `runRunner(cwd, args, {env})` opt)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (smallest diff; reuse, do not duplicate)

## 4. Change list and needed interfaces

Files relative to `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-files`:

- `.claude/skills/admin-factory-update/test/root-check.fixtures.ts` (new).
- `.claude/skills/admin-factory-update/test/root-meta.fixtures.ts` (new; `git check-ignore` in the live worktree is read-only and allowed).
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` (migrate).
- `.claude/skills/admin-factory-update/test/marker-atomicity.fixtures.ts` (migrate).
- `.claude/skills/admin-factory-update/test/recovery.fixtures.ts` (migrate).
- `.claude/skills/admin-factory-update/test/markerless-failed-adoption.fixtures.ts` (migrate).
- `.claude/skills/admin-factory-update/test/check-output.fixtures.ts` (migrate).
- `.gitignore` (wrap), `.claude/skills/admin-project-init/SKILL.md` (Step 2), `.claude/skills/admin-factory-update/SKILL.md` (`--check` line).

Binding facts:

- A16 outcomes to pin: `shared: CLAUDE.md block-replaced`, `shared: .gitignore block-adopted`, `shared: CLAUDE.md block-removed`, `shared: .mcp.json seed-created`, `shared: .mcp.json seed-skipped`, `shared: package.json keys taken=<csv> kept=<csv> removed=<csv>`, `shared: bun.lock lock-kept|lock-incoming|lock-rebuilt`. Rebuild preview must NOT run staging (`--check` is read-only beyond fetch).
- A14 probes: `git check-ignore .spec/x .temp/x node_modules/x .env .claude/settings.local.json .claude/skills/_template/SKILL.md`. Record statuses BEFORE wrapping, wrap, re-run to prove identical, then hardcode the six statuses plus marker-line asserts (line 1 is `# >>> tamdoma-framework >>>`, last line is `# <<< tamdoma-framework <<<`) and spot content lines in the fixture.
- Wrap shape: prepend begin line + newline, append end line + newline; prove middle-identical with `diff <(git show HEAD:.gitignore) <(sed '1d;$d' .gitignore)`.
- Step 2 replacement text: "If the marker is absent, run `bun .claude/skills/admin-factory-update/scripts/print-framework-block.ts` and prepend its output, followed by one blank line, above all existing `CLAUDE.md` content. Leave the existing content unchanged below it. The next framework update then recognises the block as shipped." Delete the old "Preserve existing `CLAUDE.md` content between the markers; do not delete or reorder it." sentence.
- Factory-update SKILL `--check` line becomes: "`--check`: read-only preview. Prints planned `write:`/`remove:` operations, the `local-edit:` list and `shared:` root-file outcomes, writes nothing beyond the fetch, never aborts a merge."
- A15 script run: `bun <worktree-abs-path>/print-framework-block.ts` with `cwd` = setupPair consumer dir (tamdomasource insteadOf keeps it offline); stdout must equal the release `CLAUDE.md` block + one newline, byte-exact (compare against `git show <release>:CLAUDE.md` block extracted the same N6 way).
- Shim shape: temp dir (not in worktree) with executable `bun` containing `#!/bin/sh\nexit 1`; env opt `{PATH: shimDir + ":" + process.env.PATH}`. Shim cases change only `docs/keep.md` upstream so checkout stages exactly `["docs/keep.md"]`. No staging runs in shim cases (no dep changes), so the shim strikes only the final install.
- Registry cases keep the registry up for the whole `runRunner` call; `stop()` every listener before finishing.

## 5. Do-not, reasons and exceptions

- Do not touch `root-files.ts`, `run-factory-update.ts`, `print-framework-block.ts`, `fixture-harness.ts` or any other brief's fixture except the five named migrations: their interfaces and green states are frozen. A defect needing prod change returns a mismatch with conflict, code evidence and the smallest correction. Exception: a revised brief from B.
- Do not run the full suite (`run-fixtures.ts` over everything): B runs it once after this unit. Run only §7 plus the named fixture files.
- Do not commit, do not write under `issues/` in the worktree, do not open or write `.env*`, delete scratch and stop every registry before finishing.
- Restated: listed files only (prod code frozen, mismatch not drift); targeted checks only (full suite is B's); no commits, no worktree `issues/`, no `.env`, no leftover scratch or listeners.

## 6. Ordered steps

1. Record pre-wrap `check-ignore` statuses, wrap root `.gitignore`, re-run to prove identical (criteria 2, 6).
2. Apply the two SKILL.md edits (criterion 6).
3. Write `root-check.fixtures.ts` and `root-meta.fixtures.ts`, run to green (criteria 1-2).
4. Migrate the five existing fixture files, run each to green (criteria 3-5).
5. Rerun every `root-*` fixture plus `lifecycle-edits`, `lifecycle-clean`, `check-mode`, `skills:typecheck` and §7 (criterion 7).

Advisory size: about 10 files, under 60 turns.

## 7. Commands

Changed-test command (run with this exact base):

```bash
export AKROGON_BASE=d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted verification for this unit (not the full suite): `bun run skills:typecheck` and `bun <file>` for `root-check`, `root-meta`, every other `root-*`, the five migrated files, `lifecycle-edits`, `lifecycle-clean`, `check-mode` from `.claude/skills/admin-factory-update/test/`.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted command results, the pre/post wrap `check-ignore` outputs and the middle-identical diff. Name the new and migrated fixture paths as end-to-end artifacts. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
