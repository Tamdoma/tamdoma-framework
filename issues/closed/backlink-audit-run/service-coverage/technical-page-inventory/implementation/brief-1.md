# Brief U2 — page-inventory mapper, ingest step, writer contract, check wiring

## 1. Goal

Implement plan D1–D9 and D11 for leaf `technical-page-inventory`: a deterministic mapper merges a `page_inventory` section into `findings.json`, the ingest subroutine calls it, the writer contract documents the section, and `bun run test:technical-page-inventory` reaches the committed tests. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/technical-page-inventory/plan.md`.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts --manifest-path <p> --findings-path <p>` merges `page_inventory` into `findings.json`; all 6 committed tests in `.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts` pass.
2. `bun test ./.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` stays red only with `MISSING_PREREQ` (recording is U3, not yours).
3. `spider-findings-ingest.md` gains a step that runs the mapper after `findings.json` is written, and a Page inventory section stating the contract.
4. `consumer-design-notes.md` documents `page_inventory`; `SKILL.md` and `.claude/workflow/skill-dependencies.yaml` name the inventory in the pack description.
5. `package.json` adds `test:technical-page-inventory` under `framework:verify:rest-b` and the new .ts files under `skills:typecheck`.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts` — the executable contract; satisfy it exactly.
- `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` — expected recording layout (do not create recordings).
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — copy its style: `parseArgs`/`requireArg`/`readObject`, `new URL`, errors with `JSON.stringify` context, `import.meta.main` guard, stdout one-line JSON.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — where the step and section land.
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` — writer contract shape.
- `.claude/skills/test-audit-technical-seo/SKILL.md` (~line 25, `technical_seo_audit_pack`).
- `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts` — only for style awareness; no capture work in this unit.
- `package.json` scripts `test:redirect-continuity` and `skills:typecheck` — wiring precedent.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Fixture: `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/` + INDEX.md.

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts`, `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`, `.claude/skills/test-audit-technical-seo/SKILL.md`, `.claude/workflow/skill-dependencies.yaml`, `package.json`. Nothing else.

Prerequisite landed: the test commit `6c2bba08b` (tests, fixture, generator) — your HEAD already has it.

Mapper contract (tests pin this):

- CLI: `--manifest-path <abs>` `--findings-path <abs>`; exit 0 for all outcomes including data gaps; non-zero only when inputs are unreadable/malformed (bad JSON, unreadable files); stdout prints one JSON summary line.
- Resolve `internal_all.csv`: entry in `manifest.files[].name` else scan `<manifest dir>/raw/` for a file normalizing to `internal_all` (lowercase, basename, strip ext, collapse ` -_()` to `_`). Neither ⇒ gap.
- `page_inventory` object: `crawl_root` (absolute dir of manifest), `site` (`manifest.site`), `crawl_date` (`manifest.crawl_end`), `manifest_status` (`manifest.status`), `rooted_at_site_root` (true when `new URL(manifest.site).pathname` is `/` or empty), `source_file: "internal_all.csv"`, `pages[]` one per CSV data row in export order.
- Page row: `address` (string), `status_code` (number|null), `content_type` (string|null), `indexability` (string|null), `canonical: {state, target}`, `title` (string|null), `h1` (string|null), `incomplete` (string[] of missing fact names).
- Canonical states: `none` (E1 empty); `self` (E1 === Address); `other` (E1 non-empty, !== Address); `conflicting` (E1 and optional E2 both non-empty and different) → `target: null`, `incomplete` includes `"canonical"`. Compare trimmed verbatim strings, no URL normalization.
- Required columns: `Address`, `Status Code`, `Content Type`, `Indexability`, `Title 1`, `H1-1`, `Canonical Link Element 1`. Missing ⇒ no `page_inventory` key + one appended `data_not_available` finding `{category, handler: "page-inventory", source_file: "internal_all.csv", shape: "site", scope: "site", evidence: {missing: [...]}}`. Absent CSV file ⇒ same gap naming `internal_all.csv`. All other root keys and `findings[]` untouched.
- `incomplete` fact names: `address`, `status_code`, `content_type`, `indexability`, `title`, `h1`, `canonical`. `title`/`h1` checked only when `content_type` starts `text/html`; other facts on every row. Empty cell ⇒ null value + flag. `status_code` non-numeric ⇒ null + flag.
- CSV parser: extract the `build-redirect-inventory.ts` `parseCsv` machinery into `scripts/lib/parse-csv.ts` with a BOM strip on the first cell; `build-redirect-inventory.ts` keeps its own copy untouched (no refactor).
- Findings merge: `findings.json` must be a JSON object with `findings: []`; if not, throw (exit non-zero). Merge replaces a pre-existing `page_inventory` key only.

Doc edits:

- `spider-findings-ingest.md`: add a step (after writing `findings.json`) running the command above; add a `### Page inventory` section after the handler registry listing the row fields, canonical states, the required-column rule → `data_not_available`, and that the mapper owns the merge; bump `version` `2.0.0` → `2.1.0`. Do not change handler rows or category lists.
- `consumer-design-notes.md`: bump `schema_version` to `"2.1.0"`; add a `## Page inventory` section with the schema above and one line: the section rides inside `findings.json`, so pack promotion and the `findings.json` sha256 fingerprint cover it.
- `SKILL.md`: in the `technical_seo_audit_pack` produce description, change "(findings.json + remediation-plan.md)" to "(findings.json with its page_inventory section + remediation-plan.md)"; bump `version` `2.2.0` → `2.3.0`. Same text change in `.claude/workflow/skill-dependencies.yaml` `technical_seo_audit_pack` description.
- `package.json`: `"test:technical-page-inventory": "bun test ./.claude/skills/test-audit-technical-seo/test/"`, appended to `framework:verify:rest-b` (end of the list, before the closing quote); add `scripts/build-page-inventory.ts`, `scripts/lib/parse-csv.ts`, `scripts/generate-internal-all-robert-fixture.ts`, `scripts/capture-page-inventory-ingest.ts` (U3 will create it), `test/page-inventory.test.ts`, `test/ingest-recording.test.ts` to `skills:typecheck`. Note: adding the capture path will break `skills:typecheck` until U3 lands — instead add only the four files that exist after this unit (`build-page-inventory.ts`, `parse-csv.ts`, `generate-internal-all-robert-fixture.ts`, `test/page-inventory.test.ts`, `test/ingest-recording.test.ts`).

