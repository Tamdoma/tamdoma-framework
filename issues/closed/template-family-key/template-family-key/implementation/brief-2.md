# Worker brief 2 — U2 assign join by file key (template-family-key)

## 1. Goal

`image-slot-assignment.ts assign` joins each template doc on its own file key (#744, plan decision D4), not the shared `templateType`. The resolver (`family-membership.ts`, landed this wave) now emits `families` keyed by file basename; the assigner must look each template up by the same key or every member binds the wrong slot layout.

## 2. Numbered acceptance criteria

1. `loadDocs` template rows carry `key: string` equal to `basename(file, '.json')`.
2. `assignImageSlots` joins `templateEntities.get(t.key)` instead of `t.templateType`.
3. The header comment above `loadDocs` is updated: a slug field wins over the file stem for custom; each template file's stem is its family key (`templateType` stays a label).
4. `doc.templateType !== null` stays the is-a-template marker — every existing `doc.templateType` check (normalization skip, byPage/custom branches in assign and check) is untouched; `check`'s `t.pages` entity fill is untouched.
5. Planned test on the branch (committed, do not write or edit tests):
   - `two template files sharing one templateType bind members to their own file slots` — green.
   - All existing cases in the file stay green.

## 3. Read-first list

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `loadDocs` (~line 120) and `assignImageSlots` template join (~line 309); header comment ~line 90.
- `.claude/skills/_shared/scripts/family-membership.ts` — `TemplateComposition.key`, `resolveFamilies` emitted `families` (landed commit `b87fe2ae71`; the keys are file basenames).
- `.claude/hooks/tests/image-slot-assignment.test.ts` — the planned case near the assign section shows the expected slots.
- This skill folder's `ponytail.md` — minimum working diff.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/image-slot-assignment.ts` only.
Prerequisites landed: `b87fe2ae71` — `TemplateComposition.key` exists and `resolveFamilies` `families` keys are file basenames. `templateEntities` (built from `Object.entries(resolved.families)`) is keyed by basename; looking up by `t.templateType` gives `[]` for the second file of a type and (now) no key at all in general — that's the bug this unit fixes.
Worker worktree created at commit `49dc60bdf1` (leaf HEAD after wave 1).

Interfaces:
- `loadDocs` return type: `templates: { file: string; key: string; templateType: string; pages: string[]; doc: CompositionDoc }[]`
- `t.doc.entities = templateEntities.get(t.key) ?? []`

## 5. Do-not, reasons and exceptions

- Do not write or edit any test or fixture: the planned case is committed; a red planned test with correct code is a mismatch returned to A.
- Do not touch `family-membership.ts` (U1, landed), `page-assembly.md` (U3, landed), or any EmDash file.
- Do not remove or repurpose `templateType` on the template row — it remains the is-a-template marker on `doc` (used by normalization/byPage/custom branches); only the entity join argument changes.
- Do not add fallbacks (e.g. `?? t.templateType`, key-to-type maps) or null checks: `families` is always basename-keyed and every template row always has its own `key`.
- Do not change manifest schema, pick order, claim keys or `check` behavior — the manifest shape stays identical; only which entity list a doc receives changes.
- Return a mismatch with evidence instead of changing scope/interface; the exception is a revised brief from A.
- Never run `git stash` — worktrees share one stash; WIP-commit then `git reset --soft 49dc60bdf1` before the single returned commit. No pattern kills (`pkill -f` etc.); stuck runs use `akrogon stop-run <run-id>`.

Restated: one join argument plus a row field and a comment; tests, marker checks, EmDash untouched.

## 6. Ordered steps

1. Read `image-slot-assignment.ts` `loadDocs` + `assignImageSlots` and the header comment (criteria 1–4).
2. Add `key` to `loadDocs`' template row type and return `key: basename(file, '.json')`; update the header comment (criteria 1, 3).
3. Change `templateEntities.get(t.templateType)` to `templateEntities.get(t.key)` (criterion 2).
4. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
5. Run section 7 commands; all green.

Advisory size: 1 file, about 8 lines changed, under 8 turns.

## 7. Commands

Keep output through `akrogon run-check` and cite the `check <label>: <exit> <path>` line:

- `akrogon run-check --name u2-image-slots -- bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

Both must exit 0.

## 8. Done-when, evidence and report

Green targeted runs, one commit carrying only `image-slot-assignment.ts`. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
