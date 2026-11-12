# Map A: framework-check-review

Slot A, 2026-11-11, HEAD `a0348c225e`. Written before reading B's map. "A" marks what the door read or ran itself. "agent" marks a fact agent's return that A did not reopen. Counts are from the files named.

## 1. Where blocking is recorded, and how much

M1. Hook blocks in real client runs are rare (A).
- The block ledger is one file per repo: `<git common dir>/tamdoma-blocks.jsonl`, written by `exitBlock` in `.claude/hooks/infrastructure/hook-logger.ts`. Client runs write to the client repo, not to this one.
- Yale Pest, 2026-10-19 to 2026-11-10: 9 hook blocks. `log-route` 3, `spec-path` 3, `handoff-schema-invalid` 2, `browser-path-policy` 1.
- Buffalo Exterminators, 2026-11-10 to 2026-11-11: 8 hook blocks. `fork-scratch` 4, `log-route` 2, `spec-path` 1, `handoff-schema-invalid` 1.
- This repo, 2026-10-16 to 2026-10-18: 7 hook blocks. `selection-writer` 5, `fork-scratch` 1, `pretool-write-error` 1.
- Total on record: 24 hook blocks in 26 days over three repos. 15 of them are path rules (where a file may be written). No block from phase order, checkpoints, manifests, parallel rules, context embed or the effort guard is on record.
- The hook layer holds about 55 block codes in 15 files (agent). Most have never fired on record.

M2. The ledger in this repo is 99.7% test output (A).
- 5,062 lines, 5,045 carry `"test_run":"bun-test"`. Tests append to the real repo's ledger through the git common dir.
- The ledger exists so a later review can read it (check retirement 1a, 2026-10-16). Nobody has read it. The quarterly listing of quiet checks (2a.1) was never built (agent, grep).

M3. Phase gates keep no shared record (A, agent).
- 48 declared gates in seven `verification-gates.json` files: `dev-build-astro` 18, `dev-build-emdash` 17, `design-create-design-system` 4, `write-satellite-content` 3, `dev-create-pitch` 3, `arch-create-analytics-config` 2, `design-satellite-homepage` 1. All blocking.
- A gate failure is not an exit-2 block. It lands in machine-local hook state and in the run's logs. The two client repos' logs hold no halt line and no failed status A could count.
- So nobody can say which phase gate refuses how often, or how often it was right.

M4. The merge gate is the one place the record shows blocking "all the time" (A).
- `issues/merge-attempts.jsonl`: 787 attempts, 483 merged, 284 red (36%). Since 2026-10-28: 247 attempts, 81 red (33%).
- Merge verify: median 301 s, p90 774 s, worst 1,444 s over 918 runs (agent, `issues/verify-runs.jsonl`). Leaf verify: median 28 s.
- `akrogon flaky` lists 27 entries. The newest cluster is browser tests: the font gate, capture waits, image evidence. `verify-flake-repairs` owns three of them (two merged, one in merge).
- Reds are recorded by stage name (`verify`, `cheap`), not by test, and carry no cause word (agent). How many of the 284 were a real defect in the leaf is not on record.

M5. The satellite content checker is the other. It is out of scope here (writer-checker-rule-source owns it).

## 2. The census by what a check guards

