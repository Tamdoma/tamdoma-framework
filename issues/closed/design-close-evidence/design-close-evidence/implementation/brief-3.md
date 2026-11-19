# Sub-brief 3 — U3: frozen design manifest + display-copy manifest_path drop

Worktree: /home/ivan/.akrogon/worktrees/framework/design-close-evidence-u3
Created at commit: 59278ed2d (HEAD after wave-1 cherry-pick)

## 1. Goal

The design manifest freezes its site set at the first site round so later prep rounds never rewrite it (the silent-pass defect), owed-but-deferred sites are in it from the start, a genuinely new site joins only through `transferInventory`, and a display-copy completion can never write a design outcome. Plan decisions: D5 (frozen manifest), D6 (copy `manifest_path` drop).

## 2. Acceptance criteria

1. `renderManifest` gains an `inventory_generation` line; the first site round of a phase entry writes the manifest with `inventory_generation: 1` and units = every site that entry owes a design: emitted `designUnits` plus deferred `needs_display_copy` + `needs_photo_gate` sites (config order, one row per site, `status: pending`). `emitPlanOnly`'s manifest is unchanged (no generation line).
2. Once a manifest carrying `inventory_generation` exists, prep compares the parsed unit-id set to this round's owed set: equal → the manifest file is not written (byte-identical, timestamp and all); different → stage `<manifest>.next` with the owed set (retained rows kept verbatim, new sites canonical rows), `inventory_generation = previous + 1`, call `transferInventory(current, staged, rewriteUnits = ids not in the predecessor set)`, `renameSync(staged, current)`. `transferInventory` needs two real paths; the stage-then-rename pattern mirrors `batch-lane.ts` `reconcile` L853-855.
3. A blocked site (D6 spend bound) is never an owed site — its design cannot happen this entry.
4. `displayCopyHandoff` drops `inputs.manifest_path` and its `verified_inputs` entry; everything else about the handoff is byte-identical.
5. `bun run hooks:typecheck` and `bun run skills:typecheck` pass.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` whole file: `renderManifest` L167, `ManifestUnit` L158, `emitPlanOnly` L446, `designUnits` L512, the main loop L577-833 (deferral paths L681-686 `needs_display_copy`/`needs_photo_gate`, L743), `pruneHandoffs` L231, manifest write L834-842, `displayCopyHandoff` L386-420, `SiteUnit` L313.
- `.claude/skills/_shared/scripts/unit-outcomes.ts`: `transferInventory` L766 (signature `(manifestPath, successorPath, rewriteUnits)` — both are resolved declared paths, throws on missing files), `requestIdFor` L143 (hashes `inventory_generation` only when present).
- `.claude/skills/_shared/scripts/batch-lane.ts` L632-868: `reconcile`'s stage-`transferInventory`-rename pattern and `newGen` computation.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` describe "design-phase close survives pruned handoffs" L1902-2245 — the red tests this code must turn green.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Only `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`.

- `renderManifest(units, updated, generation?)`: insert `inventory_generation: <n>` after `updated` when the argument is present.
- Deferred owed sites: the main loop already `continue`s after pushing `needs_display_copy`/`needs_photo_gate`; collect a parallel `owedSites: { unit_id, path, spec_path }[]` so the manifest writer gets `designUnits` + deferred sites in config order. A deferred site's row uses the same shape as a design unit (`path: <site>/05-design-system/site-design/manifest.json`, `spec_path: siteSpecRel(site)`).
- Manifest write block (currently L834-842): parse the existing manifest (`yaml.load`, loose read — absent file or a manifest without `inventory_generation` means "first site round"): write the owed set with `inventory_generation: 1`. With a generation present and equal unit-id set → write nothing. Different → build the next-manifest object (retained rows verbatim, added sites canonical, `inventory_generation: old + 1`, `updated: now`), write `<manifestRel>.next`, `transferInventory(manifestRel, manifestRel + '.next', new Set(owedIds − previousIds))` resolved against the artifact root (paths are repo-relative to the run root — check how `manifestRel`/`resolveDeclaredPath` already resolve in this file before choosing the path form), rename over.
- `displayCopyHandoff`: delete `manifest_path` from `inputs` and from `verified_inputs`. Verified already: nothing under `write-satellite-content`'s display-copy contract reads it, and `isUnitDispatch` requires it — dropping it is what keeps a copy completion out of the outcome store.
- `unit-outcomes.ts` needs NO edits — `transferInventory`'s stage-then-rename caller pattern is already supported.

## 5. Do-not, reasons and exceptions

- Do not write or edit test files; the red criterion tests are A's. A red or wrong planned test is a mismatch returned with evidence.
- Do not touch `emitPlanOnly`'s manifest — its generation line is deliberately absent (the plan manifest is not the frozen set; the first site round starts the freeze).
- Do not add `inventory_generation` anywhere `requestIdFor` hashes differently than the plan states: first site round writes `1`, transitions add `+1`.
- Do not change pruning (`pruneHandoffs`), the upgrade file, or any deferral branch — only the manifest write block and the copy handoff.
- Do not run `git stash` (shared stash); WIP → commit, `git reset --soft <creation commit>` + one commit before returning.
- Do not stop processes by pattern; `akrogon stop-run <run-id>` only.
- Scope or interface change returns as mismatch. Exception: a revised brief from A.

Restated: one file, no test edits, freeze semantics exactly as the plan's D5, no stash, no pattern kills.

## 6. Ordered steps

1. `renderManifest` generation argument + `emitPlanOnly` unchanged (criterion 1 half).
2. Collect `owedSites` through the main loop alongside `designUnits` (deferred sites included, blocked excluded) (criteria 1, 3).
3. Replace the unconditional manifest write with the frozen-write/compare/`transferInventory` block (criteria 1, 2).
4. `displayCopyHandoff` drops `manifest_path` (criterion 4).
5. Commit once: `feat(design-close-evidence): freeze design manifest per phase entry`. No Test-Change trailer (no test file changed).

Advisory size: 1 file, under 35 turns.

## 7. Commands

Each through `akrogon run-check --name <label> -- <cmd>` from the worktree, citing `check <label>: <exit> <path>`:

- `akrogon run-check --name u3-typecheck -- sh -c 'bun run hooks:typecheck && bun run skills:typecheck'`
- `akrogon run-check --name u3-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t 'design-prep|walk'`
- `akrogon run-check --name u3-transfer -- bun test ./.claude/hooks/tests/unit-outcome-transfer.test.ts`

The `close survives pruned handoffs` describe stays red until U2 lands — do not run it; that is expected-red noise, not your signal. `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is missing.

## 8. Done-when, evidence and report

Commands exit 0, commit id returned, four report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
