# Position

The research-build leaf is sound in intent, but the same lesson the sibling intake leaf (`04s-pr-prompt-intake`) learned applies here even more strongly: the master prompt already owns the entire research engine, so this leaf should be a thin **stop-and-harvest boundary** over that engine, not a second research instruction system.

Read against the live master prompt snapshot, Phases 9 through 14 already define everything this leaf wants: build the research question (Phase 9), mine and rate data sources (Phase 10), re-check originality for the winning idea (Phase 11), build a defensible methodology with plain-English plus technical detail (Phase 12), execute or simulate the analysis with explicit proxy/blocked-data rules (Phase 13), and extract the strongest findings (Phase 14) (`issues/pr-blueprint-phasing/source-pr-prompt.md`). The prompt also already defines the exact artifacts the brief calls deliverables: the source access ledger (`issues/pr-blueprint-phasing/source-pr-prompt.md` lines 36 and 1042-1058), the reproducibility bundle — dataset ledger, formula, weights, unit of analysis, inclusion/exclusion rules, top/bottom results, sanity checks (`issues/pr-blueprint-phasing/source-pr-prompt.md` lines 38 and 1190-1206), and the calculation gate plus placeholder ban (`issues/pr-blueprint-phasing/source-pr-prompt.md` lines 1824-1837).

So the real work of this leaf is not "write a research prompt." The master prompt's failure that motivated this whole series was structural: run end-to-end in one shot and the model drifts into Phase 16+ press-release copy before the Phase 13 calculations are finished (`issues/pr-blueprint-phasing/pr-blueprint-phasing.md`). The fix this leaf must deliver is the **phase boundary** — get ChatGPT to complete Phases 9-14 for the operator-approved angle and HALT before Phase 15/16 (headlines / press release), then harvest that research output into a stable `research-bundle.md` that leaf `07s-pr-research-qa` can inspect. Two genuinely new things only: the stop boundary, and the harvest contract. Everything inside the bundle should reuse the master prompt's own ledger / reproducibility / calculation-gate definitions verbatim, not re-specify them.

The one place the current brief risks drift is its "support variable data-led PR methods such as rankings, comparisons, access gaps, forecasts..." line. That goal is correct, but it must be satisfied by keeping the bundle **method-agnostic** — capturing whatever method the approved angle chose plus the transparency the master prompt already requires — not by enumerating a field template per metric type. A per-metric schema is the deterministic-universal-calculator path the seed explicitly rejected (`issues/pr-blueprint-phasing/pr-blueprint-phasing.md`).

# Recommended Direction

**1. Run research as a continuation of the same ChatGPT conversation, not a fresh standalone research prompt.**
The intake leaf submitted the full filled master prompt; leaf 05 captured the approved angle from its Phase 8 output. This leaf should continue that same conversation with a short scoped steer rather than open a new prompt. A fresh research sub-prompt would lose the in-conversation context the master prompt built — the Phase 1 client authority map, the Phase 2 hook scan, the filled variables, and the selected angle's rationale — and would force re-specifying the source ledger and reproducibility bundle the conversation already has loaded. Continuation reuses all of it. The scoped steer is the boundary instruction, not a re-teaching of how to do research.

**2. Make the phase boundary the leaf's primary deliverable.**
The steer instructs ChatGPT to: re-confirm the approved angle and operator constraints from `selected-angle.md`; complete Phases 9-14 (research question, data-source mining, originality re-check, methodology, execute/simulate analysis, findings extraction) for that angle; run the master prompt's own Phase 13 sanity checks on top/bottom results; and STOP before Phase 15 (headlines) and Phase 16 (press release). Verify the boundary held by inspecting the harvested output for the absence of press-release, website-article, and pitch sections — if those appear, the boundary leaked and the leaf re-steers or HALTs. This is the structural control the single-prompt run lacked.

**3. Reuse the master prompt's calculation gate and blocked-data behavior; do not author a new one.**
When calculation is possible, the bundle carries calculated findings. When a primary source is inaccessible, the bundle uses the closest defensible public proxy, labels proxy findings as proxy, and never fills placeholders — exactly the master prompt's existing rule (`issues/pr-blueprint-phasing/source-pr-prompt.md` lines 27-32 and 1197-1199). When no defensible proxy exists, the bundle records a blocked-data status with the specific source/file that could not be accessed, mirroring the prompt's blocked-data brief (`issues/pr-blueprint-phasing/source-pr-prompt.md` line 1837). The bundle's publishability self-status is explicitly marked preliminary — this leaf produces, leaf 07 judges.

