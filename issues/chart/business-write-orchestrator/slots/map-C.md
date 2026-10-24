# Map C: business-write-orchestrator (#333)

Blind map, slot C. Read 2026-10-21. Evidence tiers and sources are in section 5, keyed E1-E11.

## Current mechanism, in one paragraph

`decideBusinessWrite` allows a business write in exactly three cases, in this order: a subagent (non-empty `agentId`) writing a path a live declared-output window lists in `business_paths`; any writer while the phase is `info-gathering`; a blank `Write` to a missing path in `project-init`. Everything else denies, and `from-client/`, symlink, and lookalike paths deny before the declared branch [E1]. Handoff admission restricts `business_paths` to paths exactly equal to one of the dispatched skill's `produces` patterns [E2, E3]. Neither `team/overview.md` nor any `products/sample-products/<slug>.md` is a produces entry for any skill, and the ecommerce blueprint's business template has no `team/` folder at all [E4, E5]. So the one existing late lane cannot carry these records, and the record `write-content` hard-requires was never collected by design, not by operator omission.

## 1. Forks

### F1: Where the fix lives

1. O1 Prevent at info-gathering. Add `team/` to the blueprint template and required-information list, and check statically known records before the info-gathering checkpoint clears. A mechanical home exists: `approveCheckpoint` already consults per-intake validators before that gate clears [E9]. Breaks nothing late. But it cannot cover products: in-scope product-page units are only known at prep, and the blueprint deliberately requires only 2-3 samples per department at info-gathering, with exit validation at "at least one sample product" [E5]. It also does nothing for the stuck korvat run, which is already past the gate. Prevention alone fails the destination.
2. O2 Sanctioned late lane through the existing declared-output window. A collection dispatch in the current phase lists the exact missing paths in `business_paths`; the subagent writes them. This reuses the tested window TTL, exact-path matching, `from-client` and symlink refusals [E1, E10]. The missing pieces are admission (F5) and procedure (who dispatches, from what facts). Risk later: the lane exists in every phase for that skill, so discipline about when to use it is procedural, not mechanical (R4).
3. O3 Operator grant. A new approval state opens business writes outside info-gathering. This directly reopens #109, where the operator rejected grants and magic words and took phase-only permission [E7]. It also has the provenance problem in F3. Only take this if the chart explicitly reopens #109.
4. O4 Non-resetting return to info-gathering. A reversible excursion must preserve the progression tuple, `phase_entered_at`, checkpoint gate and outcomes, and dispatch records. The existing entry path does the opposite: it refuses with unfinished records, deletes the previous blueprint's records, and rewrites the tuple with a fresh entry time and cleared selections [E6]. Checkpoint outcome and step-commit keys embed phase index and entry time, so a restore that gets one field wrong corrupts history silently. Highest blast radius of all options, and it solves a path problem by moving the whole walk. Reject.
5. O5 Soften the downstream requirement. The two halts are already asymmetric: a missing product record fails one unit and prep continues [E8], while missing team halts all of prep [E8]. Downgrading team to per-unit failure would unblock non-team pages but invites the generic copy Step 0.5 exists to prevent, and product pages still cannot be authored until records exist. Softening alone fails the destination. A narrower question is whether team is correctly mandatory for this blueprint's content types at all (Q1).
6. O6 Formalize the operator-manual workaround. Zero code. It is the bypass the destination excludes, and it leaves every future run stuck the same way. Keep only as the interim step for korvat (F4).

Recommended combination: O2 for late-discovered records plus O1 for the statically known ones (team, business). Neither alone covers both failure shapes in the report.

### F2: Scope of the late lane

1. Create-only: `Write` to a path that does not exist. Matches the destination word "added" and the project-init blank precedent's exists-check [E1]. Editing an existing record late can invalidate IA, wireframes, and SEO already approved against the old facts, with no signal to re-review them (R2).
2. Create plus edit. Needed for the adjacent `PURCHASE_FACT_MISSING` case, where the record exists but a fact is absent [E8]. That case is outside #333's wording. Decide it explicitly rather than letting the lane silently cover it (Q4).

Recommended: create-only for this chart.

### F3: Who writes, and how operator approval is expressed

Business files hold operator-owned facts [E7]. The approval that matters is approval of the facts, not of the file write. The hook sees only tool input, `agentId`, and phase state, so it cannot verify that the operator approved anything said in chat. Practical expressions, weakest to strongest:

1. Orchestrator writes directly after operator says yes in chat. Requires a new branch for `agentId: null`, breaks the declared lane's subagent-only shape, and the approval is invisible to the hook. Reject.
2. Subagent dispatch with the missing paths declared and the operator-supplied facts in the handoff inputs. Approval is procedural: the operator answers the guided questions prep already emits in the `PRODUCT_RECORD_MISSING` reason [E8], the handoff and skill log record the dispatch. This is the same trust level as every other handoff in the system. The hook enforces which paths, never whether facts are true (R1).
3. Operator-run script or operator prompt control (the checkpoint `APPROVE` pattern) arms a scoped window. Strongest provenance available locally, but it is the grant #109 rejected [E7], and an agent with Bash can run the same script unless the arming channel is the operator's own prompt. Provenance here can be procedural only. The chart should state that plainly instead of implying the hook verifies the operator.

