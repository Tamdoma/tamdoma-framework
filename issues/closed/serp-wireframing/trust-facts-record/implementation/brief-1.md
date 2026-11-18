# Brief 1: trust facts check, reader and build (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/trust-facts-record-u1` (detached at df8d178fb6). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

Add the optional `facts/trust.yaml` business record to the facts check and reader, and add `build-trust-facts.ts`, which prints the record from an operator confirmation input holding only confirmed candidates. Plan decisions D1, D2, D3, D4, D5, D6 (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/trust-facts-record/`).

## 2. Acceptance criteria

1. The check refuses a valid-looking but bad `facts/trust.yaml` and names the file and field. The bad cases are an unknown key, an empty or blank value (an empty file included) and a disclosure page type that is not a known pageType. A valid record passes and prints `checked facts/trust.yaml`. (Criterion 1)
2. With no `facts/trust.yaml`, `readTrustFacts(dir)` returns `{licences: [], insurance: [], guarantees: [], pricing_stance: null, disclosures: []}`, and the check passes without naming the file. (Criterion 2)
3. `build-trust-facts.ts` prints only confirmed candidates. It refuses with nothing on stdout when a candidate has no boolean `confirmed`, when the record already exists (`RECORD_EXISTS`), when nothing is confirmed (`NOTHING_CONFIRMED`), when two stances are confirmed, or when a confirmed disclosure names an unknown pageType. (Criterion 3)
4. The Buffalo build from `.claude/hooks/tests/fixtures/ia-spine/buffalo/trust-confirmation.yaml` equals the committed `buffalo/business/facts/trust.yaml`. The check lists `checked facts/trust.yaml` on Buffalo, national and ecommerce. (Criteria 4, 5)

The planned tests are already committed: `.claude/hooks/tests/trust-facts.test.ts`, plus the trust cases in `.claude/hooks/tests/ia-spine.test.ts`. They are red now and must turn green.

## 3. Read-first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`: copy `parseServicesFacts`/`readServicesFacts`, `refuseUnknownKeys`, `textList`, `invalid`, `oneOf`, `loadYaml` and `BusinessFactsError`.
- `.claude/skills/admin-add-business-records/scripts/check-business-facts.ts`: the `CHECKS` table.
- `.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts`: the CLI pattern to copy (parseArgs with strict, usage exit 2, stdout record via `dump`, stderr summary, `resolveRepoPathField`, exit 1 on refusal with nothing on stdout, record run through the shared parser before printing).
- `.claude/skills/write-content/scripts/map-unit-types.ts`: `TYPE_RULES`. `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts:10` already imports from this file.
- The tests themselves: `.claude/hooks/tests/trust-facts.test.ts` and the "Buffalo trust" and "records stage checks facts/trust.yaml" cases in `.claude/hooks/tests/ia-spine.test.ts`.

## 4. Change list and interfaces

Owned paths (only these):
- `.claude/skills/write-content/scripts/map-unit-types.ts`: add only `export const PAGE_TYPES: readonly string[]` = the unique types across `TYPE_RULES` (this includes `CUSTOM`) plus `'SECONDARY'`, with one comment line saying these are the IA pageType values (`arch-create-ia/kit/contracts.md` pageType Values). No other change.
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`, adding:
  - `export const TRUST_FILE = 'facts/trust.yaml'`
  - `export type TrustDisclosure = { text: string; page_types: string[] }`
  - `export type TrustFacts = { licences: string[]; insurance: string[]; guarantees: string[]; pricing_stance: string | null; disclosures: TrustDisclosure[] }`
  - `export function parseTrustFacts(value: Yaml): TrustFacts`
    - Not a mapping (null and empty file included) is `FIELD_INVALID`, `facts/trust.yaml: trust: must be a mapping with at least one fact`.
    - Unknown top-level keys are `UNKNOWN_KEY` (allowed `licences|insurance|guarantees|pricing_stance|disclosures`).
    - `licences`, `insurance` and `guarantees`, when present, must each be a non-empty list of non-blank strings (`FIELD_INVALID` naming the key). Null, an empty list, a blank entry or a mapping entry is refused.
    - `pricing_stance`, when present, must be a non-blank string.
    - `disclosures`, when present, must be a non-empty list of mappings. Each item has exactly the keys `text` and `page_types`, and an unknown item key is refused naming `disclosures[<i>].<key>`. `text` must be non-blank (`disclosures[<i>].text`). `page_types` must be a non-empty list whose every entry is in `PAGE_TYPES`, case-sensitive (`disclosures[<i>].page_types`). The message for a bad entry includes the bad value in quotes.
    - Absent keys read as `[]` or `null`.
  - `export function readTrustFacts(businessDir: string): TrustFacts`: an absent file returns the all-empty value, otherwise it parses `readFactsYaml`.
  - The existing `refuseUnknownKeys` takes `(record, known, file)` and prints `${file}: ${key}`. For disclosure items, pass a where-prefixed key or extend it minimally. Keep the existing message shape for current callers.
- `.claude/skills/admin-add-business-records/scripts/check-business-facts.ts`: add one `CHECKS` row `{ file: TRUST_FILE, run: (dir: string) => void parseTrustFacts(readFactsYaml(dir, TRUST_FILE)) }`. It runs only when present, for every scope. Update the header comment to name the files.
- `.claude/skills/admin-add-business-records/scripts/build-trust-facts.ts` (new):
  - Usage `bun build-trust-facts.ts --confirm <trust-confirmation.yaml> --business <dir>`, with a header comment like build-gbp-profiles.
  - Input `{candidates: [{fact: licences|insurance|guarantees|pricing_stance|disclosures, text, page_types?, source, confirmed: true|false}]}`, read with `loadYaml` (CORE_SCHEMA, so `yes` stays a string).
  - Order:
    1. If `<business>/facts/trust.yaml` exists, refuse `RECORD_EXISTS: facts/trust.yaml`.
    2. Validate every candidate as `INPUT_INVALID` naming `candidates[<i>].<field>`: `fact` in the set, `text` and `source` non-blank, `confirmed` strictly boolean, `page_types` present only on disclosures.
    3. Keep only `confirmed === true`. None kept is `NOTHING_CONFIRMED`. More than one kept `pricing_stance` is `INPUT_INVALID` naming `pricing_stance`.
    4. Build the record with only the non-empty keys, in the order licences, insurance, guarantees, pricing_stance, disclosures (disclosures as `{text, page_types}`), and run it through `parseTrustFacts`, which refuses an unknown pageType.
    5. Print the record with `dump` on stdout, plus one stderr line per candidate: `saved` or `left out (unconfirmed)`, the fact, the text and the source.
  - Refusals print `build-trust-facts: <CODE>: <detail>` on stderr, exit 1, with nothing on stdout. Usage errors exit 2.
  - Use a local error class for `RECORD_EXISTS`, `INPUT_INVALID` and `NOTHING_CONFIRMED`, and catch only it and `BusinessFactsError`. Writes no file.

Prerequisites: none. Shared test resource: none (temp dirs). Brief 2 (docs) runs in parallel on disjoint paths and documents this exact CLI.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture (under `.claude/hooks/tests/`). The tests are locked after planning. If a planned test is wrong or stays red once your code matches this brief, return a mismatch with the failing output.
- Do not touch blueprints, SKILL.md, halt.md or AREA.md. They belong to brief 2.
- Do not add a per-item `source` field to the record (D2), and no fallback that defaults a missing `confirmed`. A missing mark must be refused.
- Do not change existing messages or behavior for gbp, services or market. `business-facts-check.test.ts` must stay green.
- No new dependency and no extra abstraction.

Reasons and exceptions: tests are A's, and you return a mismatch instead of editing them. Docs are another unit's paths. The record shape and refusals are locked decisions. The only exception is a revised brief from A.

## 6. Ordered steps

1. `map-unit-types.ts`: the `PAGE_TYPES` export (criteria 1 and 3).
2. `business-facts.ts`: the trust types, parser and reader (criteria 1 and 2).
3. `check-business-facts.ts`: the `CHECKS` row (criteria 1, 2 and 5).
4. `build-trust-facts.ts` (criteria 3 and 4).
5. Run the commands in section 7 until green, then `bun run hooks:typecheck` and `bun run skills:typecheck`.
6. Commit only your owned paths with the message `trust-facts-record U1: facts/trust.yaml check, reader and build-trust-facts.ts`. Add no co-author line.

Advisory size: 4 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u1-trust -- bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts`
- `akrogon run-check --name u1-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`
- `akrogon run-check --name u1-facts -- bun test --isolate ./.claude/hooks/tests/business-facts-check.test.ts`
- `akrogon run-check --name u1-typecheck -- sh -c 'bun run hooks:typecheck && bun run skills:typecheck'`

## 8. Done-when, evidence and report

All four commands exit 0. Return the commit ID and each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
