# Brief R1: repair review findings (fixture chrome)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u10

No plan change: the plan always required fixtures to satisfy the new
gate; these four edits + one comment repair review findings only.

## 1. Goal

Fix review-B F1-F3 (three suites red on the new required
`chrome.json`; all green at base) and review-A F1 (canned fixture
chrome deterministically trips `CHROME_COPY_REPEAT`), plus B-N1
comment wording. Nits A-F2/F3/F4 are accepted as-is and out of scope.

## 2. Numbered acceptance criteria

1. `readable-outbound-links-e2e.test.ts` is 10/10: its fixture sites
   carry valid `04-content/chrome.json` matching `sectionRoots` of
   the test's sitemaps (or shape-valid where the test writes no
   sitemap, since `chromeRoots` null skips root checks).
2. `content-batch-negative.test.ts` is 5/5 with the same canning; the
   unmapped-finding case reaches `UNMAPPABLE_FINDING` again.
3. `editorial-identity-e2e` is 2/2 with chrome canned in
   `editorial-identity-e2e.fixtures.ts` (affected sites suffice).
4. `fixture-ctx.ts canChrome` emits per-site-unique strings
   (`menu_label`, `not_found` triple, `footer_line`, every nav
   label): labels stay 1-3 words and <=22 chars (parse enforces it).
   Proof: pasted output of pairwise `compareChromeStrings` over the
   four canned fixture chromes with zero hits.
5. `chrome-copy-e2e.test.ts` still passes (no regression).
6. B-N1: `build-record.ts` comment reads "records predate the key".

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/chrome-copy.ts`
  (`parseChromeJson`, `sectionRoots`, `compareChromeStrings` lives in
  the audit skill: `test-audit-satellite-network/scripts/chrome-repeat.ts`)
- The three failing suites' site-setup code (find where each writes
  `04-content/` and `03-ia/sitemap.json`, if at all)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`
  (`canChrome`, `labelOf`)
- Review files (context only):
  `issues/open/renderer-nav-chrome/chrome-copy/review-A.md` F1,
  `review-B.md` F1-F3 — in the REGISTERED checkout
  `/home/ivan/Work/infra/tamdoma/framework/issues/`, not this
  worktree (this worktree may predate them; facts are copied here)

## 4. Change list and needed interfaces

Must land first: none (lane head has everything). Owned paths: the
three suite files above, `fixture-ctx.ts` (`canChrome`/`labelOf`
only), `build-record.ts` (one comment line). Canned chrome shape:
`{_schema_version:"1.0.0", site_id, nav_labels:{route:label},
menu_label, not_found:{heading,body,return_link}, footer_line}`.
For A-F1 embed the site id in every string (sibling precedent:
`run-fixtures.ts chromeJsonFixture` uses `Menu ${siteId}` and
per-site strings everywhere).

## 5. Do-not, reasons and exceptions

- Do not change leaf source beyond the listed paths and the one
  comment; no criterion or validator changes. Exception: none.
- Do not touch `run-render-sites`, expectations, or recorded
  fixture-network content (pre-existing L1 redness, out of scope).
  Exception: none.
- Do not weaken any assert to pass. Exception: return a mismatch
  with evidence; only a revised brief from B authorizes change.
- Reasons restated: repair scope is fixtures-only, upstream L1 stays
  out, honest signal.

## 6. Ordered steps

1. Read each suite's site setup; can chrome.json per site
   (criteria 1-3); run each suite green.
2. Unique-ify `canChrome` + pairwise no-hit proof (criterion 4).
3. N1 comment (criterion 6).
4. E2E regression run (criterion 5), then §7 gate. About 5 files,
   under 20 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
`bun test ./.claude/skills/write-satellite-content/test/content-batch-negative.test.ts`
`bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`
`bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts`.
Changed-test gate, run last:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted green output. Commit only
owned files with message `chrome-copy r1: fixture chrome for review
findings`, return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
