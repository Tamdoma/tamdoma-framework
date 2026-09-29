# Brief U5: evidence schema, assemble-page, about and disclaimer docs

## 1. Goal

Implement plan D9, D10, D12 (checklist 9-11): evidence disclaimer marking with assembly validation, the About rewrite, and the single canonical disclaimer instruction.

## 2. Numbered acceptance criteria

- UC1 `page-evidence.schema.json` adds optional `disclaimer_sentences: string[] (maxItems 1)` with `dependentRequired` on `disclaimer_body_sha256` (`^[0-9a-f]{64}$`); `_schema_version` stays `1.0.0`.
- UC2 `assemble-page.ts` enforces: at most one marked sentence, verbatim presence of each marked sentence in the session body, and `disclaimer_body_sha256` equal to the session body hash; violations are findings via the existing `addFinding`/`emitFindings` flow. Tests cover the pass case plus each violation.
- UC3 `targeted/page-kind-about.md` required sections become identity-grounded (`site-purpose` from `site_reason`, `coverage-focus` from `topic_focus`, `research-method` from `research_method`, voiced by `voice`), replacing `founding-story` and `team-snippet`. `values`, `community-mention`, `cta` stay; `timeline` stays optional. Supplied facts splice only when the brief carries them. No invented dates, names, or credentials. Validation section matches.
- UC4 New shared file `write-satellite-content/subroutines/shared/disclaimer-instruction.md` holds the only disclaimer rule: at most one disclaimer sentence per page, phrased from the identity, stating no headcount or background unless `supplied_facts` provides it. Every `targeted/page-kind-*.md` file (all 14, including about) carries a one-line pointer to it. No phrase list exists anywhere in the diff.
- UC5 `content-batch-schemas.test.ts` evidence fixtures gain the new fields and pass. This unit touches only the EVIDENCE fixtures in that file, never the brief fixtures (U4 owns those).
- UC6 Existing assemble-page tests asserting old shapes are updated to new shapes, not weakened; brief fixtures used by assemble tests include the plan-fixed required `editorial_identity` field.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (evidence draft validation ~211-290, `addFinding`/`emitFindings`; copy that findings pattern)
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` (existing section/validation shape)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` (landed U4: required `editorial_identity`, for assemble fixtures)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `data/page-evidence.schema.json`, `scripts/assemble-page.ts`, `subroutines/shared/disclaimer-instruction.md` (new; create the `shared/` dir), all 14 `subroutines/targeted/page-kind-*.md`, `test/assemble-page.test.ts` (as needed), `test/content-batch-schemas.test.ts` (evidence fixtures only).

Prerequisites landed: U4 (brief schema with required `editorial_identity` plus brief fixtures in the shared test file). Consumed output: U4's brief shape for assemble fixtures. Shared test resource: `content-batch-schemas.test.ts` shared with U4 by region (evidence fixtures here, brief fixtures there; do not reformat or move their lines).

```ts
interface PageEvidenceAdditions {
  disclaimer_sentences?: string[]; // max 1
  disclaimer_body_sha256?: string; // required when sentences non-empty
}
```

Note: plan.md says "(11 files)" for the non-about page kinds; the worktree actually holds 14 page-kind files, so this brief covers all 13 non-about files plus about. Treat the plan count as a descriptive erratum, not a scope change.

## 5. Do-not, reasons and exceptions

- Do not touch brief fixtures in `content-batch-schemas.test.ts`, `page-brief.schema.json`, `prepare-briefs.ts`, `content-weaver-contract.ts`, or `verify-network.ts`: U4/U6 own them. Exception: none.
- Do not bump evidence `_schema_version`: D12 keeps 1.0.0 since evidence regenerates per run. Exception: none.
- Do not invent a disclaimer phrase list or infer disclaimers from wording: brief criterion 6 forbids inference; only marked sentences count. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: brief and verify files stay untouched so picks stay clean; version stays fixed; only marked sentences count; scope changes go back to B.

## 6. Ordered steps

1. UC1: extend the evidence schema; update evidence fixtures in the shared test file (red: new-field fixtures fail old schema; green: pass).
2. UC2: implement assembly validation plus tests for pass, count violation, presence violation, hash violation.
3. UC3: rewrite `page-kind-about.md` (inputs, output structure, validation).
4. UC4: write the shared disclaimer file; add the one-line pointer to all 14 page-kind files; grep the diff for phrase-list drift.
5. UC6: update remaining shape-asserting assemble tests; ensure touched brief fixtures carry `editorial_identity`.
6. Run section 7 commands.

Advisory size: about 18 files (mostly one-line pointers) and under 24 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test ./claude/skills/write-satellite-content/test/content-batch-schemas.test.ts ./claude/skills/write-satellite-content/test/assemble-page.test.ts` (keep `./` prefixes; adjust if the assemble test file has another name).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC6 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u5: evidence, assembly, about and disclaimer docs`. Return the commit id, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
