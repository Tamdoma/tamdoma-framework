# Brief 3 (U3): landing writer reads research, no inference

## 1. Goal

The landing writer `write-draft-landing-copy` reads customer words only from `/.spec/shared/business/voc/research.md` (via input `voc_research_path`) and testimonials only from `/.spec/shared/business/customers/testimonials.md`. It stops for the operator when research is missing or empty unless the operator approved writing without customer words. Every inference path is gone. Plan decisions D6 and IN4, brief done-criteria 3, 4, 5. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/client-research/voc-research-step/plan.md`.

## 2. Acceptance criteria

1. `SKILL.md` frontmatter: the optional `voc_data` input is removed. Required input `voc_research_path` (type path, "Sourced customer quotes file written by write-research-voc, /.spec/shared/business/voc/research.md") is added. Optional input `no_customer_words_approval` (type string, "Who approved drafting without customer words, when and why, as the operator recorded it", same shape as `neutral_draft_approval`) is added. The Input Manifest table matches.
2. `### Step 2: VOC Research Assembly` is rewritten:
   - Run `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <voc_research_path>`.
   - stdout `usable`: read the file whole and use its entries (keep each entry's `source_tag`; competitor and market quotes never stand for the client's own outcomes).
   - stdout `empty`, or exit 1 because the file is missing: `HALT: NO_CUSTOMER_WORDS` and write no prep or draft deliverable, unless the handoff carries `inputs.no_customer_words_approval`. With approval, draft without customer words and record the approval in the execution log. Any other exit-1 error (invalid file) is a halt naming the script error.
   - The step runs for routes prep, execution and default, not targeted (same as the voice check in Step 1).
   - The old "If `voc_data` NOT provided ... infer likely pain points" branch is deleted.
3. Step 1.5 proper-noun evidence names `testimonials` (from `customers/testimonials.md`) and `voc_research_path` instead of `voc_data`.
4. Subroutines:
   - `extraction/voc-phrases.md`: input becomes `voc_research_path` entries. Remove every inference line (:5 "or infer from context", :73 inferred-pain copy note, :78 "extracted or inferred", :82 "(or noted as inferred)", :86 "Validation flag set if inferred"). The `## Subroutines` row in SKILL.md matches ("Extract Voice of Customer phrases from the research file entries.").
   - `prep/voc-research-synthesis.md`: inputs are `voc_research` = `/.spec/shared/business/voc/research.md` and `testimonials` = `/.spec/shared/business/customers/testimonials.md`. Step 1 no longer continues on inferred patterns. It states the synthesis uses only quoted entries. Delete the `based on inferred VOC data` warning and the Output note about inferred synthesis. Validation "States whether VOC was present or absent" may stay.
   - `prep/trust-signal-planner.md:18` testimonials path becomes `/.spec/shared/business/customers/testimonials.md`.
   - Sweep the whole skill folder: `grep -rn "voc_data\|voc/testimonials\|infer" .claude/skills/write-draft-landing-copy` returns no inference path (an unrelated use of the word "infer", e.g. "Do not add names from inference", may stay).
5. `.claude/skills/_shared/business-data-discovery.md` structural discovery table gains `| VOC research | <business_data_path>/voc/research.md | Read |` and a sentence in or near the Precedence Rule: research is read whole after running the check script; an empty file is not customer words.
6. `.claude/hooks/tests/landing-writer-context.test.ts` gains assertions (extend the existing file):
   - SKILL.md required inputs include `voc_research_path`, optional include `no_customer_words_approval`, and no `voc_data` anywhere in the skill folder
   - no inference strings in the skill folder: `infer from context`, `voc_data NOT provided`, `based on inferred VOC data`, `inferred VOC`
   - no `voc/testimonials.md` in the skill folder
   - Step 2 names `NO_CUSTOMER_WORDS` and the check script path
   - business-data-discovery.md has the `voc/research.md` row
   Show one deliberate break turning a new assertion red.
7. `bun test --isolate .claude/hooks/tests/landing-writer-context.test.ts` green. `bun run contracts:verify` green, except a finding that exists only because the `voc_research_path` dependency entry is not yet in `skill-dependencies.yaml` (U4 adds it); report such a finding verbatim instead of editing that file.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/write-draft-landing-copy/SKILL.md` (inputs :20-50, Writer brief :84-95, Step 1 :148-160, Step 1.5 :168, Step 2 :174-184, Subroutines :250-260)
- `.claude/skills/write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md`, `subroutines/extraction/voc-phrases.md`, `subroutines/prep/trust-signal-planner.md`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/skills/write-research-voc/scripts/check-voc-research.ts` (landed in wave 1; contract: stdout `usable`|`empty` exit 0, else exit 1 with named error)
- `.claude/hooks/tests/landing-writer-context.test.ts` (pattern to extend)

## 4. Change list and interfaces

Owned paths: `.claude/skills/write-draft-landing-copy/**`, `.claude/skills/_shared/business-data-discovery.md`, `.claude/hooks/tests/landing-writer-context.test.ts`.

Interfaces: input `voc_research_path` (resolved in blueprint mode from the `voc_research_path` dependency key, canonical `/.spec/shared/business/voc/research.md`, producer `write-research-voc`, added by U4). Optional `no_customer_words_approval` (string). Halt code `NO_CUSTOMER_WORDS`.

Prereqs: U1 landed (check script). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit blueprints, `skill-dependencies.yaml`, write-content, spine/capture scripts or recordings, `landing-writer-voice.test.ts`. U4/U5/U6 own them and run in parallel or later. Exception: none.
- Do not change the voice-source rules (Step 1, `MISSING_VOICE_SOURCE`, `neutral_draft_approval`). They belong to a merged leaf. Exception: none.
- Do not change the writer's model/effort pin. Design keeps writers at sonnet-5-5/high. Exception: none.
- Do not add a fallback that drafts from inferred customer language. Design forecloses it (Q2-2a). Exception: none.
- Mismatch: if making `voc_research_path` required breaks a contract you cannot fix within your paths, return a mismatch with the failing output. Exception: a revised brief from A.

Reasons restated: parallel ownership, merged voice rules stay, writer pins stay, inference is foreclosed.

## 6. Steps

1. Extend landing-writer-context.test.ts (criterion 6). Red.
2. SKILL.md edits (criteria 1-4 SKILL parts).
3. Subroutine edits (criterion 4).
4. Discovery row (criterion 5).
5. Tests green, deliberate break, contracts:verify (criterion 7).

Advisory size: about 6 files, under 30 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile`.

Changed-test command:
`AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c 'bun install --frozen-lockfile && bun run hooks:parity && bun run contracts:verify'`

Plus `bun test --isolate .claude/hooks/tests/landing-writer-context.test.ts`.

## 8. Done-when, evidence, report

One commit, repo style (e.g. `feat(landing): ...`), no co-author line. It adds cases to the existing test file, so the final trailer block ends with:
`Test-Change: .claude/hooks/tests/landing-writer-context.test.ts added research input, no-inference and testimonials-path cases; no existing expectation changed`
(If an existing expectation had to change, cite brief done-criterion 5 instead and say which.)

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
