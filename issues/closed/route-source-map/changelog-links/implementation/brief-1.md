# Brief-1: changelog-links scripts + fixtures (F1, F2, F3, X1)

## 1. Goal

Implement explicit-first canonical domain and page-map-only link proof (plan D1-D6, N1-N3).
Prerequisites landed: none. This unit owns `cast-draft-changelog/scripts/lib/halt-codes.ts`,
`cast-draft-changelog/scripts/derive-canonical.ts`, `cast-draft-changelog/scripts/link-check.ts`,
and `cast-draft-changelog/test/run-fixtures.ts`. Consumed by B full suite only; doc unit runs parallel.

## 2. Numbered acceptance criteria

- A1: `haltCodes` holds `missingPageMap: 'MISSING_PAGE_MAP'` and `manifestShapeMismatch: 'MANIFEST_SHAPE_MISMATCH'`.
- A2: With `canonical_domain` set, `deriveCanonicalDomain` returns `normalizeHost` of it before reading deploy hosts or SITE. Bare `www.example.test` and `https://www.example.test/x` both yield `www.example.test`. Without it the old path stays (one host returns, multi throws ambiguous, else SITE).
- A3: Linked claims read `.page-map.json` at `proof.workspaceRoot` once via shared `readPageMap`; `PageMapError` maps to `ChangelogHalt` with the same code. Route match uses shared `normalizeRoute` on link pathname and entry route; no entry halts `LINK_UNMAPPED_TO_CHANGED_PAGE`. Pass needs one normalized entry `sources` value in `uniqueSorted(claim.sourceFiles + proof.changedFiles)`. Missing map halts `MISSING_PAGE_MAP`. `pageRouteCandidates` is gone.
- A4: `run-fixtures.ts` has `writePageMap(root, entries)` writing `.page-map.json` at fixture root; all existing link fixtures write a matching map; new cases `CANONICAL_EXPLICIT_SINGLE_HOST_PASS`, `CANONICAL_EXPLICIT_URL_FORM_PASS`, `LINK_DATA_ONLY_POVRAT_PASS`, `LINK_DYNAMIC_ROUTE_PASS`, `LINK_UNCHANGED_PAGE_FAIL`, `LINK_MISSING_MAP_FAIL` exist in this file; `NON_CANONICAL_LINK_FAIL` keeps its code with a map present.
- A5: `bun run test:cast-draft-changelog` exits 0.
- A6: Grep shows no `pageRouteCandidates` under `cast-draft-changelog/scripts/`.

Bug fail-first: A2/A3 each need red evidence (new fixture halts on old code) then green after the fix.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u1/.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u1/.claude/skills/cast-draft-changelog/scripts/link-check.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u1/.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u1/.claude/skills/cast-draft-changelog/test/run-fixtures.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u1/.claude/skills/_shared/libraries/page-map/index.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u1/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` (copy its PageMapError mapping)
- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/changelog-links/plan.md`
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: exactly the four owned paths above (all under `.claude/skills/`). No other edits.

Needed shapes:

```ts
// halt-codes.ts: add to haltCodes object
missingPageMap: 'MISSING_PAGE_MAP', manifestShapeMismatch: 'MANIFEST_SHAPE_MISMATCH'

// derive-canonical.ts new order:
const explicit = normalizeHost(handoff.inputs.canonical_domain);
if (explicit !== undefined) return explicit;
const deployHosts = deriveFromDeployConfig(workspaceRoot); // unchanged below
// single returns, multi throws ambiguous, else SITE

// link-check.ts imports (N1):
import { normalizeRoute, PageMapError, readPageMap, type PageMapEntry } from '../../_shared/libraries/page-map/index.js';
// applyAndCheckLinks: after applyLink, if any claim has url, readPageMap(proof.workspaceRoot)
// once in try/catch mapping PageMapError to ChangelogHalt same code; pass entries to checkClaimLink.
// checkClaimLink: normalizeRoute(parsed.pathname) vs normalizeRoute(entry.route);
// changed = uniqueSorted([...claim.sourceFiles, ...proof.changedFiles].map(normalizeRepoPath));
// sources normalized same way; some() intersect else LINK_UNMAPPED_TO_CHANGED_PAGE.
```

Map entry: `{route, data_file: string|null, template: string|null, sources: string[]}`.
No map read when no claim has `url`.

Chunks landing first: none. Shared test resource: `.temp/cast-draft-changelog-fixtures` (fixture runner cleans it; no parallel conflict inside this unit).

## 5. Do-not, reasons and exceptions

- Do not change handoff schema, SKILL.md, or quickref: schema already allows `canonical_domain`; docs belong to the parallel unit. Exception: revised brief from B.
- Do not add deps, aliases, or fallback to `src/pages` candidates: the map is the only source per D3. Return mismatch with evidence instead. Exception: revised brief from B.
- Do not touch files outside the four owned paths. Exception: none.
- Restated: no schema/doc edits (parallel ownership), no new inference or deps (locked D1-D5), no adjacent files (unit scope).

## 6. Ordered steps

1. Read owned files plus route-pairing mapping (A1-A4). Add a failing fixture first: `writePageMap` helper plus `LINK_DATA_ONLY_POVRAT_PASS` (changed `src/data/povrat.json` only, entry sources include it, `[source:src/data/povrat.json] [url:/povrat/]`); run fixtures to show red `LINK_UNMAPPED_TO_CHANGED_PAGE` (A4 fail-first).
2. Edit `halt-codes.ts` (A1) and `derive-canonical.ts` explicit-first (A2). Add `CANONICAL_EXPLICIT_SINGLE_HOST_PASS` (one workers.dev deploy host + `canonical_domain: www.example.test`, production link passes) and show old code would halt non-canonical (A2 fail-first).
3. Rewrite `link-check.ts` per section 4 (A3). Delete `pageRouteCandidates`.
4. Migrate every existing linked fixture to `writePageMap` a matching entry; add remaining X1 cases (`CANONICAL_EXPLICIT_URL_FORM_PASS`, `LINK_DYNAMIC_ROUTE_PASS` e.g. `/blog/hello/` with data source changed, `LINK_UNCHANGED_PAGE_FAIL` expecting `LINK_UNMAPPED_TO_CHANGED_PAGE`, `LINK_MISSING_MAP_FAIL` expecting `MISSING_PAGE_MAP`); narrative `[source:...]` must list a changed file or `assertClaimsSourced` halts first (A4).
5. Run `bun run test:cast-draft-changelog` green (A5), grep for `pageRouteCandidates` absence (A6), then section 7 commands.

Advisory size: 4 files, under 16 turns.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u1`:

```bash
bun install
export AKROGON_BASE=b94965df40b69d60648745705049d3f0596c37da
bun run test:cast-draft-changelog
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when A1-A6 hold with pasted results including red then green for A2/A3. Commit only the four owned files on the detached worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
