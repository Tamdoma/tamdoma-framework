# Fork notes B: runs (lean-astro-lane)

Slot B, 2026-12-05. Blind: no other slot's fork notes read. Read: `forks/runs.md`, both INTAKE files, `slots/map-merged.md` with `## After rebuttals`, `CHART.md` `## Destination`, the locks named in the brief, B's own `map-B.md` and `map-rebuttal-B.md`.

Evidence marks. (H): from one Haiku Explore run with `path:line` cites, read 2026-12-05. (B): B opened the line itself. Outside sources carry who, date and whether B re-opened them. Aliases: `AS/` = `.claude/skills/dev-build-astro/`, `EM/` = `.claude/skills/dev-build-emdash/`, `SH/` = `.claude/skills/_shared/`, `H/` = `.claude/hooks/`.

Main point: the shared runner already records each gate run and already fails a missing script. Three of the four questions are solved by using it everywhere and deleting what duplicates it. Q4 needs no new number, because the framework already has a repair bound of 2.

## Q1 Built-output gates bind `build-verify` only

**Pick: yes. The 20 shared gates bind `build-verify` (and `default` while that route exists). The `page-assembly-finalize` route drops `phases/build-verify` and `phases/post-build-gate`, and runs no build.**

- Reason 1: finalize reads no build. Its own text says the build runs after it and that it never consumes `dist_root`. Its outputs are inputs for the build.
- Reason 2: the only phase between is forms declaration, and its script reads no `dist/`.
- Reason 3: the finalize build is of a site without `forms.yaml`, so its CSP is compiled without forms. `form-declarations`, `csp-freshness` and `parity` already bind `build-verify` only for that reason. The first pass verifies a build that is replaced one phase later.
- Reason 4: a finalize pass is not reused at `build-verify`. The skip needs the same phase and the same attempt. So each walk runs 20 gates twice, with two 600 s browser gates among them.
- Cost: a page-assembly defect shows one phase later. The phase between is a short script phase.
- Edits: the `routes` arrays of 20 entries. `AS/SKILL.md:299-302`. The texts that claim a built site (`AS/subroutines/finalize/forms-declaration.md:39`, `AS/SKILL.md:359`). The tests that pin the binding.
- This also settles the E3 prose conflict. With one build, `forms.yaml` exists before it, so `page-assembly-finalize.md:65` becomes true.

**Rejected**

- Keep both runs. It pays a second full pass each walk to see a defect one script phase earlier, on a build that is known to be incomplete.
- Keep a plain build exit check at finalize (B's map K4). It keeps a build nobody reads. A broken build fails at `build-verify` with the same repair owner.

**Evidence**

- E1 repo text (H): "On this route the build runs after finalize, so finalize never invokes the verifier and never consumes `dist_root`." `AS/subroutines/finalize/page-assembly-finalize.md:281-283`. Outputs `.page-bindings.json`, `.indexability-intent.json`, `:45-52`.
- E2 repo code (H): route entries `AS/SKILL.md:299-302` and `:311`. 20 gates bind three routes, three bind `build-verify` only, `AS/verification-gates.json`.
- E3 repo code (H): `AS/scripts/declare-forms.ts:22,125-128,142,150-151` reads `form-keys.yaml`, `offers.yaml`, `forms.yaml` and the Formspark receipt.
- E4 repo code (H): the passed-run skip needs equal skill, gate, phase and a current attempt (`H/infrastructure/verification-gates.ts:613-620`, `H/infrastructure/residue-triage.ts:563-571`). "Not reused across the two phases" is derived, not run.
- E5 blueprint (H): forms declaration is the only phase between, `.claude/workspaces/website/blueprints/local-business-website.md:220-249`.
- E6 research paper, Gao, Yang and Yang (Alibaba Cloud), "Looping Is Not Reliability", arXiv 2607.24604 v3, 2026-10-04, AgenticDev '26, fetched by B through alphaxiv (page cut at about 65%). Worth hearing: a measured study of verification and stopping in agent repair loops. Finding: evidence is valid only when bound to the exact state it was produced on. In their replay, state binding intercepted every stale-evidence harm (12 and 34 cases, from the page's summary part). A pass on the finalize build is evidence about a state the walk then replaces.
- E7 other, GitHub issue alondero/buildmesh #2621, 2026-10-27, from B's map, not re-opened: full verification ran eight times on one change, 119 minutes.

