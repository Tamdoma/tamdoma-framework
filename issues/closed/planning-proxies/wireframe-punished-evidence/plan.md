# Plan: wireframe-punished-evidence

The script stops dropping wireframe locks and writing topic bans from the punished share. `counts.yaml` keeps the punished flag per topic as evidence; the finalize session decides each drop and ban and records it in the entries the artifacts already write (a `lock`-tier `omission_waivers` entry for a drop, a new sidecar `punished_bans` pick for an own-read ban), as the borrowed-ban path does. The traceability gate checks that each emitted entry names a real read and topic and has a reason — never the share.

Scope authority: `brief.md` done-criteria 1-3; `design.md` lines V9 P16 (punished stops dropping locks and writing bans; finalize model picks each with a rationale on the borrowed-ban pattern; counts print), signposts W1/W2, standing-design recorded-output rule, and the Leaf architecture owned list. Design wins over brief on no point of conflict; no `Open for the plan:` questions in the design.

## Read-first paths

- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` — owned; auto-drop at line ~182 (`row(read, key)?.punished === true → dropped punished`), auto-ban block ~195-203 (`counted.punished → prohibited_topics`).
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` — owned; lock backing at ~209-210 (`reason === 'punished'` requires `counts.punished === true`); `prohibited_topics` is never checked today.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` — owned; `unresolvedPicks` (~192), `borrowCandidates`, `operatorTopicsOf`, `readOf`, `hasBrief`.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` — owned; `Sidecar` type + `SIDECAR` shape (add `punished_bans`), `Lock` enum (unchanged per D P1 — the design names it owned; `dropped.reason` already admits `punished`).
- `.claude/skills/arch-create-wireframe/kit/contracts.md` — §Locks table ~177-182, §Sidecar, §Omission Waivers ~262-270, borrowed-ban paragraph ~260, ProhibitedTopic ~240-250.
- `.claude/skills/arch-create-wireframe/subroutines/finalize/pool-stems.md` — the finalize instruction text (Sections rules 2-3, Borrowed bans block, validation checklist).
- `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` — `UNADDRESSED_LOCK` row ~47.
- `.claude/skills/arch-create-wireframe/scripts/count-topics.ts`, `wireframe-evidence.ts`, `data/wireframe-defaults.json` — owned for the punished share; unchanged (flag keeps printing).
- `.claude/hooks/tests/ia-spine.test.ts` — owned punished cases; stage-6 helpers `punish()` (~3830), `writeSidecars` (~3758), `handSet`/`copySet`/`gateRun`/`assemble`.
- `issues/chart/framework-proxy-gates/forks/widened.md` V9 P16, `forks/signposts.md` W1-W2; `learnings/LESSONS.md` (no matching lesson; none written).

## Decisions

