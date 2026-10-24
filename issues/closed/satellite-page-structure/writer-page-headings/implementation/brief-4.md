# Implementation brief 4 — fixture bodies to reader headings (plan D5, criterion 3)

## 1. Goal

The six recorded fixture `body.md` files and `review-plants.ts` `bodyFor` match the new templates: all section-id headings become reader `##` headings with heading-free paragraphs kept where the design marks prose-only, the five former-H1 bodies lose their `# ` title line, `home.body.md` opens prose-under-hero and closes with an unheaded line, and `topn_list`'s methodology paragraph is inlined into `body.md` (review-plants stops appending it). The committed tests (commit 578bda1) must turn green.

## 2. Acceptance criteria

- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'fixture bodies assemble'` passes: all 15 canonical kinds assemble to `ASSEMBLY_OK` under `isReviewPageKind` `provider_context` briefs.
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t 'recorded body fixtures'` passes: every recorded `body.md` validates under the new checks (no id-named heading, no h1).
- `review-plants.ts` `bodyFor` emits reader headings and, for topn_list, no longer appends the methodology sentence (it now lives in `topn_list.body.md`).

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` — per-kind `body_fixture` names the recorded file.
- `.claude/hooks/tests/fixtures/client-voice-spine/recorded/write-satellite-content-*/body.md` — six files: `article`, `home`, `provider_review`, `service`, `service_city`, `topn_list`.
- `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` — `bodyFor` and `topnMethodology`.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — the committed `fixture bodies` describe for the brief shape (client link only on hosting kinds, `provider_context` with `ranking.label: 'Google reviews'` on review kinds).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — `validateGeneratedBodyForKind` for the heading rules.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/fixtures/client-voice-spine/recorded/write-satellite-content-*/body.md` (6 files), `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts`. Nothing else.

Body rewrites:
- `article.body.md`, `blog_post.body.md` (blog_post's fixture is `article.body.md` — check the anatomies map), `provider_review.body.md`, `service.body.md`, `service_city.body.md`: delete the `# ` title line; `## <id>` headings become reader headings (e.g. `## Who this is for`, `## What happens on a call`); where the design says prose-only, keep the paragraph with no heading.
- `home.body.md`: the `## hero` block becomes heading-free prose (the hero h1 and subhead come from the title, so the opening paragraph starts unheaded); `## offer`, `## about`, `## cta` become reader headings; `## footer` becomes a short closing line with no heading.
- `topn_list.body.md`: `## ranked-list` becomes a reader heading; append the methodology sentence from `topnMethodology` into the body's methodology area so the recorded file itself satisfies the review-kind methodology note.
- `review-plants.ts` `bodyFor`: headings become reader headings matching the new body shapes for every generated kind; `bodyFor('topn_list')` drops the `\n\n` + `topnMethodology` append — the methodology line now lives in the emitted body itself. Keep `topnMethodology` exported or remove it if unreferenced (check its other uses before deleting).
- Write/edit no test — tests are locked; a red planned test after correct fixtures is a mismatch returned to A.

## 5. Do-not, reasons and exceptions

- Do not touch `source/` or stage recordings — wave 3's capture unit owns them.
- Do not touch the page-kind templates, `assemble-page.ts`, or test files.
- Do not change `client_link` host behavior, sentinel/claim-binding lines, or proper-noun content beyond what the new heading contract requires — fixtures must still assemble.
- Do not add a heading to home's opening or closing parts — prose-only is locked by the design.
- Reasons and exceptions restated: a conflicting requirement or red planned test returns a mismatch with evidence to A; the exception is a revised brief from A.

## 6. Ordered steps

1. Read all six `body.md` files and `bodyFor`; rewrite the five former-H1 bodies (criterion: no h1, reader headings).
2. Rewrite `home.body.md` (prose opening, reader headings, unheaded closing line).
3. Rewrite `topn_list.body.md` and update `bodyFor` (criterion: methodology inlined).
4. `bun install --frozen-lockfile --backend=copyfile` if needed; run section-7 commands; iterate until green.
5. Commit on the detached HEAD: `test: fixture bodies use reader headings, lose h1 asks` — this commit changes test fixture files; end the message with `Test-Change:` trailers for `assemble-page.test.ts`-adjacent fixture paths only if `src/test-files.ts` matches them (fixtures under `.claude/hooks/tests/fixtures/` and `review-plants.ts` count — include trailers naming each changed fixture/plant file and the reason "writer-page-headings criterion 3: recorded bodies lose section ids per design").
6. Return the commit id.

Advisory size: 7 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'fixture bodies assemble'` — targeted proof.
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t 'recorded body fixtures'` — targeted proof.

## 8. Done-when, evidence and report

Commit id returned, section-7 commands green with pasted tail output, report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
