# Brief 1: dilutor projection plus brief validation at prep

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/brief-dilutor-shape-u1`. Run all commands from the worktree root. Commit only this unit's two files there and return the commit ID with the section 8 report.

## 1. Goal

Fix the live-replay blocker: plan stamps `04-content/dilutors.json` entries as `{url, title, source, verified_at}` but the brief schema allows only `{url, title}`, and prep copies them verbatim without validating. Implement plan D1-D4 in `prepare-briefs.ts` and plan D5-D6 tests. Covers plan AC1-AC4.

## 2. Numbered acceptance criteria

- AC1.1 Provenance-stamped `dilutors.json` (`source: 'fresh'`, fixed `verified_at`, plan's real shape) through real prep yields briefs whose dilutors carry exactly the keys `url` and `title`, values preserved.
- AC1.2 Every emitted brief passes an Ajv compile of `data/page-brief.schema.json` with assemble-page's options (`{allErrors: true, strict: false}`).
- AC1.3 A sitemap page with slug `Bad-Slug` makes prep exit 1 with `PREP_BRIEF_SCHEMA_INVALID: <siteId>/<slug>: <instancePath> <message> (schema: <schemaPath>)` on stderr naming the site, slug, and failing schema path; no briefs dir, manifest, assignments, handoffs are written and the ledger stays byte-identical.
- AC1.4 Every existing test under `.claude/skills/write-satellite-content/test/` passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D1-D6 and `design.md` leaf architecture plus exclusions
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`siteInputs`, `briefJson`, main write order: smell gate → site loop pushing `briefWrites`/`ledgerOps` → ledger mutations → choice deletes → brief writes → manifest plus assignments → batch-lane create)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts:31-60` (schema loader pattern to copy), `data/page-brief.schema.json` (dilutor items, slug pattern)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:64-67` (`Dilutor` is `{url, title}`)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:48-66,286-291` (plan `DilutorEntry` with provenance)
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (`writeSite`, `writePools`, `runPrep` harness)
- Pattern to copy: the per-script Ajv loader already in `assemble-page.ts`, `finalize-network.ts`, `verify-network.ts` (`new Ajv2020({ allErrors: true, strict: false })` plus `ajv.compile` of the schema file at module top).

## 4. Change list and needed interfaces

- `scripts/prepare-briefs.ts`: (a) `siteInputs` types the plan file as it really is (`{url, title, source?, verified_at?}` per entry, optional so both stamped and unstamped input are accepted) and projects to `{url, title}` when building `dilutorsBySlug`; downstream keeps the existing `{url, title}` type. (b) Module-top Ajv compile of `SKILL_DIR/data/page-brief.schema.json` with `{allErrors: true, strict: false}`. (c) `briefJson` builds the brief object, validates, halts `PREP_BRIEF_SCHEMA_INVALID` with the AC1.3 format using the first Ajv error (`instancePath`, `schemaPath`, `message`) via the existing `halt` helper, and stringifies only on pass. No chunks must land first; this unit owns both files below; no shared test resource beyond the existing harness.
- `test/prepare-briefs.test.ts`: (a) provenance test reusing the harness: after `writeSite`, overwrite `04-content/dilutors.json` with link-allocator-shaped entries, run real prep, assert exact `{url, title}` keys plus Ajv validation of each emitted brief (AC1.1, AC1.2). (b) uppercase-slug halt test asserting AC1.3 including ledger byte-identical (read ledger before, compare after).
- Ajv error objects carry `instancePath`, `schemaPath`, `message`. Prep copies slugs verbatim and asserts nothing about them, so `Bad-Slug` fails the schema slug pattern with no new test hooks.

## 5. Do-not, reasons and exceptions

- Do not change `page-brief.schema.json`; the schema is the locked writer contract. Exception: none.
- Do not change `arch-plan-satellite-network` output or `link-allocator.ts`; provenance stays at the producer by locked decision. Exception: none.
- Do not change `assemble-page.ts` behavior and do not add a shared loader module; the plan prescribes the inline per-script pattern. Exception: none.
- Do not touch live-replay code; it resumes after this merges. Exception: none.
- Do not call any paid API; subscription only. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: schema, producer, assembly behavior, live-replay scope, and the no-API constraint stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the two tests in `test/prepare-briefs.test.ts` (AC1.1-AC1.3); run them red: the provenance test fails on extra keys, the halt test fails because prep exits 0. Paste the red output as the fail-first evidence.
2. Implement the `prepare-briefs.ts` changes (AC1.1-AC1.3); run the new tests green.
3. Run the full skill test dir green (AC1.4).
4. Run the section 7 commands from the worktree root (`bun install` first if `node_modules` is absent there).
5. Commit only the two files in the detached worktree; return the commit ID with the section 8 report.

Advisory size: about 2 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=1c45ab409a3c3baa1203ea5a039e54eb2745f7f8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun test ./.claude/skills/write-satellite-content/test/
```

## 8. Done-when, evidence and report

Done when AC1.1-AC1.4 hold with pasted red then green output for the new tests and green output for the skill dir plus the section 7 command.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
