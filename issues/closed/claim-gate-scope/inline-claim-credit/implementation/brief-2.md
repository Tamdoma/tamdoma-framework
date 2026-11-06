# Worker brief U2: inline claim credit — check-review-edit.ts

Worktree: `/home/ivan/.akrogon/worktrees/framework/inline-claim-credit-u2`
Leaf: `inline-claim-credit` (repo `framework`). Plan decision D6.

## 1. Goal

Make the satellite review-edit check compare the *set* of distinct link
targets (plus the sentinel count) instead of the exact multiset, and read
before-records written by the current multiset version correctly
(normalize at compare time). Moving a page-level `Source:` link inline or
crediting a provider twice passes; losing a target's last occurrence fails.

## 2. Numbered acceptance criteria

From `plan.md` (criterion 4), proven by the committed tests in
`.claude/hooks/tests/review-copy-edit.test.ts` `describe("satellite link-target set compare")`:

1. `satelliteBody` still records `sentinel_count` and `link_targets`; new records hold each distinct target once, sorted.
2. `check` exits 0 with no output when the after body adds a second inline link to a target already recorded, or when a page-level Source link moves inline keeping the same target set.
3. `check` exits 1 with `REVIEW_EDIT_FINDING link_targets_changed <page>` when a target loses its last link or an unrecorded target appears.
4. A before-record file written in the old multiset shape (a target listed twice) still compares clean against an unchanged body — the before side is normalized at compare time.

The tests are committed and currently partially red; you run them, you never edit them. A planned test that stays red once your code is correct is a mismatch you return, not a test fix.

## 3. Read-first

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — whole file (238 lines); you edit `satelliteBody` and the `satellite-body` leg of `comparePage`.
- `.claude/hooks/tests/review-copy-edit.test.ts` `describe("satellite link-target set compare")` — exact expectations; note `comparePage` is not exported, so tests go through the CLI.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `satelliteBody(text)`: `link_targets` becomes the sorted deduplicated list of `bodyLinks(text)` targets: `kind: 'satellite-body'` shape and key names unchanged.
- `comparePage` `satellite-body` leg: before diffing, normalize `before.link_targets` the same way (dedupe + sort), so a record written by the multiset version reads correctly. `sentinel_count` and `differ`/`link_targets_changed` text unchanged.
- You own this file; unit U1 owns `content-weaver-contract.ts` — do not touch it or its exports (`bodyLinks`, `BODY_LINK_SENTINEL`, `parseMarkdownDocument` are inputs to your file, unchanged).
- `recordLane`/`compareLane` exported signatures unchanged; CLI unchanged.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture, `.md`, or any file outside `check-review-edit.ts` — scope lock; exception: a mismatch return to A with evidence.
- Do not change `sentinel_count`, `differ`, finding `kind` strings or other lane legs — set compare is scoped to link targets; exception: none.
- Do not normalize targets inside URLs (no host/whitespace rewriting) — the invariant is the literal target set; exception: none.
- Do not change the record file format or key names — before-records must stay readable; exception: none.

Restating: exclusions are scope locks; the only exception channel is a mismatch return to A with evidence and the smallest brief correction.

## 6. Ordered steps

1. Read `satelliteBody`, `comparePage`, `differ` and the new describe block.
2. Apply the two small edits in §4.
3. Run the targeted command in §7; the new describe must be green and every other test in the file must stay green.
4. Commit on the detached HEAD with a `feat(inline-claim-credit)`-style message; report the commit ID.

Advisory size: 1 file, under ~8 turns. Clearly beyond that returns a mismatch with evidence.

## 7. Commands

Inside the worktree first:

```
bun install --frozen-lockfile --backend=copyfile
```

Targeted test run (keep output via run-check and cite the `check <label>:` line):

```
akrogon run-check --name u2-review-edit -- bun test ./.claude/hooks/tests/review-copy-edit.test.ts
```

Do not run `akrogon verify` or other suites — A owns those.

## 8. Done-when, evidence and report

The `satellite link-target set compare` describe is green and the rest of `review-copy-edit.test.ts` stays green; one commit on the detached HEAD; report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
