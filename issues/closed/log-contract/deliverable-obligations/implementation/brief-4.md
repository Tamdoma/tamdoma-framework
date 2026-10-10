# Brief-4: docs and selftest fallout (U4)

## 1. Goal

Update the two docs the plan names (D11) and clear any selftest fallout left by U1-U3, so the leaf lands with docs matching behavior and the suite green. Starts from the lane HEAD with U1-U3 landed.

## 2. Numbered acceptance criteria

1. `.claude/workflow/orchestrator/verification.md` describes the declared-obligation checks (route, unit, handoff, log-facts dynamics, log) with no bullet-format or 20-file-scan language.
2. `.claude/workflow/orchestrator/interaction-checkpoints.md` qualifies A-approval: approval is refused naming phase plus failed checks while verification failures are unresolved.
3. Every passing mention of deliverable verification in concepts.md, phase-lifecycle.md, system-diagrams.md, validation.md, batching.md, parallel.md, handoff-schema.md, extension-composition.md is grepped and either accurate or fixed in the same pass.
4. `bun run hooks:selftest` is fully green; any red is fixed in the test when the old expectation contradicts the brief, else returned as a production regression.
5. If a touched file is covered by checksums.json, the entry is regenerated after the final edit.

## 3. Read-first list

- `.claude/workflow/orchestrator/verification.md`, `interaction-checkpoints.md`
- `issues/open/log-contract/deliverable-obligations/brief.md` (the outcomes old expectations must contradict before they change)
- The U1-U3 diff on the lane (`git diff AKROGON_BASE...HEAD`, base 495ef81382c71efdce5e5c8152909bef77c7bf7b)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy the smallest doc wording already in verification.md; no new doc structure.

## 4. Change list and needed interfaces

Owns: the two docs above plus test fallout in existing test files. Lands after U1-U3; consumes their landed diff. Shared test resources: none.

- Rewrite only the deterministic check list in verification.md; one-line qualifier in interaction-checkpoints.md near the A-approval claim.
- An existing assertion, fixture, or recorded output changes only with a cited brief outcome it contradicts (record the citation in the report and the trailer); production regressions are returned, not patched.
- Run the full selftest; fix reds in owned test files; regenerate checksums only for covered touched files.

## 5. Do-not, reasons and exceptions

- Do not touch production code: fallout from production behavior is returned as a regression with failing output. Exception: none.
- Do not touch skill log templates or log-facts-reader surfaces: another leaf owns them. Exception: none.
- Do not reword docs beyond stale claims: minimal diffs only. Exception: none.
- Do not weaken or delete a guarding test without naming the surviving test that catches the same bug. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: production code, sibling surfaces, doc scope, and test strength stay as specified unless A revises this brief.

## 6. Ordered steps

1. Edit the two docs (criteria 1-2); grep the eight pass-mention docs and fix stale claims (criterion 3).
2. Run the full selftest; triage reds into test fallout (fix with citation) versus production regression (return) (criterion 4).
3. Regenerate checksums when covered (criterion 5); run section 7.

Advisory size: about 4 files and under 12 turns.

## 7. Commands

```
bun run hooks:selftest
bun run hooks:typecheck
AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b bun run hooks:parity && bun run contracts:verify
```

Install deps first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

All criteria green with pasted results. Report links each fix to its citation. Commit only this chunk with one `Test-Change:` trailer per changed old test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
