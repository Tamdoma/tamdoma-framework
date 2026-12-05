# False stop: how the scoreboard decides a stop was false

## Question

1. How does the scoreboard decide a stop was false?
   - 1a (rec) A proposes one class per block code and the operator approves the table once: protection (never false), crash (a hook failing, always false), form (wording, format or shape; counted false), mixed (needs a look). Mixed codes get a one-time read of a sample; the result is a finding handed to the check charts, not a kept judge. A code not in the table is reported on its own line. (B, C, with C's mixed class)
   - 1b A model judges every stop on every run.
   - 1c Count stops by code only; leave false or right to the check charts.
2. Who does the one-time read of mixed stops?
   - 2a (rec) An agent reads about 30 sampled stops per top mixed code and records right or wrong with its reason; the operator sees the summary.
   - 2b As 2a, and the operator double-checks 10 per code (B).

Client repair rounds are counted as two numbers per 100 dispatches, not merged: the same job sent again in one session, and batch rounds above 1 (B C3 C4, C fork 2); no question.

### Carries

Signposts 4a with the deterministic-code rule, 5a (operator approves check classes once; protection checks never go), N3 pending (protection list). Taken: forks/bench.md. Merged map slots/map-merged.md K2, E1-E3, E7.

## Findings

- Blind notes are the map returns (map brief question 2): map-A.md K2 (model-labelled sample), map-B.md K2 (operator class per code, sampled read, operator checks 10 each), map-C.md Fork 2 (one-time coding of 30-50 blocks, mixed class, binary rubric on bench runs); rebuttal map-rebuttal-C.md 5 (mixed codes are about 47% of strict blocks).
- Evidence: 324 strict client blocks in local transcripts; top codes spec-bash-write 123, fork-scratch 65, legacy:malformed-structured-path 34, log-route 33, handoff-schema-invalid 24 (map-C.md). spec-bash-write mixes tool-choice friction with real protection of orchestrator state (C rebuttal 5). Ledger close to complete where present (E1).
- Research: Husain and Shankar, 2026-09-18, https://hamel.dev/blog/posts/evals-faq/ (read real traces first; code for objective rules; a judge only where needed and only after checking it against 30-50 labels each way); Eugene Yan, 2026-11-22, https://eugeneyan.com/writing/public-evals (graders rejected valid work in 8 of 12 audited evals) (B,C).

## Class table (A's decision under the operator's 1a, pending B and C check)

Sources: code facts from a Haiku Explore pass over `.claude/hooks` (A spot-checked removal commits); counts: real transcript refusal envelopes (288) and the two local consumer ledgers (138), 2026-12-03. Classes: protection (never false), crash (the hook failed; always false), form (a path, format, shape or declaration rule the agent could satisfy another way; counted false), mixed (sampled read under 2a decides), retired (the check is no longer on main; reported on its own line, never a cut target).

| Code (ledger rule) | Seen (transcripts / ledgers) | Class | Reason and source |
|---|---|---|---|
| spec-bash-write, -unresolved, -blocked | 126 / 0 | retired | Bash write enforcement removed 2026-10-07 (79465165dc) |
| effort-failure (verification-gate-failure) | 5 / 5 | retired | effort spawn block removed 2026-11-22 (495a69e623) |
| pending-log | 1 / 0 | retired | log-read gate removed 2026-10-16 (c9d2015484) |
| log-collision | 1 / 1 | retired | guard deleted 2026-12-02 (afb91113f6) |
| fork-scratch | 65 / 43 | mixed | a fork writing in the shared scratchpad outside its own folder (`validate-fork-scratch.ts`); harmless when nothing else is there, real when it overwrites another fork |
| spec-path | 0 / 37 | mixed | protected-core and `..` rules protect; malformed, typo and unregistered-category rules are form (`validate-spec-path.ts`) |
| legacy:malformed-structured-path | C's census 34 | form | the malformed-family message of spec-path (`validate-spec-path.ts` "Malformed structured path") |
| log-route | 34 / 6 | form | a skill log written at a path or with facts that do not match its dispatch (`validate-log-route.ts`) |
| handoff-schema-invalid | 25 / 19 | mixed | missing real inputs versus strict bookkeeping fields (C rebuttal 5; `handoff-schema.ts`) |
| handoff-invalid | 3 / 3 | mixed | no readable handoff; usually a real defect, sample decides |
| orchestrator-write (ledger: orchestrator-work) | 4 / 5 | mixed | main session hand-writing a skill's deliverable or log (`validate-orchestrator-work.ts`); sometimes a needed repair |
| user-phase-write (ledger: orchestrator-work) | 3 / - | protection | business-record writes outside info-gathering (`business-write-gate.ts`); N3 client-original write guards |
| owned-by-other (session-lease) | 5 / 5 | mixed | protects two orchestrators on one phase state; false when one session's own parallel slots collide (C: 5 in 3 seconds) |
| phase-sequence | 3 / 3 | mixed | phases out of order; can be a real skip or a missing skip record (`validate-phase-sequence.ts`) |
| checkpoint-ambiguous | 2 / 2 | mixed | handoff names neither phase nor scope while a gate is pending (`checkpoint-gate.ts`) |
| checkpoint-gate, checkpoint-stopped, checkpoint-resolution-blocked, user-phase-gate | 0 / 0 | protection | later phases or spawns before the operator's approval |
| progression-tuple | 1 / 1 | protection | hand-editing phase progression in `state.md` to skip gates |
| selection-writer (bash-lease) | 2 / 2 | protection | a fork setting mockup selection or checkpoint approval |
| business-read-undeclared (business-read-guard), file-read-scope-outside | 1 / 1 | protection | worker reading client sources outside its declared inputs (map-merged E2) |
| personal-browser-forbidden | 0 / 0 | protection | the operator's personal browser |
| browser-path-policy | 4 / 1 | form | browser work outside the blepsis path (`browser-path-policy.ts`); a tool-choice rule |
| undeclared-agent (agent-launch) | 2 / 2 | form | a fork using a tool it did not declare (`pretool-agent.ts`) |
| artifact-size | 0 / 0 | form | size rule (map-merged E2 cut candidate) |
| pretool-write-error (fail-closed), enforcement-error, pretool-skill-error, hook-input-invalid, agent-lookup-failed | 1 / 1 | crash | an exception inside the hook |

Mixed codes for the 2a sampled read, by real count: fork-scratch, spec-path, handoff-schema-invalid, orchestrator-write; the rest have under 10 real rows and are read whole.

Findings for the readers fork (from the same pass): the ledger records Write/Edit refusals under the hook name, so `orchestrator-write` (mixed) and `user-phase-write` (protection) both land as `orchestrator-work`; `spec-path` messages carry no `[tamdoma][BLOCK]` prefix, so transcript counts miss it (0 in transcripts, 37 in ledgers). 126 of 288 transcript stops (44%) come from a check removed in October: client repos run old framework versions, so the census must be split by the consumer's framework version.

## Taken

Operator, 2026-12-03, verbatim:

1a - you need to decide those, but in generaly, I agree with the classification | 2a |

Reading: the four classes (protection, crash, form, mixed) stand; A decides the class of each block code at charting, recorded in this fork with its reason and source; no operator approval of the table. 2a: an agent reads about 30 sampled stops per top mixed code and records right or wrong with its reason; the operator sees the summary. Foreclosed: 1b judge on every stop, 1c counts only, 2b operator double-check.

Binding avoidance mechanisms: a code missing from the table is reported on its own "unlabelled" line; a protection code never counts as false; each sampled label keeps its reason and source stop; only codes and counts are saved.

Pending: A's class table below, checked by B and C with the bench cap correction (slots/round3-final-check-brief.md), before it is final.

Class table corrections after B and C's check (slots/round3-final-check-B.md, -C.md), adopted 2026-12-03; the table above plus these is the final table:

- spec-path is classed by its message, not one row (B H4, C 1): ".." traversal and protected-core refusals are protection; malformed-family and unregistered-category refusals are form. The "legacy:malformed-structured-path" row is the same live check seen in transcripts and is removed; transcript and ledger rows for one consumer are deduped by tool-use id (ledger `attempt`).
- Ledger code `orchestrator-work` is classed by the bracket code inside `diagnostic` (B H1, C 2): `user-phase-write` (2 real ledger rows) and `unconfirmed-termination` are protection; `orchestrator-write` stays mixed.
- log-route is classed by sub-code (B H2, C 3): `log-facts-unresolved` is form; `log-facts-context-missing`, `log-route-file-missing`, `log-route-unknown`, `log-route-skill-unknown` are mixed.
- undeclared-agent is mixed, read whole (B H3, C 4): it limits what a fork may start, not a path or format.
- Added: `ambiguous-running-skill` and `host-version-unreadable` crash; `deploy-account`, `partner-identity`, `unconfirmed-termination` protection; `extension-selection-invalid`, `effort-pin-missing`, `model-not-available`, `resume-dispatch`, `retired-dispatch` mixed (C 6). `personal-browser-forbidden` seen 2 in transcripts, 0 in ledgers (its hook bypasses the ledger) (C 5). Other codes on main stay on the unlabelled line until seen (B).
- Counts: 3 local consumer ledgers, 142 real rows (C 7). effort-failure removal commit 495a69e623 is dated 2026-11-23 (B).
- Retired list frozen at the baseline date: a code a later chart removes keeps its baseline class in the baseline census (B J1).
- Version split: each block and each dispatch gets the framework release in force at its time, read from the consumer's `framework: update to release <sha>` commits (or `.claude/installed-release` history at that time), never today's file; consumers with no marker fall in the oldest group (B J2 J3, C 3). Live-code rates compare inside one version group.
- The retired line (126 of 288 transcript stops) is reported as the stops consumers still hit because they run old releases: an input to lean-ship-deletions, never a lean cut target (B).
- Mixed codes for the 2a sampled read: fork-scratch, handoff-schema-invalid, orchestrator-write, the mixed log-route sub-codes; codes under 10 real rows are read whole.

Class table additions after the leaf review (slots/leaf-review-B.md L2 L4 L6, slots/leaf-review-C.md 2), A's decision under the operator's 1a, 2026-12-03:

- spec-path codes written by block-ledger-codes, exact names: `spec-path-traversal` protection; `spec-path-cross-workspace` protection; `spec-path-no-active-workspace` protection; `spec-path-framework-owned` protection; `spec-path-malformed` form (malformed workspace runtime namespace, malformed structured family, known structured-path typo, category-first layout); `spec-path-unregistered-category` form. Old ledger `spec-path` rows are classed by the same message families.
- Write/Edit validators with no bracket code keep their hook name as the ledger code: `deploy-accounts` protection (replaces the table's `deploy-account`, which no source prints, B L4); `partner-identity` protection; `state-transition` protection (phase state transitions, like progression-tuple); `batch` mixed; `selection-fields` mixed.
