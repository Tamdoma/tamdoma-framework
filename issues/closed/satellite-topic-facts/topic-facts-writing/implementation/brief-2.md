# U2 — Writer, repair and review docs (plan D6/D7, wave 1)

## 1. Goal

The fact rule lands exactly once in the writer's quickref; repair instructions name the binding codes the repair brief carries; the satellite review lane judges stated facts against the supplied excerpt records. All text changes only; no code.

## 2. Acceptance criteria

1. `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief` gains exactly one bullet: a brief's `topic_facts` records carry each fact's excerpt and publisher; the writer may state a fact only in prose naming its publisher, never as a link, and records each stated fact in the evidence draft's `topic_bindings` as `{fact_id, passage}` with `passage` equal to the printed text. The existing "Facts come only from the brief's `supplied_facts`..." bullet stays; extend it or add a sibling bullet so the file still contains exactly one `Facts come only from` sentence (the doc test counts it).
2. `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` and `repair-paragraphs.md` each gain `topic_binding_` resolutions in their `## Item resolutions` lists: `topic_binding_unknown_fact: <fact_id>` and `topic_binding_passage_absent: <fact_id>: <passage>` — fix the repair brief's `topic_bindings` so each entry names a `topic_facts` fact id and its verbatim passage, or remove the stated fact from the body; `topic_bindings_missing` — a stale non-array value, replace with the bindings for the facts the body actually states (the repair brief carries `topic_facts` and `topic_bindings`).
3. `.claude/skills/write-satellite-batch/SKILL.md` gains one line in the page-unit instruction (near the `claim_bindings` instruction, ~line 74) telling repair units whose brief carries `topic_facts`/`topic_bindings` to re-judge each stated fact's passage against its excerpt record and update `topic_bindings` to match the edited body. It must contain `topic_facts` and `topic_bindings` and must not restate the writing rule (no "facts come only from" phrasing).
4. `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`: the `Facts:` input bullet also names the brief's `topic_facts` excerpt records and the draft's `topic_bindings`; step 2 also re-judges each stated fact against its excerpt record — drop or narrow a statement the excerpt does not back and update `topic_bindings` with the edits.
5. `.claude/skills/write-satellite-content/SKILL.md` paragraph ~118 (the `proper_noun_allowlist` surface paragraph) gains a clause naming `topic_facts` publishers as allowlist members (e.g. "plus the publishers of the brief's `topic_facts`").
6. The `topic-fact-docs.test.ts` suite goes green: `topic_facts`/`topic_bindings` present where named, the fact rule appears exactly once in the quickref `## Writing brief` section and nowhere else in scanned prose.

## 3. Read-first

- `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief` (~line 32)
- `.claude/skills/write-satellite-content/subroutines/targeted/{repair-links,repair-paragraphs}.md` `## Item resolutions`
- `.claude/skills/write-satellite-batch/SKILL.md` line ~74 (page-unit bullet)
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` (whole file, short)
- `.claude/skills/write-satellite-content/SKILL.md` ~line 118
- `.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts` — the contract; edit nothing in it
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- Owned paths: the five `.md` files above only. Wave 1 peers own code/schemas and seed fixtures; U4 needs nothing from this unit.

## 5. Do-not

- Do not edit tests, scripts or schemas.
- Do not restate the writer rule outside the quickref section (the test scans every prose file a writer or repair worker reads and fails on a second "facts come only from").
- Do not invent codes beyond `topic_binding_unknown_fact`, `topic_binding_passage_absent`, `topic_bindings_missing` and the `topic_facts`/`topic_bindings` field names.
- Reasons/exceptions restated: deviation returns a mismatch to A with evidence.

## 6. Ordered steps

1. Edit the five files per the criteria.
2. Run the targeted test (section 7); iterate wording until the suite is green without duplicating the rule.

Advisory size: 5 files, ~20 turns.

## 7. Commands

```bash
bun test ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts
```

## 8. Done-when and report

Suite green; every prose file still honest (claims match the codes the assembly/verify actually emit). Keep output only through `akrogon run-check --name u2-docs --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-writing -- <cmd>` and cite its `check` line. Commit only the five `.md` files; no `Test-Change` trailer needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
