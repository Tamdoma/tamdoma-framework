# Worker brief 1 — U1 resolver keying (template-family-key)

## 1. Goal

Each template composition file is its own family, keyed by its file basename without `.json` (#744, plan decisions D1, D2, D3). `templateType` stays a label. This fixes the Buffalo bug: files sharing a `templateType` overwrote each other so pages vanished from `families`.

## 2. Numbered acceptance criteria

1. `TemplateComposition` carries `key: string`; `loadCompositions` fills it with `basename(file, '.json')`.
2. `resolveFamilies` uses `key` wherever `templateType` was the family identity: template sort, `familyOf` values, `EMPTY_FAMILY` unit+detail, `FAMILY_MEMBER_NO_WRITER_PAGE` detail, `CUSTOM_AND_FAMILY` and `PAGE_IN_TWO_FAMILIES` member lists, and the emitted `families` map keys.
3. The comment above `loadCompositions` is rewritten: the file stem is the family key and the type field survives only as a label (dev-build-emdash still imports `templateType` for its own type buckets).
4. Planned tests on the branch (already committed, do not write or edit tests):
   - `two template files sharing one templateType resolve to two families keyed by file basename` — green.
   - `a page in two files sharing one templateType fails PAGE_IN_TWO_FAMILIES naming both file keys` — green.
   - All existing cases in the file stay green (every committed fixture's basename equals its lowercased type, so `service`, `location` keys are unchanged).
5. `templateType` itself: keep the field and its load rule exactly (field wins, else basename, lowercased). It is never used as a family key anywhere in this file.

## 3. Read-first list

- `.claude/skills/_shared/scripts/family-membership.ts` — the whole file; `resolveFamilies` and `loadCompositions` are the only functions touched.
- `.claude/hooks/tests/family-resolver.test.ts` — the two planned cases near the bottom (`cloneHappyWithSecondServiceFile`) show the expected shape.
- This skill folder's `ponytail.md` — minimum working diff; no abstractions.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/family-membership.ts` only.
Prerequisites: none. This unit is wave 1; U2 (image-slot-assignment join, a later wave) consumes `resolved.families` keyed by basename — keep the `families` output shape `{families, custom, secondary}` unchanged.
Worker worktree created at commit `2e85095aff` (leaf HEAD at wave start).

Interfaces:
- `interface TemplateComposition { key: string; templateType: string; pages: string[] }`
- `loadCompositions` template row emits `key: basename(file, '.json')`; `templateType` load rule verbatim.
- `resolveFamilies` sorts `templates` by `key`, `familyOf.set(p, [..., t.key])`, `EMPTY_FAMILY` and `FAMILY_MEMBER_NO_WRITER_PAGE` use `t.key`, `families: Object.fromEntries(templates.map((t) => [t.key, [...t.pages].sort()]))`.

No test resource shared; no files other than the one owned.

## 5. Do-not, reasons and exceptions

- Do not write, edit or rename any test or fixture: tests are committed and locked; a red planned test with correct code is a mismatch returned to A, not a worker fix.
- Do not touch `image-slot-assignment.ts` (U2's unit, later wave), `page-assembly.md` (U3's unit, same wave, different worker), `route-families.ts` or any EmDash file — off-route per locked design.
- Do not add fallbacks, compat aliases, a key↔type map or null checks on `key`: `loadCompositions` is the only constructor and always fills it.
- Do not change error names, producers, sort orders of output arrays (`pages` stay sorted), or the CLI/exit codes — every existing replay depends on them.
- Return a mismatch with evidence instead of changing scope or interface; the exception is a revised brief from A.
- Never run any `git stash` subcommand — all worktrees share one stash and a pop can lift a sibling's edit; use a second worktree of the base for comparisons instead. To set work aside: WIP-commit it, then before returning `git reset --soft 2e85095aff` and make the unit's single returned commit.
- Do not stop processes by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`); a stuck run is stopped with `akrogon stop-run <run-id>`.

Restated: one file, minimum diff, tests untouched, EmDash untouched; mismatch over scope creep; no stash, no pattern kills.

## 6. Ordered steps

1. Read `family-membership.ts` fully; find `TemplateComposition`, `resolveFamilies`, `loadCompositions` (criterion 1–3).
2. Add `key: string` to the interface; emit `key: basename(file, '.json')` in `loadCompositions`; rewrite the comment per criterion 3 (criterion 1, 3).
3. Swap every `t.templateType`-as-identity use in `resolveFamilies` to `t.key` (criterion 2).
4. Install deps: `bun install --frozen-lockfile --backend=copyfile` in the worktree.
5. Run the targeted commands in section 7; all green.

Advisory size: 1 file, about 20 lines changed, under 8 turns.

## 7. Commands

Run each in the worker worktree; keep output through `akrogon run-check` and cite the `check <label>: <exit> <path>` line:

- `akrogon run-check --name u1-family-resolver -- bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

Both must exit 0. A red planned case with correct code is a mismatch; a red existing case is your code's bug — fix it.

## 8. Done-when, evidence and report

Green targeted runs above, one commit carrying only `family-membership.ts`. Report in the worker return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
