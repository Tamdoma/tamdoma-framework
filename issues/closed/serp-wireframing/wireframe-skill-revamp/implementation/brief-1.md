# Brief 1: U1 shared wireframe reader

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u1` (detached at lane HEAD 8c0d6b1c57). Wave 1, parallel with U3 (skill prose). Owns only the paths in section 4. No prerequisites, no shared test resource.

## 1. Goal

Build the one shared reader for wireframe output: path layout, strict file shapes, stem resolution and the joined per-route view (plan D5, D19, D21, D23, IN3). Later units (scripts, gate, readers-move) import it, so its exported names and shapes are fixed below.

## 2. Acceptance criteria

1. `bun test --isolate ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts` passes: cases `[wr-c7a]`-`[wr-c7e]` and `[wr-c12]` (criteria 7 and 12). The test is committed and locked. Read it first: it is the exact contract for paths, refusals and the CLI.
2. `bun run skills:typecheck` passes with the new files.
3. `package.json` has `"test:wireframe-reader": "bun test --isolate ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts"`, and `test:wireframe-reader` is appended to the `framework:verify:rest-c` list.
4. No `## Sections` parser exists outside this reader and the hook (stage 6 `[wf-c7]` greps the skill scripts later).

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/wireframe/wireframe.test.ts` (the contract)
- `.claude/skills/_shared/libraries/landing-census.ts` and `.claude/skills/_shared/scripts/read-landing-census.ts` (reader + CLI precedent)
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` lines 1-110: `Shape`, `Bad`, `Out`, `str`, `text`, `num`, `bool`, `list`, `optional`, `object` (strict: refuses an unknown key with `unknown key; allowed ...`), `readYamlFile`. Reuse these; do not write new combinators. Private helpers you need there (`oneOf`, `nullable`, `mapOf`) may be exported from that file with no other change.
- `.claude/hooks/validation/validate-section-contract.ts` (the hook's `## Sections` format: `N. kebab-id`)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:80-107` (`ROLE_TYPES`, page plan entry shape)

## 4. Change list and interfaces

Create `.claude/skills/_shared/libraries/wireframe/wireframe.ts`, create `.claude/skills/_shared/scripts/read-wireframes.ts`, edit `package.json` (criterion 3). Optionally export existing private combinators from `keyword-research.ts` (export keyword only).

Layout (W = wireframes output dir):

```ts
export function routeKey(route: string): string; // strip leading and trailing '/', keep inner '/'; '/' -> 'index'
export function wireframeLayout(w: string): {
  stemList(stem: string): string;          // W/wireframes/<stem>.md
  stemBrief(stem: string): string;         // W/wireframes/briefs/<stem>.yaml
  pageBrief(stem: string, route: string): string; // W/wireframes/briefs/<stem>/<routeKey>.yaml
  sidecar(stem: string): string;           // W/_section-source-map/<stem>.yaml
  overrides: string;                       // W/overrides.yaml
};
```

Types (strict shapes, every object built with `object`):

```ts
export type SourceKind = 'consensus' | 'rare' | 'lock' | 'client_fact' | 'default' | 'operator';
export type Source = { kind: SourceKind; ref: string };
export type SectionEntry = { section_id: string; source: Source; required_topics: { topic: string; source: Source }[];
  heading_directive?: string; resolution_brief: string; word_ceiling: number | null };
export type Lock = { key: string; section_id: string } | { key: string; dropped: { reason: 'punished' | 'not_offered' } }
  | { key: string; dropped: { reason: 'operator'; section_id: string } };
export type StemBrief = { stem: string; template_type: string; routes: string[]; blocks: string[];
  required_sections: SectionEntry[]; prohibited_sections: { section_id: string; reason: 'operator'; source: string }[] };
export type Evidence = { kind: 'read'; read: { id: string; query: string; place: string }; borrowed_from?: string }
  | { kind: 'facts_only'; reason: 'thin' | 'captcha_skipped' | 'unread' | 'no_read'; read?: { id: string; query: string; place: string } };
export type ProhibitedTopic = { topic: string; reason: 'punished' | 'not_offered' | 'operator'; source: string;
  counts?: { usable_page1: number; usable_page2: number; winners_with: number; page2_with: number } | { banning_pages: number; read_pages: number };
  reads?: string[]; borrowed?: true };
export type PageBrief = { route: string; stem: string; evidence: Evidence; required_sections: SectionEntry[];
  prohibited_topics: ProhibitedTopic[]; prohibited_sections: StemBrief['prohibited_sections']; locks: Lock[] };
export type Sidecar = { stem: string; template_type: string; base_stem?: string; routes: string[]; blocks: string[];
  sections: { id: string; source_tier: SourceKind; source_name: string; topics: string[]; resolution_brief: string }[];
  omission_waivers: { section_id: string; source_tier: SourceKind; source_name: string; reason: string; template: string;
    read?: string; counts?: { usable_page1: number; usable_page2: number; winners_with: number; page2_with: number }; ref?: string }[] };
export type Card = { read: string; topics: { topic: string; service?: string; heading_ids: string[]; heading_directive?: string;
  resolution_brief: string; required_topics: string[] }[] };
export type Overrides = Record<string, { required_sections?: string[]; prohibited_sections?: string[];
  required_topics?: Record<string, string[]>; prohibited_topics?: string[] }>;
export type RouteFactsPage = { route: string; page_role: string; template_type: string; stem: string; services: string[];
  locks: { key: string; offered: boolean }[]; disclosures: string[]; office?: string; area?: string; evidence: Evidence };
export type RouteFacts = { pages: RouteFactsPage[] };
```

Discriminated unions (Evidence by `kind`, Lock by `section_id`/`dropped`, counts by key set) need a small shape that picks the branch, then parses that branch with `object`.

Readers (each `(file: string) => T`): `readStemList` (returns ids; the only `## Sections` parser), `readStemBrief`, `readPageBrief`, `readSidecar`, `readCard`, `readRouteFacts`, `readOverrides` (absent file returns `{}`, the keyword-research `readOverrides` precedent).

Set and view:

```ts
export type Wireframes = { w: string; stems: Map<string, { list: string[]; brief: StemBrief; sidecar: Sidecar; pages: Map<string, PageBrief> }> };
export function readWireframes(w: string): Wireframes;   // every W/wireframes/*.md stem with its brief, sidecar and page briefs
export function stemsOf(set: Wireframes, route: string): string[]; // stems whose stem brief `routes` lists the route
export type RouteView = { route: string; stem: string; template_type: string; sections: string[]; stem_brief: StemBrief;
  page_brief: PageBrief | null; sidecar: Sidecar; locks: (Lock & { fragment: string | null })[] };
export function joinRoute(set: Wireframes, route: string): RouteView; // 0 stems -> ROUTE_STEM_MISSING, 2+ -> ROUTE_STEM_AMBIGUOUS
export function sectionBriefs(view: RouteView): Record<string, { heading_directive?: string; resolution_brief: string;
  word_ceiling: number | null; required_topics: { topic: string; source: Source }[] }>;
  // keyed by section id in section order, from the page brief when present else the stem brief; no section_id/source keys
export const BASE_STEMS: Record<'local' | 'national' | 'ecommerce', Record<string, string>>;
export function resolveStem(entry: { route: string; page_role?: string; template_type: string; parent?: { route: string } },
  stemOfRoute: (route: string) => string): string;
```

`locks[].fragment` = `#<section_id>` for a kept lock, `null` for a dropped one. `view.locks` comes from the page brief (empty when none).

`resolveStem` (D5, IN3): route `/` -> `home`; `template_type` `CUSTOM` -> `routeKey(route)` with `/` replaced by `-`; `page_role` `geo_area` -> `stemOfRoute(parent.route)`; otherwise the TYPE looked up in the union of the three tables, else `ROUTE_STEM_MISSING`. Tables: local `HOME home, LOCATION location, SERVICE service, SERVICE-LOCATION service-location, SERVICE-AREA service-area, SERVICE-AREA-COMBO service-area-combo, SECONDARY secondary`; national `SOLUTION solution, INDUSTRY industry, RESOURCE resource-article, SECONDARY secondary`; ecommerce `PRODUCT product, CATEGORY category, COLLECTION collection, BUYING-GUIDE buying-guide, COMPARISON comparison, FUNCTIONAL functional, SECONDARY secondary`.

Errors: `export class WireframeError extends Error { code: 'WIREFRAME_INVALID' | 'LAYOUT_INVALID' | 'ROUTE_STEM_MISSING' | 'ROUTE_STEM_AMBIGUOUS' }`, message `<CODE>: <file or route>: <detail>; rerun wireframing`. A strict-shape failure is `WIREFRAME_INVALID: <file>: <where>: <detail>; rerun wireframing` (so an unknown key reads `...: must_cover: unknown key; allowed ...; rerun wireframing`).

`LAYOUT_INVALID` cases: stem list without its stem brief or sidecar; `## Sections` missing, not numbered 1..n without gaps, or an id not kebab-case; stem brief `required_sections` ids differ from the stem list; page brief `stem` differs from the folder it sits in; page brief route not in its stem brief `routes`.

CLI `read-wireframes.ts --wireframes <W> --route <route>` (use `util.parseArgs`): prints `JSON.stringify(joinRoute(readWireframes(w), route), null, 2)`, exit 0; a `WireframeError` prints its message to stderr, exit 1; a missing flag prints usage, exit 2. Catch only `WireframeError`; let anything else crash.

## 5. Do-not, reasons and exceptions

- Do not edit any test file (`*.test.ts`, anything under `test/`, `tests/`, `fixtures/`). Tests are locked after planning. If a planned test looks wrong or stays red with correct code, stop and return a mismatch with the failing output and the smallest brief correction.
- Do not change any interface name or shape above. Later units are briefed against it. A needed change is a mismatch returned to A.
- Do not touch files outside section 4: U3 edits the skill prose in parallel, and overlapping paths break the cherry-pick.
- No broad try/catch, no fallback defaults, no silent skips. Errors carry the file and the field.
- Do not add a version field or optional "compat" parsing of old shapes. Strict keys refuse old files on purpose (D21).

Reasons and exceptions: tests and interfaces are A's contract with later units, overlap breaks the serial cherry-pick, and silent fallbacks hide bad producer output. The only exception is a revised brief from A.

## 6. Ordered steps

1. Read section 3. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Run the test once to see it red (`Cannot find module './wireframe'`).
3. Write `wireframe.ts`: layout, shapes, readers, `readWireframes`, `stemsOf`, `joinRoute`, `sectionBriefs`, `BASE_STEMS`, `resolveStem` (criterion 1, 4).
4. Write `read-wireframes.ts` (criterion 1, `[wr-c7e]`).
5. Edit `package.json` (criterion 3).
6. Run section 7 commands until green. Commit once: `feat: add the shared wireframe reader and CLI`. No co-author line.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u1-reader -- bun test --isolate ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when both commands exit 0 on your commit. Cite each `check <label>: <exit> <path>` line and paste at most a short excerpt.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
