# Worker brief 1: page-kind templates

Worktree: `/home/ivan/.akrogon/worktrees/framework/writer-part-lists-u1` (detached at leaf HEAD, bun install already needed before any test run: `bun install --frozen-lockfile --backend=copyfile`)

## 1. Goal

Plan decisions D1 (and the duty list of plan criterion 1). All 15 `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` stop prescribing named parts: the `required_sections`, `optional_sections` and `body_link_host` input lines and every "Cover these parts" list go away, with each kind's real duties restated as duties without part names. `direction.section_intents` is the only outline.

## 2. Acceptance criteria

1. No template contains `required_sections`, `optional_sections`, `body_link_host` or the string "Cover these parts".
2. Every template still contains the tokens `dilutor_link_count`, `[[BODY_LINK_HOST]]` (emit rule or never-host rule), `direction.` (the `direction.section_intents` input line) and `disclaimer-instruction.md`, plus a `sentinel count is (0 or 1|exactly 0)` validation line and "written for the reader" (no `\bH1\b`).
3. No template matches any of: `use this part order`, `output structure:`, `exist(s)? in order`, `present in order`, `in sitemap order`, `sitemap presentation order`.
4. Per-kind duties kept, stated without part names:
   - topn_list: ranked list under a `##` heading that ends in the words "ranked list"; methodology note naming `ranking.label`, client evidence value and source; `claim_bindings` citation rule; rank-item link rule; `planned_topn_slug` stays an input. The `[[BODY_LINK_HOST]]` emit rule stays (first numbered entry of the planned top-N page).
   - comparison: comparison table and methodology note (`ranking.label`, evidence value, source); `claim_bindings` citation rule; emit rule stays.
   - provider_review: `claim_bindings`/`google_business_profile` citation rule; emit rule stays.
   - topic_hub, topic_cluster: each `children[]` entry linked exactly once as `[title](url)`; topic_hub keeps its emit rule; topic_cluster keeps the never-host rule. No mandated glossary.
   - contact: `contact_form_fact` rules (page renders a form whose messages are not delivered; never claim no form or that a message is sent/stored/received/answered; no form service/provider named; no data collection/storage/privacy description; business details/hours/map placeholder only when `entity_intake` holds real facts; no invented phone/street/email/map); never hosts a body link; sentinel exactly 0.
   - thank_you: `noindex`, no NAP/business identity, confirmation claims no delivery/receipt/reading; never hosts a body link; sentinel exactly 0.
   - geo_cluster, topic_cluster: never host a body link (`never host`/`hosts no body` wording); sentinel exactly 0.
   - home: never opens with the site describing itself; emit rule stays (no fixed host).
   - about: never opens with the site describing itself; `site_reason`/`editorial_identity` inputs stay; emit rule stays.
   - home, about: `site_reason` named.
   - Every host-capable kind keeps an `[[BODY_LINK_HOST]]` emit rule worded as "emit where the planned anchor fits the page and the writing brief's client-link rule allows" — no named host part. Design Q2·2a: no fixed host anywhere.
5. `direction.section_intents` line stays in every Inputs block; the sentence "`direction.section_intents` steers the section plan" may stay but must not mention "part labels" (e.g. drop "part labels name coverage duties, never headings" — part labels no longer exist).
6. Validation sections keep real checks only: drop lines that assert "every part present" part-list wording; replace with duty-shaped lines (e.g. "The page covers its kind's duties per the writing brief and `direction.section_intents`."). Keep sentinel, dilutor-range, disclaimer, no-self-open lines.

## 3. Read-first

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` (all 15, your owned files)
- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` (the committed post-state assertions your files must satisfy)
- `ponytail.md` in the implement-issue skill folder (reuse the existing structure; restate, don't redesign)
- Sibling leaf that already edited these files: none; the pattern to copy is the file's own voice — short duty lines, no new sections.

## 4. Change list and needed interfaces

- Owned: the 15 `page-kind-*.md` files. Nothing else.
- Each file: delete the three mandate input lines; replace the "Cover these parts" bullet list with duty prose/bullets that name no part label; keep Inputs (`dilutor_link_count`, `direction.section_intents`, kind-specific inputs like `provider_records[]`, `ranking`, `planned_topn_slug`, `proper_noun_allowlist[]`, `subject`, `editorial_identity`, `supplied_facts`, `contact_form_fact`); keep citation/rank-item rules verbatim where they carry no part names (topn_list's rank-item link rule names no part label — keep it; its emit sentence inside the list must be restated without "the ranked list" as a mandated part name — actually the ranked list is a real duty, keep the duty and the "ranked list" heading-ending rule as a duty, not a part name).
- No prerequisite units; disjoint paths with units 2 and 3; no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit anything outside the 15 files — other surfaces are sibling units' owned paths; touching them collides on cherry-pick.
- Do not keep any part name as a mandated section: a `## ` heading instruction tied to a part name is the mandate returning. Exception: the topn_list "heading that ends in the words 'ranked list'" rule is a locked duty (audit + assembly locate the list by it) and stays.
- Do not invent new duties, word counts or section orders; order prescription is separately banned.
- Do not write or edit tests; a planned test red because the product is not yet changed is expected, a test that looks wrong returns a mismatch instead.
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief from A.

Restating: these exclusions exist because siblings own other paths and the mandate must die completely, not be renamed; the only authorized deviation is a revised brief.

## 6. Ordered steps

1. Read all 15 files plus the test file. (Advisory: ~15 files, under 60 turns.)
2. Per file: remove the three input lines; rewrite the "Cover these parts" block as duties; keep Inputs and Validation shapes; sweep for `required_sections`, `optional_sections`, `body_link_host`, "Cover these parts" and the removed part names.
3. Run the targeted command below; expect green. If a token or duty assert fails, fix the template, not the test.
4. Commit one commit on the detached HEAD.

## 7. Commands

```bash
bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts
```

The file holds more than your criteria (lane/quickref/SKILL/prep asserts are unit 3's and stay red); judge only the `page-kind-*.md` test failures, all of which must be green. Run from the worktree root after `bun install`.

## 8. Done-when, evidence and report

All 15 `page-kind-*.md`-named tests in direction-instructions.test.ts pass; zero `required_sections|optional_sections|body_link_host|Cover these parts` matches in your files (prove with `grep` output); one commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
