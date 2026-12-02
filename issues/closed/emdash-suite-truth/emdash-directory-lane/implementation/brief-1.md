# Brief 1: lane surgery and receipt self-test move (U1)

## 1. Goal

Restructure the verify lanes so `test:emdash-conversion` is one directory script in `framework:verify:core` and the six hand-listed subset scripts are gone (plan decisions D1, D2), and move the `verify-content-fix-receipt.ts --self-test` coverage into bun test cases inside `test/content-fix-flow.test.ts` (D3), deleting the `--self-test` CLI flag (D3) and updating the one doc that mentions it (D9).

## 2. Numbered acceptance criteria

1. `package.json` holds `test:emdash-conversion` with body exactly `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/` and no other keys changed except the deletions below.
2. The six scripts `test:static-parity`, `test:emdash-routes`, `test:emdash-launch`, `test:emdash-upgrade`, `test:emdash-offer-join`, `test:emdash-content-fixes` are absent from `package.json`; `framework:verify:rest-c` no longer names `test:static-parity` and `framework:verify:rest-d` no longer names `test:emdash-routes`; `test:emdash-conversion` is added as a direct member of `framework:verify:core` (a token after `test:sb-hero-first-paint` is fine, order within the parallel list is free).
3. `scripts/verify-content-fix-receipt.ts` no longer carries `--self-test`, `runSelfTest` or the three builder helpers (`approvedPlanItem`, `appliedReceiptItem`, `returnedReceiptItem`) or `expectPass`/`expectFail`; the exported `verifyContentFixReceipt` and the plan/receipt CLI path are unchanged. Its header comment drops the `--self-test` usage line.
4. `test/content-fix-flow.test.ts` gains bun test cases porting the eight self-test scenarios in-process against the exported `verifyContentFixReceipt`: pass-applied-plus-returned, pass-plan-time-carry, fail-published-at (RECEIPT_PUBLISHED_AT), fail-missing-proof (RECEIPT_MISSING_PROOF), fail-omitted-item (RECEIPT_OMITTED_ITEM), fail-mislisted-return (RECEIPT_MISLISTED_RETURN), fail-proof-failed (RECEIPT_PROOF_FAILED), pass-two-section-distinct-fieldpath. The builder helpers move into the test file as local functions. The cases must NOT depend on the file's `beforeAll` fixture: they are pure calls on object literals. Because bun runs `beforeAll` for the file regardless, they simply run after it — that is accepted, do not restructure the file.
5. `.claude/skills/dev-build-emdash/kit/quickref.md` line 13 drops the `--self-test` mention (rewrite the line as "`scripts/verify-content-fix-receipt.ts` checks the receipt against the plan." or equivalent single line).
6. `bun run test:wiring-checks` passes fully in the worker worktree (this includes the two planned wiring cases committed at planning, which are red before your edit and must be green after).
7. The planned test `.claude/hooks/tests/rerun-named-failures.test.ts` (already committed) passes unchanged.

A worker writes and edits no test. Exception for this unit only: the moved receipt cases are a planned move of existing coverage into `content-fix-flow.test.ts`, recorded in plan.md; writing those cases IS the unit's work. You write no other test and change no other existing test expectation. The `.claude/hooks/tests/` files are A's tests, never edit them.

## 3. Read-first list

- `package.json` scripts block (the lanes and the six scripts)
- `.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts` (self-test to move)
- `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts` (destination file; copy its import style)
- `.claude/hooks/tests/verify-aliases.test.ts` — read the two newest cases (`every dev-build-emdash test file is run by exactly one script…` and `test:emdash-conversion is one bun test run over the directory…`) to know exactly what the wiring guard expects
- `.claude/hooks/tests/rerun-named-failures.test.ts` newest case
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone in this wave):
- `package.json`
- `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts`
- `.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts`
- `.claude/skills/dev-build-emdash/kit/quickref.md`

Must land first: nothing. Shared test resource: none (content-fixture uses free ports and tmpdir scratch).

Worktree creation commit: `1c9836e897` (leaf HEAD at wave open).

Interfaces: `verifyContentFixReceipt(plan: unknown, receipt: unknown): void` throws `CodedError` with `.code` — the moved fail cases assert the code via try/catch, never `expect().rejects` (repo lesson: async-expect inflates awaits; these are sync throws anyway, use expect(() => …).toThrow or try/catch). Import it in the test file as `import { verifyContentFixReceipt } from "../scripts/verify-content-fix-receipt";`.