**Pitfalls**

- R1 A later phase may read the finalize build. The redirect-continuity extension attaches after `development-page-assembly-finalize` with route `rebuild`. `AS/subroutines/phases/rebuild.md:32,42` runs `scripts.build` itself (B grep), so it should not need the finalize build. Removed by a probe before handoff: one walk on the bench fixture from finalize through forms to `build-verify` with no finalize build, and a grep of every phase that attaches after finalize for a `dist_root` input.
- R2 The blueprint's finalize phase may declare outputs only the dropped subroutines write (`dist_root`, `verification_report`, `build_report`). Removed by the leaf reading the four build blueprints' phase entries and telling lean-website-blueprint.
- R3 Tests pin the binding: `H/tests/one-gate-path.test.ts:79` asserts the `metadata-boundary` routes literally, plus `gate-route-binding-replay.test.ts`, `gate-route-binding-live-list.test.ts` and `verification-gates.test.ts`. Removed by editing them in the same leaf.
- R4 `metadata-boundary` is a protection and loses two bindings. It still runs at `build-verify`, before deploy, which is before its effect. Removed by stating this in the leaf so the change is not read as weakening a protection.
- R5 The advance command skips route-bound gates today (`.claude/workflow/scripts/advance-phase.ts:950`). Removed by the handoff to lean-walk-control: every kept astro gate binds exactly `build-verify` and `default`.

**Missing question**

- M1 Inside one route the build may run twice. The build entry command is printed in `AS/subroutines/phases/build-verify.md:149` and again in `AS/subroutines/phases/post-build-gate.md:185` (H). The fork removes the duplicate between phases and does not ask about the duplicate inside the route.
- M2 With one build, should forms declaration stay a separate phase after finalize? Off route (lean-website-blueprint). This fork changes the facts that chart decides on.

## Q2 Emdash gates

**Pick: rebind to the real routes, run through the shared executor, reduce `run-gates.ts` to a wrapper or delete it. The gates stay before export.**

- P1 `EM/verification-gates.json`: `routes: ["convert", "default"]` replaces `phases: ["development"]` on every kept entry.
- P2 `convert.md` step 6 runs the shared executor. `run-gates.ts` shrinks to a wrapper that calls it for route `convert` and writes the step record, because `export.ts` copies step records into the receipt and `spine.ts` calls the step. If both can take the shared runner's exit code, the file is deleted.
- P3 A missing gate script fails. The shared executor already does this. The skip in `run-gates.ts` goes.
- P4 One run, before export. The skill's last step already calls the shared executor. With step 6 recorded in `gate_runs`, the same-attempt skip makes that last step run nothing again. The advance command can see the same record.
- Reason: signposts 8a, one implementation per job. Today the registry path reports "nothing verified" and exits 0 for emdash, so the advance lock (item 3) would run zero emdash gates.
- Cost: four emdash test files that call `run-gates.ts`, one with the literal `17 pass, 0 fail, 0 skip`, plus the spine test.

**Rejected**

- Keep `run-gates.ts` as the only runner and drop the dead binding.
  - A gate with no binding matches every phase and direct mode (`gateBindingMatches` returns true). All 17 would then be due at each of the nine emdash phases, launch phases included.
  - Avoiding that needs the file renamed or hidden from the shared runner. That is a special case built to keep a duplicate.
  - It writes no `gate_runs` record, so the advance command cannot see the result.
  - The skip on a missing script stays.
- Move the gates to the end of the route, after export. The package and receipt would be written from a build that then fails.

**Evidence**

