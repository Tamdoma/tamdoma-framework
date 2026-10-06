# Brief U3: dev-build-astro page-assembly — root file by url, strategy by pageType

## 1. Goal

Apply C10 to the page file strategy gate: the root page is identified by `url == "/"` (the IA TYPE HOME row), and every other file strategy is chosen by `pageType`. The strategy table no longer lists `HOME` as a pageType value. Plan decisions D2, D4, D5.

## 2. Acceptance criteria

1. The strategy table (:129–141) has no `HOME` row: `grep -nE '\| *HOME *\|' .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` returns zero matches.
2. The table keys `src/pages/index.astro` on the page whose `url` is `/` (the IA TYPE HOME row).
3. Remaining rows are keyed by `pageType`: `CUSTOM` → dedicated `src/pages/<url-path>.astro`; `SECONDARY` → dedicated file; named template type (`SERVICE`, `LOCATION`, etc.) → dynamic route with `getStaticPaths`.
4. The gate intro and the "Branch on pageType" heading/context describe classification by url plus pageType; the pre-assembly checklist item says "url and pageType" per page.
5. The `pages` input description in frontmatter and the Input table documents that pages carry `slug`, `url` and `pageType` and that the page at url `/` is the TYPE HOME root page (do not invent a `TYPE` field — `handoff-schema.md:386` pins `{slug, url, pageType}` and must not change).
6. Scan record per D5: other contradiction rows found in the owned file are listed in the return as seeds, not fixed (except rows inside the owned gate/table scope, which are fixed).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/pagetype-forms/plan.md` — D2, D4, D5
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — frontmatter :1–40, Input table :54–63, gate :125–141, "Branch on pageType" :175+
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` :51 — producer of the `pages[]` rows (keeps `page_id`/`pageType`; do not edit)
- `.claude/workflow/orchestrator/handoff-schema.md` :386 — pins `pages[]` rows to `{slug, url, pageType}` (do not edit)
- `.claude/skills/arch-create-ia/kit/contracts.md` :128–141 — pageType value list (HOME is a TYPE, not a pageType)
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

Owned path: `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` only.

Concrete edit:

- Gate table becomes:

| Page | File Strategy | File Path Pattern |
|------|---------------|-------------------|
| `url` is `/` (IA TYPE `HOME`) | Dedicated file | `src/pages/index.astro` |
| `pageType` is `CUSTOM` | Dedicated file per page | `src/pages/<url-path>.astro` |
| `pageType` is a named template type (`SERVICE`, `LOCATION`, etc.) | Dynamic route | `src/pages/<collection>/[...slug].astro` with `getStaticPaths` |
| `pageType` is `SECONDARY` | Dedicated file per page | `src/pages/<url-path>.astro` |

- Gate intro: "Before branching on pageType, classify every page and map it to its file path:" → wording that says each page's root/dedicated/dynamic file is chosen from its `url` and `pageType`.
- Checklist: `List every page from the IA with its pageType` → `List every page with its url and pageType`.
- `pages` input descriptions (frontmatter :16 and Input table :59): `Batch of pages to assemble (slug, url, pageType)` — keep and append that `url` `/` identifies the IA TYPE HOME root page. No `TYPE` field is added.
- "Branch on pageType" heading and the preceding PURPOSE/lead sentence may keep the phrase (it is still true — pageType drives the layout/strategy branch) or gain one clause noting url `/` selects the root file. Minimal wording only.

No shared test resource. No prerequisite units.

## 5. Do-not, reasons, exceptions

- Do not edit `handoff-schema.md`, `compute-batch-assignments.md`, `layouts.md`, or any other file — the handoff row shape is locked and the batch producer already keeps `pageType`. Exception: a revised brief from A.
- Do not add a `TYPE` field to `pages[]` or the handoff — the schema is locked; url `/` is the derivable identity of the TYPE HOME page. Exception: none.
- Do not change frontmatter `description:` wording beyond what criterion 5 requires — skill `description:` values are byte-stable under the standing scope rule; the required addition is a clause, not a rewrite. Exception: none.
- Do not add tests or fixtures — prose-only fix.
- Return a mismatch with evidence if the live file differs from the cited ranges so the edit cannot be applied as specified.
- Restated: other files and the handoff schema are excluded because they are locked or out of scope; description stability is a standing rule. The only exception is a revised brief from A.

## 6. Ordered steps

1. `grep -nE '\| *HOME *\|'` and `sed -n 125,142p` on the owned file; paste base output.
2. Scan the owned file for other contradiction rows (D5); record findings.
3. Apply the section-4 edits.
4. Run criterion 1's grep; paste output; eyeball `git diff`.
5. Commit as one fix commit, e.g. `fix: dev-build-astro page assembly keys root file on url and strategy on pageType`.

Advisory size: 1 file, ~10 turns.

## 7. Commands

```bash
export AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76
bun run hooks:parity && bun run contracts:verify
```

Run the command's own exit status; do not pipe through grep/head before judging pass/fail.

## 8. Done-when, evidence, report

All six acceptance criteria pass with pasted grep/diff output and the changed-tests command exits 0. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>
