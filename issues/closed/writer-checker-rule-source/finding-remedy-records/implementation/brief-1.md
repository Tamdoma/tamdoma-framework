# Worker 1: finding records, verify emission, assemble decode, compile gate

## 1. Task

Create `finding-records.ts` (the code→remedy map that is this leaf's single rule source), make verify-network emit typed codes and attach `remedies` to every repair brief, make assemble-page decode check-produced codes strictly, extend `skills:typecheck` to cover the leaf's files, and fix the pre-existing type errors the extension surfaces. Leaf: finding-remedy-records. Worktree: `/home/ivan/.akrogon/worktrees/framework/finding-remedy-records-u1`.

## 2. Owned paths (touch nothing else)

- `/.claude/skills/write-satellite-content/scripts/finding-records.ts` (create)
- `/.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `/.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `/.claude/skills/write-satellite-content/scripts/page-brief.ts`
- `/.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `/.claude/skills/_shared/libraries/ranked-window.ts`
- `/package.json` (one line, `skills:typecheck` script only)

Worker 2 owns `context-build.ts`, `gate-repairs.ts`, and every `subroutines/` file. Do not touch tests; they are already committed.

## 3. Context

Verify produces findings whose item codes were strings: every downstream consumer re-derived what a code means. The leaf's design: one record map named by emitted code carries each repairable code's remedy; verify attaches those remedies to the repair brief it already writes; the context builder (worker 2) carries shared repair mechanics once via `subroutines/shared/repair-page-procedure.md`; unmapped kinds still emit verbatim and still fail at emit. The checker's judgment is unchanged — nothing here invents, rewrites, or re-orders a finding.

Reference points: design §1.1 (EmittedCode closed union), §1.2/§4.1 (record map keyed only by emitted codes), §2.1–2.2 (remedies attach in the repair loop, distinct codes first-seen order), §5 (page_unreadable unrepairable), §7 (assemble decodes strictly), §8/§10 (skills:typecheck gate). Plan decisions D1–D9 and implement notes are in the leaf plan.

## 4. Interface

```ts
// finding-records.ts
export interface FindingRecord { remedy: string }
export const FINDING_RECORDS = { body_h1: { remedy: '...' }, /* one entry per repairable code */ };
export type RepairableCode = keyof typeof FINDING_RECORDS;
export type UnrepairableCode = 'page_unreadable';
export type EmittedCode = RepairableCode | UnrepairableCode;
export type EmittedItem = { code: EmittedCode; detail: string };
export const UNREPAIRABLE_CODES: ReadonlySet<UnrepairableCode>;
export function parseEmittedCode(raw: string): EmittedCode | null;
export function remediesFor(items: readonly EmittedItem[]): { code: RepairableCode; remedy: string }[];
```

`parseEmittedCode`: `'page_unreadable'` or a `FINDING_RECORDS` key → the code; anything else → `null`. `remediesFor`: skip `UNREPAIRABLE_CODES` items, dedupe by code in first-seen order, look each up in `FINDING_RECORDS`, and `throw new Error('no finding record for emitted code: ' + item.code)` on a miss — do not add an unreachable-but-silent branch; the Record keying already makes a miss a compile error.

Remedy text: one actionable sentence per code — the per-code resolution text moved verbatim from the repair docs' `## Item resolutions` bullets (worker 2 is moving the same text into the shared procedure file; write your remedies against today's doc text at `.claude/skills/write-satellite-content/subroutines/targeted/repair-{paragraphs,links,review,chrome,display}.md`, condensing each bullet to a self-contained instruction that names any input the repair session needs — e.g. the brief's `proper_noun_allowlist`, `provider_context`, `topic_facts`/`topic_bindings`, `ranking.order`, `ranked_window`, `children[]`, `update.ideas`, `applied_ideas`, `colliding_fields`/`peer_strings`, `units/dilutor-choice`). Two codes have no doc bullet — author per design: `claim_bindings_missing` → point at writing `claim_bindings` covering every dossier number the draft's page states; `generation_missing` → the evidence draft lacks `generation`; add `{source: 'session', session_id, tool_use_id, body_sha256}` bound to the assembled body. Chrome remedies must say "the label limit printed under ## Chrome facts" and never the number 22. Display remedies must not restate the display-copy-rule text; point at it (`subroutines/shared/display-copy-rule.md`).

## 5. Implementation rules

1. `finding-records.ts` lives in the skill's `scripts/` — never `_shared`.
2. In `verify-network.ts`: retype `Item` to `EmittedItem` (import from `./finding-records`), and `add`'s `code` parameter to `EmittedCode`. `ITEM_KIND` becomes `Record<Exclude<EmittedCode, UnrepairableCode>, string>` so its keys must equal the record map's. Every `add(...)` call-site code and every `items.push({code})` literal must already be a union member — fix nothing semantically; only `addCheck`'s decoded `code` and the `checkRankedList` findings need the types below.
3. `addCheck` (the UPPER_SNAKE decode around line 785): decode with `parseEmittedCode`; on `null` throw `new Error('unknown check code: ' + upper)` naming the decoded UPPER form. Same rule in `assemble-page.ts` `addCheckFinding` (~line 609): decode via `parseEmittedCode`, throw `new Error('unknown check code: ' + upper)` on `null`, and delete the `?? fallbackKind` catch-all so a produced code can never become a finding under a guessed kind. Keep `CLAIM_CHECK_KIND` for the kind routing of known codes; `detail` behavior unchanged.
4. `remedies` attaches once, in `main`'s brief-composition loop (~line 2974): after `repairBrief(...)` returns, `brief.remedies = remediesFor(bucket.items)` — one assignment covering page, synthesized, choice, chrome, and display buckets. `page_unreadable` buckets are already skipped by the `unmapped` guard, so they never reach `remediesFor`.
5. In `gate-repairs.ts` worker 2 exports `PAGE_REPAIR_KINDS`; you do not need it — do not import it.
6. `checkRankedList` (ranked-window.ts): the emitted codes are ranked_list_section_missing, ranked_list_numbering, ranked_list_item_wrong_provider, ranked_list_extra_item, ranked_list_excludes_client, ranked_list_client_link_wrong_item, ranked_list_window_mismatch. Declare `export type RankedListCode` as that literal union and return `{ code: RankedListCode; detail: string }[]`. `verify-network`'s `add(..., finding.code, ...)` then typechecks — add nothing else; `assemble-page.ts`'s use needs no change.
7. Fix `page-brief.ts`'s six dead import-type paths (merged leaf left stale paths; bun strips type-only imports so nothing noticed): `Sitemap` → `../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap`; `Persona` → `../../arch-define-entity/scripts/generate-persona`; `SuppliedFacts` and `DossierGeography` → `./content-weaver-contract`; `FrozenCitation` → `../../arch-plan-satellite-network/scripts/link-allocator`; `TopicFactsPage` → `../../arch-discover-providers/scripts/topic-facts`. Whatever residual implicit-any errors remain (the report showed two `.find`/`map` callback params), fix with the types those imports now supply.
8. Fix the four pre-existing strict-tsc errors in `verify-network.ts` (they block the gate; they reproduce on origin/main): lines ~1167/1184 `Property 'replace_url' does not exist on type 'UpdateIdea'` — after the `entry.idea.kind === 'dilutor_refresh'` narrowing, alias `const idea = entry.idea` before the callback that loses the narrowing, then use `idea.replace_url` (also fixes the L3040 `findings` typing below if that push shares the pattern — see rule 10); ~L1615 `Argument of type '{}' is not assignable to parameter of type 'string'` — the `unknown` value is a passage field; produce a string via `String((b as {passage?: unknown}).passage ?? '')` or the narrowest correct fix; ~L3040 `JsonRecord` not assignable to the findings entry shape — declare the `findings` array with its element type (the literal shape the push constructs: `{ unit_id; unit_type; kind; path; items; group; spec_path; evidence_path }` all `string`/ `string[]`). Fix root causes; no `as any`.
9. `page-brief.schema.json`: add optional `remedies`: array of closed `{code: string(minLength 1), remedy: string(minLength 1)}` objects (`additionalProperties: false` on entries). Do not add `items` or any other field.
10. `package.json` `skills:typecheck`: append these files to the file list — `.claude/skills/_shared/scripts/gate-repairs.ts`, `.claude/skills/_shared/scripts/context-build.ts`, `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/scripts/assemble-page.ts`, `.claude/skills/write-satellite-content/scripts/page-brief.ts`, `.claude/skills/write-satellite-content/scripts/finding-records.ts`. `tsc` pulls everything they import, so the whole leaf graph is gate-covered. (Worker 2 adds `PAGE_REPAIR_KINDS` to `gate-repairs.ts` in parallel; if it is absent when you run the gate, typecheck `verify-network.ts`, `assemble-page.ts`, `page-brief.ts`, `finding-records.ts` alone.)
11. Do not change emitted `items` strings, bucket kinds, `KIND_ORDER`, the `unmapped` guard, or `UNMAPPABLE_FINDING` behavior — verbatim stays verbatim.
12. Minimal diffs. No comments beyond the style each file already uses (a two-line header on the new file is fine). No docstrings, no new abstractions, no `any`/`unknown` leaks, no fallback branches.

## 6. Verification

Run before commit, from the worker worktree root:

- `bun install --frozen-lockfile --backend=copyfile` (once)
- `node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/write-satellite-content/scripts/verify-network.ts .claude/skills/write-satellite-content/scripts/assemble-page.ts .claude/skills/write-satellite-content/scripts/page-brief.ts .claude/skills/write-satellite-content/scripts/finding-records.ts .claude/skills/_shared/scripts/context-build.ts .claude/skills/_shared/scripts/gate-repairs.ts` → zero errors (worker 2's `PAGE_REPAIR_KINDS` in gate-repairs lands separately; if context-build errors on a missing procedure file or PAGE_REPAIR_KINDS absent in gate-repairs, that is worker 2's pending chunk — typecheck only your own files plus gate-repairs if needed).
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "finding remedies"` → the 5 new tests pass (except the page_unreadable pin which passed before).
- `bun test ./.claude/skills/write-satellite-content/test/finding-records.test.ts` → record-map, remediesFor, deleted-record compile, and the assemble-probe tests pass. Expected failures until worker 2 lands: the two context-section tests (`shared/repair-page-procedure.md` missing) and the `PAGE_REPAIR_KINDS` test (worker 2 adds that export to `gate-repairs.ts`).
- `bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts -t "remedies"` → passes.
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` → full file green (no regressions).

If `remedies` entries fail the page-brief schema in verify's brief loop, the schema addition missed a field the brief writes — fix the schema, not the loop.

## 7. Commit

`git add` only your owned files, then one commit:

```
feat(finding-remedy-records): records map, brief remedies, strict decode, compile gate
```

## 8. Report

Return: files changed (one line each); the remedies attach point (file:line); confirm `bun test .../verify-network.test.ts` pass count; confirm the tsc command exits 0; any deviation from section 5 and why.
