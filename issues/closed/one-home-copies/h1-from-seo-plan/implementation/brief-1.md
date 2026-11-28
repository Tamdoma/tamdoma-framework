# Worker brief 1 — core scripts (leaf h1-from-seo-plan, unit U1)

Worktree: created by A at commit `1935eb39eac4905becb97db5d1513e6089c37dad` (leaf HEAD at wave start). Paths this unit owns: `dev-build-astro/scripts/build-entry.ts`, `dev-build-astro/scripts/derive-page-data.ts`, `dev-build-astro/scripts/extract-template-family.ts`, `dev-build-astro/scripts/lib/page-data/derive.ts`, `dev-build-astro/scripts/lib/page-data/status.ts`, `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` — all under `.claude/skills/` in the worktree. Consumes no other unit's output; no shared test resource. Prerequisite: none (wave 1).

## 1. Goal

`--meta-mapping <path>` replaces `--meta-lookup <path>` on the three scripts; the SEO plan becomes the derivation's only meta input and the H1's one home. Implements plan decisions D1–D8 and D12 of `plan.md` (in the leaf folder — read it first).

## 2. Numbered acceptance criteria

1. `build-entry.ts`, `derive-page-data.ts`, `extract-template-family.ts` accept `--meta-mapping <path>` and no longer accept/document `--meta-lookup` or the `src/data/shared/meta-lookup.json` default.
2. With a plan bound, a composition (family/custom) page's hero-role heading-kind prop equals the plan row's `h1` verbatim and claims no writer units; a writer level-1 heading unit is never reported ORPHAN_CONTENT on any page kind under a plan.
3. With a plan bound, any page whose route has no row or an empty `h1` fails derivation with a route-naming misfit (`H1_MISSING` detail carrying `route <route>` for family/custom/secondary, the existing `STATUS_META_MISSING` for status).
4. `deriveStatusPage` requires a plan row with non-empty `h1` unconditionally (`STATUS_META_MISSING` naming the route otherwise — it already exists); `hero.title` is the plan `h1`; no heading unit is required in the first section; link-count misfits anchor on the section's marker line when no heading unit exists. `meta` = `{title, description}` as today. (The writer-heading fallback is unreachable code — `--kind status` halts without a plan at parse and in the runner; delete it, see D5/the implementation notes.)
5. `deriveSecondaryPage` with a plan row replaces a leading `# ` line with `# <plan h1>` or inserts `# <plan h1>` plus one blank line at content start; never duplicates; no-plan behavior verbatim as today.
6. `derive-page-data.ts` halts `HALT: META_MAPPING_REQUIRED: <absolute manifest path> is a write-content manifest; pass --meta-mapping` when the writer manifest's top-level `skill` key equals `write-content` and `--meta-mapping` is absent; reads the key with `js-yaml` in the runner.
7. The runner halts INVALID_INPUT for status units without `--meta-mapping` (renamed message) and `extract-template-family.ts` halts `--kind status requires --meta-mapping` (renamed) — the requirement itself is NOT relaxed.
8. `meta.title`/`meta.description` application is behavior-identical to the old lookup (composition pages post-processing, status meta, secondary meta); `WARN: META_PLAN_OVERRIDE:<route>` emission preserved; `meta` never carries an `h1` key.
9. The planned test suite passes: all five tests of the `h1-from-seo-plan` describe block in `.claude/hooks/tests/page-data-build-entry.test.ts` (see section 7). A worker writes and edits no test: a planned test wrong or red once the code is correct returns a mismatch, never a test fix.
10. `meta-slice.md` gains one line documenting the table-vs-detail precedence: the Quick Reference table's non-empty `title`/`description`/`h1` win, detail blocks fill empty table cells only (verified behavior of `parseMetaMapping`).

## 3. Read-first list

