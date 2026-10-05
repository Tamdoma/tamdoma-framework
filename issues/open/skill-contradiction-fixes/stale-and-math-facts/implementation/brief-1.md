# Brief 1: row S1 — remove rel=next/prev as a Google pagination signal

## 1. Goal

Remove every presentation of `rel="next"`/`rel="prev"` as a Google pagination signal from the two owned files (plan D1). The fact is stale: Google no longer uses these tags.

Confirmed evidence (second agent, primary source): URL `https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading`, page line verbatim `Last updated 2025-12-10 UTC.` Quote:

> In the past, Google used `<link rel="next" href="...">` and `<link rel="prev" href="...">` to identify next page and previous page relationships. Google no longer uses these tags, although these links may still be used by other search engines.

## 2. Acceptance criteria

1. `grep -nE 'rel="?(next|prev)"?|next/prev|rel=next|rel=prev' .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md .claude/workspaces/website/blueprints/ecommerce-website.md` prints nothing after the fix.
2. Both files still present the surviving valid pagination methods (view-all canonical, JavaScript load-more / infinite scroll).
3. No other line in either file changes.
4. One commit containing all edits in both files; commit message cites the Google quote and its 2025-12-10 page date.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md` lines 183-200 (the section being fixed; read the whole "Category Page Pagination" section for context)
- `.claude/workspaces/website/blueprints/ecommerce-website.md` lines 685-695 and 1028-1038
- `.claude/skills/implement-issue/ponytail.md` (in the implementing skill folder; skip if unreachable, its rule: smallest working diff)

## 4. Change list and needed interfaces

Owned paths for this unit (do not touch anything else):

- `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md`
  - Line 190: table row `| rel=next/prev | \`<link rel="next">\` and \`<link rel="prev">\` in \`<head>\` | Both present on intermediate pages |` — delete the row (the surviving rows are View-all canonical and Infinite scroll).
  - Line 196: `curl -s [category_url]?page=2 | grep -E 'rel="(next|prev|canonical)"'` → `grep -E 'rel="canonical"'` (or the smallest equivalent that keeps checking canonical).
  - Line 199: flag text `Paginated pages with no pagination signals (next/prev, canonical, or noindex).` → remove the `next/prev, ` fragment so it reads `(canonical or noindex)`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
  - Line 691: `- Category page pagination strategy (rel=next/prev or load-more)` → `(view-all canonical or load-more)`.
  - Line 1033: `- Category page pagination (rel=next/prev or JavaScript load-more)` → `(view-all canonical or JavaScript load-more)`.

These are prose markdown files; no code interfaces. Commit your chunk on the detached worktree HEAD.

## 5. Do-not, reasons and exceptions

- Do NOT touch `subroutines/validation/spider-findings-ingest.md:114` (`rel=next`/`rel=prev` there describe Screaming Frog `pagination_all` export columns a crawler reads, not a Google signal; out of this leaf's scope).
- Do NOT touch `ecommerce-website.md` lines 939, 996, 1544 (generic pagination handling prose, no Google-signal claim).
- Do NOT touch any `description:` value (byte-stable by locked design).
- Do NOT add commentary, notes, or reformat surrounding tables; minimal diff only.
- If a line's real content differs from what this brief quotes, or removing it would break a table's structure, return a mismatch with evidence instead of improvising; exception: a revised brief from A.

Restated: the look-alike lines stay byte-identical because they assert something else; only the five locations above carry the stale fact.

## 6. Ordered steps

1. Read the two file regions listed in section 3.
2. Apply the five edits (criterion 1, 2, 3).
3. Run the grep in criterion 1 and paste its (empty) output.
4. Run the command in section 7 and paste its tail.
5. Commit both files in one commit; message: `fix(seo): drop retired rel=next/prev pagination signal (Google Search Central 2025-12-10)` or similar naming the source.

Advisory size: 2 files, under ~15 turns.

## 7. Commands

`bun install` first if `node_modules` is absent, then:

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` exported in the environment.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the section-7 command passes. Report below:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
