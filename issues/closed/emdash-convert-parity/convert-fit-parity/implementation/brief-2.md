# Sub-brief U2: convert-fit replaced-file findings (convert-fit-parity, wave 1)

## 1. Goal

In `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` `replacedFileFindings` apply plan decisions D2 and D3: `REPLACED_FILE_EXTRA` fix text that never advises deleting the import and names `dev-build-astro` version-migration router removal for `astro:transitions`, and a `src/data` exemption that covers only `.json` files. Done-criteria covered: 6, 7.

## 2. Numbered acceptance criteria

1. For `spec === "astro:transitions"` the finding's `fix` contains `version-migration` (the pinned text: `"clear the router through dev-build-astro phases/version-migration (its router removal strips the astro:transitions import and emissions); conversion keeps the migrated surface"`).
2. For every other specifier the `fix` is `"move the behaviour into the kit replacement's surface (Sections, layout props, or the emdash adapters)"` — no `delete` anywhere in any `REPLACED_FILE_EXTRA` fix.
3. The relative-import `src/data` exemption applies only when `resolveModuleFile` resolves the specifier to an existing file ending `.json`; a `.ts` module under `src/data` produces the finding, an extensionless or missing resolution also produces the finding.
4. `collectConvertFitFindings` behavior is otherwise unchanged (codes, paths, detail text format).

## 3. Read-first list

- `scripts/lib/convert-fit.ts` — `replacedFileFindings` (~line 870-910), `resolveModuleFile` (~line 640), `importSpecifiers`/`isUnderDir` imports.
- `.claude/skills/dev-build-astro/subroutines/phases/version-migration.md` and `dev-build-astro/scripts/migrate-to-baseline.js` lines ~320 and ~658 — the router-removal step the fix names.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `scripts/lib/convert-fit.ts` only. Two edits inside `replacedFileFindings`:
  a. In the spec loop, after the existing `allowed`/`entryComponents`/`REPLACEMENT_ALLOWED_BASENAMES` checks, exempt a `.`-relative spec only when `isUnderDir(resolved, dataDir)` where `resolved = resolveModuleFile(path.resolve(path.dirname(target), spec))` and `resolved !== null && resolved.endsWith(".json")`. Order of checks stays: basename-allowed first, then the data exemption, then the finding.
  b. Compute the `fix` per spec: the `astro:transitions` pinned string, else the generic pinned string.
- `resolveModuleFile(target: string): string | null` already exists in-file; reuse it (it returns the resolved file path or null).
- No prerequisites; shares no paths or test resources with sibling units.

## 5. Do-not, reasons and exceptions

- Do NOT touch the `.`→`src/data` skip in `importFindings` — that is a different check (`DATA_IMPORT_REMAINS`) with its own semantics; only `replacedFileFindings` changes.
- Do NOT add fallbacks, broad try/catch, or new finding codes — the finding shape is locked.
- Do NOT write or edit tests — the planned tests are A's; a red planned test is a mismatch return.
- A conflicting requirement returns a mismatch with evidence to A; the exception is a revised brief authorizing it.

Restated: mismatch-return instead of scope change; only an A-revised brief authorizes deviation.

## 6. Ordered steps

1. Edit `replacedFileFindings` per section 4 (one file).
2. Run the section-7 command; both planned tests must pass.

Advisory size: 1 file, under ~8 turns.

## 7. Commands

```sh
akrogon run-check --name u2-fit-findings -- bun test --isolate ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts -t "replaced-file"
```

Both tests were red before this leaf's code; they must pass after your edit. Run from the worktree root; `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

All four criteria green, run-check cited (`check u2-fit-findings: <exit> <path>`), commit(s) containing only `scripts/lib/convert-fit.ts`, report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
