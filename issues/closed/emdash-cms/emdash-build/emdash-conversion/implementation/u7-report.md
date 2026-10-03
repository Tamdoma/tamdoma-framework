# U7 worker return (landed as lane commit dfee2d4 + follow-ups; finished by U7r remainder)

Commit: dfee2d4df02e938e80941a0aaa49ab6871a9a92f (original U7 stopped on provider 503 with all files retained)

## Delivered (C1-C6 hold)

- `scripts/export.ts`: real `emdash site export` + `conversion-receipt.json` (`packageDigest`, steps, `run_seconds`, `written_paths` via `computeWrittenPaths`). A one-line follow-up added `src/emdash/redirect-sources.json` to the list (new U10 output).
- `scripts/import.ts`: frozen `runSiteImport({projectRoot, siteUrl, packagePath, token, emdashHeaders?})` + CLI (`EMDASH_TOKEN`/`EMDASH_HEADERS` from env). Guard → analyze → per-principal mapping analyze → confirm-without-mapping → verified receipt → entry resolution.
- Real local-to-local test (1 principal mapped), media-less `[]`-skip test, authored-entry mapping test, `=none` `PRINCIPAL_UNMAPPED` test, 2× `TARGET_NOT_EMPTY`, real `IMPORT_BLOCKED` (bogus package), `ENTRY_ID_MISSING`, CLI tests.
- No `node_modules` copy; credentials only to child env + own REST reads, never printed (asserted).

## For U9 (spine)

- Export CLI: `export.ts --project <path>` (evidence dir flag exists; check `--help`/source for exact name).
- Import for stage 2: same-project new local ID + `content=0` fill, then `runSiteImport` (import as a module, not the CLI).

## Limitations (accepted)

- `IMPORT_NOT_VERIFIED` is validator-only (no honest local corrupt-confirm flow).
- `runSiteImport` always maps correctly, so `PRINCIPAL_UNMAPPED` is proven via real `=none` analyze + validator, not via the function failing.
- `page-entry-map.json` is in `written_paths` (fill-local writes it; brief C8 requires its presence).
