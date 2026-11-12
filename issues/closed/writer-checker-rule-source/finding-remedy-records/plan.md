# Plan: finding-remedy-records

Two-worker wave for code and docs/tests, then the implementer seat runs the paid invocation and the free refresh serially. Workers never launch paid sessions.

Plan rebased to `origin/main` `cd21483bd5` (post-`page-brief-construction`, `display-design-rule-owner`, `chrome-label-owner` merges). Line numbers below are against `origin/main`.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `ITEM_KIND` (L158, 53 keys: paragraphs 10, links 36, review 3, chrome 2, display 2), `KIND_ORDER`, `Item`/`Bucket`, `add`, `addCheck` decode (L783), `updateFindings` (the two `entry.idea` callback-narrowing errors now at 1167/1184), `collectPageCopy` cast error (L1615), `repairBrief` (L2577 — now routes every page/choice brief through shared `pageBrief()`), the brief loop/`specRel`/`unmapped` skip/write-back (~L2974-3056), `copyDispositions` JsonRecord push error (L3040).
- `.claude/skills/write-satellite-content/scripts/page-brief.ts` — the shared construction `pageBrief()` that `repairBrief` and `prepare-briefs` both call; do not change. `remedies` is attached post-construction.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `CLAIM_CHECK_KIND` (L105), `addCheckFinding` with its `?? fallbackKind` catch-all (L609), `ASSEMBLY_FINDING` emit (L355).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `checkRankedList` finding shape (its `code` becomes `EmittedCode`-typed).
- `.claude/skills/_shared/scripts/context-build.ts` — `batch.repairs` → `selected` mapping (L197-215), and two include precedents: the `chromeWriter` append and `display-design-rule-owner`'s `skillPair` conditional append of `shared/display-copy-rule.md` (L347-360) — the exact pattern the new shared doc follows.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `REPAIR_OWNERS`.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — `additionalProperties: false`; `remedies` must be declared.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-{links,paragraphs,review,chrome,display}.md` — `## Item resolutions` to extract; `Draft conversion and swap repairs` + `Evidence, judgments, assembly` repeated across the three page docs. `repair-display.md` already points at `shared/display-copy-rule.md` — display remedies must not restate that rule.
- `package.json` — `skills:typecheck` file list (the compile gate the leaf extends).
- `.claude/hooks/tests/harness/linked-repo.ts` — `createLinkedRepo` `realFiles` for the deleted-record compile proof.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `seedRun`, `writeToolEvidence`, `FROZEN`; `.claude/skills/dev-render-satellite/scripts/run-sites.ts` — `--network --sites --frozen-time --audit-evidence-dir`.
- Tests to update: `test/verify-network.test.ts` (grew +442 lines upstream — the copied-brief cases now exercise `pageBrief()`), `test/chrome-label-context.test.ts` (uses the splice-delta pattern: base context + spliced section; `noChromeBatchHandoff` has `links`+`display` repair items so it gains the shared doc), `test/cross-site-copy-rule.test.ts` (pins `ranked_list_*` in repair-links.md), `test/dilutor-page-groups-docs.test.ts` (pins `dilutor_swap_pending` + `/group/i` in repair-links.md), `test/display-copy-rule-context.test.ts` (new upstream — display repair context assertions to extend), `test/content-batch-schemas.test.ts`, `test/contact-no-reply.test.ts`, `test/reader-focused-copy.test.ts`.

## Interfaces

New file `.claude/skills/write-satellite-content/scripts/finding-records.ts`:

- `EmittedCode`: closed union of every code verify/assembly can report — all 53 `ITEM_KIND` keys plus `page_unreadable`.
- `UnrepairableCode = 'page_unreadable'` — emitted but has no repair doc; keeps today's `UNMAPPABLE_FINDING` emit.
- `FindingRecord = { kind: 'paragraphs' | 'links' | 'review' | 'chrome' | 'display'; remedy: string }`.
- `FINDING_RECORDS: Record<Exclude<EmittedCode, UnrepairableCode>, FindingRecord>` — adding a member to `EmittedCode` without a record, or deleting a record entry, fails `tsc`.
- `PAGE_REPAIR_KINDS`: derived once (`paragraphs`, `links`, `review`) — consumed by `context-build`.
- `remediesFor(items: { code: EmittedCode }[]): { code, remedy }[]` — distinct codes in first-seen order.

`verify-network.ts`: `Item.code` becomes `EmittedCode`. `add` literals typecheck; `addCheck`'s decoded string is cast at the boundary (runtime fail-closed stays via the existing unmapped-emit). `ITEM_KIND` replaced by `FINDING_RECORDS[code].kind` lookups; `KIND_ORDER` and the display forced-kind branch untouched. The brief loop sets `brief.remedies = remediesFor(bucket.items)` after `repairBrief(...)` for every mapped bucket (page, choice, chrome, display). `page_unreadable` pushes keep a `string`-typed unrepairable path.

