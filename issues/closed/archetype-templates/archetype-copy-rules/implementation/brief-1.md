# Sub-brief 1 — U1: cross-site heading floor in verify-network.ts

## 1. Goal

Implement plan decisions D1–D3 of `plan.md` (leaf `archetype-copy-rules`): a deterministic cross-site heading floor in `.claude/skills/write-satellite-content/scripts/verify-network.ts` emitting `cross_site_heading_repeat` items routed to `paragraphs`, with each page's normalized section-root display-title set kept on `CollectedPage` and out of the serialized copy evidence.

## 2. Acceptance criteria

1. A body heading (H2–H6, as `collectPageCopy` already collects into `page.headings`) whose text normalized by `normalizeSentence` is non-empty and carried by pages on two or more distinct sites produces one `cross_site_heading_repeat` item per carrying affected page, detail `JSON.stringify(<first-seen raw heading text>) + ' also on ' + others.join(', ')`, peers contributing occurrences and never receiving items. One item per page even when that page prints the heading twice.
2. A heading whose normalized text is in its own site's `section_root_titles` set is dropped before grouping and is never a carrier (an exempt heading on site A does not make site B's plain copy a repeat).
3. `CollectedPage` carries `section_root_titles: Set<string>` (normalized via `normalizeSentence`), populated at both call sites from titles already computed there; the serialized `copy-evidence.json` sites array gains no field, so `evidence_sha256` covers an unchanged shape.
4. `ITEM_KIND` maps `cross_site_heading_repeat` to `'paragraphs'` so repair entries route exactly like `cross_site_sentence_repeat`.
5. The already-committed tests pass: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'criteria 1/2|criterion 2: a heading|criterion 3: a heading'` goes green end to end (currently all three red).

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/archetype-copy-rules/.claude/skills/write-satellite-content/scripts/verify-network.ts` — ITEM_KIND (~line 127), `normalizeSentence` (~1185), `CollectedPage`/`collectPageCopy`/`collectAffectedCopy`/`collectPeerCopy` (~1198–1352), `collectCopyEvidence` serialization (~1354–1387), `repeatFindings` (~1389), `main` call site (~1747)
- `/home/ivan/.akrogon/worktrees/framework/archetype-copy-rules/.claude/skills/write-satellite-content/test/verify-network.test.ts` — `cross-site heading floor` describe (~2360) with fixtures and expectations; `headingSite` helper
- `/home/ivan/.akrogon/worktrees/framework/archetype-copy-rules/.claude/skills/_shared/libraries/chrome-copy.ts` — `sectionRoots`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/archetype-templates/archetype-copy-rules/plan.md`

## 4. Change list and needed interfaces

Owns: `scripts/verify-network.ts` only. No prerequisite units (shares wave 1 with U2/U3; disjoint paths; temp-dir-only fixtures).

- `CollectedPage`: add `section_root_titles: Set<string>`; fix the `body === null` early-return literal too.
- `collectPageCopy(entry, body, evidence, suppliedFacts, titles, clientTerms)` → keep `titles` OR split: signature change to take `sectionRootTitles: string[]` and `pageTitle: string | undefined` separately; `marks` = `[...sectionRootTitles, ...(pageTitle === undefined ? [] : [pageTitle])]` plus the existing supplied-facts/evidence marks, preserving today's set exactly. `section_root_titles` = `new Set(sectionRootTitles.map(normalizeSentence).filter(n => n !== ''))`.
- `collectAffectedCopy`: pass `site.chromeRoots.map(r => r.display_title)` and `title` separately.
- `collectPeerCopy`: pass `rootTitles` and `title` separately.
- New `headingRepeatFindings(buckets, sites, collected)` beside `repeatFindings`: build `occurrences: Map<norm, { text: string; bySite: Map<siteId, Set<slug>> }>` from `page.headings` skipping norms in `page.section_root_titles` and empty norms; for groups with `bySite.size >= 2`, add one item per carrying affected page (iterate `sites` like `repeatFindings`), detail `JSON.stringify(group.text) + ' also on ' + others.join(', ')`.
- `ITEM_KIND`: add `cross_site_heading_repeat: 'paragraphs'`.
- `main`: call `headingRepeatFindings(buckets, sites, collected)` right after `repeatFindings(buckets, sites, collected)` (~line 1747).
- Serialization in `collectCopyEvidence`: unchanged (do not add the new field).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: planned tests are A's; a planned test that stays red once your code is right is a mismatch, return evidence.
- Do NOT serialize `section_root_titles` into `copy-evidence.json` — D3 keeps `evidence_sha256` stable; exception: none.
- Do NOT touch `cross-site-copy-rule.md`, `verify.md` exempt bullets, `content-weaver-contract.ts`, `page-kind-parts.ts` — excluded by the design's Off-route list; exception: none.
- Do NOT add fields to `ITEM_KIND` beyond the one code; do NOT change `repeatFindings`, `rawPageSentences` or heading collection regex.
- Mismatch rule: any conflict with the above returns a mismatch with evidence, never a scope change; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `CollectedPage` + `collectPageCopy` signature and both call sites (criteria 3). Advisory: ~1 file, ~8 turns.
2. Add `ITEM_KIND` entry + `headingRepeatFindings` + call in `main` (criteria 1–2, 4).
3. Run the targeted command in section 7; all three tests green (criterion 5).

## 7. Commands

```
akrogon run-check --name 'u1-heading-floor' -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'criteria 1/2|criterion 2: a heading|criterion 3: a heading'
```

Dependencies already installed in this worktree; if `bun test` errors on a missing package first run `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

All three `cross-site heading floor` tests pass on one run-check invocation; commit only `scripts/verify-network.ts` with message `feat(archetype-copy-rules): deterministic cross-site heading floor`; return the commit ID, pasted `check <label>: <exit> <path>` line and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
