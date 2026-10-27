# Sub-brief 2: shared cross-site copy rule and instruction surfaces (plan D8)

## 1. Goal

Implement plan decision D8 for leaf network-copy-review: one shared rule
module is the single source of the cross-site copy rule and its exemption
definition; the writer guidance states the rule verbatim, the verify-phase
instructions state the rule and exemptions verbatim plus the judgment and
verdict procedure, and the paragraphs repair subroutine resolves the two
copy item codes and points to the rule.

## 2. Acceptance criteria

The committed agreement test passes unmodified (committed red on this
branch):

- `cross-site-copy-rule.test.ts` reads
  `subroutines/shared/cross-site-copy-rule.md`, collects the bullet lines
  (`- `) under a `## Rule` heading and under an `## Exempt` heading, then
  requires:
  - the file exists with both sections non-empty;
  - every `## Rule` bullet appears verbatim in `kit/quickref.md`;
  - every `## Rule` and `## Exempt` bullet appears verbatim in
    `subroutines/phases/verify.md`, which also names
    `cross-site-copy-rule.md`;
  - `subroutines/targeted/repair-paragraphs.md` contains
    `cross_site_sentence_repeat`, `cross_site_copy_review` and
    `cross-site-copy-rule.md`.

A test that stays red after your text is correct returns as a mismatch —
you write or edit no test.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`
  (exact assertions; rule-file structure must be `## Rule` bullets and
  `## Exempt...` bullets, both `- ` list items)
- `.claude/skills/write-satellite-content/subroutines/shared/disclaimer-instruction.md`
  and `subroutines/shared/chrome-copy-instruction.md` (shared-instruction
  pattern: "single source … never restate")
- `.claude/skills/write-satellite-content/kit/quickref.md` (`Writing
  brief` section — the writer guidance surface)
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`
  (currently a one-command script run)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- `.claude/skills/write-satellite-content/SKILL.md` (Subroutines table)
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Plan (contract):
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-copy-variety/network-copy-review/plan.md`
- Brief (done-criteria 2 and 7 are the semantic contract):
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-copy-variety/network-copy-review/brief.md`

## 4. Change list and needed interfaces

Paths this unit owns (no other unit may touch them):

- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` (new)
- `.claude/skills/write-satellite-content/kit/quickref.md`
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- `.claude/skills/write-satellite-content/SKILL.md`

Shapes the rule file must state (from brief + plan D3–D5 — U1 implements
them in parallel):

- Rule (bullets the writer must follow, stated so both surfaces quote
  verbatim): never repeat another network site's authored sentence
  verbatim; no repeated framing — the same claim structured the same way,
  the same headings, openings or client-mention phrasing as another site;
  write each page's headings, opening and client-mention passages in the
  site's own voice and facts. When the page quotes a verified source or
  must carry a required factual passage, record the sentence verbatim in
  the evidence draft's `quotations` (quotations) or bind it in
  `topic_bindings`/`claim_bindings` (factual passages).
- Exemptions (bullets under `## Exempt matches`): a sentence matching a
  `supplied_facts` value; a verbatim verified quotation recorded in the
  page evidence's `quotations`; a required factual passage bound in
  `topic_bindings[].passage` or `claim_bindings[].claim`; a marked
  `disclaimer_sentences` entry; a markdown heading or section-root
  display title (conventional interface labels). A sentence is never
  exempt only because it names a topic term or provider.
- `verify.md` gains the three-step phase: run the verify command once
  (collect writes `00-network/copy-evidence.json` and exits
  `VERIFY_COPY_VERDICT_MISSING` when no verdict is bound); read
  `00-network/copy-evidence.json` and the rule file, judge repeated
  framing and token synonyms against the rule (the mechanical floor's
  verbatim repeats are already findings — judge what the floor missed),
  and write `00-network/copy-verdict.json`
  `{_schema_version: "1.0.0", verdict: "pass"|"findings",
  bound_evidence_sha256: <the evidence file's evidence_sha256>,
  provenance: "verify-session", findings: [{finding, pages: [{site_id,
  slug, passage}]}]}`; rerun the same command — a `findings` verdict
  routes `paragraphs` repairs to each named affected page (peers named in
  a finding only inform the repair text, never get a repair), a missing,
  stale or invalid verdict exits 1 and never writes `repairs.json`, and a
  page already copy-repaired once halts `VERIFY_COPY_REPAIR_LIMIT` for
  the operator.
- `repair-paragraphs.md`: new item-resolution bullet for
  `cross_site_sentence_repeat` / `cross_site_copy_review` — rewrite the
  colliding passage(s) the item names so this page's copy no longer
  repeats the other sites' versions (which the item lists), following
  `subroutines/shared/cross-site-copy-rule.md`.
- `quickref.md` `Writing brief`: add one bullet that states the rule —
  quote the `## Rule` bullets verbatim (they are the single source).
- `SKILL.md` Subroutines table: add the `shared/cross-site-copy-rule`
  row (single source of the cross-site copy rule and exemptions; use
  when: writer guidance, the verify judgment step, and paragraph copy
  repairs; inputs: evidence draft; outputs: none — instruction file).

## 5. Do-not, reasons and exceptions

- Do not edit `.ts`, `.json` or test files — U1 owns them concurrently.
  Exception: none.
- Do not restate the rule inside `repair-paragraphs.md` or `verify.md`
  beyond the verbatim rule/exemption bullets — single source stays the
  rule file. Exception: `verify.md` must carry the rule+exempt bullets
  verbatim for the judgment step (test requires it).
- Do not invent semantics the plan does not state — verdict shape,
  evidence fields, halt codes and the one-repair limit are fixed above.
  Exception: none.

Reasons restated: path disjointness keeps the wave mergeable; single
source prevents writer/checker drift (that is the criterion); unplanned
semantics would disagree with the parallel implementation.

## 6. Ordered steps

1. Write `subroutines/shared/cross-site-copy-rule.md` with `## Rule` and
   `## Exempt matches` bullet sections plus the marking instruction.
   (advisory: 5 files, ≤20 turns)
2. `quickref.md` `Writing brief`: append the rule bullets verbatim.
3. `phases/verify.md`: rewrite Procedure to collect → judge → verdict →
   rerun, carrying rule + exempt bullets verbatim and the verdict JSON
   shape.
4. `repair-paragraphs.md`: add the copy item-resolution bullet.
5. `SKILL.md`: add the subroutine table row.
6. Run the targeted command below; iterate until green.

## 7. Commands

```
akrogon run-check --name u2-copy-rule -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts
akrogon run-check --name u2-skills-scan -- bun run skills:scan
```

## 8. Done-when, evidence and report

`cross-site-copy-rule.test.ts` green, `skills:scan` green, all five files
consistent with the plan. Commit on the worktree's detached HEAD:
`docs(network-copy-review): shared cross-site copy rule for writer, verify and repair`
(no test files touched, so no `Test-Change` trailer).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
