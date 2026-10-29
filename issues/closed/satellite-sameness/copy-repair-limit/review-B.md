# Review B: copy-repair-limit

Date: 2026-10-28. Phase: check.review. Verdict: **ready**.

Base: `7ed70ac92334aa2478378b756869d587391290cf`.
Reviewed head: `639c5115e0e87595cf6f8c118eb2b7cab6ad07ef`.

## Findings

No Fixes, Nits, unresolved questions or operator actions.

Reviewed the whole implementation against brief criteria 1–4, design exclusions, plan decisions/checklist, and the implementation report. Both functions and call sites are removed, eliminating the stale per-page state mechanism rather than adding an exception. The optional schema field and exported legacy type remain. The remaining ledger reads and update-cycle writer are unchanged. No other production consumer of the removed mechanism remains.

The changed verify instructions now refer to `/.claude/skills/_shared/common-boilerplate.md#halt-protocol`, whose existing rule bounds repair rounds per check per artifact. This matches the locked decision to use prose rather than a mechanical counter. The referenced file and section exist. No AREA.md changed or was deleted.

The head advanced during review from `3ea8aab28` to `639c5115e`; I independently reviewed the additional commit, which only makes the shared-protocol reference canonical. The implementation report still names the earlier head. This does not leave a verification gap: current C4 evidence and the current-tree verification receipt are recorded below. No implementation files or commits were created by B.

## Verification evidence

All cited logs were read back using `akrogon log`.

- E1: Whole diff, commits and trailers: `check b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/copy-repair-limit/implementation/check-b-diff-1793225602781-4103179.log`. Additional head diff: `check b-head-refresh: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/copy-repair-limit/implementation/check-b-head-refresh-1793225634211-4115746.log`.
- E2: C1–C3 use the planned command, `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. `check c123-inert-rows: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/copy-repair-limit/implementation/check-c123-inert-rows-1793225467843-4032821.log` shows the actual `VERIFY_COPY_REPAIR_LIMIT` failure on the recorded page. After removal, `check c123-inert-rows: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/copy-repair-limit/implementation/check-c123-inert-rows-1793225540347-4064230.log` shows 71 passing tests, including the legacy-row scenario. The test checks a paragraphs repair, the unchanged legacy row, absence of rows on the other flagged site, and schema validity. It runs the real verify entry point and emitter without mocking either. Its test, helpers, fixtures and exercised runtime code have not changed since that green run.
- E3: C4 uses the planned command, `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`. `check c4-verify-doc: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/copy-repair-limit/implementation/check-c4-verify-doc-1793225472601-4038202.log` shows the old halt reference failing. The current document passes all 5 tests: `check c4-verify-doc: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/copy-repair-limit/implementation/check-c4-verify-doc-1793225613714-4104598.log`. I also inspected the actual round-bound statement and shared protocol, beyond the string assertions.
- E4: B ran `akrogon verify` on the reviewed head, exit 0: `reuse receipt 16d260a9-d968-40b9-a8d5-711a4905b97c tree=4f44f8965bfa26965729285cd48040e6062e123b`. The current configured check is covered. Its kept log, `implementation/check-cheap-1793225636302-4105590.log`, was read back. No configured test, proof command or runner configuration was skipped, filtered or disabled by this diff. No proof-command correction, live/model stage or grant is involved.

## Test-Change trailers

Both existing test paths match the installed `src/test-files.ts` rule. Commit `7408703e1fd40296d6684d9a76a1a18961b5efba` contains:

```text
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts deletes the obsolete lifetime-limit test (both halves assert the removed mechanism) and adds the inert-legacy-rows case proving criteria 1-3
Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts adds the verify.md HALT-Protocol assertion proving criterion 4; no existing expectation changed
```

Both are justified by design's explicit retirement of the lifetime halt and same-body exception, plan D4/D5, and brief criteria 1–4. The former halt expectations are obsolete under that decision. Other copy-gate, freshness and routing regression tests remain. No later commit changes a test, helper or fixture. No reusable Nit remains to record.
