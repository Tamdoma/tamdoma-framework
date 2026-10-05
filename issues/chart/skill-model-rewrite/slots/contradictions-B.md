# K4 position B

Read-only inspection at `852bf22ef`, 2026-10-05. No peer position read. Bare skill names resolve under `.claude/skills/`. Paths starting `skills/` or `hooks/` resolve under `.claude/`. Chart paths resolve under `issues/chart/skill-model-rewrite/`. Repository evidence is the primary code/documentation tier. Recommendations are proposals. The operator locks in `forks/scope.md:23-27` and `forks/conservation-proof.md:22-26,55-70` remain binding.

## D1. Find conflicts before rewriting, then audit independently

**Options:** A rewriter-only pass is cheap but misses inherited contradictions. A separate whole-repository scan finds more links but can produce a large list of unrelated numbers and aliases. A bounded scan before each skill, followed by the rewriter and independent auditor, combines both checks.

**Recommend the bounded scan.** Inspect the skill's owned text, every injected dependency, its readers, and blueprint phases that call it. Search the rest of the repository for the same rule, field, number, and failure condition. Read the matching context. The independent auditor checks both the fix and the rewrite. A keyword scan produces candidates, never verdicts.

One finding needs two source locations and one input for which both instructions apply but demand incompatible results. Record unrelated concepts, aliases, and unresolved ambiguity separately. Give each true conflict one ID across all occurrences. This prevents repeated copies becoming several supposed decisions.

**Sample:** Three non-IA skills. This is a focused instruction and dependency review, not an exhaustive certification of every proposition in their folders.

| Skill | Confirmed conflicts | Additional candidates |
|---|---:|---:|
| `meta-create-skill` | 2 | 1 |
| `write-draft-landing-copy` | 2 | 1 |
| `write-draft-pitch-copy` | 0 | 0 |
| Total | 4 | 2 |

- **F1:** `meta-create-skill/kit/skill-template.md:83-93` offers an artifact skill a targeted wrapper and catalog row, then says it has no subroutines and always runs the whole path. `kit/quickref.md:33` requires that wrapper for artifact-producing prefixes. The emitted skill cannot obey both dispatch instructions.
- **F2:** `meta-create-skill/subroutines/phases/whole-skill-default.md:510` writes the log to the handoff path. Its checklist at `:540` requires the old fixed directory. A valid handoff choosing a different log directory exposes the conflict.
- **F3:** Landing `SKILL.md:84-99` runs trust planning before section sequencing in both default and prep routes. `subroutines/prep/trust-signal-planner.md:9,17` requires the sequence produced by `prep/section-sequence-planner.md:9`. A fresh prep run has no sequence when trust planning starts. Count this once despite two route occurrences.
- **F4:** Landing default route `SKILL.md:90-92` writes hero and benefits before defining Rule of One. `subroutines/framework/rule-of-one.md:24` requires the definition before any copy. Hero explicitly requires that object at `subroutines/sections/hero.md:16`.

The two unresolved candidates are authoring's “Input Validation FIRST section” versus preliminary steps (`meta-create-skill/kit/quickref.md:28`, `kit/skill-template.md:124-149`) and landing's missing named-proof halt versus silent-source role placeholders (`write-draft-landing-copy/SKILL.md:197,401`). The former may describe validation already done by Step 0. The latter may intend two different proof requirements. Clarify the conditions before counting either.

Look-alikes also matter. Authoring's one-sentence input description and 40-80-word generated description are different artifacts (`whole-skill-default.md:58,126`). Pitch's missing-name halt and explicitly deferred placeholders have different conditions (`write-draft-pitch-copy/SKILL.md:68`). C9's default and plan arrays are identical at the current `arch-create-analytics-config/SKILL.md:159-171`. That alone proves an alias, not a defect. Keep C6 taxonomy depth and C7 standard/maximum depth unconfirmed until their counted objects and exceptions match (`CHART.md:22,30-33`).

**Estimate:** Four confirmed conflicts, with two further decisions needed to classify candidates, in these three samples. The earlier “200 to a few hundred” remains a model estimate from one IA sample (`forks/contradictions.md:7`). These unequal, deliberately selected samples cannot establish a repository-wide count.

**Pitfalls removed:** Rewriter-only work gets an independent discovery pass. Repository scanning gets bounded consumer tracing and semantic classification. The auditor remains responsible for finding conflicts the first scan missed.

