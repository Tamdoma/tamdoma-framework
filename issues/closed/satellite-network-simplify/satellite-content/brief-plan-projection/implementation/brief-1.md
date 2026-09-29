# Brief-1: project plan-derived brief fields (U1)

## 1. Goal

Fix the `PREP_BRIEF_SCHEMA_INVALID` defect in content prep: `clientLinkFor` spreads the plan `client_link` (including `body_link_planning`) into page briefs, violating `page-brief.schema.json`. Implement plan D1 (explicit `client_link` projection), D2 (honest producer input type), D3 (project update ideas), D7 (unit test).

## 2. Numbered acceptance criteria

- B1.1: a link-plan entry whose `client_link` carries `body_link_planning` yields a schema-valid brief; the emitted `client_link` keys are exactly `url, anchor_type, anchor_text, position` plus `qa_client_cta` only when the plan entry sets it. Fail-first: the new test fails on the pre-fix code with `PREP_BRIEF_SCHEMA_INVALID` and passes after the fix.
- B1.2: no brief field is built by spreading a plan, ledger, or network object. Each `CycleIdea` entering a brief `update` block is exactly `{idea, outcome, planned_slug}`.
- B1.3: the existing `prepare-briefs.test.ts` suite still passes unmodified in intent (including the dilutor-projection and `Bad-Slug` cases), and `test_changed` passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: `LinkPlanPageEntry` (~line 200), `clientLinkFor` (~line 230), the two `buildUpdateBlock` call sites in `resolveSiteIdeas`.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`: `client_link` allows exactly `url, anchor_type, anchor_text, position, qa_client_cta?`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`: producer `ClientLink` has optional `body_link_planning: {target_slug, suggested_anchor, suggested_anchor_type, context_hint}`.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: `writeSite`, `runPrep`, `expectOk` helpers; copy the `AC1.1 provenance-stamped dilutors` test as the pattern for the new case.
- `IMPLEMENT-ISSUE-SKILL/ponytail.md`: read from `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` and `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`. Prerequisites: none. Shared resources: none.

Current code to replace in `clientLinkFor`:

```ts
return {
  ...entry.client_link,
  ...(entry.qa_client_cta === undefined ? {} : { qa_client_cta: entry.qa_client_cta }),
};
```

Replace with field-by-field construction of `{url, anchor_type, anchor_text, position}` from `entry.client_link` plus the same conditional `qa_client_cta`. Keep the fallback branch (no plan entry) unchanged.

D2: extend the local `LinkPlanPageEntry.client_link` type with optional `body_link_planning` matching the producer shape (`{target_slug: string; suggested_anchor: string; suggested_anchor_type: string; context_hint: string}`), so the drop is typechecked.

D3: at both `buildUpdateBlock(cycleId, ideas, hash)` call sites, map the ideas array to exactly `{idea: entry.idea, outcome: entry.outcome, planned_slug: entry.planned_slug}` before passing. Keep spreading the fresh `buildUpdateBlock` return (it is not a plan object). Nested `idea`/`outcome` pass through; their schemas are open.

D7: add one test after the AC1.1 test: patch one page's link-plan entry to add `body_link_planning` (and `qa_client_cta: true` on a second entry to cover the conditional), run prep, assert exit 0, assert every brief validates against the schema, assert the `client_link` key sets exactly.

## 5. Do-not, reasons and exceptions

- Do not change `page-brief.schema.json`: the design forbids widening it; the fix is projection, not schema change. Exception: none.
- Do not change plan output (`arch-plan-satellite-network`, `write-network-link-plan`): producer owns `body_link_planning`; prep must tolerate and drop it. Exception: none.
- Do not change the prep-time `briefJson` schema validation: AC4 requires it stays as the fail-fast net. Exception: none.
- Do not touch `package.json` or add new test files: U2 owns those paths. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing that change.

Restated: schema, producer, validation, and U2-owned paths are out because the plan locks them; on any conflict return a mismatch with evidence, and only a revised brief from B authorizes a scope or interface change.

## 6. Ordered steps

1. In `prepare-briefs.test.ts`, add the D7 test (covers B1.1). Run it against pre-fix code, observe `PREP_BRIEF_SCHEMA_INVALID` (red evidence).
2. In `prepare-briefs.ts`, apply the D1 projection, D2 type, D3 idea mapping (covers B1.1, B1.2).
3. Rerun the new test (green), then the full `prepare-briefs.test.ts` file, then `test_changed` (covers B1.3).

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=91b6e14319e5c9b485363b918cdcb5d23d98bbf9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted runs (also required for evidence, with `./` prefix or they match nothing):

```bash
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
```

Run `bun install` in this worktree before the first test run.

## 8. Done-when, evidence and report

Done when B1.1-B1.3 hold: red output pasted (pre-fix failure), green output pasted (new test plus full file), `test_changed` output pasted, commit ID of only this chunk returned. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