G1. Protection, keep. Never retired for quiet (check retirement 2a.3).
- `fork-scratch`, `selection-fields`, `selection-writer`, `business-read-undeclared`, `deploy-accounts`, `partner-identity`, `personal-browser-forbidden`, `browser-path-policy`, `owned-by-other`, the fail-closed error blocks, `spec-path` (.claude/hooks/index.ts, pretool/*.ts, agent).

G2. Shape the next script parses, keep.
- `handoff-schema` (4 codes), `context-embed`, manifest rules, `data-granularity`, `page-map`, `sitemap-shape`, `schema-conformance`, `href-gate`, `nav-closure`, `satellite-tokens-schema`, `homepage-directions-valid`, the emdash seed, query and compare gates.

G3. The built site breaks, keep.
- `script-execution`, `first-paint`, `consent-lifecycle`, `motion-coverage`, `default-404`, `analytics-id-presence`, `token-contrast`, `composition-coverage`.

G4. Process order. Keep unless a block on valid work is shown.
- `phase-sequence`, `user-phase-gate`, `checkpoint-gate` (3 codes), `parallel-execution`, `progression-tuple`, `orchestrator-work`, `resume-dispatch`, `retired-dispatch`, `log-route`, `log-collision`, `slot-unattributable`, the effort guard (7 codes) and `host-version`.
- These are the "constrain the model" family the operator's words point at. The record holds 5 `log-route` blocks and nothing else from this group. No recorded false block.

G5. Preference about text or a score. The candidates.
- `markdown-leak-dist` (astro, emdash, pitch): refuses markdown syntax in built output. A real visible defect when true. Its false-report history was repaired in checker-false-reports and website-checkers (agent). Keep.
- `h1-meta-content`: refuses H1 or meta content problems. Predicates not read by A.
- `lighthouse-floor`: refuses a mobile Lighthouse score under 85, 300 s timeout. A measured bar, not a break. Scores move between runs.
- `archetype-intent`: refuses an archetype intent mismatch. Predicates not read by A.
- `check-writing-pages.ts` `section-missing`: a section under 40 non-space characters or holding `[...]` placeholder text. Guards unfinished output. Keep.
- `check-writing-pages.ts` `proper-noun-source`: a capitalized name not on the evidence allowlist. Same family as satellite `unknown_proper_noun`, which the operator tried to move on 2026-11-11 and which stayed because no review runs after a repair. The website blueprint has the same order: review at `local-business-website.md:51-56`, verify with `repairs_with: write-batch` at `:57-62` (agent).
- The humanizer validator's nine rules. Not wired into website, landing or pitch (agent). Its consumers are `cast-draft-changelog` and the backlink audit. Seven density rules are `state: seeded`, two are hard-fail. The em-dash rule waits on the operator in humanizer-occurrence-count, and question 2 there defers the other eight to this chart.

G6. Already not blocking.
- `yaml-frontmatter`, `log-size`, `body-blocks`, `section-contract` warn only in the balanced profile (`runProfiledCheck`, `.claude/hooks/index.ts`, agent). `tool-budget` and `skill-naming` warn only. `artifact-size` blocks only under an env flag.

## 3. Code that guards nothing

D1. `.claude/hooks/pretool/pretool-grep.ts`: allows every call and is not registered in `.claude/settings.json` (A). Dead file.
D2. `no-owner` branch in `pretool-skill.ts`: documented unreachable (agent).
D3. Four validators have no caller outside tests (A, grep): `validate-skill-deps.ts` (147 lines, no importer at all), `validate-producer-consumer-bindings.ts` (625), `validate-write-lane-reachability.ts` (404), `validate-handoff-fixtures.ts` (110). The last three are run by their own test files, so they act as merge-time scans of the skill tree, not as hook blocks. Whether each scan ever caught a defect is not on record.
D4. Two Skill block sites print an empty message: `log-collision` and `enforcement-error` (agent). A blocked agent gets no reason. Not a removal, a defect.

## 4. Work repeated over unchanged bytes

R1. Merge verify already reuses a green result for the same tree and command set (akrogon `src/verify.ts`, agent). `merge_covers: [cheap]` stops the cheap lane running twice.
R2. Inside one `framework:verify` nothing is skipped: 27 cheap scripts, then 16 core items with four chains of about 60 scripts each (agent). The operator locked this: full verify at every merge, no selector, breadth kept (test-cost 2026-10-13, verify-speed 2026-10-08, verify-core-waves closed 2026-10-26). Not reopened here.
R3. `metadata_delimiter` in `check-review-edit.ts` and `structureIssues` in `check-writing-pages.ts` test the same delimiter one phase apart (review-metadata-suffix D1).
R4. `hooks:selftest` rewrites the tracked file `.claude/hooks/selftest-timings.json` on each run (A, `package.json`). Recorded only.
R5. Each hook is a fresh `bun` process per tool call: Write, Edit, Read, Bash, Skill, plus PostToolUse on Read, Bash, Agent (A, `.claude/settings.json`). Cost per call is unmeasured here. hook-budget (2026-10-29) already bounded hook work.

## 5. Earlier decisions that bind

L1. Check retirement, operator 2026-10-16: keep test, outcomes keep, demote, retire, the operator decides every change to what blocks, protection never retired for quiet. Landed: ledger, defect statements, `pending-log-read` removal, output directories after admission. Not landed: quarterly listing, lesson sweep (waits on Tamdoma/akrogon#95).
L2. "Only fail when something real breaks" (operator, satellite-check-latitude). verify-gate 2026-10-03: exact output blocks only for a named contract.
L3. Test breadth stays, no selector, flaky tests are fixed and never quarantined (test-cost, verify-speed, framework-systemic-wins map).
L4. Hooks do bounded bookkeeping and run no gate scripts (hook-budget).
L5. Many narrowings already landed: verifier-boundaries, split-phase-gates, log-contract, halt-prose-match, mockup-lane-false-stops, check-accuracy (14 leaves), checker-false-reports, website-checkers, satellite-check-latitude.
L6. Session signposts: failure classes first, then run time, then tokens. This repo only. Guards go with the part they guarded. Every win found is charted.

## 6. Candidates from earlier charts of this session

P1. Quickref line "`check-review-edit.ts check` proves it": wording only, shared by four lanes. Too small alone. Rides with P3.
P2. `metadata_delimiter` count: a duplicate (R3). Removing it changes what blocks. Operator.
P3. Sibling promises G5, G7, G9, G10, G12: lane text promises more than the check compares. Same fix as the handed-off `review-suffix-promise`: the text promises only what is compared. No change to what blocks. Lane text is model-facing, so recordings may need a paid re-record.
P4. unnamed-verify-reds C1 (remote-image recorder accepts only local hosts) and C6 (`body-binding.test.ts` 61 s against a 60 s bound): test repairs, no check removed.
P5. writer-checker-rule-source: per-code finding count in the verify log, hub coverage by renderer child list, `dilutor_link_duplicate`. Satellite codes. They belong to that chart's owner, not here.
P6. Humanizer: the other eight rules and the validator as a whole. Waits on the operator's answer in that chart.
P7. directions-duplicate-site: four places that do not refuse a repeat. Each would be a new refusal. Nothing on record shows one of them failing. Record only.

## 7. What the record supports

S1. It does not support removing hook rules for blocking too often. They block about once a day across all recorded runs, mostly on file paths.
S2. It supports three things: the merge gate fails a third of the time, the evidence base for every later removal is polluted or missing, and a small pile of code guards nothing.
S3. For phase gates there is no record either way. A removal there today is a guess from reading code. The earlier charts each fixed a checker only after a report showed it wrong.

## 8. Shapes

O1. Clean the evidence: tests stop writing to the real ledger. One leaf, no change to what blocks.
O2. Delete what guards nothing: D1, D2, `validate-skill-deps.ts`. One leaf, no change to what blocks.
O3. Make promises match checks: P1 and P3 in one leaf, the same shape as `review-suffix-promise`.
O4. Named removals for the operator: `metadata_delimiter`, `lighthouse-floor` as a block, `h1-meta-content`, `archetype-intent`, website `proper-noun-source`, the three test-only scans in D3, the humanizer rest. Each needs the operator by name.
O5. Record phase-gate failures in the ledger so the next review has data. New code. It follows the 2026-10-16 decision but adds a writer.
O6. Record only.

Class removed: O1 removes "the review reads noise". O3 removes "instruction and check disagree" for the review lanes. O4 removes single cases. O2 removes dead weight only.

## 9. Forks and pitfalls

K1. Which of O4's names go to the operator, and with what evidence each.
K2. Whether gate failures get a ledger line (O5) or stay unrecorded.
K3. Whether the merge red rate belongs here or stays with unnamed-verify-reds and verify-flake-repairs.
K4. Pitfall: a removed script refusal returns as a mandatory instruction and becomes a paid repair.
K5. Pitfall: a gate removed from the framework changes a client run in flight. Gates are read from the framework copy the client repo holds, so a client gets the change at its next framework update.
K6. Pitfall: removing a test-only scan (D3) removes the only thing that reads `skill-dependencies.yaml` bindings at merge.

## 10. Split A would propose

1. `ledger-test-isolation` (O1).
2. `unreached-hook-code` (O2).
3. `review-promise-alignment` (O3), after `review-suffix-promise` merges.
4. One operator round for O4 by name. Leaves only for the names the operator retires.
5. O5 as its own question in that round.

Not reached by A: the predicates of `h1-meta-content` and `archetype-intent`, the SEO audit and deploy lanes, the landing blueprint's gates, per-test cause of the 284 red merges, hook cost per call.
