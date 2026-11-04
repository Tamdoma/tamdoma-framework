# Review B: transcript-hook-trailers

Date: 2026-11-01. Phase: check.review. Verdict: **ready**.

Base: `96998448691a551a577187c5fa1bb36202e498c9`.
Reviewed head: `72bfb6e2cd4424e224f8eb6c9546d985bcd8fb73`.
Worktree clean. Initial review performed blind, without reading the peer's review.

## Findings

No Fixes or Nits. No operator actions.

The whole three-file diff matches the brief, locked design and plan. `isHookTrailer` accepts only attachment entries with an object payload and a string subtype beginning `hook_`. The reverse scan stops at the first other attributed entry, preserving its original index and timestamp. An empty transcript or one containing only hook trailers has no terminal candidate. User and assistant entries cannot be skipped.

Both production callers in `recheck-completion.ts` use this same selection: the absent-child proof reads `terminal`, and the pre-ledger worker route reads `handbackMessage`. Launch scanning, notice matching, offer resolution, handback correlation and worker refusal rules are unchanged. The shared change removes the reported obstruction without editing either caller or the sibling supersession behavior.

Grounding: opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, the terminal-rule comments and both callers. The terminal-rule comments describe the change accurately. No external documented behavior changed. No `AREA.md` or index changes are in the diff. The real `hook_success` entry at `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl:20` confirms the attachment envelope used by the seeded #513 variants.

Inspection evidence, retained and read back with `akrogon log`:

- `check review-b-scope: 0 implementation/check-review-b-scope-1793516253506-886395.log`
- `check review-b-contracts: 0 implementation/check-review-b-contracts-1793516260796-890422.log`
- `check review-b-receipt: 0 implementation/check-review-b-receipt-1793516301944-912319.log`

## Criterion and test evidence

All cited proof logs were read through `akrogon log`. The new tests run the real `recheck-completion.ts` process against temporary seeded state and transcript files. No unit under test is mocked.

| Criterion | Evidence on reviewed head | Judgment |
|---|---|---|
| C1: handback plus hook trailers completes the child dispatch | `check trailer-c1: 0 implementation/check-trailer-c1-1793516156097-832431.log` | Both suspended and deferred routes complete, with passed outcome and one recovered-child proof carrying the handback timestamp. |
| C2: assistant tool_use plus trailers refuses | `check trailer-c2: 0 implementation/check-trailer-c2-1793516158984-833598.log` | Both routes refuse and leave completion unset. |
| C3: another trailing entry still decides | `check trailer-c3: 0 implementation/check-trailer-c3-1793516159288-833706.log` | The user-message and non-hook attachment variants both refuse. |
| C4: worker route gets the skip and retains its own-handback refusal | `check trailer-c4: 0 implementation/check-trailer-c4-1793516161743-834312.log`; `check trailer-c4b: 0 implementation/check-trailer-c4b-1793516161983-834599.log` | The handback completes and drains deferral with verified CLI evidence. An end_turn reply still refuses for lacking its own final handback. |

Fail-before evidence on the base product code:

- `check trailer-c1: 1 implementation/check-trailer-c1-1793515904581-663599.log` names the child and the brief's nonterminal refusal.
- `check trailer-c4: 1 implementation/check-trailer-c4-1793515913696-664309.log` reports the worker's own-handback refusal.

Deliberate-break evidence:

- `check trailer-t0-violation: 1 implementation/check-trailer-t0-violation-1793515974840-673944.log` shows C2 failing when a tool_use ending is accepted.
- `check trailer-t1-violation2: 1 implementation/check-trailer-t1-violation2-1793516012369-676314.log` shows C3 failing when the scan skips the intervening user message.
- `check trailer-t1b-violation2: 1 implementation/check-trailer-t1b-violation2-1793516012560-676417.log` shows C4b detecting the changed worker refusal when an earlier handback is selected.

