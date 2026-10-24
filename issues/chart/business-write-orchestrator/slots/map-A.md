# Opening map: business-write-orchestrator, slot A

Destination: a business record a later phase requires can be added after operator approval, without bypassing the business-write hook or re-approving earlier phases (#333). Evidence read 2026-10-21, tier better-than-training (inspected repo code) unless marked.

## Live surface facts

- E1. `business-write-gate.ts` `decideBusinessWrite`: order is real-path resolve, phase permission, from-client refusal, then `agentId` non-null and `matchDeclaredBusinessOutput(path)` allows `declared-business-output` in any phase; only after that does the phase check deny (`info-gathering` allows, `project-init` blank-only, else `user-phase-write` block). The main orchestrator session (agentId null) has no route after info-gathering.
- E2. The declared window comes from the handoff: `hook-state-tracking.ts` `buildDeclaredOutputAuthority` copies `handoff.outputs.business_paths`; `pretool/declared-output-window.ts` `openDeclaredOutputAuthority` opens it on Skill admission (`pretool-skill.ts`). `matchDeclaredBusinessOutput` matches exact paths only.
- E3. `validate-handoff-schema.ts` `validateBusinessPaths` + `business-write-gate.ts` `classifyDeclaredBusinessPath`: each `business_paths` entry must be a file equal to a `produces[].output_path_pattern` of the dispatched skill. Exact string compare, so a placeholder pattern such as `products/sample-products/[slug].md` cannot match a real product file.
- E4. Working precedent of the late lane: `write-research-voc` declares `/.spec/shared/business/voc/research.md` and `facts/local.md` in produces (SKILL.md frontmatter) and runs in `info-gathering-research`, a phase after info-gathering. So declared business writes after info-gathering already work.
- E5. No skill produces `team/overview.md` or `products/sample-products/*` (grep of skill frontmatter and `skill-dependencies.yaml`). Answer to the concrete question: today the orchestrator cannot dispatch a skill that declares `team/overview.md`, because no skill's produces lists it, so `validateBusinessPaths` refuses `handoff-business-path-undeclared`; if one did, the gate would allow the subagent's write (E1). Per-product records would still fail E3's exact match. Not verified: whether admission refuses a blueprint-mode handoff whose skill is not the current phase's skill (no such check found in `validate-handoff-schema.ts` `validateBlueprintModeContext`; open for the map merge).
- E6. Contract mismatch in the blueprint itself: `ecommerce-website.md` Phase 0 business tree has no `team/` folder, and Phase 1 "Required information" asks for no team record and only "Sample product data (at least 2-3 products per department)". `write-content/SKILL.md` Step 0.5 makes `team` mandatory for in-scope types (homepage, about, ...) and `extract-unit-specs.md` Step 2.9 needs a record for every `product-page` unit, while `arch-create-ia` `mapping/product-catalog` builds product pages from the whole catalog. Local and national blueprints do have `team/` in Phase 0. So an ecommerce run reaches prep missing data by design, not by operator error.
- E7. `PRODUCT_RECORD_MISSING` is per unit (`status: failed`, run continues); `MISSING_BUSINESS_DATA: team` halts all of prep (`SKILL.md` Step 0.5).
- E8. Precedent for machine checks at info-gathering approval: `hook-state-checkpoint.ts` runs `evaluatePhotoIntakeGate`/`evaluateVideoIntakeGate` on the info-gathering checkpoint and refuses approval when incomplete.
- E9. Precedent for operator approval carried as data: `write-content` `inputs.no_customer_words_approval` (handoff string copied into specs and the log, `extract-unit-specs.md` Step on VOC).
- E10. `enter-blueprint.ts` `--at` refuses while blueprint-mode records are open and writes a fresh phase index and `phase_entered_at`, so returning to info-gathering re-arms every later checkpoint.
- E11. Binding prior decisions: `business-write-grant/forks/grant.md` Taken (operator 2026-10-01): "no permissions for me to grant, just make it possible to write into during the info-gathering phase"; no grant record; every other phase denies; main-session writes only in info-gathering. `owners.md`: business root holds only operator-owned facts. `analytics-apply-declined` (#179): the late-required analytics IDs were moved into info-gathering (blueprint Phase 1 step 6), not given a late lane.

## Forks

F1. Where the fix lives.
- O1a Prevent: info-gathering asks for and checks every record later phases of the selected blueprint require (ecommerce Phase 0 gets `team/`, Phase 1 asks for team and a record per catalog product), with a checkpoint gate like E8. Follows #179 and #109 decisions. Cost: does not unblock a run already past info-gathering; product set may only be final after IA (E6), so a check at info-gathering can only cover what catalog-overview lists.
- O1b Late declared lane: a small skill (e.g. business-record writer) whose produces declares the needed record, dispatched by the orchestrator after the operator approves, reusing E1-E4. Works in any phase, no gate change. Breaks later: E3 exact-match blocks per-product paths unless the window learns directory or per-unit declared paths, which widens the hole the #109 chart closed; invites "add a record" as an escape from every missing-data halt.
- O1c Non-resetting return: `enter-blueprint --at info-gathering` keeps later approvals. Breaks the tuple/checkpoint model (E10) and lets any phase be re-entered with stale approvals; largest blast radius.
- O1d Soften consumers: ecommerce in-scope types do not require `team`, and product pages without records are left out of scope or written from catalog data. Changes content truth rules (writer brief: facts from records); may be right for team on ecommerce, wrong for purchase facts.
- Likely answer is O1a plus a narrow O1b for the stuck run, or O1a plus O1d for team. Reconcile with E11: a late lane reopens the operator's 2026-10-01 "every other phase denies" decision, which autopilot may reopen only with the reason recorded.

F2. Who writes and how approval is expressed (only if O1b).
- O2a Subagent dispatch with `business_paths` (existing lane) plus an approval string in the handoff (E9 shape) copied to the log. No hook change.
- O2b Main-session write gated by an approval record file. New mechanism, the grant record #109 dropped.
- Pitfall: approval recorded only in chat is unverifiable; removed by the handoff field plus log line.

F3. Team on ecommerce: required or optional (O1a vs O1d). E6 shows ecommerce never asked for it. Practitioner question: does an ecommerce homepage/about need named people? Many DTC stores have no team page.

F4. Product-record scope: every IA product page needs a record (current E6/E7), or prep writes only products with records and lists the rest. Either way info-gathering must state the rule the prep enforces (writer/checker share one rule, standing design).

F5. Reaching the stuck korvat run. A framework fix lands by `admin-factory-update`; the run is at `content-writing-prep` index 6. O1a alone does not help it; documented workaround (operator `!` shell write, intake) remains. Decide whether the leaf must unblock in-flight runs.

## Practitioner questions

- Workflow engines (e.g. approval gates in CI/CD, BPMN "compensation"): late-discovered inputs are usually handled by a validation step before the gate that needs them, not by reopening earlier gates. Tier model-knowledge; no search run yet, to do at fork research.
- Is the requirement list per blueprint derivable from consumer skills (one rule definition) instead of a hand list in the blueprint that drifts again?

## Pitfalls

- P1 Drift between blueprint "Required information" and consumer halts (cause of #333 and #179). Removed by one shared requirement list read by both the info-gathering gate and write-content prep, with a done-criterion that an ecommerce fixture missing team fails the info-gathering gate.
- P2 Late lane becomes a general bypass. Removed by exact-path produces only and the approval field (O2a), never directory windows.
- P3 Re-entry resets approvals (E10). Removed by not choosing O1c.
- P4 Per-product exact match (E3). Removed by O1a/F4 or by a declared list of exact paths built at dispatch, if O1b covers products.

## Recommended split (pending forks)

- Leaf 1 `ecommerce-intake-requirements`: ecommerce Phase 0/1 ask for the records write-content requires (team or its removal per F3, product record per catalog product per F4) and the info-gathering checkpoint refuses approval while they are missing (E8 pattern). Proof: fixture run of the checkpoint with and without the records.
- Leaf 2 (only if F1 picks a late lane) `business-record-lane`: a skill with exact-path produces and an approval field, dispatched after approval in any phase. Proof: dispatch in `content-writing-prep` writes `team/overview.md`; undeclared path still blocked.
- No dependency between them; parallel leaves of one issue, both sourcing Tamdoma/tamdoma-framework#333.
