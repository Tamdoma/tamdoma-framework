# Implementation brief: manifest-lint repair round 1

## 1. Goal

Repair review finding F1 (slot B): `collectInputEntries` in `.claude/hooks/tests/validate-handoff-schema.test.ts` misses `variants[].optional`, so `dev-lens-connector`'s `gallery_presentation` `type: object` input escapes the lint uncatalogued. Also clear review nit N1 (slot A): stale `tests/harness/_scratch-manifest-lint.ts` entry in `checksums.json`.

## 2. Acceptance criteria

1. `collectInputEntries` yields `variants[].optional` entries (section label `variants.optional`); a `type: object` in `variants[].optional` is flagged by `objectInputDefects`.
2. `KNOWN_OBJECT_INPUT_DEFECTS` gains `dev-lens-connector:gallery_presentation` (the SKILL.md `variants[].optional` occurrence); the live object-input test passes with no unlisted and no stale entries.
3. `checksums.json` regenerated; no `_scratch-manifest-lint.ts` entry remains.
4. Section 7 commands exit 0.

## 3. Read-first list

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `collectInputEntries`, `objectInputDefects`, `requiredOptionalConflicts`, `KNOWN_OBJECT_INPUT_DEFECTS` (~line 1504), fixture test `manifest inputs reject type: object…` (~2261).
- `.claude/skills/dev-lens-connector/SKILL.md` ~line 63–69 — the `variants[].optional` `gallery_presentation` entry.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**File 1** `.claude/hooks/tests/validate-handoff-schema.test.ts`:
- `collectInputEntries`: also iterate `variant.optional`, emitting `{ section: 'variants.optional', key, type }`. Widen the `section` union type.
- `KNOWN_OBJECT_INPUT_DEFECTS`: add `'dev-lens-connector:gallery_presentation'` (sorted position).
- Fixture test `manifest inputs reject type: object…`: add a `variants[].optional` object entry to the fixture and its expected defect, proving the new section is scanned.
- `requiredOptionalConflicts`: verify `skillOptionalOnlyKeys` now also treats `variants[].optional` keys as optional — that is the correct semantic (a subroutine-required key the skill only offers optionally is a conflict regardless of which optional section holds it). No code change needed beyond the shared `collectInputEntries`; confirm the existing fixture test still passes and the live conflict test stays green.

**File 2** `.claude/hooks/checksums.json` — regenerate via `bun .claude/hooks/scripts/generate-checksums.ts` after the test edit.

## 5. Do-not, reasons and exceptions

- Do not retype `dev-lens-connector`'s `gallery_presentation` — outside the four owned manifests; it is catalogued debt. Exception: none.
- Do not change rule semantics beyond the missed section — no new rules, no undeclared-key flags. Exception: none.
- Do not edit `validate-handoff-schema.ts` or create new test files. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Restated: catalogue the newly visible defect, don't fix it; extend the scan section, don't redesign.

## 6. Ordered steps

1. Extend `collectInputEntries` + section union; extend the fixture test with a `variants[].optional` object case; run the file — the live object test must now report `dev-lens-connector:gallery_presentation` as unlisted (red evidence the gap existed).
2. Add the allowlist entry; re-run — green (criteria 1–2).
3. Regenerate `checksums.json`; confirm `_scratch-manifest-lint.ts` is gone (criterion 3).
4. Run section 7 commands; fill section 8.

Advisory size: 2 files, under 10 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts
AKROGON_BASE=e84cb611378bd537cb5c07c7fe352b8f66e02c21 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when `variants[].optional` is scanned, the allowlist carries `dev-lens-connector:gallery_presentation`, checksums are clean, and section 7 commands exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
