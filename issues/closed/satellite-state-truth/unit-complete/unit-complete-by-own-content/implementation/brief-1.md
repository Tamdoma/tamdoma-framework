# Brief 1 — U1: shared page-evidence check (Wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u1` (created at leaf HEAD `905816228d`, detached).

## 1. Goal

Implement plan decision D1 of `plan.md` (leaf: unit-complete-by-own-content): a new shared library `.claude/skills/_shared/libraries/page-evidence.ts` that three call sites (unit-outcomes evaluator, finalize-network preflight, verify-network) will call. One function answers "does this satellite page unit's own evidence file truthfully describe the page body at its path".

## 2. Acceptance criteria

1. `checkPageEvidence({slug, evidencePath, pageBodySha256})` returns `{ok, reasons: string[], doc}`:
   - `evidencePath` absent, unreadable as JSON, or failing `page-evidence.schema.json` → `{ok: false, reasons: ['evidence_missing'], doc: null}` (one reason covers all three).
   - Schema-valid doc whose `slug` differs from the argument → `reasons` includes `slug_mismatch` and `doc` is the parsed object.
   - Schema-valid doc with no `generation` → `reasons` includes `generation_missing`.
   - `generation.body_sha256 !== pageBodySha256` → `body_hash_mismatch`; `anchor_judgments_body_sha256 !== pageBodySha256` → `anchor_judgment_body_mismatch`.
   - `pageBodySha256: null` → `{ok: false, reasons: ['page_unreadable'], doc: null}`, hash comparisons skipped.
   - All clear → `{ok: true, reasons: [], doc: <parsed doc>}`. `doc` is non-null whenever the file parsed and schema-validated (even when `ok` is false on slug/hash reasons).
2. `isSatellitePageUnit(unit)` returns true exactly when `unit.skill === 'write-satellite-batch'`, `unit.unit_type` is not one of `'dilutor_choice' | 'chrome' | 'display'` (absent `unit_type` counts as a page), and `String(unit.evidence_path ?? '')` contains `'/04-content/evidence/'`.
3. `unitSlug(unit)` returns the `evidence_path` tail between `/04-content/evidence/` and the trailing `.json`, or `null` when the unit is not selected (nested slugs like `contact/thank-you` return the full tail).
4. `bun run skills:typecheck` passes over the new file.
5. Targeted red→green evidence: the three planned criterion tests are red before call sites exist (expected — this unit does not flip them); the file typechecks and a direct import smoke run (`bun -e` importing `checkPageEvidence`/`isSatellitePageUnit` and exercising a good file, a missing file, and a wrong-hash file) prints the expected shapes.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u1/.claude/skills/write-satellite-content/data/page-evidence.schema.json` — the contract (required: `_schema_version`, `slug`, `meta_description`, `anchor_judgments_body_sha256`, `anchor_judgments`, `claim_bindings`, `applied_ideas`; `slug` pattern forbids `/`, so nested slugs are schema-invalid by design).
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u1/.claude/skills/_shared/libraries/satellite-review-records.ts` — pattern to copy: a `_shared/libraries` file compiling a schema JSON once at module load (`import siteReviewSchema from './site-review.schema.json'` works under bun AND `tsc` — but our schema lives under a different skill dir, so use `readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../write-satellite-content/data/page-evidence.schema.json'))` + `new Ajv2020({allErrors: true, strict: false}).compile(...)`, the same AJV construction verify-network.ts uses at its line ~173).
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u1/.claude/skills/write-satellite-content/scripts/verify-network.ts` lines ~31 (Ajv2020 import), ~173-178 (compile pattern).
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u1/.claude/skills/write-satellite-content/scripts/verify-network.ts` `EvidenceDoc` interface (~L226) — the parsed-doc type; define `ParsedPageEvidence` with the same loose shape (`slug?: string`, `meta_description?: unknown`, `generation?: {body_sha256?: string} | undefined`, `anchor_judgments_body_sha256?: string`, `anchor_judgments?: unknown`, `claim_bindings?: unknown`, `topic_bindings?: unknown`, `refusals?: unknown`, `applied_ideas?: unknown`, `[key: string]: unknown`) so verify-network can keep using `evidence?.claim_bindings` style access.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit alone): `.claude/skills/_shared/libraries/page-evidence.ts` (new file, only file touched).

Exports (exact signatures):

```ts
export interface PageEvidenceCheck { slug: string; evidencePath: string; pageBodySha256: string | null }
export interface ParsedPageEvidence { slug?: string; meta_description?: unknown; generation?: { body_sha256?: string } | undefined; anchor_judgments_body_sha256?: string; anchor_judgments?: unknown; claim_bindings?: unknown; topic_bindings?: unknown; refusals?: unknown; applied_ideas?: unknown; [key: string]: unknown }
export interface PageEvidenceResult { ok: boolean; reasons: string[]; doc: ParsedPageEvidence | null }
export function isSatellitePageUnit(unit: { skill?: unknown; unit_type?: unknown; evidence_path?: unknown }): boolean
export function unitSlug(unit: { evidence_path?: unknown }): string | null
export function checkPageEvidence(opts: PageEvidenceCheck): PageEvidenceResult
```

Reason strings (exact literals, emitted in this order when several apply): `evidence_missing`, `slug_mismatch`, `generation_missing`, `body_hash_mismatch`, `anchor_judgment_body_mismatch`, `page_unreadable`. `page_unreadable` (null body hash) short-circuits alone, and `evidence_missing` short-circuits alone; the other reasons can accumulate on one schema-valid doc.

Depends on: nothing — Wave 1. Downstream units (U2/U3/U4) import `{checkPageEvidence, isSatellitePageUnit, unitSlug}` from `'../../_shared/libraries/page-evidence'` (unit-outcomes.ts sits in `_shared/scripts`, so from there it is `'../libraries/page-evidence'`).

Commit A created the worktree at: `905816228d`.

## 5. Do-not, reasons and exceptions

- Do not edit any other file — callers land in wave 2 and import this exact surface; a different signature breaks three briefs at once. Exception: a revised brief from A.
- Do not hash the page yourself; `pageBodySha256` arrives as an argument because the three callers each have their own page parse. Exception: none.
- Do not add slug-pattern leniency for `/` slugs — the schema's own pattern refuses them; that refusal is intended (plan D1's known limitation).
- Never run any `git stash` subcommand — all worktrees of a repo share one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 905816228d` and make the unit's one returned commit.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: exclusions exist because wave 2 codes against the fixed interface and because shared stash/worktree state can destroy sibling work; the only escape is a revised brief from A.

## 6. Ordered steps

1. Read the schema and `satellite-review-records.ts`/`verify-network.ts` patterns. (criterion 4)
2. Write `page-evidence.ts` per the interface block. (criteria 1-3)
3. `bun run skills:typecheck` from the worker worktree; fix any complaint in the new file. (criterion 4)
4. Smoke: `bun -e 'import {checkPageEvidence, isSatellitePageUnit} from "./.claude/skills/_shared/libraries/page-evidence.ts"; ...'` exercising ok/missing/wrong-hash/null-bodyHash and the three unit shapes (page unit, `dilutor_choice`, non-satellite skill). Paste output. (criteria 1-3, 5)
5. Commit the single file.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun run skills:typecheck` (worktree root).
- The `bun -e` smoke above.
No other test command: the planned criterion tests go green only after wave 2 lands.

## 8. Done-when, evidence and report

- The file exists, exports match the interface block, typecheck green, smoke output pasted.
- `akrogon run-check --name <label> -- <cmd>` for any output you keep; cite the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