- `plan.md` in the leaf folder (decisions D1–D8, D12; implementation notes)
- `implementation/../` — no; read the scripts themselves: `.claude/skills/dev-build-astro/scripts/build-entry.ts`, `derive-page-data.ts`, `extract-template-family.ts`, `lib/page-data/derive.ts` (Phase 1 at ~line 516 and the orphan sweep inside `extract-template-family.ts`'s `derivePage`), `lib/page-data/status.ts`, `lib/page-data/writer-units.ts`
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (parser; returns `Map` route → `{route, title, description, h1, primary_keyword}`; CJS `module.exports` — consume it the way `lib/page-data/status.ts` consumes `status-kind.js`, via default import interop)
- `.claude/hooks/tests/page-data-build-entry.test.ts` — the new H1 suite at the end of the file (already committed; do not edit)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- `extract-template-family.ts`: rename the flag; parse the plan once per process into the `Map`; per page, resolve the row by the page's normalized route; compute `planGiven` (flag bound), `planH1` (non-empty h1 or null). Pass `{planGiven, planH1}` into `derivePage` and the kind derivations. Replace the `metaLookup` object consumption with the Map. The `H1_MISSING` misfit for composition pages fires in `derivePage` before section work (anchor: first section marker line, section id of the first composition-declared writer source or the first writer section). The orphan sweep inside `derivePage` skips units with `kind === 'heading' && level === 1` when `planH1` is set.
- `lib/page-data/derive.ts` `deriveBoundEntry` Phase 1: extend `DeriveContext` with `planH1?: string | null`; when set and `ctx.role === 'hero'` and `prop.spec === 'heading'` and refs exist, write `values[prop.name] = ctx.planH1` and claim no units for that prop.
- `lib/page-data/status.ts`: per criteria 4–5. `deriveStatusPage(page, metaMap)` where metaMap is the parsed `Map` (or a row-lookup shape you adapt both call sites to); `deriveSecondaryPage(page, metaMapOrNull)` with the replace-or-insert H1 rule; the `H1_MISSING` misfit naming the route when the row/h1 is missing; meta title/description from the row as today.
- `derive-page-data.ts`: rename flag; delete the meta-lookup.json default resolution; rename the status-units halt; forward `--meta-mapping` to every extraction invocation when bound; the D7 write-content halt before membership runs (parse the manifest with `js-yaml` — already a dependency pattern in the repo).
- `build-entry.ts`: rename the flag and its forwarding.
- Header comments in all three scripts updated to the new interface (they document `--meta-lookup` and the default today).

Data shapes: `parseMetaMapping(markdown)` → `Map<string, {route, title, description, h1, primary_keyword}>`, keyed by normalized route (lowercase, leading slash, trailing slashes trimmed). Writer page route normalization inside extract already exists (`normalizeRoute`).

## 5. Do-not, reasons and exceptions

- Do NOT edit any file under `.claude/hooks/tests/` or `.claude/skills/dev-build-astro/test/` — the planned tests are A's; fixtures conversion is unit 3's. Reason: test files are locked after planning; a wrong or red planned test is a mismatch returned to A.
- Do NOT edit any subroutine doc, blueprint, `batch-lane.ts` or SKILL.md — those are unit 2's paths.
- Do NOT relax the status-requires-plan halt (parse or runner) — it is renamed, never removed (operator exclusion: no-plan projects keep the writer `#` only for kinds that can derive without a plan).
- Do NOT add a divergence refusal to `parseMetaMapping` or the scripts (plan D12: no new check).
- Do NOT change `meta` semantics or add an `h1` key to it.
- Do NOT run any `git stash` subcommand — every worktree of a repo shares one stash; to check behavior on the base use a second worktree. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit 1935eb39eac4905becb97db5d1513e6089c37dad>` and make the unit's one commit.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read plan.md and the scripts end to end; trace how metaLookup flows today (parse → extract meta post-processing → status/secondary derivations).
2. `build-entry.ts` + `derive-page-data.ts` flag rename, default deletion, halt renames, forwarding, write-content halt.
3. `extract-template-family.ts` flag rename, plan parsing, H1/misfit wiring, orphan exemption.
4. `lib/page-data/derive.ts` Phase 1 hero rule.
5. `lib/page-data/status.ts` criteria 4–5.
6. `meta-slice.md` precedence line; script header comments.
7. Install deps if needed (`bun install --frozen-lockfile --backend=copyfile` — copy if node_modules absent) and run the section-7 commands; iterate to green.
8. One commit (see section 5 reset note), return the report.

Advisory size: about 6 files and under 60 turns.

## 7. Commands

Targeted tests (run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>:` line):

```
bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 1: every page kind takes the plan h1"
bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 2: an H1 row edit reaches"
bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 3: a plan missing a route h1"
bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 4a: with no plan"
bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 4b: with no plan"
```

Plus regression check on the pre-existing suite (all must stay green):

```
bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts
```

The H1 suite is red on the creation commit by design (plan-recorded); your job is to turn it green without touching the test file. TypeScript check: `bun run hooks:typecheck` may be slow; if you run it, treat pre-existing errors outside your files as out of scope.

## 8. Done-when, evidence and report

All five H1 tests pass, the whole harness file passes, no `--meta-lookup` string remains in the five owned scripts (header comments included), commit ID returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
