# Brief U2: check-dilutor-liveness.md retry and verdict rules (spaced-dilutor-retry)

## 1. Goal

Implement plan decision D7: the subroutine doc `check-dilutor-liveness.md` states the new retry and verdict rules so doc and code agree. The probe now retries a timeout, connection failure or final 5xx up to two times spaced by a wait list (default 1 s then 2 s), and exhausted connection failures and timeouts read `unverified` (attest route) instead of `dead` (permanent swap). The doc currently says "one retry" and classifies timeout/connection failure as `dead` — both false.

## 2. Numbered acceptance criteria

The doc edit must satisfy brief done-criterion 5 verbatim:

1. Step 2 says the probe retries up to two times, spaced by the wait list, on timeout, connection failure or final 5xx. (The exact words "up to two retries" must appear — a test asserts this fragment.)
2. Step 3 says timeout and connection failure read `unverified`. (A test asserts `timeout` and `unverified` appear in the same sentence/line context.)
3. Step 3 says `dead` covers the other non-2xx statuses except 401/403/429, persistent 5xx, redirect loop, hop limit and an invalid redirect Location.
4. Outputs name `error_code` among the per-URL evidence. (A test asserts the fragment `error_code` appears.)
5. The Halt Conditions section already routes `DILUTOR_LIVENESS_UNVERIFIED` to attest-dilutor and `DILUTOR_LIVENESS_FAILED` to predeploy-dilutor-swap — keep it unchanged and confirm it stays accurate.

You write and edit no test. You edit exactly one file.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — the file you edit, Steps 2-3 and Outputs.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1108-1300` — read for ground truth of the verdict mapping (do not edit it; unit U1 owns it).
- The file's existing style: terse clauses, semicolon-joined classifications. Match it.
- `ponytail.md` rules: smallest correct edit, no rewording beyond the stale claims.

## 4. Change list and needed interfaces

File you own: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`.

Current stale text (Step 2): "Probe every distinct `pages[].dilutors[].url` with one direct HTTP GET: bounded redirect hops, a timeout per attempt, and one retry on timeout, connection failure, or final 5xx."

Current stale text (Step 3): "`cf-mitigated: challenge` header on any status, or a final 401, 403, or 429: unverified. / Any other non-2xx status, timeout, connection failure, redirect loop, or hop limit: dead."

Change them to state:
- Step 2: the probe retries up to two times — up to two retries — spaced by the wait list (default 1 s then 2 s), on timeout, connection failure or final 5xx; other outcomes are not retried.
- Step 3: challenge header or final 401/403/429: unverified. Timeout and connection failure after the last attempt: unverified. Dead covers the other non-2xx statuses except 401/403/429, persistent 5xx, redirect loop, hop limit, and an invalid redirect Location.
- Outputs: per-URL evidence lists url, final url, status, attempts, citing pages, `attested_at` when covered — add `error_code` (the socket error code on a connection failure).

Keep the rest of the file byte-identical: frontmatter, Purpose, Inputs, Step 1, Step 4, Step 5, Halt Conditions.

Chunks that must land first: none. Shared test resource: none. Consumed output of other units: none — the doc text is fixed by the design, not by U1's implementation. Creation commit: `a178771431a69bf6f449c3f6c729fcf964da0ad2` (the leaf test commit on base 044c006479; your worktree is detached there).

## 5. Do-not, reasons and exceptions

- Do not edit any test file or any `.ts` file: tests and code are owned elsewhere; a red test is a mismatch returned to A. Exception: none.
- Do not reword the Halt Conditions section or any unstale line: the rest of the file already reads true, and pointless rewording makes review harder. Exception: none.
- Do not mention implementation identifiers (`DILUTOR_RETRY_WAITS_MS`, `AuditProbeOptions`): the doc describes behavior for operators and agents, not internals. Exception: "the wait list" as a named concept is required because the criterion demands it.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Do not stop processes by command-line pattern: it matches other workers' runs. Exception: `akrogon stop-run <run-id>` for a run you started.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.

Restated: one file only, only the stale lines, no internals in the doc, stash forbidden because shared, process stops through akrogon stop-run, scope changes come back as a mismatch.

## 6. Ordered steps

1. Read the subroutine doc and the probe section of audit-core.ts.
2. Edit Steps 2-3 and Outputs per section 4.
3. Run the command in section 7 and confirm the doc-rule test passes (other tests in the file may fail — unit U1 owns the code they exercise; report their state but do not act on it).
4. Commit in one commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run from your worktree root:

```
akrogon run-check --name u2-docrule -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts -t "states the retry and verdict rules"
```

That one test must pass. If `-t` filters nothing (bun version difference), run the file without `-t` and report the doc-rule test's result. `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

Done when every acceptance criterion holds and the doc-rule test is green on your committed change. Commit once, message per repo convention (`git log --oneline -10`), no `Test-Change:` trailer needed since you change no test file. Return the commit ID with the report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
