# Sub-brief 2 — U2: the town list builder and the derivation wiring

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Unit U2 of leaf canonical-list-binding, plan decisions D2, D4, D5: the new builder module `lib/page-data/projections.ts` (the `office-towns` projection over the stamped page plan) and the projection wiring inside `lib/page-data/derive.ts` — the dual-key/unknown/no-plan/unmatched-route refusals, the built items written at the bound prop in write mode, and the check-mode shown coverage rule.

## 2. Numbered acceptance criteria

1. `buildOfficeTownList(routes, pageRoute)` builds exactly the criterion-1/2 lists the planned test `.claude/hooks/tests/projection-builder.test.ts` asserts: same-office `geo_area` entries in plan order, minus every member sharing the page entry's `office` **and** `area`; items exactly `{ title: entry.name, href: entry.route }` (those two keys, the plan's verbatim strings); `null` when the page's normalized route matches no plan entry or the matched entry is neither `geo_area` nor `geo_service`.
2. Route matching normalizes: lowercase, `#`-fragment stripped, leading slash enforced, trailing slashes stripped. `normalizeRoute` moves here verbatim from `extract-template-family.ts` (that file's copy stays in place — U3 swaps its import; do not edit the extractor).
3. `deriveBoundEntry` phase 0, for every bound prop whose **raw** value (read before `propBinding`) is a non-array object carrying `projection` as a string, reports through the existing `report(ctx, code, unit, detail)` with the prop name in the detail:
   - `PROJECTION_DUAL_KEY` — the raw value also carries `ref` or `literal`, both modes. Detail carries the prop name.
   - `PROJECTION_UNKNOWN` — the name is not in `PROJECTION_BUILDERS`, both modes. Detail carries the prop name and the unknown name.
   - `PROJECTION_PLAN_MISSING` — write mode only, `ctx.pagePlan` is undefined.
   - `PROJECTION_ROUTE_UNMATCHED` — write mode only, the builder returns `null` for `ctx.pageRoute`.
   The anchor unit is the first inventory unit, matching the surrounding refusal style. A prop with any refusal never builds.
4. In write mode, an unrefused projection prop writes its built items into `values[prop.name]` at the end of `deriveBoundEntry` where literals write verbatim, so `orderedValues` emits it in binding.props declaration order. In check mode nothing builds and nothing writes.
5. `DeriveContext` gains `check: boolean`, `pagePlan: PlanRouteEntry[] | undefined`, `pageRoute: string | undefined` — optional fields (`check?:`, `pagePlan?:`, `pageRoute?:`) so the existing construction sites in `item-stability.test.ts` compile untouched. You do not populate them; U3's extractor wiring does. To validate acceptance criteria 3-5 yourself, construct contexts in a `bun -e` probe (see commands).
6. `shownErrors` skips a field whose raw binding is the projection kind when `ctx.check` is true (the shown projection-bound prop counts as covered in check mode); write mode behavior is unchanged (`valueBlank` of the built array rules, an empty list reports `SECTION_FIELD_EMPTY`).
7. The TypeScript cast for `propBinding` at the top of derive.ts gains the projection variant: `{ kind: 'projection'; projection: string }`.
8. No claiming phase touches projection props: they carry no `refs`, claim no writer units, and play no part in scalar windows, collection claiming or the leaf-parity fold.
9. The planned test `.claude/hooks/tests/projection-builder.test.ts` passes in your worktree. `.claude/hooks/tests/projection-extraction.test.ts` stays red here (its pass needs U1's parser branch plus U3's extractor wiring; red is the correct state, not your defect).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` — the whole file; phase 0 classification at ~line 340, the literal-write tail near the end, `shownErrors` at the bottom.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` lines 230-240 — the `normalizeRoute` implementation to move verbatim (copy it into your new module; leave the extractor's copy in place, U3 owns that file).
- `.claude/hooks/tests/projection-builder.test.ts` — the planned test; read it, run it, never edit it.
- `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` — the stamped plan shape (`route`, `name`, `page_role`, `office`, `area`).
- `.claude/skills/dev-build-astro/scripts/lib/page-data/item-grammar.ts` `assertItemStable` — the gate your written arrays pass through; `{ title, href }` records are stable by construction because `normalizeItem` rewrites only strings and content-carrying records.

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts` — NEW
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts`

New module exports (pinned interface, U3 and the tests consume exactly this):

```typescript
export interface PlanRouteEntry {
  route: string;
  name: string;
  page_role: string;
  office?: string;
  area?: string;
  [key: string]: unknown;
}
export function normalizeRoute(route: string): string
export function buildOfficeTownList(routes: PlanRouteEntry[], pageRoute: string): { title: string; href: string }[] | null
export const PROJECTION_BUILDERS: Record<string, (routes: PlanRouteEntry[], pageRoute: string) => { title: string; href: string }[] | null>
```

`PROJECTION_BUILDERS` holds `'office-towns'` mapped to `buildOfficeTownList`. Builder internals, exactly: normalize `pageRoute` and each entry's `route`; find the entry whose normalized route equals the page's; no match or a matched `page_role` other than `geo_area`/`geo_service` → `null`; members are entries with `page_role === 'geo_area'` and `office` equal to the page entry's, in input (plan) order, minus members whose `office` **and** `area` both equal the page entry's (strict equality; a member missing either key is not excluded); map to `{ title: entry.name, href: entry.route }`.

derive.ts changes, concretely:

1. Import `PROJECTION_BUILDERS` and type `PlanRouteEntry` from `./projections.ts`.
2. `DeriveContext` gains the three optional fields.
3. The `propBinding` cast gains `{ kind: 'projection'; projection: string }`.
4. `BoundProp` gains an optional `projection?: string` and `refused?: boolean`. In the phase-0 loop: before consulting `propBinding`, when the raw value is a non-array object with `typeof raw.projection === 'string'`, run the four refusal checks (dual-key first, then unknown, then the write-mode pair), pushing into `bound` with `projection` set, `refs: []`, `refused` when any refusal fired. Such a prop skips every claiming phase automatically because `refs` is empty; verify no other phase keys off `literal`/`refs` in a way that would misbehave.
5. At the end of `deriveBoundEntry`, after the literal-verbatim loop and before the `orderedValues` assembly, write built items: for each bound prop with `projection` set, not refused, and `ctx.check !== true`, look the builder up in `PROJECTION_BUILDERS`, call it with `ctx.pagePlan` and `ctx.pageRoute`, and assign the result array to `values[prop.name]`. (The builder cannot return null here because an unrefused prop already passed the unmatched-route check; if it does anyway, write nothing.)
6. `shownErrors`: inside the `for (const field of shown)` loop, before the `propBinding(props[field]).kind !== 'ref'` branch, skip the field when `ctx.check === true` and the raw `props[field]` is an object carrying `projection` as a string.

Do not touch the leaf-parity fold, the stability gate loop, or any claiming phase's logic beyond what the projection props need to pass through inertly. The stability gate already iterates `Object.values(values)`; your arrays pass it because `{ title, href }` items are stable under `normalizeItem` — verify this in your probe rather than changing the gate.

Worktree creation commit: 2d98f6fb4c (leaf branch tip holding the committed red tests).

## 5. Do-not, reasons and exceptions

- Do not edit `extract-template-family.ts`, `derive-page-data.ts`, `build-entry.ts` — they are U3's files; you copy `normalizeRoute` out and leave theirs in place because editing the extractor mid-wave would collide with U3.
- Do not edit `binding-resolution/index.js` — U1 owns it in parallel. Your derive.ts compiles against the pinned union type regardless; runtime projection-kind behavior arrives when both wave-1 commits land on the lane.
- Do not edit any test, fixture, or the ia-spine plan fixture — the planned tests are A's; a wrong or red-looking expectation returns as a mismatch with evidence.
- Do not add validation of plan entry shapes beyond what the builder reads: upstream (`arch-create-ia/scripts/ia-plan.ts` `GEO_SERVICE_AREA`) guarantees geo entry integrity; parsing is trusting the invariant, not revalidating it.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: extractor and parser stay untouched because sibling units own them mid-wave; tests stay untouched because they are the leaf's locked proof; no extra validation because the plan invariant is guaranteed upstream; no stash because it is shared; scope changes come back as mismatches.

## 6. Ordered steps

1. Read derive.ts whole, then write `projections.ts` (criterion 1, 2).
2. Run the planned builder test — red before your module exists is the committed state; it must pass now (commands below). This is the one test file you run.
3. Wire derive.ts (criteria 3-8) following the change list.
4. Probe the derivation wiring with the `bun -e` harness in the commands section: construct a minimal section/units/context by hand and verify each refusal, the write-mode item write, and the check-mode coverage skip.
5. Typecheck your files: `bun run hooks:typecheck` prints the repo-wide baseline — verify your files add no new errors naming them (baseline noise pre-exists; cite only lines naming your two files).
6. Commit your chunk in one commit.

Advisory size: 2 files, under 20 turns.

## 7. Commands

Install dependencies first: `bun install --frozen-lockfile --backend=copyfile`.

```bash
bun test ./.claude/hooks/tests/projection-builder.test.ts
```

Expected: all pass (criterion 1, 2). This is your one planned-test command.

Derivation probe (adjust imports as written — paths relative to the worktree root):

```bash
akrogon run-check --name u2-derive-probe -- bun -e "
import { deriveBoundEntry } from './.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts';
import { parseWriterSections } from './.claude/skills/dev-build-astro/scripts/lib/page-data/writer-units.ts';
const body = '<!-- section: related -->\n## Nearby Towns\n\nWe serve nearby towns.\n';
const sections = parseWriterSections(body).sections;
const sectionById = new Map(sections.map((s) => [s.id, s]));
const mkCtx = (over) => ({ page: 'alden', file: 'alden.md', role: 'related-links', cid: 'related', sectionById, misfits: [], reported: new Set(), pageKind: 'template', ...over });
const plan = [
  { route: '/a', name: 'Alpha', page_role: 'geo_area', office: 'metro', area: 'Alpha' },
  { route: '/services/alden', name: 'Alden', page_role: 'geo_area', office: 'metro', area: 'Alden' },
];
const mkSection = (items) => ({ component: 'comp-section-links', binding: { consumer_id: 'related', sources: ['related'], props: { heading: { ref: 'related' }, intro: { ref: 'related' }, items } } });
const good = { projection: 'office-towns' };
// write mode builds items minus the own town
let ctx = mkCtx({ check: false, pagePlan: plan, pageRoute: '/services/alden' });
let out = deriveBoundEntry(mkSection(good), 'related-links', 'related', ['related'], ctx);
console.log('built items:', JSON.stringify(out.values.items));
console.log('misfits after good build:', JSON.stringify(ctx.misfits));
// dual key refuses
ctx = mkCtx({ check: false, pagePlan: plan, pageRoute: '/services/alden' });
out = deriveBoundEntry(mkSection({ projection: 'office-towns', ref: 'related' }), 'related-links', 'related', ['related'], ctx);
console.log('dual-key misfits:', JSON.stringify(ctx.misfits.map((m) => m.code + ' ' + (m.detail ?? ''))), 'items:', JSON.stringify(out.values.items));
// unknown refuses
ctx = mkCtx({ check: false, pagePlan: plan, pageRoute: '/services/alden' });
out = deriveBoundEntry(mkSection({ projection: 'nope' }), 'related-links', 'related', ['related'], ctx);
console.log('unknown misfits:', JSON.stringify(ctx.misfits.map((m) => m.code)));
// no plan refuses in write mode
ctx = mkCtx({ check: false, pageRoute: '/services/alden' });
out = deriveBoundEntry(mkSection(good), 'related-links', 'related', ['related'], ctx);
console.log('no-plan misfits:', JSON.stringify(ctx.misfits.map((m) => m.code)));
// unmatched route refuses in write mode
ctx = mkCtx({ check: false, pagePlan: plan, pageRoute: '/nowhere' });
out = deriveBoundEntry(mkSection(good), 'related-links', 'related', ['related'], ctx);
console.log('unmatched misfits:', JSON.stringify(ctx.misfits.map((m) => m.code)));
// check mode: no build, no write-mode refusals, unknown still refuses
ctx = mkCtx({ check: true });
out = deriveBoundEntry(mkSection(good), 'related-links', 'related', ['related'], ctx);
console.log('check-mode good misfits:', JSON.stringify(ctx.misfits.map((m) => m.code)), 'items:', JSON.stringify(out.values.items));
ctx = mkCtx({ check: true });
out = deriveBoundEntry(mkSection({ projection: 'nope' }), 'related-links', 'related', ['related'], ctx);
console.log('check-mode unknown misfits:', JSON.stringify(ctx.misfits.map((m) => m.code)));
"
```

Expected: `built items: [{"title":"Alpha","href":"/a"}]` with no misfits; `dual-key misfits: ["PROJECTION_DUAL_KEY items"]` with `items: undefined`; unknown `["PROJECTION_UNKNOWN"]`; no-plan `["PROJECTION_PLAN_MISSING"]`; unmatched `["PROJECTION_ROUTE_UNMATCHED"]`; check-mode good `[]` with `items: undefined`; check-mode unknown `["PROJECTION_UNKNOWN"]`.

Cite the printed `check u2-derive-probe: <exit> <path>` line.

## 8. Done-when, evidence and report

`projection-builder.test.ts` passes fully, the probe output matches the expected lines, the diff touches only the two owned files, and the commit exists. Report the commit ID, test output, probe output, and these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
