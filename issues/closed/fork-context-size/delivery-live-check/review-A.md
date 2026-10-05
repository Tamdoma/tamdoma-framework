# Review A: delivery-live-check

Base: `f9fab1274`. Reviewed head: `8b3ef1e6a`. Blind review; no peer artifacts read (`debate: no`, so none exist — expected).

## Scope reviewed

Whole diff `f9fab1274..8b3ef1e6a` (14 files, +820/−51): `context-delivery.ts` checker, `completeDispatch`/`posttool-failure-skill` wiring, paged-prompt fixture sweep across seven test files, delivery-a..h hook tests, AREA.md line, regenerated checksums.

## Verification evidence

- `bun run hooks:selftest` — 2113 pass, 0 fail, 102s at head.
- `bun run hooks:typecheck` — clean.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- Deliberate break re-run by this seat: disabled the order check (`context-delivery.ts:171`) → `swapped pages return incomplete naming the order` red, 22 pass 1 fail; restored → 23 pass. Matches the report's claim.
- `checksums.json` — regenerated entries verified to match current file content; 26 hash changes on files this leaf did not touch reflect stale base entries (pre-existing base drift, no consumer in this leaf).
- Diff sweep: no `issues/` files, no stray files, clean worktree.

## Plan and criterion conformance

- D1-D10 all landed; U1/U2/U3/U4 executed in wave order; gate corrected to `effortEvidence?.kind === 'fork'` during implementation (documented in brief-3 revision), which correctly excludes the sync PostToolUse path and agent-less calls.
- Criterion 5 verification: `spawn ENOENT` records verbatim (2h assertion); permission-refusal text gains `permissions.allow`/`Bash(bun:*)` suffix; untrusted text gains workspace-trust suffix; slot occupancy cleared on both PostToolUseFailure branches (delivery-f, delivery-g).
- Criterion 4: persisted veto skips progression and still finalizes within the 8s hook timeout (delivery-a); missing transcript → `transcript-unreadable` (delivery-b); thrown check → `check-error` (delivery-c); delivery evidence outranks killed-run text (delivery-d); held-stop drain covered (delivery-e).
- Docs: `.claude/hooks/AREA.md` gained one line naming the module; the path exists. No doc page claims behavior this diff changed (`advance-phase.ts` consumes `failure_evidence` generically; `skill-shape-contract.md` already documents the fingerprint contract).

## Findings

### N1 (Nit) — malformed transcript under a pinned skill stalls instead of failing

Reproduction: a fork transcript containing a non-object JSONL line (e.g. `null`) makes `readTranscriptEntries` push `null`; `buildForkEvidence` (called by `recordEffortEvidence` before the delivery check) throws `TypeError` on `entry.type`, which lands in the SubagentStop warning catch — the dispatch stays claimed with no `failure_evidence`. Deferred because no recorded real transcript contains a non-object line; all observed host shapes are typed entries. Promotion evidence: a real child transcript carrying a JSON-parseable non-entry line, at which point criterion 4's "unreadable transcript is a failure" wording makes this a Fix (skip non-object entries in `readTranscriptEntries`, one-line repair).

### N2 (Nit) — `joinBodies` assumes exactly one newline separator between page outputs

Reproduction: a host that inserts a different separator between `!` page outputs (extra blank line, none) produces `incomplete` on a valid delivery. Deferred because the proven P1/P2 shapes and `paginate`'s own emission use exactly one newline, and failure is the safe verdict for an unobserved shape. Promotion evidence: context-acceptance recordings showing a different real separator.

## Re-check (2026-10-05, after check.repair + merge return)

Reviewed head: `0f2dfafcc` (B's repair commits rebased onto `origin/main` `e3b3d39b4`).

- F1 confirmed repaired: `putDeferredProgression` is gated on `deliveryEvidence === null` (`skill-completion.ts:171`), so a delivery-vetoed run can never acquire a replayable deferral; the paired reconcile test proves persisted delivery leaves no reconciliation target while a lagging-but-valid transcript still reconciles.
- F2 confirmed repaired: `readTranscriptEntries` (`effort-evidence.ts:127-133`) now treats non-object JSON values as an unreadable transcript at the shared reader boundary, so the pinned-effort read can't throw before the checker; `delivery-pinned-error` proves `check-error` records, the dispatch finalizes, and the slot releases. My earlier N1 is fully covered by this repair — N1 resolved.
- Merge-failure repair (mine): the red `framework:verify` was missing `node_modules` in the worktree, not a code defect. `bun install --frozen-lockfile` restored the locked install; every previously red subcommand re-ran green individually, then the full `bun run framework:verify` completed green in this worktree (exit 0; `framework:verify:core` 1804s). No code or test changed.
- N2 (one-newline separator assumption in `joinBodies`) remains a deferred Nit: unobserved shape, safe `incomplete` verdict, promotion evidence is a context-acceptance recording.
- Base drift note unchanged: the rebased merge pulled the dev-build-astro route split under us; the leaf's surfaces were untouched by it and all suites pass at head.

## Verdict

nits — all six done-criteria have green proof at the rebased head, both B repairs verified, the full merge gate re-run green; one deferred Nit (N2) carries its promotion evidence. `akrogon phase delivery-live-check merge --slot A --verdict nits`.
