# Design: chrome-copy

## Binding decisions, verbatim

### Header and nav (framework chart renderer-nav-chrome, operator 2026-09-28, "1a")
- QX-O1: three CSS header behaviours, whole header pinned, top bar pinned, static. Static on about one site in five, allocated per network with peers reserved first. No shrink-on-scroll.
- Settled in the round (both): nav holds section roots by kind, short labels authored per site, three mobile menu presentations (drawer, overlay, sheet) that open with JS off, per-site chrome copy with a repeat check, 404 noindex with no canonical, open-menu and scrolled review captures, a new frozen renderer version.

### Excluded decisions
- Header behaviour, menus and review captures belong to `site-nav`. Photos belong to `operator-photos`.

## Merge notes
- (both) One per-site chrome file from the content phase, not labels on the sitemap (B and C rebuttals D3).
- (C) Exact repeats fail mechanically on authored strings. (B) Near-repeats stay agent judgment in P2. Held (B) D4: B wanted exact repeats as review evidence only. Not taken because authored per-site strings that match exactly are a defect, and functional labels are excluded from the file.
- (B) Section roots by kind, not parent `/` alone, which would pull in partner blog posts, About and Contact.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 8 runs the real verify, renderer and audit. The writing lane is canned because it is an agent.
- Negative and edge cases: criteria 4, 6 and 8.
- End to end: criterion 8's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `write-satellite-content`: chrome writing task and instructions, `chrome.json` schema, verify checks and repair routing.
- `dev-render-satellite`: chrome text source, 404 and noindex head, section-root function, new frozen version.
- `test-audit-satellite-network/scripts/audit-core.ts`: chrome repeat pair check.
- `_shared/libraries/build-record.ts` and its schema: `chrome.json` freshness (B).
- `write-satellite-batch/SKILL.md`: a chrome repair subroutine in `batch.repairs`, handled apart from page-body writing, writing only the named site's `04-content/chrome.json` (B).
- `_shared/libraries/satellite-review-records.ts`, `test-audit-satellite-network/scripts/verify-rendered-review.ts` and `rendered-satellite-review.md`: the chrome finding type and repair destination (B).

Dependencies: blocked by `publisher-identity-contact/editorial-identity`, which supplies the identity the copy is written from.

Scope: newly planned networks. Existing networks keep recorded renderer versions until upgraded.
