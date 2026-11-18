# Review B: resolver-synopsis

Date: 2026-11-18
Phase: check.review (initial, blind)
Base: `f00123a1a3dafd9af4c131e78b65db7a0b23cadf`
Reviewed head: `ff3728a9f97b3a34486d079746ddc73a0c07dd47`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions.

The four-file diff implements D1–D5 without widening scope. The drafting synopsis matches the resolver usage and all four `readJsonFile` operands at `.claude/hooks/infrastructure/handoff-resolver.ts:1284–1287`. A live directory search confirms that `handoff-drafting.md:11` is the only full flag synopsis in `.claude/workflow/orchestrator/`. Both replacement pointers reach its existing `## Resolver Command` section. The `parallel.md:108` worked example remains unchanged and explicitly uses an overlay file. The input-resolution compatibility paragraph and report-consumption table remain intact. Read the affected runbooks, resolver CLI implementation, reference index and workflow/hooks area entries. No AREA.md changed.

The renamed no-argument CLI test retains its spawn and all three assertions verbatim: non-zero status, empty stdout, and the fixed usage flag on stderr. Only the three-runbook literal loop was removed, as the brief and design require. No replacement prose test or resolver error path was added.

## Verification evidence

Read the implementation report and the following preserved logs through `akrogon log`; matched their results with `issues/timings.jsonl`:

- `check c1-stale-json-flags: 1 implementation/check-c1-stale-json-flags-1795005060666-1120044.log`: empty output, the planned successful absence observation.
- `check c1-synopsis-homes: 0 implementation/check-c1-synopsis-homes-1795005060669-1120045.log`: only `.claude/workflow/orchestrator/handoff-drafting.md`. Independently read the two pointer sites and searched the live directory for all command forms. The plan's predicted grep listing was inaccurate, but the report explicitly explains the actual output and the required single-home outcome holds. No proof command was corrected or substituted.
- `check c1-overlay-run: 0 implementation/check-c1-overlay-run-1795005062801-1120626.log`: the documented local CLI form carries `https://example.test/` into `draft_handoff.inputs.target_url`, with source `user_overlay`. The report's unrelated missing fields do not affect this criterion.
- `check c2-resolver-test: 0 implementation/check-c2-resolver-test-1795005077878-1123587.log`: 125 pass, 0 fail, including the renamed CLI test, using the exact planned `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` command.
- Read the earlier C2 failure log (missing `js-yaml`) and the setup log. The subsequent whole-file green run supersedes that incomplete run. All proof runs follow the reviewed commit's timestamp, and there have been no later changes to tests, helpers, fixtures or configuration.
- Configured verification ran through `akrogon verify`: run `c958ef2e-a87d-4b29-8b7d-9e75c5b51486` records the reviewed SHA and base. Its `cheap` command is the configured `bun run framework:verify:cheap`, after locked setup and the module guard. `check cheap: 0 implementation/check-cheap-1795005102211-1124422.log` agrees with the timings record and report. No planned test or runner configuration was skipped, filtered or disabled by the diff.

The existing saved evidence is current and sufficient. No checks were rerun, no covered operations were launched, and no code was edited. `grants: []` matches the local operations and logged activity. The worktree is clean and the diff has no whitespace errors. No lesson removals or reusable Nits occur in this review.

## Test-Change trailers

One trailer in `f00123a1a3dafd9af4c131e78b65db7a0b23cadf..HEAD`, on commit `ff3728a9f97b3a34486d079746ddc73a0c07dd47`:

> Test-Change: .claude/hooks/tests/handoff-resolver.test.ts removed the three-runbook doc-literal loop per leaf resolver-synopsis design (one synopsis home, behaviour check stays); no existing expectation kept

Accepted against the brief's What and design's binding decision to delete precisely that loop and retain the CLI assertions. This is the sole changed existing test file matched by `src/test-files.ts`; the trailer covers it. The diff confirms that the CLI expectations remain unchanged despite the trailer's final wording.

## Merge attempt 2026-11-18

Attempt: `5bc92940-4014-4c2f-ac13-6965dbd8fae0`. Applied rebase target: `880ef39beb11a3e85687142148f1463143291efc`. Prior reviewed head: `ff3728a9f97b3a34486d079746ddc73a0c07dd47`. Rebased tested head/top: `56b27e4d374ad28092e91a10647b7547f9c791b1`.

The worktree is clean. `git range-diff f00123a1a3dafd9af4c131e78b65db7a0b23cadf..ff3728a9f97b3a34486d079746ddc73a0c07dd47 880ef39beb11a3e85687142148f1463143291efc..56b27e4d374ad28092e91a10647b7547f9c791b1` reports the one leaf commit equivalent (`=`). The current base-to-head diff remains limited to the four reviewed files.

The command's land run `db7b6716-e552-404b-836d-2bde5d0a9176` ran `akrogon verify --attempt 5bc92940-4014-4c2f-ac13-6965dbd8fae0` on this target/head. Its configured merge command was exactly `bun run framework:verify`, which exited 1. Evidence: `verify verify: 1 implementation/check-verify-1795014603170-987208.log`, read with `akrogon log`; run metadata under `/home/ivan/.akrogon/verify-passes/db7b6716-e552-404b-836d-2bde5d0a9176/record.yaml`.

Failure: `test:satellite-update-discard` (`bun test --isolate ./.claude/skills/admin-satellite-discard/test/`) reported `approve --from-recorded-intent > a cycle needing purchase caps refuses PURCHASE_CAPS_MISSING` timed out after 5000ms (5034.48ms). The runner killed a dangling process, then reported empty stderr instead of `PURCHASE_CAPS_MISSING` at `intent-approve.test.ts:145`. Its own summary was 51 pass, 1 fail, 1 error; the outer suite completed with exit 1. The affected fixture invokes the satellite approval script, and this leaf changes only resolver documentation plus removal of the runbook-literal loop in its test. No touched file or plausible causal connection to that timeout exists in the rebased leaf diff.

Started the required one unchanged-head retry: `akrogon verify --attempt 5bc92940-4014-4c2f-ac13-6965dbd8fae0`, run `93fce88a-3579-4b4d-beba-cb858c3dfdfd`. No code repair or expectation change made.

Retry result: **green**, exit 0, same tested head `56b27e4d374ad28092e91a10647b7547f9c791b1`. Evidence: `verify verify: 0 implementation/check-verify-1795015320912-1320871.log`, read back through `akrogon log`, and `verify merge 56b27e4d374ad28092e91a10647b7547f9c791b1: green`. The original satellite approval case passed in 1821.95ms, and the retained resolver CLI test passed in 84.04ms. Disposition: **inconsistent** original run, with both logs recorded above. No known-red cover or base-red filing is appropriate after a green retry. No repair commits, changed expectations, paid operations or live mutations were needed.

`akrogon phase resolver-synopsis merged --slot B --check --attempt 5bc92940-4014-4c2f-ac13-6965dbd8fae0` returned `ok`. Gathered the standalone completion owner's `ISSUE.md` and sole leaf brief. Proceeding to the command-owned push of the tested head.