## 5. Do-not, reasons and exceptions

- Do not edit anything under `.claude/hooks/`: those tests are the leaf's planned proofs owned by A. A red planned test is a mismatch return, never a test fix.
- Do not change `verifyContentFixReceipt`'s logic or the plan/receipt CLI flags: spine.ts imports the function and production uses the CLI. Exception: none.
- Do not run `git stash` in any form: worktrees share one stash across the repo. Set work aside as a WIP commit instead; before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Do not touch `.env` or print secrets; no command line names an env file path. This unit needs no credentials.
- Commands run unattended: no interactive prompts, no poll or sleep loops; run slow commands once in the foreground with a timeout above expected run time and wait on exit. A harness denial is re-expressed inside the same grant, never routed around; if nothing permitted answers, return a mismatch with the denial text verbatim.
- Do not delete the `USAGE` failure code path for `--plan/--receipt`; only the self-test branches die.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Restated: no hooks edits because they are A's proofs; no logic change because spine and production consume the same code; no stash because it is shared; no env touching because the unit needs none; unattended commands because no human answers.

## 6. Ordered steps

1. Read the two wiring cases in `.claude/hooks/tests/verify-aliases.test.ts` so the exact expected shape is known.
2. Edit `package.json`: rewrite `test:emdash-conversion` to `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/`; delete the six subset script entries; remove `test:static-parity` from `framework:verify:rest-c` and `test:emdash-routes` from `framework:verify:rest-d`; add `test:emdash-conversion` to `framework:verify:core`'s parallel member list. Keep JSON formatting consistent (2-space indent, trailing newline).
3. Move the self-test: copy `approvedPlanItem`, `appliedReceiptItem`, `returnedReceiptItem` plus the eight scenario bodies into `content-fix-flow.test.ts` as one `describe`-less set of `test(...)` cases or a small describe block, each calling `verifyContentFixReceipt` directly (no CLI spawn). For fail cases assert the thrown message contains the RECEIPT_* code.
4. Delete `--self-test` handling, `runSelfTest`, the three builders, `expectPass`, `expectFail` from `verify-content-fix-receipt.ts`; drop `--self-test` from the header usage comment and from the `USAGE` error text if it names it (keep `--plan/--receipt` requirement intact).
5. Update `quickref.md` line 13.
6. Install deps if needed in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (only if node_modules is missing).
7. Run the commands in section 7, iterate until green.
8. Commit once: message `feat(emdash-directory-lane): directory script in verify core, subset scripts deleted, receipt self-test moved` or similar; it MUST end with trailer `Test-Change: .claude/skills/dev-build-emdash/test/content-fix-flow.test.ts moved the verify-content-fix-receipt self-test cases in-process per the brief's receipt-move requirement; existing expectations unchanged` in the final trailer block (the file is matched by the test path rule). Then `git reset --soft` is NOT needed if you made exactly one commit; if you made several, squash via `git reset --soft 1c9836e897` and re-commit once with the same message and trailer.

Advisory size: 4 files, under 25 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from your worktree root and cite the printed `check <label>: <exit> <path>` lines:

1. `akrogon run-check --name u1-wiring -- bun run test:wiring-checks`
2. `akrogon run-check --name u1-rerun -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/rerun-named-failures.test.ts`
3. `akrogon run-check --name u1-receipt-cases -- bun test --isolate --timeout=600000 -t "receipt" ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts` — note `-t` matches test titles; name your ported cases so `receipt` matches them (e.g. "receipt self-test pass-applied-plus-returned" style or one describe named `verify-content-fix-receipt self-test`). WARNING: the file's `beforeAll` boots a real local EmDash and can take several minutes; run once with timeout 900 in the foreground and wait.
4. `akrogon run-check --name u1-receipt-cli -- sh -c 'cd .claude/skills/dev-build-emdash && echo "{\"items\": []}" > /tmp/u1-plan.json && echo "{\"items\": []}" > /tmp/u1-receipt.json && bun scripts/verify-content-fix-receipt.ts --plan /tmp/u1-plan.json --receipt /tmp/u1-receipt.json'` — the CLI must still work for plan/receipt and exit 0.

## 8. Done-when, evidence and report

Done when: `bun run test:wiring-checks` is fully green in your worktree (365+ pass including the two new cases), the rerun test passes, the ported receipt cases pass, the CLI still accepts `--plan/--receipt`, and `git log` shows exactly one commit on top of `1c9836e897` with the required trailer. Report the commit id, the `check …` lines for each command, and any deviation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
