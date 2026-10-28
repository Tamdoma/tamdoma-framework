# Sub-brief 1 (leaf chain-evidence-capture, unit U1, wave W1)

## 1. Goal

Expose the audit's live evidence collection as exported collectors in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, so the leaf's capture script (another unit) reuses the audit's own collection paths instead of copying them. Plan decisions: D1 (export-based capture, no mode switch inside the audit), C2 (live path behavior unchanged).

## 2. Numbered acceptance criteria

1. `collectLighthouseEvidence(siteRoot: string, config: AuditConfig): Promise<LighthouseRecordedOutput>` exists and returns exactly what the live branch of `checkLighthouse` computes — same `sampledPageFiles` order, same `slugForHtml` slugs, same `withDistHttp` serving. Implementation delegates to `runLighthouse(siteRoot, config)` unchanged.
2. `collectContrastEvidence(siteRoot: string, config: AuditConfig): Promise<ContrastRecordedOutput>` exists: reads `05-design-system/tokens.yaml`, builds the token model via `readContrastTokenModel`, computes `expectedContrastPages(siteRoot, config, model)`, then calls `loadContrastPages(siteRoot, siteDist(siteRoot), expected, undefined)` and wraps the result as `{ pages }`. No recorded path, no asserts — the audit's asserts stay in `checkRenderedContrast`.
3. `collectExiftoolEvidence(siteRoot: string): Array<Record<string, unknown>>` exists: for each `photoPaths(siteRoot)` entry it returns the parsed `exiftool -G1 -j -EXIF:all -XMP:all -IPTC:all <image>` JSON array entries concatenated in photo order; `[]` when the site has no photo evidence. Extract the live-branch JSON read out of `exifMetadataKeysForImage` into a private `readExifEntries(imagePath: string): Array<Record<string, unknown>>` used by both `exifMetadataKeysForImage` (unchanged behavior) and the collector.
4. Zero behavior change on existing paths: `checkLighthouse`, `checkRenderedContrast`, `checkImageSlotsAndExif` keep their current semantics; the only refactor is the extracted `readExifEntries`. TypeScript stays clean.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `runLighthouse` ~1556, `checkLighthouse` ~1250, `loadContrastPages` ~1428, `expectedContrastPages` ~1419, `readContrastTokenModel` ~1374, `checkRenderedContrast` ~1467, `exifMetadataKeysForImage` ~1527, `photoPaths` ~1211, `commandOutput` usage, `LighthouseRecordedOutput` ~153, `ContrastRecordedOutput` ~165, `AuditConfig` ~96, `siteDist` ~913, `withDistHttp` ~1547.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read it.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` only.
- Changes: add three exported collectors; extract `readExifEntries`; no other edits.
- Downstream consumer (do not build): the capture script calls these after an audited pass and writes their return values to `<evidence_dir>/<state>/<siteId>/{lighthouse,contrast,exiftool}.json` verbatim.
- Must land first: nothing. Wave-mate U2 touches `test/` files only — disjoint.

## 5. Do-not, reasons and exceptions

- No mode/flag inside the audit (design: prefer no mode switch; the collectors are pure exports).
- Do not touch `checkLighthouse`/`checkRenderedContrast` call paths except the `readExifEntries` extraction — criterion 2 is "same audit results".
- Do not write tests; a planned test that is wrong or red returns a mismatch.
- Do not add docstrings/comments beyond what the diff needs.
- Return a mismatch with evidence instead of changing scope or interfaces; exception: a revised brief from A.

Restated: exports only, no mode switch, no behavior change, no test edits; any deviation is a mismatch back to A.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Read the listed regions of `audit-core.ts`.
3. Add `readExifEntries` + the three collectors near their sources; rewire `exifMetadataKeysForImage` to use it.
4. `bun run skills:typecheck` — must pass.
5. Run one existing audit-core-adjacent test file (pick the smallest under `.claude/skills/test-audit-satellite-network/test/` that exercises the module; run with `bun test --isolate <file>`; if none exists that runs in under ~3 min, note that instead).
6. Commit only `audit-core.ts` (`feat(...)` message), return the commit id.

Advisory: ~1 file, under 12 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun run skills:typecheck`
- The one targeted existing test from step 5, through `akrogon run-check --name 'u1-audit-test' -- bun test --isolate <file>`.

## 8. Done-when, evidence and report

All four criteria hold; typecheck green; the one existing test run cited via its `check <label>: <exit> <path>` line; commit id returned. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