- E1 repo code (H): all 17 entries bind `phases: ["development"]`, `EM/verification-gates.json:7-9`. Emdash phases are `emdash-*`, `.claude/extensions/emdash-cms/extension.yaml:7-42`. The no-match case prints "no gate binds phase ... nothing verified by this run" and exits 0, `H/scripts/run-verification-gates.ts:220-227`.
- E2 repo code (H): `gateBindingMatches`, `H/infrastructure/verification-gates.ts:402-413`. It returns true when a gate has no binding field. Route-bound gates fail closed on an unresolved route, `:477-487`. Phase-bound gates do not.
- E3 repo code (H): the skip, `EM/scripts/run-gates.ts:117-124`. No phase filter, `:8-9`. Exit ignores skips, `:182`. It imports only `recordStep`, `:20`.
- E4 repo code (H): a missing script is a failure in the shared executor, `H/infrastructure/verification-gates.ts:769-774`.
- E5 repo text and code (H): gates are step 6 and export is step 7, `EM/subroutines/convert.md:146-164`. `EM/scripts/export.ts:257-265` reads step records only to copy them. The last skill step is `recheck-completion.ts --step`, `EM/SKILL.md:195`, which calls `executeVerificationGates`, `H/scripts/recheck-completion.ts:807`.
- E6 repo text (B): `.claude/workflow/orchestrator/invoke-contract.md:124`, a `lane: script` skill is run by the orchestrator as script calls with no forked worker.
- E7 repo code (H): 15 of the 17 entries call scripts under `../dev-build-astro/scripts/`.

**Pitfalls**

- R1 With fail-closed, an astro script cut in one file and left in the other fails every conversion. Removed by one leaf owning each shared script in both gates files, with a run of the emdash gates on the fixture as the done-criterion.
- R2 "No emdash gate can match" comes from a grep of phase names (H, low confidence: no trace of code that rewrites `handoff.phase`). Removed by a red-before record: run `run-verification-gates.ts` with an `emdash-convert` handoff on the emdash fixture and keep the "nothing verified" line. Green-after shows the gates running.
- R3 `default` is `convert` then `import`. A binding of `convert` alone verifies nothing on `default`. Removed by binding both names.
- R4 Export has no check of its own. The guard is the prose rule "the first non-zero exit ends the route". Removed by a probe: read `launch-preflight` for a check of the receipt's gate step. If none exists, the cheapest guard is `export.ts` refusing when the last gate step record is not exit 0, since it already reads those records.
- R5 The step lists have drifted. `convert.md:43` says six scripts and lists seven. `social-card.ts` is missing from `spine.ts` `CONVERSION_STEPS` and `EM/SKILL.md:157` (H). Removed by the leaf taking the step order from `convert.md`, not from `spine.ts`.
- R6 The shared runner needs a handoff path. Removed by a probe that the script-lane dispatch of `emdash-convert` has one the runner can read.

**Missing question**

- M1 Other emdash routes change a built site and run no gate today: `targeted/apply-change`, `content-fix-apply`, `add-offer-routes`, `add-offer-publish`, `upgrade`. `run-gates.ts` is called only from `convert.md:149`. Which kept protections must bind those routes?
- M2 Which astro cuts apply to the emdash copy of each shared gate. The fork decides the runner. The stops fork decides membership. Neither says the two files change in one leaf.

## Q3 Gate scripts called only from skill text

**Pick: one rule, then one outcome per script.**

- Rule: a script whose non-zero exit is meant to stop work is an entry in `verification-gates.json` bound to a route. Skill text carries no "run X, non-zero blocks" line. A script the worker runs to get evidence it then acts on may be called from text.
- `verify-astro-architecture.js` in `pre-page-gate.md:80,83`: delete the prose call. Register one entry on `page-assembly-prep` only if the stops Q4 table leaves a source-only check whose failure would waste the page-assembly fan-out. B expects at most checks 14, 15, 20, 22.
  - The manual table above the call goes with it (`pre-page-gate.md:65`, the 0.8 row, and `:71-75`).
  - The lines in `font-setup.md:167` and `prohibitions.md:134,183` that tell the model to run the script go or point at the entry.
