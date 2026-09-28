# Brief U4: brief subject plus writer instructions

## 1. Goal

Project the record subject into page briefs and teach writers to frame by it: plan D11 (checklist 13, 14, 16).

## 2. Numbered acceptance criteria

1. `prepare-briefs.ts` copies `subject` from the sitemap page into the brief when present and omits the key when absent; schema accepts both.
2. A new case in `prepare-briefs.test.ts` proves subject projection plus absence stays absent.
3. The four writer instruction files list `subject` as a spliced input and state the page is about that subject; comparison adds the subject-frames-angle line while keeping the full-ranking table requirements word for word.
4. Existing `prepare-briefs` suite stays green; `contracts:verify` passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (briefJson plus SitemapPage)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md`
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- Copy pattern: the existing `title`/`url_path` projection lines in `briefJson`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `write-satellite-content/scripts/prepare-briefs.ts`, `write-satellite-content/data/page-brief.schema.json`, `write-satellite-content/subroutines/targeted/page-kind-{article,topic_hub,topn_list,comparison}.md`, `write-satellite-content/test/prepare-briefs.test.ts` (one new case). Prerequisites: none (the local `SitemapPage` interface gains optional `subject` from the plan text, independent of the sitemap unit). No shared test resource.

Binding behavior:

- Local interface: `subject?: string` on the sitemap page shape.
- `briefJson`: `...(subject === undefined ? {} : { subject })` beside title (mirror the file's existing conditional-spread style).
- Schema: optional `subject` string `minLength:1` next to `title`.
- Each of the four instruction files: add `` `subject` `` to the Inputs to splice list plus one line `The page is about `subject`; frame the content around it.` Comparison additionally: `The `subject` frames the comparison angle; still table every ranked provider.` Keep table/verdict/methodology requirements untouched.

## 5. Do-not, reasons and exceptions

- Do not touch the sitemap, pool build, planner, or any other doc: other units own them.
- Do not make `subject` required in code or schema: non-record pages have none.
- Do not touch frontmatter or manifest blocks in the instruction files: contract checks parse them.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay out because waves share the lane; `subject` stays optional because record-less pages exist; frontmatter stays intact because the gate parses it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Add the failing subject-projection case to `prepare-briefs.test.ts` first (criteria 1-2).
2. Implement the interface plus projection plus schema change to green it (criteria 1-2, 4).
3. Edit the four instruction files (criterion 3).
4. Run section 7 commands; repair only this unit's files. About 7 files, under 24 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