- D1 Lock-drop mechanism is the existing `lock`-tier `omission_waivers` entry: `{section_id, source_tier: lock, source_name: <key>, reason, template, read: <the page's read>, counts: {4 counts}}`. `assemble-wireframes.ts` drops `{key, dropped: {reason: punished}}` exactly when a waiver names the key and `waiver.read === readOf(page)`; hosting is checked first so a hosted lock is kept. A facts-only page (read null) can never hold such a waiver, same as today. Waivers for a key no page of the stem holds are harmless (gate never maps lock keys).
- D2 Ban mechanism is a new optional sidecar list `punished_bans: [{route, topic, rationale}]` (mirrors `borrowed_bans`; optional so every recorded sidecar stays valid). Emission `{topic, reason: 'punished', source: counts.yaml#<read>, counts: {4 counts from the row}, reads: [read], rationale}` where `read` is the page's own or borrowed read; `borrowed` is absent. Print `PUNISHED_BAN <route> <topic>` per emitted ban, beside `BORROWED_BAN`.
- D3 Pick validity (`unresolvedPunishedPicks` in `wireframe-scripts.ts`, shared by assembly and the gate): refuse `SOURCE_UNRESOLVED` naming `punished_bans[i]` when the pick's route is not in the sidecar, the page has no read, `counts.yaml` holds no `<read>#<topic>` row, the topic is a lock key (a lock takes a waiver, not a ban), the topic is operator-banned or operator-required on the stem, or `rationale` is blank. Never checks `row.punished`.
- D4 Gate changes in `verify-section-traceability.ts` (the `UNADDRESSED_LOCK` scope this leaf owns): `dropped punished` is backed iff the sidecar's `omission_waivers` hold `{source_tier: lock, source_name === key, read === the page's read, counts present, non-blank reason}` — real read and topic via the waiver, never the share. New `prohibited_topics` check: each `{reason: punished}` entry without `borrowed` must carry `reads` whose sole read has a `counts.yaml` row for the topic and a non-blank `rationale`, else `SOURCE_UNRESOLVED` on the page's `prohibited_topics`; `punished_bans` picks get the same validity check as assembly via `unresolvedPunishedPicks`. `not_offered` and `operator` handling, `local-area` and every other code are untouched.
- D5 Assembly order per lock: `!offered → not_offered`; host-prohibited → `operator` (both unchanged); waiver (D1) → `dropped punished`; host present and not prohibited → kept; else `LOCK_UNHOSTED` halt. The waiver precedes the host check — same precedence as the old punished branch and what `[wf-p2]` locks (U2 finding F1, corrected in Implementation notes). The counts row is never consulted in lock resolution or topic bans; `evidenceBans` keeps only the `not_offered` branch.
- D6 Docs: `contracts.md` (Locks table row, sidecar `punished_bans`, Omission Waivers "punished lock" line becomes the drop record, ProhibitedTopic emits `punished_bans`, new paragraph beside Borrowed bans), `pool-stems.md` (rule 3 lock rule: waived-not-auto; new `punished_bans` picks block; checklist line), `section-traceability.md` (`UNADDRESSED_LOCK` row names the waiver form), `quickref.md` + `SKILL.md` one-line flow mention (`punished picks` beside `borrowed-ban picks`), `wireframe-merge.md` notes template gains `Punished bans` beside `Borrowed bans`. `count-topics.ts`/`wireframe-evidence.ts`/`wireframe-defaults.json` unchanged — the flag keeps printing per topic.
- D7 Serial waves: U1 (shared shape + pick helper) must land before U2 (assembly) and U3 (gate) because both consume `Sidecar.punished_bans` and `unresolvedPunishedPicks`. U4 (docs) is disjoint.
- D8 Credentials: none. `akrogon status` shows `env_names: []` and no `Missing:` lines; readiness `grants: []`; the design names no variable. No paid call (brief criterion 3).
- D9 Recordings: no recording holds `punished: true` (audited `fixtures/ia-spine/wireframes/*/run/.../counts.yaml` and `fixtures/ia-spine/evidence/*/counts.yaml` — only `evidence/ecommerce/counts.yaml` has one, a stage-5 artifact whose run-side counts are regenerated without that topic). The spine replay compares snapshots, so old recordings replay byte-identical. The model's choice is unproven on recordings and the report states so; the leaf's `[wf-p2]` run writes readable entries the reviewing seat reads. The brief's D P2 stop applies only if the compare stage fails, which it cannot on these recordings.
- D10 Commit shape: the `[wf-p*]` test additions are committed on the leaf branch before product code (done at planning, `f2e917ee9e`, `Test-Change` trailer). Product edits follow in implement units.

## Waves

| Wave | Unit | Owns | Shared test resource | Needs |
|---|---|---|---|---|
| 1 | U1 | `_shared/libraries/wireframe/wireframe.ts` (`Sidecar` + `SIDECAR` + `punished_bans`), `scripts/wireframe-scripts.ts` (`unresolvedPunishedPicks`) | none | — |
| 2 | U2 | `scripts/assemble-wireframes.ts` (lock order D5, punished bans D2, `PUNISHED_BAN` print) | none | U1 |
| 2 | U3 | `scripts/verify-section-traceability.ts` (D4) | none | U1 |
| 2 | U4 | `kit/contracts.md`, `subroutines/finalize/pool-stems.md`, `subroutines/finalize/section-traceability.md`, `subroutines/finalize/wireframe-merge.md`, `kit/quickref.md`, `SKILL.md` | none | — |

Wave 2 holds three units with disjoint owned paths — parallel per the 3-per-wave rule.

Doc checklist (agent docs): `.claude/skills/arch-create-wireframe/kit/contracts.md`, `kit/quickref.md`, `SKILL.md`, `subroutines/finalize/pool-stems.md`, `subroutines/finalize/section-traceability.md`, `subroutines/finalize/wireframe-merge.md` — one line each, edited per D6. Human docs: none (`docs/` untouched).

## Done-criterion verification

### Criterion 1 — punish-shaped counts keep the lock and write no ban by themselves

Proof: own tests at the assembly boundary (scripts spawned for real on the hand-set fixture). Tests: `[wf-p1]` (kept lock + kept topic + `LOCK_UNHOSTED` still fires unhosted-unwaivered) and `[wf-p2]` (waiver/pick → drop + ban with the counts weighed, plus four refused picks). Command: `akrogon run-check --name plan-wf-p -- bun test --isolate --test-name-pattern "wf-p" ./.claude/hooks/tests/ia-spine.test.ts`. Observes: real `assemble-wireframes.ts` output files — page-brief `locks` and `prohibited_topics`. Product failure it catches: a script decision emitted as a product artifact. Size: seconds (~0.5s for the 3 tests). Rerun trigger: `assemble-wireframes.ts`, `wireframe.ts` sidecar shape, `wireframe-scripts.ts`, or the test.

Fail-first evidence (planning, intended red, never compared): `check plan-red-wf-p: 1 …/check-plan-red-wf-p-1794954827650-1094018.log` — `[wf-p1]` got `locks: [{key: Wasp removal service, dropped: {reason: punished}}]` where kept was expected (script dropped it); `[wf-p2]` refused `punished_bans: unknown key` (schema missing); `[wf-p3]` got `UNADDRESSED_LOCK` on a well-formed waiver (gate checked the share).

Checked conditions for D1/D2/D3/D5 (each reachable violation gets a case in the same test, red shown in the same log or traced):

- punished counts never drop a lock: `[wf-p1]` asserts `section_id: services-grid` (red shown: script dropped it).
- punished counts never ban a topic: `[wf-p1]` asserts no `treatment cost` in `prohibited_topics` and its `required_topics` presence (red shown).
- `LOCK_UNHOSTED` still fires for an offered, unhosted, unwaivered lock: `[wf-p1]` second half (red shown: script dropped it silently).
- the finalize entry drops the lock: `[wf-p2]` waiver → `dropped: {reason: punished}` (red shown).
- the finalize entry writes the ban with choice + reason + counts weighed: `[wf-p2]` asserts the exact emitted entry including `rationale` and the row's four counts (red shown).
- a pick naming a missing topic / blank rationale / off-stem route / lock key writes nothing: `[wf-p2]` four refused picks with unchanged-briefs snapshot (red shown: unknown-key refusal covers missing check).
- counts row values are copied from `counts.yaml`, not recomputed or invented: `[wf-p2]` `toEqual` on the emitted `counts`.
- not_offered and operator paths untouched: `[wf-p1]` still asserts `LOCK_NOT_OFFERED`-era drops via `dropped not_offered` presence on the landing brief; operator drop covered by existing `[wf-c11]` (stays green).

### Criterion 2 — the gate accepts a real entry whatever the share, refuses a missing read or topic

Proof: own test at the gate boundary (`verify-section-traceability.ts --json` on the hand set with edited briefs/sidecars). Test: `[wf-p3]` — accept both cases (ban with real read+topic+reason; drop backed by waiver naming the page's read + counts + reason, both under non-punished shares), refuse three ban defects (missing read, missing topic, blank rationale → `SOURCE_UNRESOLVED`) and four drop defects (waiver read the page does not draw on, waiver without `read`, blank waiver `reason`, no waiver → `UNADDRESSED_LOCK`). Command: same `plan-wf-p` run-check. Observes: gate JSON verdict/codes over real emitted artifacts. Size: seconds. Rerun trigger: `verify-section-traceability.ts` or the test.

Fail-first evidence: same log — `[wf-p3]` accept case FAILs under the share-check; refuse cases fail at the acceptance step before the defect loop runs (test exits at first red). Post-implementation the whole test passes on one run.

Checked conditions for D4:

- accept whatever the share: `goodWaiver.counts {4,4,2,1}` and ban `counts {5,5,3,0}` are non-punish-shaped rows; gate must still PASS (red shown).
- real read required: ban `reads: ['no-such-read']` and waiver `read: 'no-such-read'` refused.
- real topic required: ban `topic: 'no such topic'` refused.
- non-blank reason required: ban `rationale: ' '` and waiver `reason: ' '` refused.
- no waiver at all: drop without any `lock` waiver refused as `UNADDRESSED_LOCK` (also holds under the old code — different reason, same verdict; case kept for the new backing rule).

### Criterion 3 — the finalize session records choice, reason and the counts weighed

Model-choice criterion (standing-design's model-choice line): the record takes function checks only; the choice takes no test.

Record function checks: `[wf-p2]` asserts the emitted ban entry carries `rationale` + `counts` + `reads` (present, keys valid, reason non-blank — assembly refuses blank `rationale` and the gate refuses blank `rationale`/`reason` per `[wf-p2]`/`[wf-p3]`); `[wf-p3]` asserts the same bounds on hand-edited entries. The sidecar records (waiver `reason`, pick `rationale`) are text the finalize model writes; schema requires them non-optional and the gate checks non-blank.

Consumers replaying the record: `assemble-wireframes.ts` reads `punished_bans`/`omission_waivers` into product artifacts (proven by `[wf-p2]` end-to-end); `verify-section-traceability.ts` reads the same records (proven by `[wf-p3]`); `wireframe-merge.md` renders them into `_wireframe-notes.md` (D6).

Recorded-run audit (planning, for the spine-replay line): `check plan-red-wf-p` log plus grep audit — no `punished: true` in `fixtures/ia-spine/wireframes/{buffalo,national,ecommerce}/run/` or `first/` evidence or `fixtures/ia-spine/evidence/{buffalo,national}/counts.yaml` (the `ecommerce` stage-5 file's punished topic is not in its run's cards, so the run-side regenerated counts drop it). No recorded finalize run has an entry for a topic the script used to ban, so the replayed assembly keeps nothing differently and there are no changed results to name.

Proof at implement end: `akrogon run-check --name ia-spine-replay -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` run directly on the finished leaf before merge handoff and named in the report (D G2; the suite is outside `checks: cheap`). Observes: every `[wf-*]`/`[e2e-c*]` assertion over the committed recordings — the product failure caught is a recorded brief or lock a behavior change would flip. Size: minutes (110+ tests). Rerun trigger: any wireframe script, the reader, the test, or a fixture changes. Unproven: the model's actual drop/ban choices — no recording exercises them; the report states that.

## Implementation notes

- 2026-11-17 planning: `[wf-p1]` red shows the script drops a hosted lock today (auto-drop precedes host check at line ~182). `[wf-p3]` accept-case red is the share check the leaf removes; its refuse cases are green-by-absence (the gate never checks `prohibited_topics`), so the test's first-assertion failure marks the whole test red — the new check's red is proven by the missing-check gap, not by a run.
- 2026-11-17 implement (U2 finding F1): D5 corrected — the waiver check precedes the host keep. The locked `[wf-p2]` writes a `lock`-tier waiver while `writeSidecars` still hosts the key and asserts `dropped: {reason: punished}`; waiver-beats-host also preserves the old branch's precedence (punished was checked before hosting). No criterion or locked decision changes; D5's text above reflects the landed order.
- 2026-11-17 implement (U3): `prohibited_topics[].rationale`, `omission_waivers[].reason` and `punished_bans[].rationale` relax from `text` (non-blank) to `str` so a blank reason parses and the gate can name it `SOURCE_UNRESOLVED`/`UNADDRESSED_LOCK`; under `text` the same file dies `WIREFRAME_INVALID` before the gate runs and the criterion's refuse cases are unreachable. `borrowed_bans[].rationale` keeps `text` (unchanged).

## Blockers

None. No missing credential, no human-only step, no paid grant needed.