- `verify-mockup-fidelity.js` in `fidelity-gate.md:78,95`: register its surviving facts as one entry on `component-build` (component-map schema and values, `COMPONENT_SHAPE_UNDECLARED`, the two strict status checks, a mockup `data-section` key with no component). Page assembly fans out over that map, so a broken map fails every worker. The tag, id and class comparisons go (cleanup fork Q2).
- `verify-mockup-prefix.js` in `build-mockup.md:66,74`: follows `build-mockup` (cleanup fork Q5). If the subroutine stays as a direct tool, the check is that tool's own step and stops no walk. If the subroutine goes, the script and `test:mockup-prefix` go.
- Cost: one or two new registry entries, and test edits.

**Rejected**

- Keep the prose calls.
  - They leave no `gate_runs` record, so the advance command cannot see them.
  - Their arguments drift from the registry: the pre-page call lacks three flags the gate passes.
  - Their failure text is a loop with no bound.
  - A test pins the wording.
- Delete all three scripts. Component-map validity is an exists and valid fact read by a fan-out.

**Evidence**

- E1 repo text (H): the pre-page call and its failure text, `AS/subroutines/phases/pre-page-gate.md:40,71-86`. "STOP ... RETURN to incomplete phase ... RE-RUN this checkpoint", no limit stated.
- E2 repo text (H): `AS/subroutines/phases/fidelity-gate.md:63,78,95,98`. `AS/subroutines/phases/build-mockup.md:66,74,77` ("It never runs from the registered development hook gate").
- E3 repo test (H): `H/tests/one-gate-path.test.ts:67-70` asserts that the text of `pre-page-gate.md` contains `verify-astro-architecture.js`. That is a wording pin, which signposts 4a removes.
- E4 repo code (H): no registry gate binds `page-assembly-prep` or `component-build` today. `recordGateRun` writes only from the shared executor, `H/infrastructure/hook-state-tracking.ts:2409-2438`.
- E5 primary docs, Claude Code best practices, undated, from B's map, not re-opened: keep the enforced set small. Supports deleting over registering when the survivor list is short.

**Pitfalls**

- R1 New entries on `component-build` and `page-assembly-prep` give the advance command gates on phases that have none today. Removed by naming both in the handoff to lean-walk-control.
- R2 The fidelity script is skipped when no `mockup_path` exists (`fidelity-gate.md:98`). A registered entry would fail on the missing flag. Removed by the existing no-subject pattern: exit 0 with a truthful line, as `parity` does without a manifest.
- R3 The `default` route has its own prose call (`whole-skill-default.md:801`). Removed by the cleanup fork Q3 leaf.
- R4 Literal gate counts in tests. Removed in the same leaf.

**Missing question**

- M1 The fork names three scripts. More stops are callable only from prose (H): `check-extracted-entries.js` (`AS/subroutines/finalize/coverage.md:105,120`, where the second run with `--coverage-log` is a stop), `site-media-publisher.ts check` (`fidelity-gate.md:71`, blocking), and the emdash launch checks `verify-first-boot.ts`, `verify-go-live.ts`, `verify-client-acceptance.ts`. Does the rule cover them? B: yes for the first two. The emdash three are script-lane steps where the script is the step, so they are a stated exception.

## Q4 Worker fix-rerun loop in `## Final Verification`

**Pick: delete the loop wording. The worker runs the gates once as its last step. The bound is the framework's existing repair rule. No new number.**

- Edit: in `AS/SKILL.md:478`, "repeat until it reports the complete set or `nothing verified`" becomes a single run. The `nothing verified` clause stays.
- The bound exists: "At most 2 repair rounds per check per artifact; one budget is shared by the skill's own rounds and the orchestrator's re-dispatches. A returning identical finding ends the rounds early." Exhaustion is `HALT: INCOMPLETE` and "never counts as acceptance".
- So "no cap" here is one skill text contradicting a framework rule. It is not a missing number. A cap of 3 would put a second number beside an existing 2.
- Authority stays with the advance command (lean-walk-control advance item 3). The worker's pass is recorded in `gate_runs`. Need handed to lean-walk-control: accept a current pass from the same visit, so the browser gates do not run twice.
- Cost: a build that needs a third repair round halts incomplete and goes to the operator. Today it would loop on.

