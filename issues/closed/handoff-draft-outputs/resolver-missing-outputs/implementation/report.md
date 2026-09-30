# Implementation report: resolver-missing-outputs

Base: `7025ba6787cbb129d131ebc6fe745ae3f29ca93a`
Head: `6a39d4174fd750c65bfc53edeadb29ccd088b113`
Branch: `resolver-missing-outputs` (4 commits: U1 core, U2 docs, U3 tests, checksums)

## Changed files and reasons

- `.claude/hooks/types/contracts.ts` — add `'handoff_contract'` to `ResolverSource` (D5 source).
- `.claude/hooks/validation/validate-handoff-schema.ts` — export `getRequiredOutputKeys` (D1); `validateHandoffOutputs` calls it with byte-identical messages (D3).
- `.claude/hooks/infrastructure/handoff-resolver.ts` — import the shared function; append D5 fields + D6 steps after the overlay throw (D4).
- `.claude/hooks/tests/handoff-resolver.test.ts` — 16-row parity table (D8), preserve/partial/non-existent (D9), status tests (D10), explicit outputs on all 19 RESOLVED fixtures (D11).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — both outputs on bind-trio drafts (D11).
- `.claude/workflow/orchestrator/handoff-drafting.md` — Outputs paragraph with `provide_output` + Step 5 rule (D12).
- `.claude/workflow/orchestrator/input-resolution.md` — `deliverable_path` example becomes directory `deliverable_dir` (D12).
- `.claude/hooks/checksums.json` — surgical entries for the 5 hook files only, via `generateChecksum` (D13).

Worker commits: U1 `eb59369`, U2 `bbccf37`, U3 `b5a1812`, checksums `6a39d41`. All worker worktrees removed before the full suite.

## Commands run

All from leaf worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/resolver-missing-outputs`.

### Lane changed tests after each pick (seconds each)

`AKROGON_BASE=7025ba6787cbb129d131ebc6fe745ae3f29ca93a bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Result after U1, U2, U3 picks: `17 pass 0 fail` parity, `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only). Exit 0.

### Typecheck (seconds)

`bun run hooks:typecheck`

Result: `tsc --noEmit -p tsconfig.hooks.json`, exit 0.

### Validator test, zero edits (seconds)

`bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`

Result: `293 pass 0 fail`, exit 0.

### Resolver tests (seconds)

`bun test ./.claude/hooks/tests/handoff-resolver.test.ts`

Result: `87 pass 0 fail / 439 expect() calls`, exit 0. Includes 16 parity rows, 3 preserve, 2 status. Artifact: `implementation/u3-verify.log`.

### Replay tests (19s, sized minutes)

`bun test ./.claude/hooks/tests/phase-advance-replays.test.ts`

Result: `48 pass 0 fail / 357 expect() calls`, wall 19.37s, exit 0.

### Contracts (seconds)

`bun run contracts:verify`

Result: `contracts: ok`, exit 0.

### Full suite (minutes)

`bun run hooks:verify`

Result: `1995 pass 0 fail / 11452 expect() calls` across 127 files (selftest 87.49s), parity `17 pass`, context scan PASS, mojibake PASS, image-prop PASS. Wall `1m31.874s` real. Exit 0.

### Doc greps (seconds)

- `grep -n provide_output .claude/workflow/orchestrator/handoff-drafting.md` → line 38 hit, exit 0.
- `grep -n deliverable_dir .claude/workflow/orchestrator/input-resolution.md` → line 204 hit, exit 0.
- `grep -rn deliverable_path .claude/workflow/orchestrator/input-resolution.md` → no hit, exit 1 as expected.

### Checksums (seconds)

Surgical script importing `generateChecksum` for the 5 touched hook files only. Diff shows exactly 5 changed entries, no `_generated` bump, no reorder. Verified with `git diff` on `checksums.json`.

### CLI proof C8 (seconds each)

`bun .claude/hooks/infrastructure/handoff-resolver.ts draft cast-draft-changelog --mode direct`

Exit 0. Artifact: `implementation/cli-no-overlay.json`. Output:

```json
{
  "status": "MISSING",
  "draft_handoff": {
    "$schema": "handoff-v1",
    "id": "4cad88b4-d6d8-4e76-8fdc-2244a083efa9",
    "mode": "direct",
    "skill": "cast-draft-changelog",
    "inputs": {}
  },
  "resolved_fields": [],
  "ambiguous_fields": [],
  "missing_fields": [
    {
      "key": "outputs.log_path",
      "status": "MISSING",
      "source": "handoff_contract",
      "verification_required": false
    },
    {
      "key": "outputs.deliverable_dir",
      "status": "MISSING",
      "source": "handoff_contract",
      "verification_required": false
    }
  ],
  "verification_actions": [],
  "orchestrator_next_steps": [
    {
      "type": "provide_output",
      "field": "outputs.log_path",
      "message": "Supply outputs.log_path via --existing-handoff or --overlay per invoke-contract Step 5; the destination need not exist yet. Ask the user only when no authorized destination exists."
    },
    {
      "type": "provide_output",
      "field": "outputs.deliverable_dir",
      "message": "Supply outputs.deliverable_dir via --existing-handoff or --overlay per invoke-contract Step 5; the destination need not exist yet. Ask the user only when no authorized destination exists."
    }
  ]
}
```

With overlay `implementation/cli-full-overlay-input.json` (`{"outputs": {"log_path": ".spec/test/logs/path-policy.md", "deliverable_dir": ".spec/test/deliverables/"}}`):

`bun .claude/hooks/infrastructure/handoff-resolver.ts draft cast-draft-changelog --mode direct --overlay <file>`

Exit 0. Artifact: `implementation/cli-with-overlay.json`. Output:

```json
{
  "status": "RESOLVED",
  "draft_handoff": {
    "$schema": "handoff-v1",
    "id": "175fb5bb-28a6-4eda-bc1d-442f2ced2e3a",
    "mode": "direct",
    "skill": "cast-draft-changelog",
    "inputs": {},
    "outputs": {
      "log_path": ".spec/test/logs/path-policy.md",
      "deliverable_dir": ".spec/test/deliverables/"
    }
  },
  "resolved_fields": [],
  "ambiguous_fields": [],
  "missing_fields": [],
  "verification_actions": [],
  "orchestrator_next_steps": []
}
```

## Worker returns folded

- U1: core code, typecheck/parity/contracts/validator-test green, CLI MISSING then RESOLVED, resolver test expected red (20 fail) before U3. Log: `implementation/u1-verify.log`.
- U2: docs only, parity/contracts green, greps hit. Log: `implementation/u2-verify.log`.
- U3: 16-row table with literal expectations, preserve + status tests, 19 + 1 fixtures repaired, both test files green. Log: `implementation/u3-verify.log`.

## Known limitations

Whitespace-only output values count as present (falsy check mirrors the validator). Tightening needs a validator acceptance change, forbidden by the design. Same as plan open limitation.

## Unverified criteria

None. C1-C10 all verified with commands above.
