# Implementation brief 2 — template rewrites + repair docs (plan D3, D6, criterion 2)

## 1. Goal

The 15 writer-facing `page-kind-*.md` templates lose their section ids: every part is described by purpose and marked heading-plus-prose or prose-only, one line per template says every `##` heading is written for the reader, and the body-link host is named by purpose. `article`, `blog_post`, `provider_review`, `service`, `service_city` stop asking for a body H1. `home`'s opening part is prose under the hero h1 and its `footer` part becomes a short closing line with no heading. The committed contract tests (commit 578bda1) must turn green.

## 2. Acceptance criteria

- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t 'canonical page-kind subroutines'` passes: no backtick-quoted anatomy section id in any template, no `\bH1\b` ask, each template contains `written for the reader`, hosted kinds keep `[[BODY_LINK_HOST]]`.
- `write-satellite-batch/SKILL.md` assembly-loop paragraph and `repair-paragraphs.md` each carry the resolution line: a `body_h1` finding is resolved by deleting the heading line because the hero prints the planned title.
- Every template keeps its non-section content: citation rules, dilutor link rule, disclaimer rule, `proper_noun_allowlist`/`supplied_facts`/`provider_context`/`subject`/`entity_intake`/`children[]`/`ranking`/`planned_topn_slug`/`dilutor_link_count` Inputs entries (these are brief fields, not section ids — keep them).

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` — all 15 files; three (`geo_cluster`, `question_detail`, `topic_cluster`) are bare section-id lists that must gain the purpose/marked-parts form.
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` — the section ids your rewrite must not name (backticked), plus each kind's `body_link_host` purpose source.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — the new asserts (~line 132).
- `.claude/skills/write-satellite-batch/SKILL.md` — assembly-loop paragraph ~line 93.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — Item resolutions list.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` (15 files), `.claude/skills/write-satellite-batch/SKILL.md`, `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`. Nothing else.

Template shape (apply to all 15; keep each file's existing heading/`## LLM Template`/`## Validation` skeleton and Inputs list):

- `required_parts`/`optional_parts` (or keep `required_sections`-style key names but with purpose names instead of ids — either form is fine as long as no anatomy section id appears backticked): describe each part by purpose, e.g. home: `the opening`, `what the site offers`, `who writes it`, `the closing line`.
- Numbered outline: same purpose names, each marked `(heading plus prose)` or `(prose only)`. home's part 1 is prose-only under the hero h1 (do not call it hero); home's last part is `the closing line (prose only — no heading)`. The five H1 kinds' former `title`/`provider-name`/`service-name` part becomes a prose-only opening; its heading is gone because the hero prints the planned title — say that once where those kinds need it.
- One line per template: `Every \`##\` heading you write is for the reader — write headings a reader would choose, never placeholder or field names.` (wording may vary; the phrase `written for the reader` must appear).
- `body_link_host`: name the host part by purpose (`the part comparing alternatives`, `the closing recommendation`), keep `null` where the kind hosts nothing, and keep every `[[BODY_LINK_HOST]]` emission instruction.
- `topn_list`: keep the ranked-list part and its numbered-list rule; describe it as `the ranked list` without the `ranked-list` id. Do not add the "ends in the words ranked list" sentence — sibling leaf `ranked-list-rule` owns that line in this shared file.
- `contact`/`thank_you`: they are mostly prose-only parts; keep the `entity_intake` and no-reply rules and `body_link_host: null`.
- Validation: drop "Required sections exist"; replace with purpose-named equivalents, e.g. `The opening, offer, about, closing parts exist in order` or `every part the page needs is present`; keep sentinel count, dilutor count, disclaimer rule lines.

Doc lines:
- `write-satellite-batch/SKILL.md` the `ASSEMBLY_FINDING` line (~93): append a sentence that a `body_h1` finding means delete the heading line — the hero prints the planned title — then rerun assembly.
- `repair-paragraphs.md` Item resolutions: add `body_h1: body line <n> <text>` — delete the named heading line because the hero prints the planned title; the page's h1 is renderer-owned.

## 5. Do-not, reasons and exceptions

- Do not touch `assemble-page.ts`, fixtures, tests, the recorder, `review-plants.ts`, or `verify-network.ts` — other units own them.
- Do not add a section-id blacklist or anatomy-id list anywhere — design rejects it.
- Do not change `batch.units` mappings or any `## Subroutine: targeted/page-kind-<name>` naming — those are the injection contract criterion 4 checks.
- Do not weaken citation/rank-item/claim-binding rules while reformatting — they are locked template content.
- Do not write or edit tests — planned tests are locked; a red planned test after correct templates is a mismatch returned to A.
- Reasons and exceptions restated: a conflicting requirement returns a mismatch with evidence to A, who revises the brief rather than widening scope.

## 6. Ordered steps

1. Rewrite the three bare-list templates (`geo_cluster`, `question_detail`, `topic_cluster`) into the full purpose/marked-parts form first — they carry the least structure to preserve.
2. Rewrite the five former-H1 templates (`article`, `blog_post`, `provider_review`, `service`, `service_city`): drop the title part's heading ask, opening becomes prose-only.
3. Rewrite `home`, `about`, `contact`, `thank_you`, `topic_hub`, `comparison`, `topn_list`.
4. Add the two doc lines (batch SKILL, repair-paragraphs).
5. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent, then run the section-7 command; iterate until green.
6. Commit on the detached HEAD: `docs: writer templates lose section ids, name parts by purpose` and return the commit id.

Advisory size: 17 files, under 70 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t 'canonical page-kind subroutines'` — the unit's targeted proof.
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t 'per-kind structural'` — generator bodies still validate under the new heading checks.

## 8. Done-when, evidence and report

Commit id returned, section-7 commands green with pasted tail output, report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
