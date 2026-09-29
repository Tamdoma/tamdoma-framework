# Brief U3: content verify chrome gate + emit routing

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u3

## 1. Goal

Verify `chrome.json` per affected site and route failures into the
chrome repair lane (plan D5, D6-code; brief criterion 4C).

## 2. Numbered acceptance criteria

1. Missing `04-content/chrome.json` on an affected site halts verify
   with `VERIFY_CHROME_MISSING` naming the file; nothing else in the
   chrome gate halts.
2. Unparseable file, shape violation, nav root without label, label
   for a non-root, label over 22 chars, or blank required field each
   emit item code `chrome_copy_invalid` with site, route and field in
   the detail, under repair kind `chrome`.
3. Chrome failures land in one bucket per site: unit `site/chrome`,
   unit_type `chrome`, path `site/04-content/chrome.json`, spec
   `briefs/repairs/chrome.json`, evidence_path equal to path.
4. The chrome repair brief carries site_id, editorial_identity,
   section roots with display titles, and the label constraints.
5. `gate-repairs.ts` maps `content-verify` kind `chrome` (no
   `UNMAPPABLE_FINDING` for a chrome repair).
6. Extended `verify-network.test.ts` is green covering criteria 1-5.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/chrome-copy.ts` (U1 output:
  `parseChromeJson`, `sectionRoots`; reuse, do not reimplement)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (`ITEM_KIND`, `KIND_ORDER`, buckets, `repairBrief`, `specRel`,
  `evidenceRel`, main site loop)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (`ROUTE_KINDS`,
  `mapFindings`)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`
  (fixture pattern to copy)

## 4. Change list and needed interfaces

Must land first: U1 (shared lib). Owned paths:
`write-satellite-content/scripts/verify-network.ts`,
`_shared/scripts/gate-repairs.ts`,
`write-satellite-content/test/verify-network.test.ts`. Consumed
output: U1 `ChromeJson`, `parseChromeJson(value, siteId,
rootRoutes?)`, `sectionRoots(pages, siteType)`. Sitemap entries for
roots come from each site's `03-ia/sitemap.json` (already readable;
site_type on the sitemap). Section-root display titles come from the
same sitemap. Editorial identity comes from the existing `SiteCtx`
(`persona.editorial_identity`).

Gate placement: inside the affected-site loop, after page checks;
peers are never read. `ITEM_KIND` gains
`chrome_copy_invalid: 'chrome'`; `KIND_ORDER` gains `'chrome'` so the
chrome bucket resolves kind `chrome` (page buckets never carry chrome
items, so ordering is safe). Missing file uses the existing
`haltErr('CHROME_MISSING: ' + file)` path.

## 5. Do-not, reasons and exceptions

- Do not change the shared lib interface; consume U1 as landed.
  Exception: return a mismatch with evidence; only a revised brief
  from B authorizes change.
- Do not halt on invalid content; only a missing file halts.
  Exception: none.
- Do not touch renderer, audit, review records, or batch docs.
  Exception: none.
- Reasons restated: unit ownership, brief criterion 4 wording,
  minimal diff.

## 6. Ordered steps

1. `verify-network.ts` chrome gate + bucket + repair-brief branch
   (criteria 1-4).
2. `gate-repairs.ts` one-line kinds addition (criterion 5).
3. Tests red then green (criterion 6).
4. §7 gate. About 3 files, under 16 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted green output. Commit only the
three owned files with message `chrome-copy u3: verify chrome gate
and emit routing`, return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
