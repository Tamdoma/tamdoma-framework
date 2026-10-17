# Systems review, merged notes (A, B, C), 2026-10-16

Sources: [A](map-A.md), [B](map-B.md), [C](map-C.md); A's Explore count of the lifecycle history (2026-10-16); A's practitioner search (2026-10-16). Tags name the slots whose notes hold the line.

## Agreed facts
- History, `issues/log.jsonl` 3,049 rows, 433 slugs, 2026-09-11 to 2026-10-16: 818 moves into check.review, 406 check.fix, 236 check.repair, 103 failed (B,C; A count). `issues/merge-attempts.jsonl` 129 attempts: 84 merged, 25 red, 14 ejected, 5 held, 1 reuse; merge median about 9 minutes (B,C).
- Why failed moves fail (A count, 67 of 103 carry a reason, buckets by judgment, low confidence): 29 environment or infrastructure (7 credentials, 9 machine capacity, 7 flake or timeout, 6 worktree or seat), 17 "red on base" (a check already failing on clean main, 6 of them counted inside the 29), 7 operator or permission, 7 real defects or unmet criteria, 4 a check or threshold (two are test-time caps: 44.1 s vs 25 s, 20.19 s vs 10 s), 4 "fix rounds exhausted" with no cause. Red merges: 11 of 25 link to environment reasons, 0 to a product defect, 14 not derivable.
- Fix rounds: 236 slugs entered check.fix, 81 twice or more, 18 reached 3 or more rounds (A count). The cause of fix moves (a reviewer's judgment finding or a red check) is not recorded, so no slot can say they are mostly format work (A).
- Stock sizes: 93 skills, 508 subroutine docs, 129 `*.schema.json` (61 vendored copies), four overlapping "I write a file" declaration forms (C, reads Count); hooks code 34.5k lines with 94.7k lines of tests, skill scripts 93.6k lines with 103k lines of tests (C); 34 block-capable hook files, 11 enforcement rules run only from `pretool-skill.ts:369` (A count); `validate-handoff-schema.ts` about 1,900 lines and `handoff-schema.md` 781 lines (A,C); contracts-verify has 23 coverage finding kinds, all blocking (A count); `framework:verify:cheap` 20 commands, `framework:verify` 157 leaf scripts and about 479 test files (A count, B).
- No explicit retirement mechanism was found: no check carries a "last caught" record or a retirement rule (A,B,C; wording per B rebuttal F2, which notes this does not prove no guard was ever removed). The literal lesson-to-guard step ("Applied ... by <guard>") has 0 matches in LESSONS.md and its 158 history files (A count), so the ratchet runs through charts and leaves adding checks, not through the lesson rule.
- LESSONS.md holds 13 bullets about checks blocking without a defect: environment or generator noise (:68, :69, :113, :161), red at base (:44, :106), format or wording only (:45, :58, :67, :81, :121, :131, :191) (A count).
- `akrogon flaky` shows 3 grouped entries with counts 2, 1 and 1 (B). It is not a census of failures, and 14 of 25 red merges have no derivable cause, so the relative cost of flakes is unknown (B rebuttal F5). Environment and red-on-base are the largest recorded reasons for failed moves, not a full causal account of fix moves (B rebuttal F5, C rebuttal).

## Loops
- R1 guard accumulation, reinforcing (A,B,C): escaped defect, new check plus a declaration for it, more surfaces that must agree, more blocks and repairs, special cases and overrides, more checks. No explicit outflow found.
- R2 paper drift, reinforcing (A,C): the same fact is declared 3 to 5 times; declarations drift from code; checks compare paper with paper; real behavior can still be wrong (#184 had a schema, a declared writer and a reader, and the reader still read a field that does not exist).
- R3 boundary tax, reinforcing (C; A S5): each dispatch pays a handoff written to a 781-line spec, a 1,900-line validator, ten injected pages and posttool gates, which pushes toward bigger, later-failing units.
- R4 slow feedback, reinforcing (B L3, C R3): merge-time verify about 9 minutes; stacked work, unrelated reds and reruns. A's count adds the measured part: environment failures and red-on-base, not format checks, dominate failed moves.
- R5 mirror maintenance, reinforcing (B L4): 61 vendored schema copies and frozen bundles widen every repair.
- B1 point-of-use parsing, balancing and healthy (C B1, B L2): code that loads a schema at the moment of use fails loudly and locally; it needs no declaration to stay true. Precedent: `ProjectDeployConfig` (`dev-cf-workers-deploy/scripts/libraries/contracts.ts`), one type imported across skills, no shape-mismatch seed found (C).
- B2 thinking-agent review, balancing (C B2, A): slot-B review caught most real defects in this session's leaves by reading.
- B3 real producer to real consumer, balancing (B L5): only a real writer's output reaching the real reader exposes #184-type bugs.

## Sorting rule (A,B,C agree on the shape)
- Strict machine check: text or data a machine runs or parses literally (commands, argv, paths, IDs, numbers, JSON or YAML a script loads), side effects and irreversible or live-facing actions, secrets, version pins, and function facts (exists, not blank, valid state, and "empty when items were expected" is not a pass) (A,B,C). C's extra test: a wrong value that would pass silently earns a strict check; a wrong value that stops loudly on its own does not need an earlier one.
- Judged by a thinking agent: meaning, quality, completeness of prose, ordering, whether a step met its goal, with the evidence in front of it (A,B,C).
- Removed: checks that compare one declaration with another, string-presence as proof of behavior, exact narrative headings with no machine reader, and checks that cannot name a defect they catch (A,B,C).
- Every blocking check names the defect it prevents and a valid variation it must accept (B, C "silent gets over-claimed").
- Rejected (A,B,C): strict everywhere; "better models need no validation"; replace every gate with an LLM judge; a universal escape flag (B).

## Breakthroughs (merged)
- X1 Shapes checked where they are used (A B-1, B D2/L5, C 1). A shared machine-read file has one shape module owned by its writer, which readers import and run on load. A reader that expected items and got none ends failed or incomplete, printing the zero for diagnosis; reporting "checked 0" as success is not allowed (B rebuttal F3). A liveness audit still probes each expected URL, because shape alone does not prove liveness (B rebuttal F3). Replaces declaration pairing (`reads:`, tail scans, promotion findings). Proof: a planted wrong-shape file fails at the reader with the writer's shape named, and the old hand-written reader shape is deleted (C). Cost: classify the 43 shared files of the Count (25 JSON or YAML, 18 markdown or other), then size shape modules for confirmed machine readers only; about 36 writing units is the broad estimate, not a confirmed count (B rebuttal F4).
- X2 Thin admission, acceptance on results (A B-5, B A1, C 2). The orchestrator passes the goal and the literal values the skill needs; admission checks only that the skill and route exist and the handoff parses against the receiving skill's own schema; the skill reports what it used and produced; acceptance checks results. Cuts most of the 1,900-line handoff validator's manifest rules. Admission keeps identity, target, approval and state checks before any protected action and checks outside inputs before their use; a duplicated manifest check is removed only after its job has a named owner (B rebuttal F1). Proof: a wrong-typed and a missing input both fail typed, before any write, with the skill's own message (C). B: extend the existing resolver to derive the rest; C: delete the manifest algebra.
- X3 An outflow for checks (A B-3, B R1, C 3). Each blocking check records the defect it prevents and when it last caught a real one. A window with no catch triggers a review, not removal, since a rare dangerous action may never have been tried (B rebuttal F2). A check is retired or turned into an agent note when its rule is obsolete, enforced elsewhere, or shown to reject valid work without catching defects; changing what blocks stays an operator decision (B).
- X4 Fewer real boundaries (B A2, C 4). Persist and validate only where another execution or consumer needs the value, a retry needs state, or a real action takes input. Related prose steps stay in one task with no schema file between them.
- X5 Faster, cleaner feedback (C 3, B L3). C: a cheap lane under about 2 minutes on every change, owning-skill suites by changed path, the full verify on a schedule whose failures open findings. B: isolate the environment and separate infrastructure reds from test reds. A count: environment and red-on-base are the measured blockers.
- X6 Measure before and after (B A3, C Q5, A). Baseline from log.jsonl fix ratios, merge minutes and first-try merge rate, plus a small outcome set (#184, an absent outside input, a valid alternative plan, a missing output, a false completion claim) (B). A change ships only if blocks fall and escaped defects do not rise.

Rejected (A,B,C): a big-bang rewrite of handoffs; "make everything less deterministic" as a goal with no measure (B); loosening the merge gate to warnings everywhere (C); only speeding up verify (C, level 12 parameter tweak).

## Practitioner evidence (A search, read 2026-10-16)
- Anthropic, "Demystifying evals for AI agents" (2026-01-09): grade what the agent produced, not the path; code graders are "brittle to valid variations"; use deterministic graders where possible (A,B).
- Anthropic, "Building effective agents" (2024-12-19): simplest solution first, add complexity only when needed; workflows for predictable tasks, agents where flexibility is needed (A,B,C).
- Anthropic, "Harness design for long-running application development" (2026-03-24): agents rate their own work too kindly; a separate evaluator helps but cost a lot and became unnecessary for tasks the model does reliably (A).
- Anthropic, multi-agent research system: token spend drives most outcome variance; multi-agent runs use about 15x chat tokens (C).
- Hamel Husain (2024): simple code assertions where they work; binary LLM judges aligned to human labels elsewhere (A).
- Tolerance debate: Fowler "Tolerant Reader" (2011) and Postel say read only what you need and tolerate the rest; RFC 9413 (Thomson, Schinazi, 2023) says tolerance "conceals problems". Consumer-driven contracts (Robinson 2006, Pact 2026) test only fields the consumer uses (A). X1 sits between them: read only what you use, but fail loudly when what you use is missing or empty.
- Meadows, leverage points: rules, information flows, goals and paradigms beat parameters (A,B,C). Gall: a working complex system grows from a working simple one (A). Google SWE book ch. 11: near 1% flakiness tests lose value; "a bad test suite can be worse than no test suite" (A).
- Where they flip: strict checks stay for both-ends-deterministic data, security, money and irreversible actions (Pant 2026, OpenAI guide, C).

## Effect on shared-contracts (per Taken item)
- Keep whole: stub-recordings 1a-5a and capture-plan 1a-3a (A,B,C). Real recorded answers replace invented fakes, and argv runs literally.
- reads-declaration 1a: lighten to "one shape per shared machine file, readers load it", accept a shared typed loader; drop `reads:` grammar and tail pairing (A,B,C).
- reads-declaration 2a and reads-coverage 1a: reopen (B,C; A lighten). The Count stays as the migration list (A,B,C).
- reads-declaration 3a (`mode: bytes`): keep (A,C; B lighten, derive from the code owner).
- reads-coverage 2a: keep the shared validate command as a tool; drop the static check that prose contains a recognized call (A,B,C).
- reads-coverage 3a: count done; no blanket blocking over about 167 prose units (A,B,C).
- step-checks 1a: keep and refine in the resolver (A,B); reopen, the manifest algebra goes under X2 (C).
- step-checks 2a: reopen, no schema file between prose steps (A,B,C).
- step-checks 3a: lighten to "the dispatched route exists"; prose token scans become discovery for an agent (B,C); A keep (literal).
- step-checks 4a: keep (B,C).
- reads-scope (held): reopen its premise or dissolve: markdown and HTML read by agents need no schema; machine-parsed files are covered by X1 (A,B,C).

## Pitfalls and what removes each
- Loosening lets #184 back in: X1 stays strict at the point of use, and "empty when items were expected" fails (A,B,C).
- Agent judges approve their own weak work: give the judge artifacts and observed results, keep unresolved items unresolved, calibrate on known good and bad cases (B; Anthropic 2026).
- Two live systems during migration: per artifact family, the old path is deleted in the same unit that adds the new one, with a time box (B,C).
- The ratchet restarts at the first escape after the change: a new blocking check enters with its defect citation and first review date written (C, B R1).
- Model improvement used as an excuse for unmeasured changes: rerun the outcome set on model or harness changes (B).
- Evaluation turns into new bureaucracy: task-based cases, no exact narrative expectations (B).

## Open questions for the operator
The sorting rule is not asked: it restates the operator's standing "Function over form" principle, and A, B and C agree on it.
1. Scheduling: do recordings and capture continue now while the reads and step-check parts are held, or does the whole chart pause until the new chart decides (B rebuttal F6, C rebuttal 2)?
2. Ownership: which chart redoes the reads and step-check parts, shared-contracts in place under X1 (B: machine file compatibility stays here) or the new chart together with handoffs and check retirement (C)? The replacement boundary policy is settled before any affected leaf is handed off (B rebuttal F6).
3. New chart forks (for its own rounds): admission shape (X2), check outflow and who may retire (X3), verify lanes (X5), boundaries (X4), pilot and baseline (X6), and the cost to cut first: interruptions, minutes or spend (B).

## Points where slots differ
1. Two kinds of derivation (C rebuttal 1): deriving route facts from existing files is today's resolver (`subroutine-registry.ts:155-165`), and A, B and C accept extending it; generating shape declarations from scripts so the declaration stock survives in synced form is rejected by C, proposed by A B-4.
2. Demotion: automatic after a window with operator review (C) vs a window only triggers review and every enforcement change is an explicit operator decision (B rebuttal F2); A: retire or turn into a review note, rule not yet chosen.
3. Feedback: C lanes plus a scheduled full verify whose failures open findings, not merge blocks; B isolate environment and separate infra reds; A count: environment and red-on-base dominate measured failures, so lanes alone do not fix red-on-base.
4. Resolved: C's claim that fix and repair moves are mostly declaration-shaped work is not supported by the count, since fix-move causes are not recorded and failed-move reasons are mostly environment and red-on-base (A; C agrees in rebuttal, B does not dispute). C's own count: 206 of 433 slugs reached at least one fix round, 18 reached three or more.
5. Ownership: B splits (new chart owns handoff and control; shared-contracts keeps machine file compatibility and recordings); C dissolves reads-scope into the new chart and stops unlanded reads and step-check leaves; A lightens in place.
6. step-checks 1a and 3a: keep or refine (A,B) vs reopen or lighten (C; B on 3a).
7. Pilot: one mixed prose-and-code workflow with repair history and no production deploy (B) vs the satellite chain (highest reader counts) or deploy (highest risk) (C).
