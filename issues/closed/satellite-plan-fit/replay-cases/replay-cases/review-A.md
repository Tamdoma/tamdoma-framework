# Review A: replay-cases

Base: `93a42394d` (merge-base with origin/main). Reviewed head: `87cb533c3` (branch `replay-cases`, 23 commits). Blind initial review; B's review unread.

## Evidence

- `akrogon verify` receipt at `dbbf5c09e` (same tree as reviewed head; `6fc936db3` and `87cb533c3` are empty trailer commits): `verify cheap: 0`, `verify leaf dbbf5c09e…: green`. Log `implementation/check-cheap-1792336731239-146159.log`.
- `check replay-cases criteria: 0` (`implementation/check-replay-cases%20criteria-1792336636070-87861.log`): 15 pass, covers criteria 1–3 per the plan's verification table.
- `check replay-cases typecheck: 0` (`implementation/check-replay-cases%20typecheck-1792336634061-86445.log`).
- `akrogon verify` ran every `checks` command on a fresh checkout of the committed head; the combined multi-file `bun test` flake is A's recorded `inconsistent` (each touched file green solo; both logs kept in `implementation/`).
- Diff read in full: `git diff 93a42394d...87cb533c3` (60 files; bulk is the two frozen renderer bundles).
- Live-run artifacts read in `.temp/satellite-live-replay/` and `.temp/live-run-{9..19}.log`; run-19 site-review.json, capture JSONs and header measurements inspected.

## Judgment

The leaf's own change is small and correct: `routes.finalize` declared in `arch-discover-providers/SKILL.md` (D1), `readSkillRoute`/`researchFinalizeObjective`/`slotGroupMembers` in the shared consumer lib (D2), `buildResearchHandoff` + `--fixture-root` in the live driver (D3, D6), `sessionHandoffDoc` + `route` on the update driver's first-build session only (D4, D5). The cycle session at `run-satellite-update-replay.ts:1707` keeps its prose objective with no `route:` — matches D5.

The machinery commits (17 of 23) each answer a failure a real live run produced, confirmed against the run logs: run 8 deadlock (`verification-gate-failure` declared-skill rerun), watch bind on admission `tool_use_id` (chunk serialization), forked receipt bind under successor lease, unstamped evidence at finalize, rerunnable batch lane + one recovery pass, conditional batch rethrow, session-phase retry on launch failure, `log_fingerprint` dedupe (run 15 close), `[Your X]` false positive (run 16), blocked-DONE retriable (run 16 retry), dead-session reclaim via `cost-state` terminator (run 17), schema dropped by local `info/exclude` (run 18), freeze ignore-guard, strapline wrap 1.7.1 → row-wrap 1.7.2 (runs 11, 19). Each carries a reproduction or regression test where the test rules require one, and every `Test-Change:` trailer matches its cited source (phase gate also enforced coverage).

Docs: runbook gained the `--fixture-root` line under the live-replay block — the only documented behavior that changed. No `AREA.md` in the diff.

## Criterion 4 note (not a finding)

The criterion demands a live pass to the pending human gate. The report records it as accepted by the operator (2026-10-18 decision: no further claude-backed runs) with run ids; deepest run reached `network-review-verify` with 36 completed dispatches and zero blocked. The operator's acceptance is their call; recorded here for the merge seat's visibility, not as a defect.

## Findings

### Nits

**N1.** `--pinned-offset` can fall short of a wrapped strapline header.
Reproduction/concern: `styles.ts` now wraps the header row, so a pinned (`data-behaviour="pinned"`) `brand-left`/`nav-minimal` header whose strapline + nav exceed the row grows a second line; `data-header-variant="brand-left"` still gets `--pinned-offset: 7rem`, sized pre-wrap (measured maxima cited in the adjacent comment). Anchor targets could land ~20px under the pinned header. Deferred because: the one real instance (run-19 site-1, strapline 63 chars, nav-minimal) renders `data-behaviour="static"` — no pinned header in the artifact, so no consequence today; `variant-geometry.test.ts` re-measures offsets with a short strapline that cannot wrap at 1440. Evidence to promote: any site whose chrome plan sets `pinned` or `pinned-bar` and whose strapline wraps at a captured viewport.

**N2.** `sessionTranscriptEnded` refuses reclaim when the record carries no transcript path.
Concern: a session that dies before Claude writes a transcript leaves `caller_transcript_path` unset; `sessionTranscriptEnded` returns false and the unfinished record stays a permanent refusal, needing operator cleanup. Deferred: refusing to guess is the safe side (a live session must never be superseded), and no live run produced this shape — run 17's dead session had a transcript ending in `cost-state`. Evidence to promote: an unfinished record with no transcript path on a confirmed-dead session.

**N3.** `parseReplayArgs` treats a flag-like value as the option's value.
Concern: `--fixture-root --evidence-dir` resolves `--evidence-dir` as the root string; the preflight then fails naming a weird path rather than "flag where a value was expected". Deferred: failure is still loud, pre-session, and only reachable by a malformed command line with no data consequence. Evidence to promote: an operator or wrapper actually passing a flag as the value.

## Verdict

`nits` — no blocking findings. All four criteria are proven or operator-accepted (criterion 4), `checks` are green on the reviewed tree, and every machinery change traces to a real live failure with a kept test.