## D2. Delegate evidenced decisions, escalate only unresolved choices

**Options:** Operator approval for every contradiction creates a queue of hundreds. Unreviewed agent choices turn preferences into policy. A fixer proposes the side and an independent auditor accepts evidenced decisions, with unresolved policy choices returned to the operator.

**Recommend the third option, subject to operator delegation.** Each proposal names the conflicting conditions, all occurrences, the proposed result, and supporting evidence. Code shows actual consumption. A behavioral test shows an executable expectation. Blueprint input/output dependencies show intended sequencing. Current primary outside documentation can settle external facts. None automatically proves the others correct. An exact-text assertion proves a pin exists, not that its sentence is right.

F3 has concrete producer/consumer evidence, so agents can recommend sequence before trust without asking a new preference question. C2's two word-count ranges need evidence of which range was intended. “Use the newer file” or model memory is insufficient (`CHART.md:26`, `forks/scope.md:27`).

When evidence does not choose a side, record the alternatives and their different outcomes. Batch related unresolved choices for the operator. Hold that skill's affected work until settled. Continue independent skills. Never quietly keep both rules or accept the skill with an unresolved true conflict.

**Pitfalls removed:** Delegation needs independent acceptance and a recorded rationale. Operator escalation concerns only real choices without sufficient evidence. Existing faulty code or tests cannot overrule an operator lock.

## D3. Separate fixes from conservation rewrites

**Options:** One commit per skill is convenient but groups unrelated meaning changes. One commit per contradiction is easier to review and revert, but creates more commits. Combining fixes with the rewrite makes intentional corrections indistinguishable from losses.

**Recommend one commit per contradiction before the owning skill's rewrite.** One decision updates every occurrence together, including cross-skill references, necessary blueprint lines, and affected tests. Several inseparable clauses of the same rule are one contradiction. Stale facts keep their already locked one-fact commits (`forks/scope.md:23,27`).

Apply 4a to both stages. The fix audit verifies the approved meaning change and preservation of everything else. The rewrite audit compares against the corrected commit and permits no further meaning changes. Render affected routes at each stage. Re-audit changed hunks until clean (`forks/conservation-proof.md:25,57`). A fix found during rewriting returns to a separate fix commit, then resets the affected baseline.

**Pitfalls removed:** Per-skill grouping gets decision IDs and separate commits instead. Per-conflict commits must update all dependent occurrences atomically. Mixed diffs are rejected. Necessary fix edits to protected examples are explicit exceptions requiring approval, not a general permission to reword client text (`forks/scope.md:25`).

## D4. Test pins require classification, not automatic preservation

**Options:** Preserve every asserted sentence, including errors. Change expected strings whenever a fix fails a test. Or keep behavioral coverage and change a proven wrong expectation only in the approved fix commit.

**Recommend the third option.** The rewrite then passes every applicable suite unchanged from that corrected baseline. Original failures, changed expectations, and replacement coverage remain visible. Do not delete or weaken a test to make a fix pass. This needs an explicit K4 decision because intake asks for all existing tests while the later operator instruction requires every contradiction fixed (`INTAKE.md`, `CHART.md:8`).

**Real pins inspected:**

- **TP1:** `hooks/tests/page-assembly-fidelity-carrier.test.ts:61` asserts “HOME, CUSTOM, and named-template pages.” The document it reads labels HOME as an IA pageType at `skills/dev-build-astro/subroutines/phases/page-assembly.md:131-136`. IA assigns HOME the pageType CUSTOM (`skills/arch-create-ia/SKILL.md:305`). This is a real pin beside a real cross-skill conflict. However, the asserted sentence can correctly include the HOME page by identity. It does **not** prove the test asserts the erroneous table cell. Preserve homepage fidelity coverage and fix the column distinction.
- **TP2:** `hooks/tests/scan-skill-shape.test.ts:13,360-365` accepts the exact canonical-lane sentence. The scanner requires that literal at `hooks/scripts/scan-skill-shape.ts:155,607-608`. This conflicts with the operator's supplied Function over form principle at the checking mechanism. The lane instruction itself is valid. Treat the prose pin under K3. Do not invent a domain contradiction to justify removing it.
- **TP3:** Cadence fixtures locate canned output by the prompt template's full hash (`skills/write-satellite-publish-cadence/test/run-fixture.ts:66-67`). That is a real rewrite constraint, not evidence that any prompt sentence is wrong. Conservation already records it as protected text (`forks/conservation-proof.md:49`).

