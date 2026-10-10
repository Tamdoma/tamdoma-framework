# Brief 1: U1 research `local` route and LBW blueprint

## 1. Goal

Give `write-research-voc` a `local` route that saves outside facts about each place to `/.spec/shared/business/facts/local.md`, add the check script for that file, and set the LBW research phase to `route: local`. Plan decisions D1, D2, D3, D4, D5 (and IN2). Criteria 1 and 3 (partial).

## 2. Acceptance criteria

1. `write-research-voc/SKILL.md` has `routes.local: [discovery/gather-quotes, finalize/save-research, discovery/gather-local-facts, finalize/save-local-facts]`. `routes.default` is unchanged.
2. `produces` gains `{key: local_facts_path, output_path_pattern: "/.spec/shared/business/facts/local.md", format: markdown}`. `voc_research_path` is unchanged.
3. SKILL.md Dispatch has a short table: route → path(s) written → exact `outputs.business_paths`:
   - default: `["/.spec/shared/business/voc/research.md"]`
   - local: `["/.spec/shared/business/voc/research.md", "/.spec/shared/business/facts/local.md"]`
4. SKILL.md Process runs the VOC decision (build/reuse/refresh, unchanged) and, on route `local` only, a separate facts decision. A VOC `reuse` skips only the two VOC subroutines. The facts pass still runs.
5. New `libraries/local-facts.md` holds the method (D4) and the one definition of the facts file format (D2). It loads only for the two new subroutines via `context_loading.targets`.
6. New `scripts/check-local-facts.ts <path>` per D3, exporting `parseLocalFacts` and `placesWithoutEntries` with the exact types in section 4.
7. New `.claude/hooks/tests/local-facts-check.test.ts`: a valid file prints `usable`, a zero-entry scope place adds `NO_AREA_FACTS <place>`, and each exit-1 code is produced by one bad input. Red before the script exists, then green.
8. New `.claude/hooks/tests/research-route.test.ts`:
   - LBW `info-gathering-research` phase YAML has `route: local`. NBW, ECOM and the advertising landing page blueprint have `route: default`.
   - Every `outputs.business_paths` declaration of the research step in each blueprint equals that route's paths from criterion 3. The SKILL.md route table states the same two arrays.
   - Red before the blueprint and SKILL.md change, then green.
9. `research-voc-context.test.ts` gains one case: the real injector on route `local` exits 0 and loads `libraries/local-facts.md`. The existing no-tool-name case already scans the new subroutines (no edit to it).
10. LBW blueprint (D5): the phase YAML sets `route: local`. Phase 1r text names the route, the second output and the operator reply lines. Its handoff outputs and the Phase 1→1r handoff declare both `business_paths`. The Phase 1r→2 handoff lists `/.spec/shared/business/facts/local.md`. The ASCII diagram line at ~:332 says `route: local`. No other blueprint changes.
11. `kit/quickref.md` covers the local route, the facts decision table and the check's exit codes. `.claude/skills/AREA.md`'s write-research-voc line also names `facts/local.md` and `check-local-facts.ts` (AREA.md stays ≤40 lines).
12. `bun run generate:deps` regenerates `.claude/workflow/skill-dependencies.yaml`. `bun run contracts:verify`, `bun run hooks:verify-libraries`, `bun run hooks:typecheck` stay green. Add a `canonical_paths` entry only if `contracts:verify` demands one, as was done for `voc_research_path`.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/write-research-voc/SKILL.md`, `kit/quickref.md`, `subroutines/discovery/gather-quotes.md`, `subroutines/finalize/save-research.md`, `scripts/check-voc-research.ts` (copy its parsing style: `CheckError`, `CORE_SCHEMA`, `resolveRepoPathField`)
- `.claude/hooks/tests/voc-research-check.test.ts` (pattern for the new check test), `.claude/hooks/tests/research-voc-context.test.ts`
- `.claude/schemas/skill.schema.yaml:190-202` (routes), `.claude/skills/arch-create-ia/SKILL.md:156-175` (multi-route precedent)
- A skill with a skill-local library in `context_loading.targets` (for example `.claude/skills/write-content/SKILL.md`) for the frontmatter shape
- `.claude/workspaces/website/blueprints/local-business-website.md` (phase YAML :19-22, diagram ~:332, Phase 1r :690-715, Handoffs :1316-1335)
- `.claude/skills/arch-create-ia/subroutines/mapping/sab-service-areas.md` (where the SAB `service_areas` record lives)
- Fixture shape for places: `fixtures/client-voice-spine/website/business/locations/summit/geo-areas.md`

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/write-research-voc/**`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workflow/skill-dependencies.yaml` (regenerated only)
- `.claude/skills/AREA.md` (write-research-voc line only)
- new `.claude/hooks/tests/local-facts-check.test.ts`, new `.claude/hooks/tests/research-route.test.ts`
- `.claude/hooks/tests/research-voc-context.test.ts` (one added case)

Prerequisites: none. No shared test resource.

Exact types (U3 imports them):

```ts
// .claude/skills/write-research-voc/scripts/check-local-facts.ts
export type AreaFactType = 'history' | 'landmark' | 'neighbourhood' | 'community' | 'geography' | 'market';
export type ScopePlace = { place: string; location: string | null; source_path: string; folder_text: string };
export type AreaEntry = { id: string; place: string; type: AreaFactType; statement: string; excerpt: string; context: string;
  url: string; retrieved: string; subject: string; qualifications: { place: string; time: string } };