Recommended: option 2. It needs no reopening of #109.

### F4: How the fix reaches the stuck korvat run

The fix lands in this repo. The consumer runs its installed copy at `content-writing-prep` and must take `/admin-factory-update` mid-walk [E11]. Risks: blueprint or phase changes in the update can drift the saved tuple (a reconcile script exists for that), and prevention-only changes never unblock it. Two consequences. First, the late lane (O2) is the only option that unblocks korvat after update without re-approval, which is a done-criterion, not a hope: replay a fixture seeded at `content-writing-prep` with team and product records missing, add them through the lane, rerun prep, confirm no earlier checkpoint re-arms. Second, korvat should not wait for the release: the chart should name the operator-manual write as the interim unblock for that one run, explicitly as a workaround, so the fix is judged on future runs plus the replay.

### F5: Admission for dynamic paths

`classifyDeclaredBusinessPath` accepts a path only when it is exactly equal to a `produces` `output_path_pattern` [E2]. Product records are per-slug, so exact equality cannot declare them. Options:

1. Pattern or glob support in produces matching. Touches admission and write-lane reachability, and every future produces entry inherits looser matching. Wider than this chart needs.
2. Exempt one named collection skill from the produces check, keeping the handoff's exact `business_paths` list as the authority. The window already matches exact paths only [E3], and invalid or `from-client` paths still refuse [E2]. The exemption means any handoff for that skill can name any business file, which is why F2 create-only matters.
3. One exact produces entry for `team/overview.md` only. Fixes team, leaves 69 product files blocked. Fails the report.

Recommended: option 2, with the skill named in the chart so the exemption cannot spread by copy.

### F6: Which skill collects

