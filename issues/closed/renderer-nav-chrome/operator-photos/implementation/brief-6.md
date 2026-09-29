# Brief-6: photo audit checks and shared-hash gate (U6)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u6`

## 1. Goal

Implement plan D10 (`checkImageSlotsAndExif` reads `photos.json`) and the audit half of D8 (per-site photo hashes plus network `PHOTO_HASH_SHARED` failure).

## 2. Numbered acceptance criteria

1. `checkImageSlotsAndExif` passes when a site has no `photos.json`. Verified by a test.
2. With `photos.json` present, a declared file that is absent halts `IMAGE_SLOT_MISSING` naming the file. Verified by a test.
3. Every photo in `photos.json` passes through the existing exiftool recorded/live path; metadata keys halt `IMAGE_EXIF_NOT_STRIPPED`. Verified by a test with recorded output, following the existing fixture pattern.
4. Per-site payloads carry `photo_hashes: string[]` (sha256 of each declared photo's bytes, sorted); the network comparison fails `PHOTO_HASH_SHARED` naming both sites and the hash when any hash appears on two sites. Verified by tests at payload and comparison level.
5. All existing audit tests pass unmodified in behavior. Verified by running the audit test files.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkImageSlotsAndExif`, `exifMetadataKeysForImage`, payload builder, network comparison, pairwise results)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (recorded-evidence pattern to copy)
- `.claude/skills/dev-render-satellite/schemas/photos.schema.json` (U1 entry shape: `{file, page, placement, target, decorative, alt}`)
- `.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json` (check whether `photo_hashes` needs a schema entry)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (edit)
- `.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json` (edit only if the payload schema forbids the new field)
- New or extended audit tests beside the existing ones

Binding shapes: `photos.json` entries carry `file` (drop-folder-relative path) and `page`; photo bytes resolve under `<siteRoot>/06-images/pages/<page>/<file>`. Prerequisites landed: U1 (schema shape). Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-rendered-review.ts`. U4 owns it and its merge order. Exception: none.
- Do not re-check format or dimensions in audit. The build owns those; dual owners drift. Exception: none.
- Do not change the exiftool invocation or version gate. Only the file list feeding it changes. Exception: none.
- Do not touch subroutine docs. U7 owns them; parallel doc edits conflict at pick time. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: U4 owns the gate script, build owns format checks, the exiftool contract is frozen, U7 owns docs, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Write failing tests for criteria 1-3, then rewrite `checkImageSlotsAndExif` to read `photos.json`. Red then green.
2. Write failing tests for criterion 4, then add `photo_hashes` to the payload (plus schema entry only if required) and the comparison check. Red then green.
3. Run the existing audit test files (criterion 5) and section 7 commands.

Advisory size: about 3 files, under 18 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted checks for red/green turns: the audit test files via `bun test ./<path>`.

## 8. Done-when, evidence and report

Done when criteria 1-5 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