**Rejected**

- A cap of 3 ending in a recorded failed state. 3 has no named source and A cannot supply a number. B withdrew it in rebuttal. The Anthropic post of 2026-11-16 that the merged map cites for it: B searched on 2026-12-05 and found no such post about retry limits (one standard search, not conclusive).
- No worker run at all, advance only. Every failing gate then costs a new dispatch.
- Hand the whole question to lean-walk-control. The sentence is in this skill's text, and the shadow-halt pitfall requires this chart to remove it with the gate cuts. Only the mechanical count belongs there (R1).

**Evidence**

- E1 repo text (B): `SH/common-boilerplate.md:237-243`, quoted above.
- E2 repo code (H): `SH/scripts/gate-repairs.ts:500`, `consecutiveStagings(...) >= 2` makes the third run exhausted. `.claude/skills/test-verify/SKILL.md:294` words the same bound. `.claude/workflow/orchestrator/halt.md:20` defers to the rule.
- E3 repo text (H): `AS/SKILL.md:472-478`, the full section. No numeric bound.
- E4 research paper, Gao, Yang and Yang (Alibaba Cloud), arXiv 2607.24604 v3, 2026-10-04, fetched by B. Findings: "repetition alone provides no reliability guarantee". "neither 'more rounds help' nor 'more rounds hurt' is supported as a context-free rule". Under forced revision, current correctness went 0.820, 0.673, 0.693 over revisions 1 to 3, and 16.0% lost a correct patch by revision 3. Stopping on self-report plus visible tests gave risk 0.024 at 1.55 mean rounds, against 0.295 on self-report alone. Reading: completion comes from a check on the final state, and a round bound is a safety limit, not a quality rule.
- E5 research paper, Reichmann, Kang, An and Grunske (Humboldt-Universität zu Berlin, Korea University), "Is Three the Magic Number?", arXiv 2607.05197, July 2026 by its id (the page shows no date, slightly before the window), fetched by B. Findings: "the first three to four repair iterations account for most achievable gains", the largest at step 1, single digits by step 3. "repair budgets should be explicitly reported and justified". Caveats: small models only, no cost measured. Reading: the existing bound of 2 sits where gains flatten. Nothing supports raising it or a fixed 3.
- E6 vendor blog, Vitaly Kuprin, Callstack, 2026-10-08, re-opened for B's map: "Reaching the attempt limit does not count as success". Same rule as E1.

**Pitfalls**

- R1 Code counts the 2 rounds only for orchestrator repair dispatches. A worker's own reruns are bound by text alone, so a model can still loop. Removed by a question handed to lean-walk-control: the executor already records every gate run per attempt, so a third consecutive failing run of one gate in one visit is a countable process bound. This chart does not build it.
- R2 Other loop texts with no bound sit in the same skill: `pre-page-gate.md:71-75`, `fidelity-gate.md:63` ("fix the component, or HALT"), `build-verify.md:225-227`. Removed by a done-criterion: a grep of the skill's `.md` files for `re-run`, `rerun` and `repeat until` returns only lines that name the repair rule.
- R3 After Q1, seven of the eight astro phases bind no gate and print `nothing verified`. Removed by keeping the clause that this report is terminal.
- R4 The same section tells the worker that "The framework migration also requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository" (`AS/SKILL.md:474`). A build worker in a client repository that obeys runs the framework's whole verify. Removed by deleting the sentence with the loop sentence, or by naming it to lean-skill-text.

**Missing question**

- M1 Does `common-boilerplate.md` reach the dev-build-astro worker's packet on every route? If not, the edited sentence needs a pointer to the rule.
- M2 lean-walk-control retires residue triage and per-dispatch machinery. Does the repair rule and `gate-repairs.ts` survive there? Writing "run once" with no number here stays true either way.