export type OwnerConflict = { place: string; subject: string; owner_value: string; owner_source: string;
  outside_value: string; outside_url: string; retrieved: string };
export type LocalFacts = { built: string; route: 'local'; scope: { places: ScopePlace[] };
  sources_tried: { place: string; source: string; url: string; result: 'found' | 'none' | 'blocked'; reason: string }[];
  conflicts: OwnerConflict[]; entries: AreaEntry[] };
export function parseLocalFacts(text: string): LocalFacts;      // throws a typed error carrying CODE + detail
export function placesWithoutEntries(facts: LocalFacts): string[];
```

- The CLI runs only when the file is the entry point (`import.meta.main`), so importing it has no side effects.
- Exit 0 prints `usable`, then one `NO_AREA_FACTS <place>` line per scope place with zero entries.
- Exit 1 prints `check-local-facts: <CODE>: <detail>` on stderr. Codes: `FILE_MISSING`, `NO_FRONTMATTER`, `FRONTMATTER_INVALID`, `FIELD_MISSING`, `PLACE_UNKNOWN` (entry place not in `scope.places`), `UNKNOWN_TYPE`, `DUPLICATE_ID`, `URL_NOT_HTTPS` (entry `url`), `ENTRY_FIELD_MISSING` (including `qualifications.place`/`time`), `CONFLICT_FIELD_MISSING`, `NO_PLACES` (empty `scope.places`).
- `location` is a string or `null` (SAB). `folder_text` must be non-blank. `id` is `<place-slug>-<nn>`. You don't need to enforce the id pattern, but duplicates are an error.

Facts file format (D2), YAML frontmatter plus a short readable body:
- `built: <ISO date>`, `route: local`
- `scope.places[]: {place, location, source_path, folder_text}`. `folder_text` is the owner's own text for that place, copied verbatim.
- `sources_tried[]: {place, source, url, result: found|none|blocked, reason}`
- `conflicts[]: {place, subject, owner_value, owner_source, outside_value, outside_url, retrieved}`. These are never entries. A listed conflict is not researched again until evidence changes or the operator asks for a refresh.
- `entries[]: {id, place, type, statement, excerpt (verbatim), context, url (https), retrieved, subject, qualifications: {place, time}}`. `qualifications.time` says when the fact holds, `"current"` when nothing narrower applies.

Local route steps (D4), split over `discovery/gather-local-facts` (steps 1-3, draft under `outputs.deliverable_dir`) and `finalize/save-local-facts` (steps 4-6):
1. Build the current places from the folder, before IA:
   - SAB: the business folder's `service_areas` record.
   - PLB: each `locations/<city>/geo-areas.md` row.
2. Compare them with the saved `scope.places` (place and location only) and decide:
   - `build`: no file.
   - `reuse`: same places and no `refresh: true`. Nothing is written.
   - `gap`: places added or removed. Research only the added places. Keep the saved entries, conflicts and sources of unchanged places byte-for-byte. Drop removed places.
   - `refresh`: `refresh: true`. Rebuild all places.
3. Per place, one batched pass per site, never per page:
   - First check the owner's own place claims (`folder_text` and the location `info.md`).
   - An outside source that disagrees with an owner claim becomes a `conflicts[]` row, never an entry. The folder is never edited.
   - Between outside sources, the better public source wins and both are logged in `sources_tried`.
   - Gather a few solid entries per place. No retrieval or clock cap.
4. Run the check on the draft until it exits 0, fixing or dropping entries and never inventing any. Then copy the draft to `<business_data_path>/facts/local.md` with ONE Write. The earlier file stays until that Write.
5. A facts-pass failure (the check cannot pass, or the run is stopped) leaves `voc/research.md` (already saved by the VOC flow) and the earlier `facts/local.md` untouched. The reply says `AREA_FACTS_FAILED <reason>`.
6. The reply ends with one line per issue: `NO_AREA_FACTS <place>` for each place with no entry, and `OWNER_CONFLICT <place> <subject>` for each conflict.
7. The execution log adds frontmatter facts `facts_decision: build|reuse|gap|refresh`, `reason`, `facts_calls` (searches and fetches), `facts_started` and `facts_finished` (ISO times).

## 5. Do-not, reasons and exceptions

- Don't change `routes.default`, the default flow text (apart from the Dispatch table), or the VOC file format. Reason: the merged voc-research-step recordings replay the default route. Exception: none.
- Don't name tools or connectors (`blepsis`, `claude-in-chrome`, `WebFetch`, `WebSearch`, `mcp__`) in the SKILL.md body or any subroutine. Reason: `research-voc-context.test.ts` forbids it. Exception: frontmatter `tools`/`allowed-tools`.
- Don't touch write authority, `hook-state-tracking.ts`, `business-write-gate.ts` or reachability code. Reason: business-output-authority already admits `facts/local.md`. Exception: `contracts:verify` naming a needed `canonical_paths` entry.
- Don't edit NBW, ECOM, landing blueprints, write-content, write-review-copy, the spine test or fixtures. Reason: other units own them. Exception: none.
- Don't hand-edit `skill-dependencies.yaml`. Reason: it is generated. Exception: none.
- On a mismatch between this brief and the code (an interface, a path, a validator rule), stop and return it with evidence instead of changing scope. Exception: a revised brief from A.

Restated: default route and VOC format untouched (recordings replay them). No tool names in the body (test). No authority code (already landed, except a demanded canonical_paths entry). Other units' files untouched. Generated file only by its generator. Mismatches go back to A unless A revises this brief.

## 6. Ordered steps

1. Write `local-facts-check.test.ts` (criterion 7) and `research-route.test.ts` (criterion 8). Run them and record red.
2. Write `scripts/check-local-facts.ts` (criterion 6). Run the check test green.
3. Edit SKILL.md frontmatter and body, add the two subroutines and `libraries/local-facts.md` (criteria 1-5). Update `kit/quickref.md` (criterion 11).
4. Edit the LBW blueprint (criterion 10). Run `research-route.test.ts` green.
5. Add the injector case to `research-voc-context.test.ts` (criterion 9), green.
6. Edit AREA.md. Run `bun run generate:deps`, then the commands in section 7, plus `bun run hooks:verify-libraries` and `bun run hooks:typecheck`.
7. Commit (section 8).

Advisory size: about 11 files, under 45 turns.

## 7. Commands

Run `bun install --frozen-lockfile` in your worktree first. Then:

```bash
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate .claude/hooks/tests/local-facts-check.test.ts .claude/hooks/tests/research-route.test.ts .claude/hooks/tests/research-voc-context.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-12 hold and both commands are green. Make one commit on your detached HEAD, with message `feat(writing): local route saves place facts for LBW research` and a body. The commit adds a case to the existing `research-voc-context.test.ts`, so end the message with:

`Test-Change: .claude/hooks/tests/research-voc-context.test.ts added a route-local injector case; no existing expectation changed`

Add no co-author line. Return the commit SHA, the red output from step 1, and the green outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