`assemble-page.ts`: `CLAIM_CHECK_KIND` deleted; `addCheckFinding` looks up `FINDING_RECORDS[code]` and throws naming the code when absent — the `?? fallbackKind` catch-all is removed.

`page-brief.schema.json`: optional `remedies: [{ code: string, remedy: string }]`, `additionalProperties: false` on entries.

`context-build.ts`: for `write-satellite-batch`, when any `item.repair.kind` is in `PAGE_REPAIR_KINDS`, append `shared/repair-page-procedure` to `selected` once — same conditional-include shape as the upstream `display-copy-rule` append.

Docs: five targeted docs lose `## Item resolutions`; the three page docs lose `## Draft conversion and swap repairs` + `## Evidence, judgments, assembly` into new `subroutines/shared/repair-page-procedure.md` (verbatim move); each doc's `spec_path` frontmatter description updated to name that the brief carries `remedies`.

`package.json` `skills:typecheck`: append `verify-network.ts`, `assemble-page.ts`, `finding-records.ts`, `context-build.ts`, `page-brief.ts`.

## Decisions

- D1 Record file lives in `write-satellite-content/scripts/finding-records.ts`: both consumers sit in that skill.
- D2 Compile gate = `skills:typecheck` extended. `hooks:typecheck` (tsconfig.hooks.json) cannot take skill sources — its `moduleResolution: node` + missing bun types fails unrelated transitives. The design's "fails the type check" is honoured: this is the repo's own type gate, run by `framework:verify:cheap`.
- D3 Four pre-existing strict errors in `verify-network.ts` persist on `origin/main` (1167, 1184, 1615, 3040) and are fixed in place — required for a green gate: (a) alias `const idea = entry.idea` after the `dilutor_refresh` kind check so callbacks keep narrowing; (b) `topic_bindings` map: `String((b as { passage?: unknown }).passage ?? '')`; (c) `findings` typed `JsonRecord[]`.
- D4 `page_unreadable` is `UnrepairableCode`, not a record — recording it fabricates a remedy that can never dispatch, and tests pin `UNMAPPABLE_FINDING` for it.
- D5 Decoded-code runtime boundary: verify keeps `UNMAPPABLE_FINDING` verbatim emit; assemble throws naming the code. Both satisfy "fails by name, no catch-all."
- D6 `remedies` built once in `main`'s brief loop, not inside `repairBrief`: one seam covers all five unit shapes and survives `page-brief-construction`'s refactor untouched.
- D7 `remedies` optional in the schema: prep briefs carry none; only page-unit repair briefs are validated.
- D8 Shared doc `subroutines/shared/repair-page-procedure.md`; include follows the upstream `display-copy-rule` conditional-append pattern in `context-build.ts`. `write-satellite-batch/SKILL.md` `repairs:` map untouched.
- D9 Remedy texts = moved per-code bullets verbatim, except: authored remedies for `claim_bindings_missing` and `generation_missing`; chrome remedies say "the label limit you were given" with no number (chrome-label-owner merged — the limit lives in the printed `## Chrome facts` line and `label_constraints`); display remedies must not restate `shared/display-copy-rule.md` text (display-design-rule-owner merged — reference the rule file); bullets rewritten only where they restate a value or name a deleted section.
- D10 Merge-order (design 117): `satellite-writer-contract` is still in `plan.synthesis`, not merged — records for `methodology_note_missing`, `rank_item_link_forbidden`, `raw_url_in_text` are written here; that leaf deletes them. Re-check on any future rebase.

## Checklist

### Wave 1 (2 workers)

**W1 — records + emission + schema + type gate.** Owned: `scripts/finding-records.ts` (new), `scripts/verify-network.ts`, `scripts/assemble-page.ts`, `scripts/content-weaver-contract.ts` (`checkRankedList` code typing only), `data/page-brief.schema.json`, `package.json`. Deliver: closed-union records, `remedies` on every mapped brief, decoded-code named errors, the four baseline type fixes, extended `skills:typecheck` green.

**W2 — docs + context + doc-pin tests.** Owned: five `subroutines/targeted/repair-*.md`, new `subroutines/shared/repair-page-procedure.md`, `context-build.ts`, `test/chrome-label-context.test.ts` (extend the splice-delta: `links` repair item now also gains `## Subroutine: shared/repair-page-procedure`), `test/cross-site-copy-rule.test.ts`, `test/dilutor-page-groups-docs.test.ts`, `test/display-copy-rule-context.test.ts`, `test/reader-focused-copy.test.ts` (only if pins move). Deliver: lists extracted, shared doc included once per batch holding a page repair, retargeted pins.

