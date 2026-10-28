# Sub-brief U1: extract the client-link payload rule (D1, D2)

## 1. Goal

Move the `checkLinkPayload` decision body in `audit-core.ts` into a new pure module `link-payload-core.ts`, keeping the audit's external behavior byte-identical. Plan decisions D1 (rule module) and D2 (audit adapter).

## 2. Acceptance criteria

1. New file `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` exports `LinkPlan`, `ClientLinkViolation`, `ClientLinkViolationReason`, and `evaluateClientLinkPlan` (signatures below).
2. `checkLinkPayload` in `audit-core.ts` keeps its boundary: reads `04-content/link-plan.json` and `03-ia/sitemap.json`, walks `siteDist(siteRoot)` html files, builds the same `CheckResult` (`id: 'check-link-payload'`, `details` = `stableJson({ site_id, site_placement, routes_checked, violations })`), throws `CheckResultHalt('CLIENT_LINK_PAYLOAD_MISSING', ...)` when violations exist. The decision logic is deleted from it.
3. `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` passes all 25 client-link cases unchanged (it passed before the edit; it must pass identically after).
4. `LinkPlan` stays exported from `audit-core.ts` (re-export from the new module is fine); `SitemapDocument` stays in audit-core.

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — lines ~1040-1164 (`ClientLinkViolation*` types, `isClientHost`, `isDescendant`, `checkLinkPayload`) and ~130-150 (`LinkPlan` interface), ~195 (`SitemapDocument`).
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — the precedent: an audit-side leaf module imported by the renderer bundle; no fs/process imports, pure exported functions.
- `.claude/skills/_shared/libraries/ranked-list.ts` — `firstRankedListItem` (already shared; import it, don't copy).
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `pageRoute`, `distRoute` (the rule needs `pageRoute`; `distRoute` stays adapter-side).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — imports `validateStaticSemanticCarrier` from `contrast-core` (the precedent your new module must bundle cleanly beside).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` (new), `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (edit). No shared test resource. Depends on nothing in this leaf; lands wave 1.

New module surface (exact):

```ts
export interface LinkPlan { site_placement: 'footer' | 'rank' | 'home'; rank_topn_slug?: string; client_url: string;
  pages: Array<{ slug: string; page_kind: string; client_link?: { url: string; anchor_type: string; anchor_text: string; position: 'footer' | 'body' } }>; }
export type ClientLinkViolationReason = 'planned_page_missing' | 'planned_link_missing' | 'planned_link_out_of_placement'
  | 'planned_position_mismatch' | 'route_page_missing' | 'link_missing' | 'anchor_text_mismatch' | 'link_target_mismatch'
  | 'position_mismatch' | 'extra_link';
export interface ClientLinkViolation { slug: string; route: string | null; reason: ClientLinkViolationReason; rendered?: number; expected?: string; actual?: string; }
export interface ClientLinkSitemapPage { slug: string; url_path?: string }
export function evaluateClientLinkPlan(input: {
  plan: LinkPlan;
  sitemap: { pages?: ClientLinkSitemapPage[] };
  htmlByRoute: ReadonlyMap<string, string>;
}): { routes: Array<{ route: string; slug: string }>; violations: ClientLinkViolation[] };
```

`evaluateClientLinkPlan` carries today's code verbatim in spirit: `routeBySlug`, `linkBySlug`, `routes` (deduped, first-slug wins — the existing `Map` construction already does this), `clientHost`, `rankRoute`, both violation loops, `isClientHost`, `isDescendant`, `firstRankedListItem`, `parse` from node-html-parser. The only difference: it reads `htmlByRoute.get(route)` instead of `filePathByRoute.get(route)` + `readFileSync`. No fs, no process, no readJson — it is pure over its three inputs.

Audit adapter shape (today's body keeps its structure, minus the decision):

```ts
function checkLinkPayload(siteRoot: string, siteId: string): CheckResult {
  const plan = readJson<LinkPlan>(join(siteRoot, '04-content', 'link-plan.json'));
  const sitemap = readJson<SitemapDocument>(join(siteRoot, '03-ia', 'sitemap.json'));
  const dist = siteDist(siteRoot);
  const htmlByRoute = new Map(htmlFiles(dist).map((filePath) => [distRoute(dist, filePath), readFileSync(filePath, 'utf8')]));
  const { routes, violations } = evaluateClientLinkPlan({ plan, sitemap, htmlByRoute });
  const checkResult: CheckResult = { /* unchanged: same details fields */ };
  if (violations.length > 0) throw new CheckResultHalt('CLIENT_LINK_PAYLOAD_MISSING', checkResult);
  return checkResult;
}
```

Move `LinkPlan`, `ClientLinkViolation*`, `isClientHost`, `isDescendant` out of audit-core; delete the `firstRankedListItem` import if nothing else uses it; add the new import; re-export `LinkPlan` (`export type { LinkPlan }` is enough — audit-core's own `pages`/`client_link` uses resolve through the import).

## 5. Do-not, reasons and exceptions

- No semantic change, however small: criterion 3 is byte-identical violations; the fixture suite pins reason strings, counts and ordering. Exception: none — return a mismatch if the current code can't move verbatim.
- No fs/process/env reads inside the new module: the renderer bundles it into `render.js` (the `contrast-core` precedent). Exception: none — adapters own I/O.
- Do not move `SitemapDocument` or rename existing exports: other checks in audit-core use it; `LinkPlan` stays visible as `audit-core`'s export. Exception: none.
- Do not reorder checks or touch `runNamedCheck`: audit check order is part of recorded behavior. Exception: none.
- Do not edit any test: tests are committed and locked; a red planned test is a mismatch return, not a fix.
- No new dependencies; node-html-parser and ranked-list already exist.

## 6. Ordered steps

1. Read the current `checkLinkPayload` block end to end; write `link-payload-core.ts` carrying the decision verbatim (AC1).
2. Edit `audit-core.ts`: remove the moved code, add the import + `export type` re-export, keep the adapter body (AC2, AC4).
3. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree (deps).
4. Run the targeted command in section 7 (AC3).
5. Compile smoke: `bun -e "import('./.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts').then(m=>console.log(typeof m.evaluateClientLinkPlan))"` prints `function` (AC1).
6. Commit one commit on detached HEAD with message `refactor(client-link-save-rule): extract client-link payload rule into link-payload-core`; return the commit id.

Advisory size: 2 files, under ~15 turns.

## 7. Commands

- `akrogon run-check --name u1-client-link-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` — must exit 0.
- The AC5 import smoke (plain `bun -e` output is fine to paste; run-check not required for it).

## 8. Done-when, evidence and report

All acceptance criteria met; fixture run output pasted (the PASS list); commit id returned. Command output kept only through `akrogon run-check` citing its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