**4. Pin `research-bundle.md` to the run folder, method-agnostic in shape.**
Save the bundle into the same per-run home the intake leaf established: `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/research-bundle.md` (`.claude/docs/browser-packs.md` line 99). It is a prompt-flow phase artifact, not a promoted deliverable, so it does not belong under `.spec/.../deliverables/` (`.claude/docs/architecture.md` lines 40 and 47) — the press release / article / pitch deliverables of phase 03 own that root. The bundle's required sections are method-agnostic: selected angle + constraints, source access ledger, chosen method, methodology detail, calculated-or-proxy-or-blocked findings (whatever shape the method produced), limitations and blocked-data notes, open questions for QA, and preliminary publishability status. No per-metric field template.

**5. Carry the no-stop invariant for the long-running research/calculation response.**
The Phase 13 calculation pass is the longest ChatGPT response in the workflow and was the one the operator had to babysit manually (`issues/pr-blueprint-phasing/pr-blueprint-phasing.md`). The browser-core ops here are read-only monitor-and-harvest: wait for the response to finish (including "continue generating" continuations) without interrupting the model's thinking, then snapshot/extract the research output. Author no op that cancels or interrupts a running response. Keep this a dry-run recipe; pack promotion stays with leaves `11p-pr-browser-core-recording` and `12s-pr-pack-promotion`.

**6. Define the inbound and outbound contracts.**
Inbound: this leaf consumes `selected-angle.md` from leaf 05 — the approved angle plus anti-crowding constraints. Outbound: `research-bundle.md` (plus the harvested raw ChatGPT research response as run evidence) is the single artifact leaf `07s-pr-research-qa` consumes. State that 07 cannot run, and final-copy phases cannot run, until this bundle exists with real or explicitly-blocked findings.

# Risks

- **Parallel research-instruction system.** Authoring a fresh research prompt that re-specifies the source ledger, reproducibility bundle, and calculation gate creates two definitions of the same artifacts that drift apart over time — the parallel-path smell the host review sequence guards against. Mitigation: continuation steer that references the master prompt's own Phases 9-14, ledger, and reproducibility bundle by number rather than restating them.
- **Per-metric schema creep.** "Support rankings, comparisons, forecasts, access gaps..." can tempt a structured field template per method, which is the deterministic universal calculator the seed forbade (`issues/pr-blueprint-phasing/pr-blueprint-phasing.md`). Mitigation: keep `research-bundle.md` method-agnostic — fixed transparency sections (ledger, method, limitations, findings, open questions), variable findings shape.
- **Boundary leakage into final copy.** A weak stop instruction lets ChatGPT continue into Phase 16 press-release drafting — the exact original failure. Mitigation: explicit stop-before-Phase-15 steer, plus a post-harvest check that the bundle contains no press-release / article / pitch sections.
- **Self-QA scope creep.** The brief's non-goal says do not double-check the research here; that belongs to leaf 07. The master prompt's Phase 13 sanity checks are part of *producing* findings and stay in scope, but a second validation/approval pass does not. Mitigation: bundle ends with "open questions for QA" and preliminary status, not an approve/revise/block verdict.
- **Continuation loses context if the conversation was reset.** If the run reopens a cold conversation, the continuation steer has nothing to continue. Mitigation: treat `selected-angle.md` plus the run folder's filled-prompt artifact as the recovery inputs, and re-establish angle + constraints in the steer so the leaf is resumable even across a conversation boundary.

# Simpler Alternative

Collapse the leaf to two jobs and add no new prompt prose beyond the boundary steer:

1. **Continuation steer:** "For the approved angle in `selected-angle.md`, complete the research, data-source, methodology, calculation/proxy, and findings work the master prompt already defines, then stop before headlines and the press release."
2. **Harvest:** copy the conversation's research output into `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/research-bundle.md`, preserving the master prompt's source ledger and reproducibility bundle as-is.

No new ledger format, no reproducibility-bundle re-specification, no per-method field schema. This is the lowest-complexity path and is plausibly sufficient, because the master prompt already contains the full research engine and its calculation/proxy/blocked-data rules — the single-prompt run failed on *phase ordering*, not on a missing research instruction. Cost: less prescriptive about the bundle's section layout, so leaf 07's QA contract must define exactly which sections it inspects rather than relying on a rigid producer schema. Recommendation: default to this path; add explicit bundle sections only where leaf 07's QA needs a guaranteed anchor to check against.

# Checklist