Depends on: nothing. W2 imports `PAGE_REPAIR_KINDS` from W1's new file — lands in the same leaf.

### Wave 2 (implementer seat, serial)

**W3 — criterion tests.** `test/verify-network.test.ts` (remedies on all five unit shapes, schema pass on copied+synthesized branches, code→kind parity vs the base table, undocumented-codes remedies, deleted-record tsc proof via `createLinkedRepo` `realFiles`), `test/content-batch-schemas.test.ts`.

**W4 — paid run.** Preconditions: criteria 1-6 green at the leaf's commit; `weave-recorder-session-limit` merged (done). Command exactly: `bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-1/chrome --max-sessions 3`. One invocation, no retry: failure, limit trip, or verify rejection → stop, report to operator.

**W5 — free refresh.** Stage the full fixture network + recorded audit evidence in a temp dir (design 180), run `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network fixture-network-2026-q1 --sites site-1,site-2,site-3,site-4 --frozen-time 2026-05-10T12:00:00.000Z --audit-evidence-dir <staged>` (all four sites so `network_comparison_min_sites: 4` passes; only site-1's output may differ). Copy back `sites/site-1/07-build/` only. Delete staging; no runner committed. Re-record moved expectations: `record-expectations.ts <tmp> --record <v>` for each non-package version covering site-1 (1.0.0–1.11.3 per precedent ad0bb37e48; package versions 1.12.0+ reproduce unchanged), keep only files that differ.

**W6 — consumers at final commit:** `test:satellite-fixture-network`, `test:renderer-expectations`, `test:render-satellite`, `test:satellite-content`, `test:recording-replay`, `bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder.test.ts ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`, `bun run skills:typecheck`, `akrogon run-check --name 'cheap'`.

## Criteria → observations

- **C1**: `EmittedCode` union + exhaustive `Record` → delete an entry, `skills:typecheck` fails; proven in-test via linked repo `realFiles`. Decoded unknown: assemble throws naming the code; verify emits `UNMAPPABLE_FINDING`.
- **C2**: verify-network.test.ts cases — copied prep brief, synthesized page brief (both through `pageBrief()` now), choice unit, chrome unit, display unit; expected remedies named literally per planted code.
- **C3**: `validateBriefSchema` assertions extended over briefs carrying `remedies` on both branches.
- **C4**: `buildContext` per repair kind and a mixed-kinds batch — `shared/repair-page-procedure` count = 1, no `Item resolutions`; `chrome-label-context.test.ts` splice-delta proves non-repair contexts unchanged.
- **C5**: test asserts `FINDING_RECORDS` kinds equal the hardcoded 53-entry base table.
- **C6**: planted `claim_bindings_missing`/`generation_missing` findings assert their remedy strings land in `remedies`.
- **C7**: W4 — the dispatched brief's `remedies` for planted `chrome_copy_invalid` shown beside `recording-meta.json`.
- **C8**: W5/W6.

## Risks

- R1 Other sites' 07-build diffing in staging → staging error, not a code change; stop and fix staging, never commit those bytes.
- R2 `page_unreadable` recorded → breaks UNMAPPABLE tests; D4 guards.
- R3 Upstream drift: this plan is written against `origin/main` `cd21483bd5`. More siblings (`provider-ranking-contract` worktree active, `satellite-writer-contract` planning) may land; W1 re-verifies `EmittedCode` against its rebase point, W2 re-checks `repair-display.md` doc shape.
- R4 If `satellite-writer-contract` merges first and deletes the three retired codes, drop their records on rebase (D10).

## Implementation notes

2026-11-11: implement refresh rebased the leaf branch onto `cd21483bd5` (the plan was already synthesized against that base). Constraint corrections, no locked decisions changed:

1. `PAGE_REPAIR_KINDS` lives in `_shared/scripts/gate-repairs.ts` beside `REPAIR_OWNERS`, not in `finding-records.ts`: `_shared` cannot import from a skill directory, and `verify-network` needs no page-kind set. W2 owns it; `findBundle`-independent.
2. Criterion tests are A's per the worker protocol (workers write no tests): the plan's W3 tests land as the first committed work on the branch, before product code, each new behavior shown red. Doc-pin test retargets land in the same test-first commit; the `Test-Change:` trailer cites this leaf's brief criterion 4 (the docs lose their lists by that criterion, so pins asserting list contents in the docs contradict a locked outcome).
3. `gate-repairs.ts`, `context-build.ts`, `finding-records.ts`, `verify-network.ts`, `assemble-page.ts`, `page-brief.ts`, `content-weaver-contract.ts` join `skills:typecheck`: the gate must see every file that emits or consumes codes. `content-weaver-contract.ts` is added because `checkRankedList`'s return type gets `EmittedCode` through it.
