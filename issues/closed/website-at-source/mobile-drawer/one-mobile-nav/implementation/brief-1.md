# Sub-brief U1 — remove `mobile.strategy` from every framework surface

Leaf: one-mobile-nav. Unit U1, plan decision D2/D7. Worktree: `/home/ivan/.akrogon/worktrees/framework/one-mobile-nav-u1` (detached at `e31e288ea15bbc7dd3cade9ad27cfab3a0fecba2`).

## 1. Goal

Delete the `mobile.strategy` navigation-spec field from every framework type, prose, fixture and script, per plan.md D2/D7 and brief done-criterion 2 ("no framework type, prose, fixture or script reads or writes `mobile.strategy`"). The sibling worker U3 rewrites the kit template; your scope is the removal sweep only.

## 2. Numbered acceptance criteria

1. Every file listed in section 4 no longer carries a `mobile.strategy` key, a `mobile` example containing `strategy`, or prose describing a mobile strategy choice; `mobile.items` ("inherit" or items array) stays legal.
2. `bun run hooks:typecheck` and `bun run skills:typecheck` exit 0 in this worktree.
3. `bun test --isolate ./.claude/hooks/tests/extract-worker-reads-proof.test.ts` exits 0.
4. `rg -n '"strategy"|mobile\.strategy' .claude/skills .claude/workflow .claude/docs --glob '!**/recordings/**'` returns zero hits inside this worktree.
5. One commit on the worker HEAD contains all edits and nothing else.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` — U3's file, read only to confirm the type keeps `mobile.items`; do not edit it.
- `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` — `invalidNavigationSpec` ignores `mobile` entirely; proves no validator needs the key.
- `.claude/skills/design-create-compositions/kit/contracts.md` — the contract your edits mirror.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):

- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — example JSON line ~101 (`"mobile": { "strategy": "accordion", "items": "inherit" }` → `"mobile": { "items": "inherit" }`); delete the `Mobile treatment strategy` preserve-list bullet ~110; the WARN line ~122 stays but drop `mobile strategy` from its lost-features text; delete Step 2 check `4. **Mobile strategy match:** ...` ~146.
- `.claude/skills/design-create-compositions/kit/contracts.md` — spec example `"mobile": { "strategy": "accordion", "items": "inherit" }` (~310) → `"mobile": { "items": "inherit" }`; delete the whole `### Mobile Strategy` subsection with its `accordion`/`drawer` bullets (~335); keep the `mobile.items` validation rule (~349).
- `.claude/skills/design-create-compositions/SKILL.md` — same `"strategy": "accordion"` example at ~347 → `"items": "inherit"` only.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — navigation example ~135: `"strategy": "accordion"` line deleted, keep `"items": "inherit"`.
- `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` — line ~257 `mobile: { strategy: 'accordion' }` → `mobile: { items: 'inherit' }`.
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — line ~103: drop `mobile strategy` from the list (`... mega-menu categories, and all labels verbatim ...`).
- `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/fail-empty-source/fixture.json` — `"mobile": { "strategy": "accordion", "items": "inherit" }` → `"mobile": { "items": "inherit" }`.

Do NOT touch: `chrome-plan.json` fixtures (their `strategy` field is the satellite chrome plan's, not navigation's), `overflowStrategy`/`overflowStrategies` prose (different feature), recordings/transcript fixtures (historical), `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` (U3 owns it), `typed-nav-rendering.md`, `component-build.md`, `layouts.md`, `islands-patterns.md` (U3's doc edits).

Chunks that must land first: none. Shared test resource: none. Creation commit: `e31e288ea15bbc7dd3cade9ad27cfab3a0fecba2`.

## 5. Do-not, reasons and exceptions

- Do not delete `mobile` objects wholesale — `mobile.items` is still part of the spec (contracts.md keeps its validation rule). Exception: none; keep `items` everywhere it appears.
- Do not edit the kit template or any file U3 owns; return a mismatch with evidence if a removal needs one of those files.
- Do not write or edit tests: a planned test that is wrong or red returns a mismatch.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft e31e288ea15bbc7dd3cade9ad27cfab3a0fecba2` and make the unit's returned commit once.
- Return a mismatch (conflicting requirement, actual evidence, smallest brief correction) instead of widening scope.

## 6. Ordered steps

1. Read `contracts.md` mobile lines and `shared-data-prepass.md` Step 2 to anchor the exact removals. (A1)
2. Edit the two example sites and the `### Mobile Strategy` subsection in `contracts.md`; same example fix in `SKILL.md` and `content-separation-patterns.md`. (A1)
3. Edit `shared-data-prepass.md` all four hits. (A1)
4. Edit `run-extract-worker-reads-proof.ts` line 257, `input-verification-prompts.md` line 103, `fail-empty-source/fixture.json`. (A1)
5. Run the three commands in section 7. (A2–A4)
6. Commit all edits in one commit on the worker HEAD; return the commit ID. (A5)

Advisory size: 7 files, under 30 turns.

## 7. Commands

- `bun run hooks:typecheck` (worktree root) — must exit 0.
- `bun run skills:typecheck` — must exit 0.
- `bun test --isolate ./.claude/hooks/tests/extract-worker-reads-proof.test.ts` — must pass.
- `rg -n '"strategy"|mobile\.strategy' .claude/skills .claude/workflow .claude/docs --glob '!**/recordings/**'` — must print nothing.
- Keep output of each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; `akrogon log <path>` reads it back. If `run-check` refuses in this detached worktree, capture the command output in your report instead and say so.

## 8. Done-when, evidence and report

Done when all 7 files are edited, every section-7 command passes, and one commit holds the work. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
