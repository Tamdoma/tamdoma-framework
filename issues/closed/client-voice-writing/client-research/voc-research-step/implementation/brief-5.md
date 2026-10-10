# Brief 5 (U5): website prep puts research in source_paths or stops

## 1. Goal

Website content prep (`write-content` prep route, `subroutines/prep/extract-unit-specs.md` plus `prep/init-manifest.md`) checks `voc/research.md`. When it is usable, every unit spec names it and every manifest unit's `source_paths` lists it after the voice sources, so batch writers read it whole. When it is missing or empty, prep stops with `NO_CUSTOMER_WORDS` and writes nothing, unless the operator approved writing without customer words. Plan decisions D5, IN4, brief done-criteria 3 and 4. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/client-research/voc-research-step/plan.md`.

## 2. Acceptance criteria

1. `extract-unit-specs.md` gains `### Step 0b: Resolve Customer Words (BLOCKING)` right after Step 0, before any spec, link map or batch candidate is written:
   1. Run `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <business_data_path>/voc/research.md`.
   2. stdout `usable`: every spec gets `inputs.voc.research_path: "<business_data_path>/voc/research.md"` (same path form as `voice.sources` entries) and `inputs.voc.no_customer_words_approval: null`.
   3. stdout `empty`, or exit 1 with the missing-file error: if the handoff has no `inputs.no_customer_words_approval`, `HALT: NO_CUSTOMER_WORDS` and write nothing. If it has one, continue with `inputs.voc.research_path: null` and `inputs.voc.no_customer_words_approval: "<the approval>"` and record the approval string in the execution log. An empty file is never treated as customer words.
   4. Any other exit 1 (invalid file): halt with the script's error text. Write nothing.
2. The Step 3 spec templates (the three `voice:` blocks near :328, :413, :513) gain the matching `voc:` block.
3. Step 2.6b's unflagged list gains `voc.research_path` and `voc.no_customer_words_approval`.
4. `init-manifest.md`: each unit's `source_paths` = spec `inputs.voice.sources` in order, then `inputs.voc.research_path` when non-null. The explanatory paragraph says so, and that `source_paths` holds only the voice sources when the operator approved no customer words. The template lines `source_paths: ["[spec inputs.voice.sources, in order]"]` show the research entry.
5. `write-content/SKILL.md` frontmatter optional inputs gain `no_customer_words_approval` (type string, "Who approved drafting without customer words, when and why, as the operator recorded it"), next to `neutral_draft_approval`. Any input table in SKILL.md matches.
6. Check whether anything else in write-content restates the `source_paths` rule (`kit/contracts.md`, `libraries/writer-brief.md`, `subroutines/units/*.md` mention `source_paths`). Update a line only where it says `source_paths` holds only voice files. Leave lines that just say "read every source_paths entry whole".
7. `.claude/hooks/tests/website-writer-context.test.ts` gains assertions (extend the file): extract-unit-specs has Step 0b naming the check script and `NO_CUSTOMER_WORDS`, the 2.6b list has both voc fields, init-manifest's rule appends `voc.research_path`, SKILL.md has the optional input. One deliberate break turns a new assertion red.
8. `bun test --isolate .claude/hooks/tests/website-writer-context.test.ts` green. Changed-test command green.

Note: the spine (`client-voice-spine.test.ts` stage 3) and `website-writer-voice.test.ts` replay recordings from before this change. Unit U6 re-records them later. If one of them now fails only because prep text changed, report the failure verbatim; do not edit those tests or recordings.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 0 :97-115, Step 2 :128, 2.6b :213, voice blocks :328/:413/:513)
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` (:78-120)
- `.claude/skills/write-content/SKILL.md` (inputs, `neutral_draft_approval` :51)
- `.claude/skills/write-research-voc/scripts/check-voc-research.ts` (landed in wave 1; stdout `usable`|`empty` exit 0, else exit 1 with a named error; read it to see the missing-file error text)
- `.claude/hooks/tests/website-writer-context.test.ts`

## 4. Change list and interfaces

Owned paths: `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/subroutines/prep/init-manifest.md`, any `write-content` line found in criterion 6, `.claude/hooks/tests/website-writer-context.test.ts`.

Interfaces: spec `inputs.voc: {research_path: string|null, no_customer_words_approval: string|null}`, handoff `inputs.no_customer_words_approval` (string), halt `NO_CUSTOMER_WORDS`, manifest `source_paths = [...voice.sources, voc.research_path?]`. The write-batch read lane already reads `source_paths` and the pretool business read guard allows exactly those paths, so no hook change is needed. If you find otherwise, return a mismatch.

Prereqs: U1 landed (check script). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit the landing writer, blueprints, `skill-dependencies.yaml`, hooks, spine or capture scripts, recordings, `website-writer-voice.test.ts`. Other units own them. Exception: none.
- Do not change the voice rules of Step 0 (`MISSING_VOICE_SOURCE`, `neutral_draft_approval`). A merged leaf owns them. Exception: none.
- Do not add area facts or `inputs.area_facts[]`. Leaf local-area-facts owns them. Exception: none.
- Do not let prep summarise research into fields. Writers read the file whole (same rule as voice). Exception: none.
- Mismatch: return evidence instead of widening scope. Exception: a revised brief from A.

Reasons restated: parallel ownership, merged voice rules, another leaf's area facts, whole-file reading.

## 6. Steps

1. Extend website-writer-context.test.ts (criterion 7). Red.
2. extract-unit-specs Step 0b, templates, 2.6b (criteria 1-3).
3. init-manifest (criterion 4), SKILL.md (criterion 5), sweep (criterion 6).
4. Tests green, deliberate break, changed-test command (criterion 8).

Advisory size: about 4-6 files, under 30 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile`.

Changed-test command:
`AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c 'bun install --frozen-lockfile && bun run hooks:parity && bun run contracts:verify'`

Plus `bun test --isolate .claude/hooks/tests/website-writer-context.test.ts`.

## 8. Done-when, evidence, report

One commit, repo style (e.g. `feat(website): ...`), no co-author line. Final trailer line:
`Test-Change: .claude/hooks/tests/website-writer-context.test.ts added customer-words stop and research source_paths cases; no existing expectation changed`

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
