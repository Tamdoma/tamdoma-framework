# Implementation brief 2 — U2: assembly veto deletion (PROVIDER_WEBSITE_LINKED removal)

You are worker U2 of leaf `provider-site-citations` (brief: keep every ranked provider's site and the client's site out of citations; delete the assembly veto that duplicated this rule badly). Worktree: `/home/ivan/.akrogon/worktrees/framework/provider-site-citations-u2` (detached HEAD, creation commit in section 4). The leaf's `plan.md` lives outside the worktree at `/home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/plan.md`; its decision D11 and criterion-4 checklist are binding. The essential facts are copied below.

## 1. Goal

Delete the `PROVIDER_WEBSITE_LINKED` assembly veto and all its plumbing (plan decision D11), move its remedy sentence into `outbound_link_unplanned`, keeping `OUTBOUND_LINK_UNPLANNED` and `PROVIDER_LINK_WRONG_TARGET` as the surviving refusals. Done-criterion proven by this unit: C4 (assembly refusal + remedy + complete code deletion).

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` exits 0.
2. `bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts` exits 0.
3. `bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` exits 0.
4. `grep -rn "PROVIDER_WEBSITE_LINKED\|provider_website_linked\|providerByWebsiteHost" .claude/` prints nothing (the retired-codes guard in finding-records.test.ts uses concatenated literals, so no self-match survives).

Tests are already committed at HEAD and are LOCKED: you write and edit no test. A test that is wrong or stays red once your code is correct returns a mismatch to A, never a test fix.

## 3. Read-first list

- `plan.md` at the path above (decision D11, criterion-4 checklist)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — around line 670 (code list), line 927 (`providerByWebsiteHost` construction), line 958 (threading into `assertPageLinks`), lines 1284-1307 (the veto block)
- `.claude/skills/write-satellite-content/scripts/finding-records.ts` — line 43 (the `provider_website_linked` record), line 56 (the `outbound_link_unplanned` record)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (touch nothing outside them): `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `.claude/skills/write-satellite-content/scripts/finding-records.ts`. No chunks land before you. No shared test resources (tests scratch under `os.tmpdir()`). Creation commit: `5935c477c894c20a1c410c282cc9ed6f62e1963b` (verify with `git log --oneline -1`).

Binding facts copied from plan.md D11:

- Remove `PROVIDER_WEBSITE_LINKED` from `CLAIM_BINDING_FAIL_CODES` (line ~670).
- Remove the `providerByWebsiteHost` helper map: its construction in `assertClaimBindings` (~line 927), its threading into `assertPageLinks` (~line 958), the type entry in the maps parameter (~line 1284), and the veto block (~lines 1306-1307: the `if (targetHost !== null && maps.providerByWebsiteHost.has(targetHost) && ...)` check and its throw).
- Keep `urlHost` — it still feeds `sentenceCredit`; other callers exist in the same file.
- In `finding-records.ts`: delete the `provider_website_linked` record (line 43) and move its remedy sentence verbatim into the `outbound_link_unplanned` remedy. Current `outbound_link_unplanned` remedy is `absolute links only to planned dilutors, the planned client URL, or dossier profile URLs.` — the moved sentence is `cite the provider's website host in plain text, no link.` The finding-records test asserts the remedy contains the sentence; read the test's exact expectation before composing the merged remedy and match it (natural concatenation, both sentences present).
- Do NOT touch any test file. The re-pointed tests already expect the post-deletion behavior: provider-named anchors to provider sites throw `PROVIDER_LINK_WRONG_TARGET`, non-provider anchors throw `OUTBOUND_LINK_UNPLANNED`, and readable-outbound-links-e2e AC5.2 expects `outbound_link_unplanned`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are the locked acceptance proof; a red planned test with correct product code is a mismatch returned to A. Exception: none.
- Do not touch anything under `arch-discover-providers/` — worker U1 owns those in parallel. Exception: none.
- Do not weaken or remove `OUTBOUND_LINK_UNPLANNED` or `PROVIDER_LINK_WRONG_TARGET` — they are the surviving refusals the criterion depends on. Exception: none.
- Do not touch `satellite-ledger.ts`, `resolve-gate.ts`, `audit-core.ts`, `workflow/scripts/` — design exclusions, sibling issues.
- Never run any `git stash` subcommand — every worktree shares one stash; to check base behavior use a second worktree of the base. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` then make the unit's returned commit once.
- Run commands unattended: nothing that waits on a human, no poll/sleep loops; a slow command runs once in the foreground with the tool timeout above its expected time; re-express harness denials inside the same grant, never around secrets; name no env file path on a command line; a missing undeclared value is a mismatch.
- Never stop a process by command-line pattern (`pkill -f` etc.) — the pattern matches other leaves' runs. Use `akrogon stop-run <run-id>`.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `cd` into your worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read content-weaver-contract.ts around the four sites named above and finding-records.ts whole; read the test expectations in content-weaver-contract.test.ts and finding-records.test.ts (read-only) so the merged remedy matches.
3. Make the deletions and the remedy move.
4. Run the three targeted test commands until green. The e2e is minutes-scale: run with a 15-minute tool timeout in the foreground.
5. Run the grep (criterion 4) and confirm it prints nothing.
6. Commit as ONE commit on the detached HEAD with message `feat(provider-site-citations): delete the PROVIDER_WEBSITE_LINKED assembly veto` (or similar honest summary). No Test-Change trailer needed — you change no test files.

Advisory size: 2 files, under 40 turns.

## 7. Commands

Targeted tests (run only these, never the full suite, never `akrogon verify`):

- `akrogon run-check --name u2-weaver-contract -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
- `akrogon run-check --name u2-finding-records -- bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts`
- `akrogon run-check --name u2-e2e -- bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`

## 8. Done-when, evidence and report

Done when all three commands exit 0 on your committed work and the grep is empty. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` lines. Report back with `hc send` using the template instructions, ending with these four fill-in lines plus your commit ID:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing run-check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