Options: a new small collection skill; an existing info-gathering-adjacent skill; `write-content` itself gaining a collect route before prep. Collection is fact intake with guided questions, not content writing, so folding it into `write-content` mixes the halt owner with the halt resolver. A named collection skill also gives F5 a single exemption target and other skills with the same shape (#179 analytics [E7]) one lane instead of per-skill patches. Whether a non-phase skill can be dispatched at all while a blueprint phase is active is unproven (Q5) and gates this fork.

## 2. Questions

1. Q1: Which is wrong, the ecommerce blueprint (no `team/` in its template [E5]) or `write-content` (team mandatory for its in-scope types [E8])? Do local-business and national-brand blueprints template team? The answer scopes the prevention leaf.
2. Q2: At prep, what enumerates the full missing-path list in one pass, so the operator answers once for 69 products instead of once per halt?
3. Q3: Does the operator accept procedural approval (facts supplied, dispatch logged, F3 option 2), or does this chart reopen #109's rejected grant? Operator must answer. Everything else in F3 follows from it.
4. Q4: Is create-only enough, or must the lane also complete an existing record missing one fact (`PURCHASE_FACT_MISSING` [E8])?
5. Q5: Can a skill that is not the current blueprint phase's skill be dispatched during `content-writing-prep`, in blueprint or direct mode, without tripping phase-sequence validation? Probe before handoff.
6. Q6: Does the Bash lane still bypass `decideBusinessWrite`? The #109 operation proof showed Bash `cp` into the business root allowed before that fix [E7]. If Bash writes are still outside this gate, the lane's guarantees and tests must say so.
7. Q7: Which other skills hard-require business records in later phases (#179 was resolved by collecting at info-gathering [E7])? A generic collection lane answers all of them. A write-content-specific fix will repeat this chart per skill.

## 3. Pitfalls

1. R1: The agent invents team or product facts to clear the halt. Removed by a done-criterion: the collection handoff names the operator or `from-client` source for the facts, and `purchase_facts` already requires a source per known fact [E8]. The hook cannot check this. It stays a procedure and review obligation.
2. R2: A late edit changes facts under already-approved IA, wireframes, or SEO. Removed by F2 create-only inside the lane, enforced in `decideBusinessWrite` with an exists check like project-init [E1].
3. R3: A scoped window is left open or reused for other paths. Removed by existing mechanics: exact paths only, one-hour TTL, subagent-only, window closes on completion [E3, E10]. The leaf must test all four, not just the allow.
4. R4: The lane becomes the normal route and info-gathering discipline decays. Partly removed by the prevention leaf. The rest is procedural: orchestrator text should allow the dispatch only against a prep halt list. Accept that the hook cannot know a halt happened.
5. R5: The collection dispatch is refused by phase-sequence or handoff admission in the real phase, discovered only at consumer replay. Removed by the Q5 probe before handoff and the F4 seeded replay as a done-criterion.
6. R6: A blank or placeholder record satisfies existence and prep halts again on content. Removed by rerunning prep as the lane's completion check, not file existence.
7. R7: 69 product records exceed the one-hour window [E3] mid-batch. Removed by a probe on batch size, or by splitting collection into multiple dispatches in the procedure.
8. R8: The consumer update mid-walk drifts phase indices. Removed by naming the update plus reconcile step in the consumer unblock instructions, and by keeping this chart's blueprint edits additive (new folder, new required-information lines) rather than phase changes.

## 4. Recommended leaves

1. L1 Late-add lane mechanism. TypeScript only: admission exemption for the one named collection skill (F5), create-only enforcement for declared business paths (F2), tests beside the existing declared-output cases in `business-write-process.test.ts` [E10]. Checkable alone: at a denied phase, a subagent with a live window creates the enumerated missing file; orchestrator writes, edits to existing files, undeclared paths, `from-client`, and closed windows still deny.
2. L2 Collection route and procedure. Skill and orchestrator text: prep halt emits the full missing list, operator supplies facts, orchestrator dispatches the collection skill with exact `business_paths`, prep reruns. Includes the korvat replay done-criterion (F4) and the interim manual workaround note. Depends on L1 for the skill name and handoff shape. That is the only real dependency.
3. L3 Prevention at info-gathering. Blueprint text and, if mechanical checking is chosen, one validator at the info-gathering checkpoint [E9]: add `team/` to the ecommerce template and required information (other blueprints per Q1), and check statically known records before the phase clears. Product-per-catalog completeness is excluded on purpose (F1 O1). Independent of L1 and L2. Checkable alone: a seeded info-gathering exit without `team/overview.md` refuses or flags, with it passes.

If Q3 reopens the grant, L1 changes shape (arming state plus operator channel) and L2's procedure changes with it. L3 is unaffected. Settle Q3 before handing off L1.

## 5. Evidence

Date read for all rows: 2026-10-21. Tier is better-than-training unless marked operator.

1. E1 Gate order and the three allows, project-init exists check, `from-client` denial before the declared branch: `.claude/hooks/validation/business-write-gate.ts`, functions `resolveBusinessPhasePermission` and `decideBusinessWrite`. Caller: `.claude/hooks/validation/validate-orchestrator-work.ts`, `resolveBusinessPathAccess` and `validateWritePath`.
2. E2 Exact-equality produces classification and handoff admission errors: `business-write-gate.ts` `classifyDeclaredBusinessPath`; `.claude/hooks/validation/validate-handoff-schema.ts` `validateBusinessPaths`.
3. E3 Window carries exact `business_paths` from the handoff, one-hour TTL: `.claude/hooks/infrastructure/hook-state-tracking.ts`, `buildDeclaredOutputAuthority`, `matchDeclaredBusinessOutput`, `DECLARED_OUTPUT_WINDOW_TTL_MS`.
4. E4 Existing business produces are fixed paths (`voc/research.md` producer `write-research-voc`, `legal/privacy-context.yaml` producer null); no `team/overview.md` or sample-products entry: `.claude/workflow/skill-dependencies.yaml`, sections `voc_research_path`, `privacy_context_path`, `team_data_path`.
5. E5 Ecommerce template has no `team/` folder; info-gathering requires 2-3 sample products per department and purchase facts per authored product; phase 1r to 2 validation requires at least one sample product: `.claude/workspaces/website/blueprints/ecommerce-website.md`, sections Phase 0 Actions, Phase 1 Info Gathering, and Phase 1r to Phase 2 validation criteria.
6. E6 Blueprint re-entry refuses on unfinished records, deletes prior records, rewrites the tuple with fresh `phase_entered_at` and cleared selections: `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `enterBlueprintChecked`, called by `.claude/workflow/scripts/enter-blueprint.ts` `main`.
7. E7 Prior decisions, operator tier: no grant, no magic words, info-gathering only, business root holds operator-owned facts, generated artifacts moved out: `issues/chart/business-write-grant/forks/grant.md` Taken and `forks/owners.md` Taken, plus the Bash `cp` operation proof in `grant.md` Findings. #179 resolved by collecting at info-gathering: `issues/chart/analytics-apply-declined/CHART.md` Forks taken.
8. E8 Team halt, product per-unit failure with guided question, purchase-facts source requirement: `.claude/skills/write-content/SKILL.md` Step 0.5; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` team read and Step 2.9 Ecommerce Purchase Facts Admission; `.claude/skills/write-content/kit/contracts.md` prep failure note.
9. E9 Info-gathering checkpoint already consults intake validators before clearing: `.claude/hooks/validation/validate-photo-intake.ts` header, naming `approveCheckpoint` in `hook-state-checkpoint.ts`.
10. E10 Existing test surface for the declared branch (live window allows, undeclared sibling, missing agent, closed window, symlink, `from-client` all refuse): `.claude/hooks/tests/business-write-process.test.ts`, declared business output tests.
11. E11 Report facts, operator tier: phase, 69 of 84 products, block message, workaround, expected behavior: `issues/chart/business-write-orchestrator/INTAKE.md` (#333). Consumer update path: `.claude/workflow/orchestrator.md`, `/admin-factory-update` row.

Most important open item: Q3. If procedural approval is accepted, the elegant fix already half exists (the declared window) and L1 is small. If not, this chart reopens #109 and should say so in its own Taken record.