The plan's five proof commands match the report. The `-t trailer-c4` filter also runs `trailer-c4b`, as its log confirms. Tests were last changed in `cffad525e687ed613587ed676d12e75d0e8958cb`; the product fix is the following commit, and every reported green proof runs after it. No helper, fixture, runner, dependency or config changes invalidate those runs. No existing assertion or regression case was removed or weakened. No proof-command correction was needed.

## Required checks

`akrogon verify` returned exit 0 during this review and reused receipt `deb28813-54d7-4560-b607-c2dc42b229c8` for tree `c5cd82a3e13b544d78c600f3804b28fdce11e4f0`.

The receipt records the reviewed head, successful setup, completed timestamps and exit 0 for `bun run framework:verify:cheap`. Its log was read through `akrogon log`: `check cheap: 0 implementation/check-cheap-1793516205867-841568.log`. It includes successful hooks typecheck and the configured checks. No known-red exception or retry is needed. No full suite was rerun without cause.

One exploratory inspection (`review-b-docs-tests`) exited 1 because it searched a nonexistent `scripts/framework-verify*` glob and found no receipt-named file under implementation. This was a discovery error, not a test or configured check failure. The corrected inspection (`review-b-verification-records`) exited 0, and the actual receipt was located and validated above.

## Test-Change trailers

Target/base through HEAD has two trailers, both in `cffad525e687ed613587ed676d12e75d0e8958cb`:

```text
Test-Change: .claude/hooks/tests/pruned-child-replay.test.ts — trailer-c1/c2/c3 variants and cases for done-criteria 1-3
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts — trailer-c4/c4b worker-path cases for done-criterion 4
```

Both paths match `src/test-files.ts` in akrogon. Each trailer cites the leaf outcomes its additive tests exercise, and the source mapping is accurate. Neither file changes an old expectation. The product commit changes no test path.

## Disposition

Ready. All done-criteria have current passing evidence, required verification is green, and no reusable Nit remains to record.

## Merge attempt 2026-11-01

Attempt: `5432c542-07f0-4282-ab4f-3fa1d08a521c`.
Rebase target: `c87869b334d1c86df8797cfb614a80bf6b4cceda`.
Prior reviewed base/head: `96998448691a551a577187c5fa1bb36202e498c9` / `72bfb6e2cd4424e224f8eb6c9546d985bcd8fb73`.
Applied and tested top: `cefeb208bca4842aec4bdd55bf9b75f1e967fca9`.

`git range-diff 96998448691a551a577187c5fa1bb36202e498c9..72bfb6e2cd4424e224f8eb6c9546d985bcd8fb73 c87869b334d1c86df8797cfb614a80bf6b4cceda..cefeb208bca4842aec4bdd55bf9b75f1e967fca9` reports both commits unchanged (`=`). Worktree is clean. No rebase, fetch, repair or commit performed by B.

Rebase evidence, read back: `check merge-b-rebase: 0 implementation/check-merge-b-rebase-1793518243977-2212112.log`.

The command's merge verify run `314b5861-b32b-4d86-86c8-14a1682258ad` completed with setup 0 and command `bun run framework:verify` exit 1. Read its log through `akrogon log`: `implementation/check-verify-1793518216768-2023730.log`.

The failing nested command is `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` (package script `test:satellite-update-discard`). It ran 50 tests, with 46 passing and these four failing:

- F1: `discard envelope > repairs.json is deleted, restored review bytes equal the snapshot, and approve then fails envelope-invalid`.
- F2: `approve --from-recorded-intent > approves on full match, consumes the intent in the same run, and a rerun is a no-op success`.
- F3: `approve --from-recorded-intent > a failing re-review envelope refuses with the envelope error and leaves gate plus intent`.
- F4: `approve --from-recorded-intent > a cycle needing purchase caps refuses PURCHASE_CAPS_MISSING`.

Representative observed refusal: `SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30`.

