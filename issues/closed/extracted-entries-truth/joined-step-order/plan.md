# Plan: joined-step-order

#749 item 6, port under signpost 2a. Buffalo commit `61909e327` carries the whole mechanism inside `synthesize` in `check-extracted-entries.js`: steps stored as `{title, body}` certify jointly but only inside one array item, and matched units are emitted in the order of the values that claimed them. Main lacks `ordered-step` in JOINABLE and lacks the claim-order sort entirely; only the item-6 hunks port, everything else in that commit belongs to sibling leaves.

## Decisions

- D1. `matched.set` gains `at: values.indexOf(item)` in the two claim sites (direct-value pass, joint pass); link and link-paragraph claim sites keep no `at` (they sort last, as in Buffalo).
- D2. `JOINABLE` gains `'ordered-step'`; `joinTarget` treats `ordered-step` like `paragraph` (targets `[norm(text), norm(stripInline(text))]` so a `**Title**` lead-in matches its plain title value).
- D3. `arrayItemOf(leafPath)` returns the enclosing `key[i]` prefix (greedy to the last `[i]`) or `null`; the joint inner loop `break`s for `ordered-step` when the start item is scalar (`null`) or the end item's array prefix differs — fragments across items never join.
- D4. `byKey` iterates `[...matched]` sorted by `at` (claims without `at` sort to `values.length`), so `binding.props[key].ref` lists keep destination order; the ported comment notes links claim no value position.
- D5. New fixture `joined-step-order/` under `test/check-extracted-entries/`: one writer page (three numbered steps, first two with `**bold**` titles, third plain — Buffalo's own writer file), `steps: {title, body?}[]` Props, three runs: writer order, reversed items, crossed title/body. The `dots-quote` run Buffalo bundles in `dots-quote-split-steps` is not ported — the `...` literal belongs to `path-like-copy` (design exclusion boundary between the two #749 items).
- D6. No new proof machinery: `bun run test:check-extracted-entries` (existing runner, green on main) and `bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts` (existing, green) cover every criterion.
- D7. No credential needed: design names no variables; `akrogon status joined-step-order` prints no `Missing:` lines.
- D8. Serial-solo run: the checklist collapses to one unit; A implements with no workers.

## Read-first

- `docs/reference-index.md` (grounding index).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `synthesize` ~line 338 (value pass ~414, joint pass ~438, `byKey` ~545), `collectValues`/`arrayItemOf` input shape ~299, `auditCoverage` ~580.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `checkBinding` broken-relation block: `step-order` asymmetry emit ~710, per-prop doc-order walk ~720.
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `resolvePropValue`: prop units follow ref-list order.
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` — runner contract (`expectStatus`, `expectIncludes`, `expectCount`, `expectEvidence` asserted only when present; `EVIDENCE` lines are non-blocking).
- `.claude/skills/dev-build-astro/test/check-extracted-entries/fail-reordered-steps/` — existing reversed-string fixture (stays green) and layout template.
- `.claude/hooks/tests/joint-step-order.test.ts` — the kept verdict (partial string steps never join).
- `learnings/history/2026-10-08-agent-content-extraction-joint-step-order.md` — prior fix excluded steps from the join because it could not keep destination order; D4 is the mechanism that now keeps it.
- `learnings/LESSONS.md` — `Test-Change:` trailer lines are one path per line (2026-10-24).
- Buffalo read-only source: `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show 61909e327 -- "**/check-extracted-entries.js"` and fixture `dots-quote-split-steps/` (steps part only).

## Needed interfaces

No new interfaces. `synthesize` is internal; exercised through the checker CLI via the fixture runner. `checkBinding` already validates claimed-step order and step-order asymmetry; nothing outside `check-extracted-entries.js` changes.

## File/criterion checklist

Single wave, one unit — serial-solo.

### U1: one-item step join with claim order (owns all changed + test paths)

- Owns: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (D1–D4), `.claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/` (D5, all fixture files new).
- Shared test resource: none (runner uses mkdtemp copies).
- Depends on: nothing.
- Docs affected: none — no SKILL.md, contracts.md or agent doc describes the join or step handling; the change is internal to `synthesize` (ported hunks carry their own comment updates).

### Criterion 1 (#749 Done when, item 6) → tests

| Behavior | Proof test | Command | Observation |
|---|---|---|---|
| `{title, body}` steps in writer order certify (incl. a title-only step for a plain-text step) | fixture `joined-step-order`, run `data/page-ok.json`, `expectStatus: pass`, `expectEvidence: []` | `akrogon run-check --name jso-fixtures -- bun run test:check-extracted-entries` | Exit 0, no findings, no evidence; red on main (no step certifies → unbound-unit evidence + blocking findings) |
| Reversed items fail order | run `data/page-rev.json`, `expectIncludes: ['steps broken-relation steps#ordered-step-1', 'steps broken-relation steps#ordered-step-2']`, `expectCount: 2`, `expectEvidence: []` | same | Two `broken-relation` findings, exit 1; red on main (steps unbound → exit 0) |
| Title and body from different items never certify | run `data/page-cross.json`, `expectIncludes: ['steps broken-relation steps#ordered-step-2']`, `expectCount: 1`, `expectEvidence: ['unbound-unit steps#ordered-step-1']` | same | Swapped bodies leave S1,S2 uncertified: S2→S3 asymmetry emits `broken-relation` on S2, S1 is the audit evidence line; green on main too — guards the verdict (the bound's necessity is proven by the temp-edit demo below) |
| Existing joint-step-order verdicts hold | existing `joint-step-order.test.ts` (partial string values across scalar items never join) | `akrogon run-check --name jso-hooks -- bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts` | Green before and after; scalar string fragments carry `steps[i]` paths, blocked by D3's `startItem === null` break |

Condition trace (per done-criterion condition → decision → case / traced reason):

- "only from values of one array item" → D3. Case: `page-cross.json` run. Violation demo V1 (temporary edit: ported join without the `arrayItemOf` break) makes the crossed data certify → run flips to pass; red output recorded below, edit discarded.
- "matched units keep the order of the values that claimed them" → D1+D4. Case: `page-rev.json` run. Violation demo V2 (temporary edit: ported join with the bound but without `at`/the `byKey` sort) emits refs in candidate traversal order → reversed data passes; red output recorded below, edit discarded.
- "existing joint-step-order verdicts hold" → D3's `startItem === null` clause. Case: unchanged `joint-step-order.test.ts`; a scalar `steps[]` string fragment has path `steps[i]` so the loop breaks before joining — the prior exclusion's protection is retained inside the join rather than by excluding the kind.
- "pass case failing on main" → main's missing mechanism; recorded below, no temp edit needed.

## Red evidence recorded (pre-change, on this branch before product code)

- `check jso-fixtures: 1` — `[FAIL] joined-step-order: data/page-ok.json expected 0 evidence lines, got 1: plumbing steps broken-relation steps#ordered-step-2 dev-extract-batch / EVIDENCE plumbing steps unbound-unit steps#ordered-step-1` (log: implementation/check-jso-fixtures-1795246861350-1476029.log). Main emits the #749 symptom itself: correct `{title, body}` data produces a `broken-relation` step-order finding.
- `check jso-hooks: 0` — existing `joint-step-order.test.ts` green on main (log: implementation/check-jso-hooks-1795246928976-1496341.log); regression guard, intentionally not red.
- Violation demo V1 (temporary edit, discarded): full port minus the `arrayItemOf` break — `data/page-rev.json: expected exit 1, got 0`. The unbounded join certifies every step inside window 0 (all `at` equal 0), so reversed data passes. Recorded for condition "only from values of one array item".
- Violation demo V2 (temporary edit, discarded): full port minus `at`/`valueAt` sort — `data/page-ok.json: expected exit 0, got 1: plumbing steps broken-relation steps#ordered-step-1 + steps#ordered-step-2`. The direct-matched step (`pressure-test the line.` matched whole at value index 4) inserts before the joint-matched steps, so refs emit [S3,S1,S2]. Recorded for condition "matched units keep the order of the values that claimed them".
- Green control (temporary port applied then reverted): with the complete port, `bun run test:check-extracted-entries` prints `[PASS] joined-step-order` + `[PASS] check-extracted-entries fixtures verified` and `bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts` stays green.

## Verification

After implementation: rerun `akrogon run-check --name jso-fixtures -- bun run test:check-extracted-entries` and `akrogon run-check --name jso-hooks -- bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts`; both green.

## Restart boundaries

None — two deterministic seconds-scale proofs.

## Notes for review

- Brief and design agree; no conflict.
- Buffalo's sibling hunks in the same commit (media values, producer stamping, variant lookup) belong to other `extracted-entries-truth` leaves and are not ported.
- `links`/`link-paragraph` matches keep no `at` and sort last exactly as in Buffalo; they bind through their own record/embedded-pair rules, not step order.

## Implementation notes

- 2026-11-21. Brief done-criterion 1 requires writer-order split steps to pass and reversed or crossed data to fail. Repair checks named title/body fields in render order, preserves claiming-value order through shared H3 references, and detects definite crossed fields when the existing relation check leaves only coverage evidence.
