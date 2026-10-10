# Sub-brief U2 — audit Step 0 + gap checklist + assignment handoff reads

## 1. Goal

Implement plan D3+D4+D5: the composition slot audit resolves assignments through the shared stage before its checklist, reports image gaps via `checkImageSlots`, and emits `assignment_manifest_path` on every mapped `missing_slots` repair unit; `design-compose-batch` create/repair reads and the `missing-slots` subroutine consume that handoff.

## 2. Numbered acceptance criteria

1. `composition-slot-audit.md` gains a Step 0 "Resolve assignments": `bun .claude/skills/_shared/scripts/image-slot-assignment.ts assign --compositions <compositions_dir> --writer-manifest <resolved writer manifest, when resolvable> --secondary <resolved secondary list, when resolvable> --pool-map <resolved photo-map path>` runs before the checklist; the manifest lands at `<compositions_dir>/assignment-manifest.json`; the audit proceeds on its output.
2. The Image slot and Image media checklist rows are replaced by: run `bun .claude/skills/_shared/scripts/image-slot-assignment.ts check --compositions <compositions_dir> --pool-map <resolved photo-map path>`; every printed `SlotGap` becomes one `missing_slots` item on the owning file naming `page`, `section` and `slot` verbatim (per-finding triage).
3. Unit Derivation carries `assignment_manifest_path` (the `<compositions_dir>/assignment-manifest.json` path) verbatim on every mapped `missing_slots` finding, alongside the existing fields.
4. `design-compose-batch/SKILL.md` `batch.reads.create` and `batch.reads.repair` lists both gain `assignment_manifest_path` (and only that change — `review` unchanged).
5. `design-create-compositions/subroutines/targeted/missing-slots.md` instructs: for image-slot items, fill the named slot from the assignment manifest entry for that `page`/`section`/`slot` (write `images[]` entries carrying the assigned `media_path`/`source_identity`), never from `suggestion` text; when no manifest entry exists, the slot stays unfilled and is reported.
6. `gate-repairs.ts` needs no edit: verify by inspection that `Finding` extras pass through (the type is `{unit_id, kind, items, path} & Record<string, unknown>` and emit preserves them); state this verification in the report.

## 3. Read-first

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (the file being rewritten; keep its startup contract, HALT conditions, findings shape and adapter call verbatim)
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` (committed at lane HEAD: CLI contract, `SlotGap` codes, manifest path constant `ASSIGNMENT_MANIFEST_NAME`)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (`Finding` type line ~45, emit pass-through)
- `.claude/skills/design-compose-batch/SKILL.md` lines 15-25 (reads block)
- `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md`
- `.claude/skills/design-create-compositions/kit/contracts.md` lines 76-81, 339-347 (`image`/`images`/`mediaSource` contract the repair text must match)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

**Owned paths:** `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`, `.claude/skills/design-compose-batch/SKILL.md`, `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md`.

- `SlotGap = { page, section, slot, code: 'missing'|'suggestion_only'|'empty_plural'|'empty_pool'|'shared_identity' }` — item text format: `page <page> section <section> slot <slot>: <code>` so each gap is its own finding item.
- Pool-map path: resolve in the audit as `<repo root>/.spec/shared/business/media/web/photo-map.json` (`PHOTO_MAP_REL` constant in `photo-intake-optimizer.ts`); the audit's resolved `compositions_dir` sits under `.spec/`, so walk up to the `.spec` parent — the subroutine text may state the path relative to the repo root as the canonical form.
- Writer manifest / secondary: resolve from the phase handoff's `inputs.content_path` (`<content_path>/manifest.yaml`) and `inputs.secondary_path` when declared; when neither resolves, call `assign` without them (template slots then surface as gaps — never fabricate).
- Keep the doc's remaining rows (content authority, conflict, sections) untouched; the only checklist change is the two image rows.

## 5. Do-not

- Do not edit `gate-repairs.ts`, `image-slot-assignment.ts`, or any hook script — verification only. Exception: none.
- Do not add fields to `findings.json` beyond the existing shape plus `assignment_manifest_path` inside each mapped unit. Exception: none.
- Do not rename the repair kind `missing_slots` or touch `ROUTE_KINDS`. Exception: none.
- Do not alter non-image checklist rows, HALT codes, or the `VALIDATION_OK`/`VALIDATION_FAIL` tail. Exception: none.
- Restated: return a mismatch with evidence instead of widening scope; only a revised brief from A authorizes an exception.

## 6. Ordered steps

1. Read every file in the read-first list; pin the verbatim edit surfaces.
2. Edit `composition-slot-audit.md`: insert Step 0, replace the two image rows, extend Unit Derivation with `assignment_manifest_path`.
3. Edit `design-compose-batch/SKILL.md` reads lists (create + repair only).
4. Edit `missing-slots.md` with the manifest-fill instruction.
5. Verify `gate-repairs.ts` `Finding` type and emit preserve extra unit keys (read lines ~40-160); paste the relevant lines in the report.
6. No new test file: these are model-read instructions; proof is the diff plus contracts:verify staying clean. If a pinned grep can mechanically verify the three edits (e.g. `grep -n assignment_manifest_path` on all three files), run it and paste output.

## 7. Commands

`AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5` — `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence, report

Diffs land on the three owned files; `contracts:verify` stays clean; pass-through verification noted with pasted code lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