Cause judgment: no plausible cause in this leaf's three-file diff. The unchanged fixture writes a fixed October 1 audit timestamp and a 30-day TTL. Its real approval CLI uses the current date, so the stale-audit gate now precedes the intended assertions. The full log contains real failing test names, and the leaf's trailer cases pass. Source trace, read back: `check merge-b-red-cause: 0 implementation/check-merge-b-red-cause-1793518263153-2220962.log`.

Unchanged-head retry `akrogon verify --attempt 5432c542-07f0-4282-ab4f-3fa1d08a521c` completed red again: run `7f184c93-6b94-4973-8b58-c52d273fea20`, setup 0, `bun run framework:verify` exit 1. Its log, read through `akrogon log`, is `implementation/check-verify-1793518515295-2212433.log`. It contains the same four failing test names and stale-audit refusal, with 46 pass / 4 fail in the affected suite. No new failures appeared.

The required comparison `akrogon verify --attempt 5432c542-07f0-4282-ab4f-3fa1d08a521c --known-red` completed exit 0: `verify known-red cefeb208bca4842aec4bdd55bf9b75f1e967fca9: pass`.

Base run `163a5934-fde4-45ab-9d6b-6db314bf3eb8` tested `c87869b334d1c86df8797cfb614a80bf6b4cceda`, with setup 0 and the identical `bun run framework:verify` command exiting 1. Read its log through `akrogon log`: `implementation/check-verify-1793518776554-2393184.log`. It ran the actual suite and contains exactly F1–F4 with the same stale-audit refusal and 46 pass / 4 fail. Runner completeness and causal fit agree with the command's known-red judgment. None of these failures is a leaf done-criterion. Proceeding under the accepted base-red receipt, without repairing unrelated tests.

### Lifecycle intake

Applied the seed-issue Lifecycle filing rule to the common fixture defect. Routing was established from root `akrogon.yaml`: `Tamdoma/tamdoma-framework`. The failing files and their fixture/caller were read before routing and authoring. No extra verification was run for intake.

Both read-only GitHub searches failed and were retried once with a visible warning:

- `gh issue list -R Tamdoma/tamdoma-framework --state all --author @me --search 'created:>=2026-10-30' --limit 30 --json number,title,state,body`
- `gh issue list -R Tamdoma/tamdoma-framework --state all --search 'satellite discard fixture' --limit 10 --json number,title,state,body`

Both retries returned HTTP 401 Requires authentication. Read-back logs: `check merge-b-related-recent-retry: 1 implementation/check-merge-b-related-recent-retry-1793518290736-2260074.log`; `check merge-b-related-keywords-retry: 1 implementation/check-merge-b-related-keywords-retry-1793518290743-2260076.log`.

The filing command `gh issue create -R Tamdoma/tamdoma-framework --title 'Satellite discard approval tests report stale audit instead of expected outcomes' --body-file -` received the six-section unverified intake body through literal stdin. It exited 1: `HTTP 401: Requires authentication (https://api.github.com/graphql)`. No report was created. The inherited gh identity could not authenticate; no account identity was established and no credential was read. Evidence, read back: `check merge-b-file-base-red: 1 implementation/check-merge-b-file-base-red-1793518807209-2574160.log`.

Last operation: intake creation failed, HTTP 401 Requires authentication.
Next: none stopped with search failed and unauthenticated GitHub filing; merge verification disposition is unchanged.

### Merge gates

Gathered all available leaf briefs under the completion owner `satellite-walk-unblock` before landing. No product or test files were changed during this pass. Final gate and push results follow.

`akrogon phase transcript-hook-trailers merged --slot B --check --attempt 5432c542-07f0-4282-ab4f-3fa1d08a521c` returned `ok` (exit 0), accepting the verified top and trailers. Submitting that tested head through the command-owned push.

`akrogon phase transcript-hook-trailers merged --slot B --attempt 5432c542-07f0-4282-ab4f-3fa1d08a521c` completed exit 0 and printed `moved merged` and `deployed c87869b334d1..cefeb208bca4`. The command pushed the tested head and marked this leaf merged. It printed no `issue complete` or `epic complete` line, so no broadcast is due from this pass.
