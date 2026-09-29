# Brief U4: brief schema, prepare-briefs, allowlist, prompt fragment

## 1. Goal

Implement plan D6 (helper + prepare-briefs site), D7, D11 (checklist 6-8): allowlist helper, brief schema fields, brief preparation threading, persona prompt fragment extension, and brief-fixture test updates.

## 2. Numbered acceptance criteria

- UC1 `page-brief.schema.json` adds required `editorial_identity` (identity_id `^ed-[0-9]{2}$` plus four nonblank strings) and optional `supplied_facts` (author_name/narrator_headcount/background, min1, no extra keys); `_schema_version` stays `1.0.0`.
- UC2 One helper funnels supplied `author_name` into the allowlist (extend `buildReviewProperNounAllowlist` with a supplied-facts parameter or add a wrapper in `content-weaver-contract.ts`); `prepare-briefs.ts` `siteInputs` threads the config site's `supplied_facts` through it. Empty or missing author name changes nothing.
- UC3 `briefJson()` sets `editorial_identity` from the site persona and `supplied_facts` from the config site on every brief; initial (`update: null`) and update briefs share this function (confirm both call sites, lines ~565 and ~578).
- UC4 `personaPromptFragment()` appends identity lines plus supplied-facts lines when present; output for identity-less (1.0.0) personas is byte-identical to before.
- UC5 `SiteInputs`/`PersonaDoc` types carry the identity; `content-batch-schemas.test.ts` VALID_BRIEF fixtures (including the update variant) gain `editorial_identity`, and brief validation tests pass. This unit touches only the BRIEF fixtures in that file, never the evidence fixtures (U5 owns those).
- UC6 Existing prepare-briefs and content-weaver-contract tests asserting old shapes are updated to new shapes, not weakened.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`buildReviewProperNounAllowlist`, `personaPromptFragment`)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`siteInputs`, `briefJson`, both call sites)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` (VALID_BRIEF fixtures)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `scripts/content-weaver-contract.ts`, `scripts/prepare-briefs.ts`, `data/page-brief.schema.json`, `test/content-batch-schemas.test.ts` (brief fixtures only), `test/prepare-briefs*.test.ts`, `test/content-weaver-contract.test.ts` (as needed for UC6).

Prerequisites landed: none (plan interfaces below are binding; author 1.1.0-shaped persona fixtures directly). Consumed output: none. Shared test resource: `content-batch-schemas.test.ts` shared with U5 by region (brief fixtures here, evidence fixtures there).

```ts
interface EditorialIdentity {
  identity_id: string;
  site_reason: string;
  topic_focus: string;
  research_method: string;
  voice: string;
}
interface SuppliedFacts {
  author_name?: string;
  narrator_headcount?: string;
  background?: string;
}
```

`siteInputs` currently takes `(artifactRoot, siteId, targetCity, dossier, bannedTokens)`; add config-site lookup for `supplied_facts` in the least invasive way (follow how `targetCity` is already resolved from config upstream of the call).

## 5. Do-not, reasons and exceptions

- Do not touch evidence fixtures in `content-batch-schemas.test.ts`, `page-evidence.schema.json`, `assemble-page.ts`, `verify-network.ts`, or subroutine docs: U5/U6 own them. Exception: none.
- Do not bump brief `_schema_version`: D7 keeps 1.0.0 since briefs regenerate per run. Exception: none.
- Do not infer anything from empty supplied fields (for example "not a clinician" from missing background): brief criterion 4 forbids it. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: evidence and verify files stay untouched so picks stay clean; version stays fixed; empty fields stay meaningless; scope changes go back to B.

## 6. Ordered steps

1. UC1: extend the brief schema; update VALID_BRIEF fixtures (red: schema tests fail on missing required field; green: pass).
2. UC2: implement the allowlist helper and thread config-site `supplied_facts` through `siteInputs`; unit-test author-name-in and empty-unchanged.
3. UC3: set both fields in `briefJson()`; test initial and update briefs carry them.
4. UC4: extend `personaPromptFragment()`; test identity-present appends and identity-absent identical.
5. UC5/UC6: update remaining shape-asserting tests in owned files.
6. Run section 7 commands.

Advisory size: about 6 files and under 24 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test ./claude/skills/write-satellite-content/test/content-batch-schemas.test.ts ./claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (keep `./` prefixes; drop or add owned test files that exist).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC6 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u4: brief schema, prepare-briefs, allowlist, fragment`. Return the commit id, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
