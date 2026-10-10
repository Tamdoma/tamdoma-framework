# Brief-1: obligation verification core (U1)

## 1. Goal

Rewrite `.claude/hooks/infrastructure/deliverable-verification.ts` so verification decides from declared obligations (plan D1-D4, D12): route `outputs_written`, `work.items[].output_path`, existing `handoff.outputs` checks, log-facts unit outputs plus inventory, log-exists. Delete bullet parsing and the 20-file scan. Add the triage record API and the latest-dispatch helper.

## 2. Numbered acceptance criteria

1. With a log carrying the exact #130 bullets below (both backticked files exist) and a handoff whose declared route output is missing, verification fails and names the missing declared path. The same obligations under #182 bullets and under no bullets produce the identical failed set.
2. #182 bullets (`Unchanged: \`notes.md\``, `Not written: \`outputs.json\` (no API results)`) with every declared obligation present pass.
3. A log-only batch handoff (`work.items` with `output_path`, log-facts units with `outputs`) passes only when every unit output exists; one missing fails naming it.
4. A trailing-slash directory obligation passes when the directory exists even when empty, fails naming it when missing; a nested missing file obligation fails naming it.
5. Two dispatches failing the same path yield two triage problems with distinct ids and revisions; a pass recheck for dispatch 2 deletes only its records; re-recording the same outcome merges without duplicates.
6. An `[unresolved]` template obligation and unreadable log facts yield kind=unknown records and verification fails.
7. Existing obligation files are still placeholder-scanned (one token test); the strings `extractDeliverablePathFromListItem`, `readDeliverablesCreatedPaths`, `MAX_DELIVERABLE_SCAN_FILES` are gone from the module; `bun run hooks:typecheck` is green.

#130 bullets (exact shapes; adapt roots to the sandbox):
- `` - `.spec/workspaces/website/deliverables/design/mockups/stopsol/final.html` (round 1 output, byte-identical to the base) ``
- `` - `.spec/workspaces/website/deliverables/design/mockups/stopsol/_applied-annotations.json` (new, round 1 block) ``
- `No writer deliverable touched.`

## 3. Read-first list

- `.claude/hooks/infrastructure/deliverable-verification.ts` (current, ~270 lines)
- `.claude/hooks/infrastructure/log-facts.ts` (`readLogFacts`, `contextFromHandoff`)
- `.claude/hooks/infrastructure/subroutine-registry.ts` (`loadSubroutineOutputsWrittenResult`, `substituteTemplateSegments`, `declaredOutputShape`), `handoff-route.ts` (`resolveHandoffRouteEntries`)
- `.claude/hooks/infrastructure/residue-triage.ts` (`buildTriageProblems`, `saveTriageProblems`, `residueDisposition`, `readResidueFreshness`), `hook-state-core.ts` (`TriageProblem`, `triageProblemId`)
- `.claude/hooks/infrastructure/walk-receipt.ts` (`blueprintHandoffForRecord`, pure style)
- `.claude/hooks/tests/deliverable-verification.test.ts` (rewrite target; copies `.tmp` plus `setTestSpecRoot` patterns)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy `failGate` in `.claude/hooks/posttool/skill-completion.ts` for triage-record shape.

## 4. Change list and needed interfaces

Owns: `deliverable-verification.ts`, `walk-receipt.ts` (helper only), `tests/deliverable-verification.test.ts`, plus the one posttool-core call-site line passing skillName (U2 owns the file after). Lands first; no consumed output. Shared test resources: none.

- `runDeliverableVerification(logPath, handoff, skillName): { passed, checks, failed: Array<{path, source}>, unknown: Array<{reason}> }`. Keep `checks` entries `log_exists`, `deliverable_dir`, `output.*`; one `obligation` check per unique normalized obligation path; `unknown` checks carry repair text. Keep `resolveRepoRelativePath` export and the `deliverable-verification-passed` emit string (hook-runtime-overhead asserts it).
- Obligation resolution: route entries from `resolveHandoffRouteEntries(handoff, skillName)` (direct handoff plus `route:` override resolves via the live registry; missing skill or route means zero route obligations, never throw); substitute templates with `handoff.inputs`; shape from `declaredOutputShape`; file passes on exists, directory on exists plus isDirectory; dedupe by normalized path. Fixtures: file skill `design-create-design-system` route `default` entry `finalize/brand-tokens` path `[output_path]`; directory skill `design-bootstrap-image-slots` route `manifest-only` entry `targeted/regenerate-manifest-only` path `[output_path]/06-images/pages/`.
- Dynamics: `readLogFacts(logPath, contextFromHandoff(handoff, skillName))`; `UnresolvedLogFacts` becomes an unknown check. Log fixtures need matching `skill:` and exact unit ids.
- `recordDeliverableOutcome(args: { phase, dispatchKey, skill, logPath, failed, unknown })`: fail saves one kind=checker problem per failed path (gateId `deliverable-verification`, obligation path, location `checker:deliverable-verification:<finding>`, evidence_revision finding `sha16(dispatchKey|path)`, no bindings); unknown saves kind=unknown; pass deletes deliverable problems with dispatch equal to dispatchKey only.
- `openDeliverableProblems(state, { phase, skill?, dispatch? }, fresh): TriageProblem[]`: location-prefix match plus filters plus `residueDisposition` status other than accepted.
- `latestCompletedPhaseDispatch(state, blueprint, phase): { windowKey, handoff } | null` in walk-receipt.ts: latest `opened_at` completed blueprint record for the pair; null otherwise.
- Update the posttool-core call site to pass `params.skillName`; no other posttool change.

## 5. Do-not, reasons and exceptions

- Do not touch placeholder judgment (tokens, verdict meaning): placeholder-scope owns the rule; only its input list changes. Exception: none.
- Do not write bindings, `failure_evidence`, or pending-gate entries: D9 forbids them. Exception: none.
- Do not change `evaluateVerificationDisposition` behavior, notices, or userprompt-controls: U2/U3 own them. Exception: the one call-site line above.
- Do not invent skills or registry fixtures: use the two real skills named above. Exception: mismatch with evidence when a registry read surprises you.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: placeholder rule, bindings/gates, U2/U3 surfaces, and fixture skills stay as specified unless A revises this brief.

## 6. Ordered steps

1. Rewrite `tests/deliverable-verification.test.ts` for criteria 1-7 (delete bullet-parser tests with the parser); run it red against HEAD.
2. Rewrite `deliverable-verification.ts` (criteria 1-4, 6-7); keep the file under ~400 lines.
3. Add `recordDeliverableOutcome` plus `openDeliverableProblems` and their criterion 5-6 cases.
4. Add `latestCompletedPhaseDispatch` plus one case in `tests/walk-receipt.test.ts` (extend, keep the file's style).
5. Update the posttool-core call site; run section 7; show one deliberate break turning a test red, then green.

Advisory size: about 4 files and under 16 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/deliverable-verification.test.ts
bun test ./.claude/hooks/tests/walk-receipt.test.ts
bun run hooks:typecheck
AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b bun run hooks:parity && bun run contracts:verify
```

Install deps first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

All criteria green with pasted results. Report links each criterion to its test. Commit only this chunk; end the message with one trailer per changed old test file: `Test-Change: .claude/hooks/tests/deliverable-verification.test.ts rewritten: bullet-parser tests deleted with the parser per design, cases added for <list>` and `Test-Change: .claude/hooks/tests/walk-receipt.test.ts added latest-dispatch case, no existing expectation changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