## 5. Do-not, reasons and exceptions

- Do not modify test files, fixture files or `generate-internal-all-robert-fixture.ts`: they are locked at planning. Wrong or red planned test ⇒ return a mismatch.
- Do not refactor `build-redirect-inventory.ts` or create `capture-page-inventory-ingest.ts`: out of unit scope.
- Do not add `reads:` declarations, `provenance.target_host`, or a separate inventory file: sibling leaves own those.
- Do not emit `data_not_available` for a missing `internal_all.csv` twice or change other handlers' behavior.
- Reasons/exceptions: scope changes return a mismatch with evidence; A revises the brief to authorize anything else.

## 6. Ordered steps

1. Write `scripts/lib/parse-csv.ts` (parser + BOM strip). Criterion 1.
2. Write `scripts/build-page-inventory.ts`. Run `bun test ./.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts` until 6/6 green. Criterion 1.
3. Edit `spider-findings-ingest.md`, `consumer-design-notes.md`, `SKILL.md`, `skill-dependencies.yaml`. Criteria 3–4.
4. Wire `package.json` (script + rest-b + typecheck list). Run `bun run skills:typecheck` and `bun test ./.claude/skills/test-audit-technical-seo/test/` — 6 green + 3 expected MISSING_PREREQ fails. Criteria 2, 5.
5. Commit one commit.

Advisory: ~7 files, ~30 turns.

## 7. Commands

`AKROGON_BASE` is `92b9f313162b73f26b369313bebe09d8449ab2c9`; run the leaf tests directly (the package script lands in this unit): `bun install --frozen-lockfile --backend=copyfile` once, then `bun test ./.claude/skills/test-audit-technical-seo/test/` and `bun run skills:typecheck`.

## 8. Done-when, evidence and report

All acceptance criteria met; one commit on the worktree HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
