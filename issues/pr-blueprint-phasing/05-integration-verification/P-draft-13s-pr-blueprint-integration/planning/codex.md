# Position

The integration issue should be treated as a real verification gate, not a final recap. Its job is to prove that the blueprint, artifacts, skills, prompt phases, browser evidence, and hard deliverables form one coherent system. This is where hidden mismatch usually appears: the blueprint names one artifact, the skill writes another, the browser log points to a third, and the final folder looks complete even though the research QA gate was bypassed.

# Recommended Direction

Start integration only after the phase-01 contract leaves have been synthesized and approved. The blueprint manifest, artifact contract, and skill contract define the vocabulary that every later leaf uses. If those are still fluid, integration will just keep chasing moving names.

The integration implementation should assemble the accepted decisions into `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` and any sibling umbrella artifacts under `.claude/workspaces/seo/data-led-pr-campaign/`. It should then verify that each phase consumes a real prior artifact: prompt intake produces business context and prompt snapshot; ideation produces angle options; operator review produces selected angle; research build produces the research bundle; research QA produces approved/revise/blocked status; final writing consumes approved research QA; browser recording references the run and outputs.

The hardest integration risk is false blocking. We should not claim that a contract is enforced just because the blueprint says it. If the implementation has not yet added a handoff schema check, deterministic verification, or skill-level halt, the Phase Contract should be advisory and name the promotion criterion. Honest advisory contracts are better than fake blocking contracts.

The second major risk is scope creep at the finish line. The integration issue should not add media-list building, outreach sending, website page creation, chart animation, contact discovery, or new PR analytics. Those may be useful later, but this blueprint version ends with the three hard deliverables the operator named: press release PDF, research article markdown, and journalist pitch markdown. Press release markdown is retained as render source, not marketed as a fourth promised client deliverable.

The third risk is browser automation overreach. The integration issue should verify `browser-core` usage and recording, but it should not require a global pack for the full workflow. Dynamic ChatGPT branching remains skill/browser logic plus run evidence. Pack promotion is only for stable flat subsets.

The integration smoke should be realistic. Because ChatGPT login and Pro/Extended state involve operator-authenticated browser state, a fully automated CI test is unlikely. A valid smoke can be a documented manual dry run or fixture-driven artifact walk that proves the phase gates block correctly. The important thing is to verify the objective: final copy cannot be produced before selected-angle and research QA approval artifacts exist.

# Risks

- Integration may pass syntactically while missing the actual research-QA-before-copy behavior.
- A missing skill could be hidden behind a generic existing skill assignment.
- The final deliverable folder could contain extra files that confuse the operator's promised output set.
- Browser-pack enthusiasm could turn dynamic ChatGPT interaction into an invalid flat-pack manifest.
- Verification may be skipped because some parts require manual ChatGPT state; the issue should document manual smoke rather than pretending automated coverage exists.

# Simpler Alternative

Declare the series done once each leaf creates its files. I reject this because a complex blueprint is only useful if the cross-phase handoffs line up. The integration leaf is the system-level proof.

# Checklist

- [ ] Verify blueprint manifest exists and schema passes.
- [ ] Verify umbrella contract files exist where referenced.
- [ ] Verify selected-angle blocks research.
- [ ] Verify research QA blocks final copy.
- [ ] Verify final deliverables are exactly in the approved output set.
- [ ] Verify media-list scope is absent from production workflow.
- [ ] Verify browser-core recording paths exist.
- [ ] Verify no-stop invariant is present.
- [ ] Verify pack promotion is not premature.
- [ ] Record residual advisory contracts honestly.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