### Inbound contract
- [ ] Consume `selected-angle.md` from leaf `05s-pr-angle-checkpoint`: approved angle, operator constraints, anti-crowding directives.
- [ ] Resolve the active run folder `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/` and the filled-prompt artifact as recovery context for a resumable continuation.

### Research continuation steer
- [ ] Continue the existing ChatGPT conversation; do not open a fresh standalone research prompt.
- [ ] Restate the approved angle and operator constraints from `selected-angle.md`.
- [ ] Instruct completion of master-prompt Phases 9-14 for the angle (research question, data-source mining, originality re-check, methodology, execute/simulate analysis, findings extraction), referencing the prompt's own phase numbers rather than restating method.
- [ ] Require the master prompt's source access ledger (source name, publisher, exact page/file, direct URL or retrievable identifier, access date, variables used, substitutions).
- [ ] Require the master prompt's reproducibility bundle (formula, weights, unit of analysis, inclusion/exclusion rules, top/bottom results, sanity checks) when numbers are produced.
- [ ] Instruct an explicit STOP before Phase 15 (headlines) and Phase 16 (press release); produce no press release, article, or pitch copy.

### Calculation / proxy / blocked-data
- [ ] Produce calculated findings where source data is accessible.
- [ ] Use the closest defensible public proxy when an ideal source is blocked; label proxy findings as proxy.
- [ ] Never fill placeholders; record a blocked-data status naming the specific source/file when no defensible proxy exists.
- [ ] Run the master prompt's Phase 13 sanity checks on top/bottom results as part of producing findings (not as a separate QA pass).

### Research bundle artifact
- [ ] Save `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/research-bundle.md`; do not write it under any `deliverables/` root.
- [ ] Include: selected angle + constraints; source access ledger; chosen method; methodology detail; findings (calculated, proxy-labeled, or blocked — whatever shape the method produced); limitations and blocked-data notes; open questions for QA.
- [ ] Include a publishability self-status explicitly marked preliminary.
- [ ] Keep the bundle method-agnostic: fixed transparency sections, variable findings shape; no per-metric field template.
- [ ] Preserve the harvested raw ChatGPT research response in the run folder as evidence.

### Browser-core monitor-and-harvest
- [ ] Specify read-only ops only: wait for the long-running response to finish (including "continue generating" continuations) → snapshot → extract research output. Canonical ops only.
- [ ] Author no op that cancels, interrupts, or stops a running ChatGPT response (no-stop invariant).
- [ ] Author no credential / login-automation op (empty v1 `{ secret_env }` allowlist) (`.claude/docs/browser-pack-authoring.md`).
- [ ] Keep the recipe at dry-run stage; defer pack promotion to leaves 11 / 12.

### Boundary verification and outbound handoff
- [ ] After harvest, verify the bundle contains no press-release / website-article / journalist-pitch sections; re-steer or HALT if the boundary leaked.
- [ ] State the outbound contract: `research-bundle.md` is the single artifact leaf `07s-pr-research-qa` consumes; QA and final-copy phases cannot run until it exists with real or explicitly-blocked findings.

### Terminology / tension capture (for synthesis into plan.md)
- [ ] Record that the research artifacts (ledger, reproducibility bundle, calc gate, proxy/blocked rules) are reused from the master prompt, not re-defined by this leaf.
- [ ] Record the `research-bundle.md` run-folder placement (not a `deliverables/` path).
- [ ] Record the no-stop invariant as a read-only monitor-and-harvest constraint on the Phase 13 long-running response.

## Rebuttal Addendum

Pending rebuttal. To be written against Codex's independent position once it exists.

## Addendum Log

- 2026-05-27: Placeholder file created during series update.
- 2026-06-05: Wrote Claude's independent planning position. Grounded in the live master prompt snapshot (Phases 9-14, source access ledger, reproducibility bundle, calculation gate, proxy/blocked-data rules), the seed's single-prompt premature-final-copy failure, the run-folder home (`.claude/docs/browser-packs.md`), the deliverable-placement rule (`.claude/docs/architecture.md`), and the empty v1 credential allowlist (`.claude/docs/browser-pack-authoring.md`). Recommends a thin stop-and-harvest boundary over the master prompt's existing research engine via same-conversation continuation, a method-agnostic `research-bundle.md` in the run folder, reuse of the master prompt's calc-gate/proxy/blocked rules rather than a new one, a no-stop monitor-and-harvest browser contract for the long Phase 13 response, and a boundary-leak verification before handoff to leaf 07. Flags per-metric schema creep and parallel research-instruction systems as the main risks.
