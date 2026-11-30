# Worker brief R3 — drop the stale eventDate assertion in check 5

## 1. Goal

Repair the proven review defect in `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` (review-A F3 / review-B F7): the roundtrip assertion `"eventDate" in data` → fail `omitted date appeared after write` is a leftover of the pre-rewrite fixture that deliberately omitted the field. The fixture is now a verbatim clone of the live home entry, so any home carrying a schema-declared date field false-positive-fails first-boot check 5. A regression test exists, is committed, and is red on head; your job is the smallest product fix that turns it green without touching any test.

## 2. Numbered acceptance criteria

1. With a home entry carrying a schema-declared `eventDate`, the full `verifyFirstBoot` run passes and the created fixture's data carries `eventDate` through the clone.
2. The stale omission assertion is gone from the roundtrip comparisons — the schema-passthrough behavior it once probed no longer exists as fixture behavior.
3. Every other check-5 behavior stays identical: the six-value roundtrip comparisons, noIndex roundtrip, redo failures, non-201 redacted body, urlPattern served read. All pre-existing tests in the file stay green except the acceptance tests a sibling unit is repairing concurrently (see step 4).

The planned test lives in `.claude/skills/dev-build-emdash/test/first-boot.test.ts`: `check 5 carries a schema-declared eventDate through the verbatim clone`. You write and edit no test: a wrong or persistently red planned test is a mismatch returned with evidence.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` — `checkFive`, specifically the roundtrip block after the fixture GET.
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts` — the regression test; note the stub carries `eventDate: "2026-05-01"` on home via the `homeEventDate` option.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts`. Creation commit: `780107438d` (verify with `git log --oneline -1`).

1. Delete the `if ("eventDate" in data) { fail(...) }` block from the roundtrip comparisons in checkFive. Nothing replaces it: the verbatim clone makes presence correct by construction.
2. Nothing else changes.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a red or wrong planned test is a mismatch returned to A. Reason: tests are locked. Exception: none.
- Do not reframe the assertion against a field the clone provably lacks instead of deleting it — the review's mechanical fix is deletion; reframing reintroduces a probe with no fixture behavior behind it. Exception: none.
- Do not touch any other check or helper. Exception: none.
- Do not run `git stash` in any form — shared stash across worktrees. To set work aside: WIP commit then `git reset --soft 780107438d` and one returned commit. Exception: none.
- Run every command unattended; no poll/sleep loops; re-express harness denials inside the same grant; never name env file paths on command lines. Exception: none.
- Never stop processes by command-line pattern. Exception: none.

These exclusions exist because tests are locked, the review prescribes deletion, and no human answers a seat's command; the only exception ever is a revised brief from A.

## 6. Ordered steps

1. Read checkFive and the regression test. (criterion 1)
2. Delete the stale assertion block. (criteria 1–2)
3. Run the targeted command in section 7. Expect 5 pass / 0 fail. Then run the full file once: the ONLY red tests may be the acceptance regression cases a sibling unit is repairing concurrently (up to five) — the `check 5` cases must all be green, everything else besides acceptance too. Anything else red is yours or a mismatch.
4. One commit, conventional message, e.g. `fix(dev-build-emdash): drop stale eventDate omission assertion from check 5`. No test files changed by you → no `Test-Change:` trailer.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```
bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t "check 5"
```

plus the full-file confirmation run in step 3 (the acceptance CLI test spawns a subprocess up to ~30s; expected). Both through `akrogon run-check`.

## 8. Done-when, evidence and report

Done when `-t "check 5"` is 5 pass / 0 fail and the full file shows only sibling-owned acceptance cases failing. Keep output through `akrogon run-check --name r3-green -- <cmd>` and cite the printed `check r3-green: <exit> <path>` line; read back with `akrogon log <path>`; paste at most a short excerpt.

Fill in before returning:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
