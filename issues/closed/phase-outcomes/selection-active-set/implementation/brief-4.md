# Sub-brief 4: outside-path import with full dependency closure

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selection-active-set-u4

## 1. Goal

Implement the real `import` subcommand in `select-mockup.ts`: copy an operator-made design living OUTSIDE the project's mockups directory into an isolated snapshot inside it, binding the copied bytes. Plan decisions D5, D6 (the `imported` provenance branch).

## 2. Acceptance criteria

1. `select-mockup.ts import <outside-path> --source-root <dir> --variants-dir <mockups-dir> --words "<verbatim>"` copies the HTML plus its full local dependency set into a staging dir under the mockups dir, then atomically renames it into `<mockups-dir>/imported/<slug>-<hash8>/`, writes the three selection fields pointing at the imported HTML, and logs `source: 'imported'`.
2. Dependency closure covers: `src|href|poster|action` attrs, `srcset` (each candidate's URL part), `url()` inside HTML style attrs/blocks AND inside copied `.css` files (recursively), static `import '...'`/`from '...'`/`import(...)` inside copied `.js`/`.mjs` (recursively). Relative refs resolve against the referring file's dir under `--source-root`; root-absolute `/x` refs resolve against `--source-root`. Query strings and fragments are kept in written refs (paths copied under their stripped name; the HTML/CSS bytes are copied verbatim — no rewriting required, the staged tree reproduces the same relative layout so refs keep working).
3. Missing required local file (a resolved local ref that does not exist under source-root) fails admission: exit 1 `SELECT_MOCKUP_IMPORT_UNRESOLVED`, staging dir removed, previous selection fields and existing mockups-dir contents byte-identical (prove with a pre/post `sha256` compare or `find -type f -exec sha256sum` manifest diff in the selftest).
4. Non-local refs (`https:`, `data:`, `mailto:`, `tel:`, `#`, `//`) are never copied and never fail admission.
5. A design already under the mockups dir goes through `select` (not `import`); `import` on an in-dir path may refuse `SELECT_MOCKUP_ALREADY_INSIDE` or just admit via the same code path — pick the smaller implementation, document the choice.
6. Re-running `import` for the same source produces a second snapshot dir (or reuses a clean identical one); the selection record points at the newest completed snapshot. Never leaves a `.stage-*` dir behind on success or failure.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/selection-active-set/plan.md` (D5, D6, Implementation notes)
- `.claude/workflow/scripts/select-mockup.ts` (landed on your HEAD — extend, don't rewrite)
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `localAssetRefs` ref-regex set + mkdtemp staging + `renameSync` pointer swap (lines ~44-60, 116-127). Import this module's `localAssetRefs` if reuse is real; the closure walk (CSS/module recursion) is new.
- `.claude/skills/_shared/scripts/active-set.ts` (landed on your HEAD) — `selectedArtifactDeps` already implements the local-ref scan for under-variantsDir evidence; align the import closure's ref set with it (same regexes; it is fine to import the helper and extend it rather than duplicating).
- `.claude/skills/_shared/scripts/batch-lane.ts` — js-yaml + `../../../hooks/infrastructure` import pattern.
- `.claude/hooks/tests/selection-fields.test.ts` (landed on your HEAD) — how the existing selftest builds temp workspaces; add your import cases there or in a new `selection-import.test.ts` under `.claude/hooks/tests/` (it runs under `bun test --isolate ./.claude/hooks/tests`, part of `hooks:selftest`).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

- `.claude/workflow/scripts/select-mockup.ts`: replace the `SELECT_MOCKUP_IMPORT_UNIMPLEMENTED` path with the real import; factor the admit tail (hash, log row, withProgression upsert) into a shared `admitSelected(artifactPathAbs, words, source)` used by both `select` and `import`.
- Optional helper module `.claude/workflow/scripts/lib/mockup-import.ts` if the closure walk gets big; keep it one file if it stays under ~120 lines (ponytail).
- Tests: extend `selection-fields.test.ts` or new `selection-import.test.ts` with: happy-path import (nested CSS `url()`, module `import`, root-absolute ref, `?`/`#` preserved bytes), missing-local-file abort (assert byte-identical prior state + no stage dir), non-local refs ignored, and re-import idempotence. Drive the real CLI via `spawnSync`/`Bun.spawn` like the existing tests do.
- `selection_log` row for imports: `{words, date, source: 'imported'}`.

Chunks that must land first: wave 1 (U2 writer skeleton) — already on your HEAD. Shared test resource: none. Owned paths: `select-mockup.ts`, the optional lib file, and the new/extended test file under `.claude/hooks/tests/`. Do not touch `validate-selection-fields.ts`, `pretool-bash-astro-init.ts`, `active-set.ts`, or any doc/prose file.

## 5. Do-not, reasons and exceptions

- Do not rewrite refs inside copied files — the staged tree reproduces the source layout so refs resolve identically; rewriting is out of scope and a defect vector.
- Do not copy files above `--source-root` — a `../` ref resolving outside the source root fails admission (directory escape, concrete consequence: importing half the disk).
- Do not follow remote refs — listed in criterion 4.
- Do not write a dispatch record into `skill_dispatches`/`slot_dispatches` — provenance `imported`/`operator` discharges the generation inventory (D6).
- Do not change the `select` refusal table or the field-guard behavior.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: ~3 files, under 45 turns.

1. Read the landed `select-mockup.ts`, `stage-publish-set.ts`, `active-set.ts` dep scan, and the existing selftest.
2. Write failing import cases first (happy path + unresolved-file abort + non-local refs).
3. Implement the closure walk and staged rename; wire `import` to the shared admit tail; watch tests pass.
4. Run `test_changed` (section 7); fix fallout within owned paths only.
5. One commit; `Test-Change:` trailer only if you modified an existing test file (new test file needs none).

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
bun run hooks:parity && bun run contracts:verify
```

Plus targeted: `bun test ./.claude/hooks/tests/selection-fields.test.ts` and/or `bun test ./.claude/hooks/tests/selection-import.test.ts`.

## 8. Done-when, evidence and report

All acceptance criteria pass, `test_changed` green, one commit. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