**Limit:** I did not verify an existing test that directly asserts a substantively wrong sentence among C1-C10 or the four sampled conflicts. The real examples above separate an erroneous neighboring instruction, an overstrict prose check, and a harmless hash pin. Do not describe all three as proven wrong sentences. Direct wrong-sentence pins remain a named discovery gap for each leaf's test inventory.

**Pitfalls removed:** Blind preservation keeps known errors. Blind expectation updates can erase coverage. A correction must name the old expectation, evidence against it, and retained behavioral protection before either changes.

## D5. One register, different approval rules

**Options:** Two independent lists keep categories distinct but duplicate cross-file occurrences. One undifferentiated approval flow removes bookkeeping but either overloads the operator or bypasses the stale-fact lock.

**Recommend one register with contradiction and stale-fact kinds.** Each record names every occurrence, its evidence, owner, approval status, fix commit, and affected baselines. A stale claim repeated across a skill, auditor, and blueprint is one fact, not three decisions. S1 already illustrates this (`CHART.md:37`).

The operator still approves the single stale-fact list line by line. Evidenced internal contradictions use D2 only if delegated. Unresolved internal choices go to the operator. A record classified as both uses stale-fact approval and its dated outside source. Finding another occurrence expands the existing record. Finding another fact adds a line for approval.

**Pitfalls removed:** Separate lists share one identity and occurrence inventory. One broad approval flow is avoided through explicit kinds and statuses. No stale-fact fix proceeds on internal consensus alone (`forks/scope.md:27`).

## D6. Resolve pageType, then freeze the corrected pilot baseline

**Options:** Keep lowercase `*-page` names and change the contracts and consumers. Choose CUSTOM/SECONDARY/named TYPE and correct the examples. Accept aliases in the new checker.

**Recommend CUSTOM/SECONDARY/named TYPE.** IA states this at `arch-create-ia/kit/contracts.md:135-145` and `SKILL.md:297-312`. Its direct composition reader expects exactly those strategies (`design-create-compositions/subroutines/prep/page-planner.md:51-65`). The PLB output example instead uses `service-page` (`arch-create-ia/kit/architecture-template-physical-location-business.md:40`). Correct the affected template cells in a dedicated C10 fix.

Also resolve the downstream HOME pageType table in TP1. HOME remains TYPE HOME and pageType CUSTOM. Its special root-file strategy follows homepage identity or `/`, rather than introducing a fourth composition class. Audit other consumers before claiming C10 complete.

Do not confuse writer `page_type` with IA `pageType`. `dev-build-astro/scripts/extract-template-family.ts:530-536` lowercases writer frontmatter for template extraction. That does not establish an alias contract for the IA tree column.

Order: settle pilot decisions and protected-text exceptions, apply sourced stale-fact and contradiction commits, independently audit fixes, complete and freeze the checker, then name the corrected source commit and take the three passing before-runs. Rewrite and perform 4a, then take three after-runs with the same fixture, judge, model, and effort. Keep original sizes separately, but measure rewrite savings against the corrected baseline.

**Pitfalls removed:** Choosing lowercase examples would require wider consumer changes. Accepting aliases hides disagreement rather than selecting a side. Freeze the corrected rule tables before either run set, and fail an empty parsed table (`forks/conservation-proof.md:65-70`). A later consumed-source fix invalidates the affected before-run cache (`:48`).

## D7. Track newly found conflicts without expanding the rewrite

**Options:** Resolve only the initial C-list, or continuously discover and register conflicts in each consumed surface. The first misses F1-F4 and the downstream HOME table. Unbounded discovery can become unrelated cleanup.

**Recommend continuous, bounded discovery.** Each leaf owns conflicts in its source and dependencies, with one owner for shared fixes. Refresh references at the leaf's source commit. Record consumer reachability and run gaps. A held conflict does not become a successful audit merely because tests pass (`CHART.md:22,42,49`).

The authoring taught-style leaf remains after pilot acceptance. A present contradictory instruction can receive a K4 correction first, but that is not permission to introduce the future style now (`forks/scope.md:24`). Model text inside code remains an explicit scope gap unless separately authorized (`:26`).

**Pitfalls removed:** The initial list is a starting inventory. Per-leaf ownership and source boundaries stop the inventory becoming a general refactor. Disagreements about protected text, tests, or out-of-scope code are explicit pending decisions rather than silent exceptions.
