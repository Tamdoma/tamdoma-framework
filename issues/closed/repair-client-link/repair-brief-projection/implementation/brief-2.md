# brief-2 — verify-network repairBrief projection + schema halt (plan D3-D6)

## 1. Goal

`verify-network.ts`: project the client link for every page-style repair base (plan D3), project the synthesized base's `editorial_identity` to its five schema fields (D4), and validate every composed page-unit repair brief against `page-brief.schema.json` inside the existing halt path before any write or dispatch (D5, D6).

## 2. Acceptance criteria

1. `repairBrief`: after the display/chrome early returns, for every shared-path base delete `base.client_link` then assign `projectWriterClientLink(planRow?.client_link)` when non-null — replacing today's `topn_list`-only verbatim copy block (current lines ~2554-2567). `ranked_window` and the `prep === undefined` client-url/name/planned-topn overlay stay inside the `topn_list` branch.
2. The synthesized page base's `editorial_identity` emits exactly the five schema fields (identity_id, site_reason, topic_focus, research_method, voice) — `about_title` on a real 1.1.0 persona must not reach the brief (D4; it is the only composed-invalid field).
3. `validatePageBrief` compiled from `data/page-brief.schema.json` beside `validateManifest` (~line 143). Composition of repair briefs moves inside `main`'s `try` (so a `haltErr` reaches the existing catch): iterate `buckets.values()`, apply the same `unmapped` skip the write loop uses, call `repairBrief`, and for each `bucket.page_unit === true` brief run `validatePageBrief`; on failure throw `haltErr('REPAIR_BRIEF_SCHEMA_INVALID: ' + bucket.site_id + '/' + bucket.slug + ': ' + <repo-relative repair spec path> + ': ' + JSON.stringify(validatePageBrief.errors))`. The repair spec path is `specRel(bucket.site_id, bucket.slug)` — move/keep `specRel` defined before use. Display, chrome and `dilutor_choice` envelopes are NOT validated (page-unit only per plan).
4. The `atomicWrite` of each composed brief stays in the `verdict !== 'halt'` block after the try/catch and iterates the composed list; no brief is written when any composed brief is invalid, and `gateRepairsMain emit` never runs on a halt.
5. New tests `a topn repair brief projects the plan client link and the emitted spec assembles, for copied and synthesized bases`, `non-topn page repairs project a planned body link and drop stale copies for absent or footer placements`, `a schema-invalid composed repair brief halts verify before writing or dispatching any unit` all pass (already committed — do not touch them).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `repairBrief` (2448-2640: synthesized base ~2490-2545, topn client_link ~2558-2567), main try/catch and write loop (~2904-2915), `validateManifest`/`haltErr`/`atomicWrite` (~140, ~294), `specRel` (~2895), `LinkPlanDoc` (~229), `Bucket` (~210).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `briefJson` five-field identity projection (~1063-1069) to mirror.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `projectWriterClientLink` (U1 adds it beside `effectiveClientAnchor`; if absent when you start, add it yourself exactly as: `(link: ClientLink | undefined) => { url: string; anchor_type: string; anchor_text: string; position: 'body' } | null` returning `{ url, anchor_type, anchor_text, position: 'body' }` for body links else null, and import it — flag this in your report so A dedupes).
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — required/additionalProperties.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `describe('repair-brief-projection')` at file end.
- Ponytail: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

Owned paths (this unit only): `.claude/skills/write-satellite-content/scripts/verify-network.ts` — plus `content-weaver-contract.ts` ONLY if U1's helper is absent (see step ordering; flag it in the report). No test edits. No shared test resource. Depends on nothing for its own diff; uses `projectWriterClientLink` per the signature above.

Current defect: line ~2563 `base.client_link = planRow.client_link` copies `body_link_planning` verbatim (schema refuses it) and only runs for `topn_list` — so stale copied links survive on other kinds and synthesized bases get no link. Halt code text: `haltErr` prepends `VERIFY_`, so `haltErr('REPAIR_BRIEF_SCHEMA_INVALID: ...')` yields `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are A's; a red planned test after correct code is a mismatch return.
- Do not widen `page-brief.schema.json` or weaken validation — design locks a stronger check.
- Do not validate display/chrome/dilutor_choice briefs — design excludes them.
- Do not move or alter `ranked_window`/client-url overlay semantics — topn-only stays.
- Do not change the halt code name or drop any of: site id, slug, repair path, schema errors — the criterion test asserts all four in stderr.

Reasons restated: tests are locked; the design fixes the projection site and the validation boundary; mismatches go back to A with evidence.

## 6. Ordered steps

1. Add `validatePageBrief` next to `validateManifest` and import `projectWriterClientLink` (add the helper to content-weaver-contract.ts first if missing). AC3 partially.
2. In `repairBrief`: replace the topn-only client_link block with a shared-path delete+project for every bucket reaching that code (post early-returns); keep ranked_window/client-context logic topn-only. AC1.
3. In the synthesized page base: emit the five-field identity projection for `editorial_identity`. AC2.
4. In `main`: move brief composition into the try (before the write block), validate each `bucket.page_unit` brief, then write composed briefs in the existing `verdict !== 'halt'` loop. AC3, AC4.
5. Install deps and run the section-7 commands. AC5.

Advisory size: 1-2 files, under 25 turns.

## 7. Commands

Run from the worktree root, each through `akrogon run-check` (install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`):

- `akrogon run-check --name u2-c1 -- bun test --isolate --timeout=60000 --test-name-pattern "topn repair brief projects" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `akrogon run-check --name u2-c2 -- bun test --isolate --timeout=60000 --test-name-pattern "non-topn page repairs" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `akrogon run-check --name u2-c4 -- bun test --isolate --timeout=60000 --test-name-pattern "schema-invalid composed repair brief" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

## 8. Done-when, evidence and report

The three criteria tests pass citing `check <label>: <exit> <path>` lines, one commit on the worktree HEAD (message like `fix(repair-brief-projection): project client links on every page repair and halt invalid briefs`), commit id returned, plus a note whether you had to add the helper yourself.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
