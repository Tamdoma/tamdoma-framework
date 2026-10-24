# Leaf review C: repair-before-halt

Disagreements only. Draft lines are in the scratchpad `brief.md` / `design.md`; evidence is `path:line` in the framework repo at main `1e3ac76d0`.

## 1. brief:39 (criterion 3) claims a trigger the owned surfaces cannot create

Draft: the `halt.md` producer-defect step runs "for every HALT or stop".

Correction: `halt.md` cannot widen its own trigger. The only routing into it is the row "Skill returns HALT" (`.claude/workflow/orchestrator.md:93`), which is not an owned surface. A large class of in-phase stops never returns a HALT: satellite loader stops are defined as failed steps with no operator question (`.claude/skills/write-satellite-content/SKILL.md:113`, same text at `.claude/skills/arch-plan-satellite-network/SKILL.md:63`), and the phase subroutines stop and report the code verbatim (`.claude/skills/write-satellite-content/subroutines/phases/prep.md:42`, `verify.md:45`, `finalize.md:42`). Those runs end as FAILED logs, not HALT returns, so the new step never runs for them. Either own the routing surface (`orchestrator.md:93` and however a blocked/FAILED completion is handled) or narrow criterion 3 to HALT returns and drop the Why claim at brief:26 that one step "covers every site". Audit B H1 is exactly this uncovered class.

## 2. brief:52 (criterion 7), diff half, edits a subroutine the operative route does not call

Draft owns `diff-vs-prior-run.md` step 3 (design:98) so a refusal "goes back to the subroutine that wrote it".

Correction: the whole-skill analysis route never executes that subroutine. It invokes the script directly and propagates the refusal unchanged (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md:65`), under a blanket "Propagate every leaf HALT unchanged" (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md:84`). Editing `diff-vs-prior-run.md` step 3 changes nothing on that route. Add `whole-skill-analysis.md` steps 13-14 and its HALT Propagation section to the owned surfaces, or rewrite criterion 7 to say the diff case is delivered only by the `halt.md` re-dispatch of the whole skill, in which case "goes back to the subroutine that wrote it" is not what happens. The disavow half is fine: step 13 does execute the subroutine (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md:64`), and that subroutine writes the marks itself before invoking the builder (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md:90`, `:94-95`), so an in-subroutine repair loop can deliver it.

## 3. brief:47 and brief:50 (criteria 4-5): a code list cannot carry the cadence boundary

Draft: retry "a proposal-content refusal raised before the engine's first write"; criterion 5 is stated per refusal code; design:115 leaves the plan to list codes and exclude commit-path `PROPOSAL_BINDING_MISMATCH`.

Correction: the caller sees only the stderr code and detail, and the same code is raised at fixable and unfixable sites. `MISSING_INPUT` covers the CLI (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:108`), a missing persona (`:474`) and sitemap (`:478`) the producer cannot supply, and the missing proposal the producer can (`.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts:242`, loaded at `run-drip-cadence.ts:435`). `NETWORK_ID_MISMATCH` covers config versus CLI argument (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:416`) and proposal versus config (`:437`). "Before the first write" is also true of producer-unfixable codes such as `UPDATE_BASELINE_MISSING` (`:203`) and `DRIP_APPLY_FROZEN_LEDGER` (`:422`). The caller rule therefore has to be a code-plus-detail list (for example `MISSING_INPUT` only when the detail names `drip-proposal.json`), and criterion 5's tests need to cover those pairs. On safety itself I agree with the draft: the only writes are the ledger commits and log append (`run-drip-cadence.ts:603`, `:605`, `:614`), and the ledger writer runs the mutate callback before any write (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:233-238`), so even the commit-path binding assert at `:606` writes nothing. But that also means design:115's exclusion can only be implemented by matching its detail text ("ledger changed before commit"), which neither draft states.

One missing requirement in criterion 4: the producer re-dispatch needs a fresh handoff and `log_path`, as criterion 3.1 already requires on the orchestrator path. The first producer dispatch is a handoff Skill invocation (`.claude/skills/admin-satellite-publish-cadence/SKILL.md:33`), and a DONE log at a handoff's `log_path` blocks re-dispatch (`.claude/skills/_shared/common-boilerplate.md:182`). As written, an implementer can satisfy criterion 4 with text whose second dispatch is blocked.

## 4. Blocking-text sites of the owned class that the grep missed

The fork record's grep patterns would not match either of these. Both are in-phase, in the same skill that owns the producing step, and both bar the in-run repair exactly as the owned disavow and diff texts do. If the answer is that the `halt.md` step covers them because they HALT, that answer applies equally to disavow and diff, and the owned site edits lose their stated reason.

- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md:22`: "`HALT: DILUTOR_FIT_PREVIEW_FAILED`… fix the pools or providers, never the fit. Surface it verbatim and stop." The remedy named in the same sentence is work this skill's own finalize owns, and the other arm of the same file already repairs and reruns (`:42`). This is audit C F7, inside the leaf's scope, not a gate and not closed-phase re-entry.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md:24`: "Surface the stderr line… verbatim; do not retry, patch inputs, or re-rank." This literally matches the `do not retry` grep pattern and is still absent from the owned list. Two of its codes are justified stops, but `PROVIDERS_GBP_INVALID` carries its agent-side remedy in the same line ("a corrected or `null` observation"), and the observations file is agent-written in this skill. Medium confidence: the fix may belong to the observation-writing step of the same run rather than a patch inside finalize, but the blanket "do not retry" bars both.

## 5. brief:39 and design:18 leave the duplication door open for `halt.md`

Draft: criterion 2 says Acceptance and Dispatch must not restate the rule (brief:38), but criterion 3 and design:18 ("applies the same test from the orchestrator side") impose no such condition on the new `halt.md` section.

Correction: an implementer can copy the four-part test and the bound into `halt.md`, pass every done-criterion, and create the second copy the Taken decision exists to avoid (rule text lives once, in the HALT Protocol at `.claude/skills/_shared/common-boilerplate.md:230`). Add the same condition to criterion 3: the `halt.md` step references `#halt-protocol` for the test, bound and exhaustion, and states only the orchestrator-side actions (re-dispatch producer, re-dispatch halted skill, count, hand off).

Most important: point 1. As drafted, the leaf's central mechanism runs only when a skill returns the literal HALT signal, because `orchestrator.md:93` is the sole route into `halt.md` and it is not owned. Every FAILED-stop site stays uncovered while the brief claims coverage of every site.
