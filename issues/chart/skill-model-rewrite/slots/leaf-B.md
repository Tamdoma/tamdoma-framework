# K10 with K6, Slot B

Read at main `852bf22ef`. Code paths below are under `.claude/`. No peer leaf position was read. This proposes contracts. It does not create or dispatch leaves.

## 1. D1: one source owner per rewrite leaf

Options: per skill, per parent family, or size buckets. Recommend one skill directory per leaf, including its own eligible kit and libraries. Exclude its frozen route targets, headers, commands and protected outputs. A shared source gets a separate owner. Size changes scheduling, not ownership.

I counted 93 top-level SKILL.md files: 92 runtime skills and `_template`. Ten generated slots are excluded. That leaves up to 83 skill/template rewrite units. Parsing the runtime frontmatter finds **12 batch workers in 10 parent groups**:

| Group | Parent | Workers | Evidence |
| --- | --- | --- | --- |
| G1 | arch-create-wireframe | arch-template-build-batch | `skills/arch-template-build-batch/SKILL.md:13-20` |
| G2 | design-create-compositions | design-compose-batch | `skills/design-compose-batch/SKILL.md:13-18` |
| G3 | design-create-components | design-shape-extraction-batch | `skills/design-shape-extraction-batch/SKILL.md:13-16` |
| G4 | design-create-mockup | design-variant-batch | `skills/design-variant-batch/SKILL.md:13-16` |
| G5 | dev-build-astro | dev-assemble-batch, dev-extract-batch | Both worker `SKILL.md:13-16` |
| G6 | test-audit-deliverable | test-check-batch | `skills/test-check-batch/SKILL.md:13-16` |
| G7 | test-audit-technical-seo | test-meta-tag-batch, test-schema-batch | Both worker `SKILL.md:13-16` |
| G8 | test-audit-design-impeccable | test-rendered-satellite-batch | `skills/test-rendered-satellite-batch/SKILL.md:13-17` |
| G9 | write-content | write-batch | `skills/write-batch/SKILL.md:13-17` |
| G10 | write-satellite-content | write-satellite-batch | `skills/write-satellite-batch/SKILL.md:13-17` |

These are injection groups, not indivisible delivery units. The builder reads parent metadata, kit and selected subroutines (`skills/_shared/scripts/context-build.ts:157-164,215-237,270-281`). It does not automatically inject the parent SKILL.md body. Slots additionally render the worker's own body (`:314-339`). A frozen interface lets either source be rewritten independently, with both consumers checked.

Direct reads add edges without creating another batch family. For example, design-variant-batch reads the parent's motion reference (`SKILL.md:58`). meta-create-blueprint reads other skills' descriptions (`SKILL.md:241-244`), which are frozen. Its broad discovery is not a reason to bundle every skill. The register must also trace nonliteral and model-directed reads. Ten is the exact declared batch-parent count, not a claim that no other reading edges exist.

Give each of the eight `_principles` files its own leaf. Give each shared library one leaf for its eligible markdown, with a consumer list. Group other `_shared` documents by an actual common contract, such as one schema or shared procedure. Do not put all shared text in one issue-sized implementation bundle. My tracked-file scan found 161 shared markdown candidates across 17 library directories and other shared areas. Third-party documents and fully frozen units remain excluded after reader tracing.

Pitfall: every parent library looks private until a worker or another skill reads it. Remove it through the register's consumer graph. Keep the file's existing owner and location. A second reader does not require a move or a family leaf. Protected moves belong to K7 (`forks/protected-text.md:34,51`).

## 2. D2: several prerequisite leaves, with dependency edges

Options: one preparatory mega-leaf, one leaf per independent mechanism, or fixes hidden in rewrites. Recommend independent mechanism leaves under one proof issue. Give the pilot and later rewrite groups their own issues under the same epic. Indexes describe children, not execution order. Use `blocked-by` for real prerequisites (`/home/ivan/.claude/skills/chart-issues/assets/shapes.md:90-120`).

| Owner | Outcome | Dependency and release point |
| --- | --- | --- |
| P1. IA output checker | Checks corrected IA rules on fresh output using pinned before tables | Corrected IA contract rows first. Needed before pilot base and runs. |
| P2. Render-ready reader | Rejects missing marker, malformed classification rows and lost exemptions | Corrected IA classification expectations first. Include its pure export/root interface. Needed before pilot base. |
| P3. Rewrite proof harness | Header/register checks, reader snapshots, structured findings and fingerprints | Needs P2's interface for IA. Add other narrow reader interfaces within this ownership or their reader repair. Needed before pilot base. |
| P4. Bounded model-run launcher | Runs a named revision with recorded cost/time bounds and permission-safe launch | Independent code outcome. Its operational proof is needed before pilot live runs. |
| P5. Lane reader | Detects orphan lane sentences and exposes call records | Before the first consuming skill. Not an IA pilot prerequisite. |
| P6. Verify mutation repairs | Rejects absent mutation anchors while retaining real-spec checks | Before test-verify rewrite. Four-part false-pass proof. |
| P7. Emitter inventory repair | Actually compares emitted META codes with the spec | Before test-verify rewrite. Separate defect and counterexample from P6. |
| P8. Slice-boundary repairs | Rejects missing or invalid required selection boundaries | Split by source contract. Before design-create-design-system or another affected source skill. |
| P9. Fixed boundary fixtures | Preserves budget and ordered split checks independently of mutable instruction size | Before write-batch, write-content, humanizer-contract INDEX or principles-write. False-failure proof. |
| P10. Components verifier | Uses the settled page-field contract and rejects missing required coverage | Own K4 code leaf, before design-create-components. Not before IA merely because C10 mentions both. |

Evidence: `forks/protected-text.md:40-46`; `forks/contradictions.md:69-70`. P4 is necessary beyond the listed checker leaves: the existing launcher uses `--dangerously-skip-permissions` (`workflow/scripts/lib/session-trace.ts:110-116`), and the runner requirements are already locked (`forks/conservation-proof.md:47`). Do not make the IA checker own model launch or claim a fixture suite grades fresh output.

K4 corrections are separate commits before a rewrite's local base. A row spanning several source owners gets a prerequisite fix leaf owning every occurrence. A genuinely local markdown row can be fixed within its skill leaf before recording that base. Code repairs stay in their named code leaves. Do not mix fixes into the rewrite commit (`forks/contradictions.md:65-70`).

Pitfall: checker interfaces are invented in dependent plans. Remove it by naming the producer and literal command/result interface in both designs. Split an independently provable producer part instead of blocking everything on a large bundle (`shapes.md:150,252`). Existing silent frontmatter defects are off route, as decided (`forks/protected-text.md:31`).

## 3. D3: redo the pilot from the corrected baseline

Options: apply and repair the prototype, reuse selected hunks, or rewrite eligible text afresh. Recommend the third. Use the old patch only as evidence and a list of known losses.

The repaired patch changes 28 files, including 14 of IA's 15 route-target files. Those targets are now wholly frozen. Example hunks start at `slots/probe-repair.patch:2794,2904,3025`; the new lock is `forks/protected-text.md:48-51`. The old 15.1% result is therefore not a forecast for this pilot. It also retained four independently found losses (`forks/conservation-proof.md:31-36`).

Start after context-acceptance merges and refresh main. Finish IA's evidenced corrections, P1-P4 and its register. Record the post-fix source base and LF Git-blob sizes. Freeze one complete PLB input, with business_type unset. Run three before trials using the pinned model and corrected before tables. Rewrite only eligible text. Audit every changed hunk independently. Repair losses and re-audit until zero. Render every route, check protected data and findings, then run three after trials (`forks/conservation-proof.md:56-69`).

Accepted means the independent pass finds zero loss, the required gates pass, the three after outputs pass without new failure types, and the accepted revision is merged. Record uncovered branches and other named limits. A low percentage is acceptable. A still-failing before fixture is a gap, not a successful pilot proof. Do not release the bulk rollout on a self-report or an unmerged patch.

Pitfall: repairing the input changes the comparison. Allow the locked single input repair, then freeze it for both sides. Any later source or judge change invalidates affected evidence and caches (`forks/conservation-proof.md:48,56`).

## 4. D4: order by prerequisites and source ownership

Options: smallest first, all shared text first, or a dependency frontier. Recommend the frontier. After the accepted pilot, run two rewrite lanes with separate scan/audit capacity. This is a scheduling proposal, not agent dispatch.

Keep the non-rewriter scan two or three skills ahead. It traces protected readers and judges K4 rows before the writer starts. Schedule a source only when its code prerequisites and cross-source fixes are complete. Reserve one owner for each shared source. Independent skills may proceed concurrently while reading an unchanged shared revision.

A read edge alone is not `blocked-by`. A consumer waits when it needs a producer's changed contract or accepted output. Parent and worker rewrites can run independently while headers, selected targets and output contracts remain frozen. Each parent change still requires checking affected worker contexts. Refresh the consumed revision set after merges. If a shared file changes, rebaseline affected unfinished consumers and invalidate relevant run caches.

For a shared rewrite, check every affected route against its before source. A semantic audit may be reused for the same shared bytes, but route reach cannot be assumed from the parent alone. Do not dedupe or relocate shared text before K7 settles that work. Evidence: `context-build.ts:209-237`; `forks/conservation-proof.md:24-25,48`; `slots/map-merged.md:121-125,175,186`.

Pitfall: file overlap becomes a false architectural dependency. Use worktrees and ordered merges. Conversely, do not independently merge competing edits to the same shared bytes and reuse stale evidence. Overlap is an integration constraint, not permission to widen either leaf (`shapes.md:120`).

## 5. D5: authoring instructions first, taught style after the pilot

Options: change taught style immediately, leave authoring until the end, or separate its no-loss rewrite from the intended style change. Recommend the third, as locked by `forks/scope.md:24`.

After the pilot, prioritize the no-loss authoring units: `_template`, meta-create-skill, meta-update-skill-subroutines, meta-create-blueprint, meta-create-extension, principles-meta and the global blueprint template. Then the taught-style leaf consumes the accepted pilot and settled K5 rules. Complete it before bulk generation relies on the new pattern. The earlier map's timing preference is not permission to change taught style before pilot acceptance (`slots/map-merged.md:116-119`).

Inventory every template actually selected. Current meta-create-skill selects five templates in `SKILL.md:36-42`; its frozen procedure reads its own skill-template at `subroutines/phases/whole-skill-default.md:212-226`. Updating `_template` alone misses the active authoring path. Teach the settled style through those templates without changing route dispatch, outputs or selection fields. Verify the generated artifact behavior, not merely the presence of new wording.

Pitfall: a template style change is mislabeled conservation. Give it its own What and proof. It can own affected authoring surfaces in one leaf only when one generated-output contract requires their coordinated change. Split independently deliverable authoring outcomes. Changes to skill-shape-contract require the scanner, but that reference document is not generally rewritable (`forks/scope.md:23-24`).

## 6. D6: budget from measured source, then calibrate on the pilot

Options: promise the map's 29 prototype-sized units, estimate by source owners, or extrapolate only after the pilot. Recommend owner counts for planning, then pilot calibration.

Rough maximum: 83 skill/template units, eight principles, up to 17 shared library units, about four other shared groups, one global authoring template, roughly 10-12 code prerequisites and one taught-style unit. That is about **120-126 leaves before additional cross-owner K4 fix leaves**. Exclusions and wholly protected units reduce it. Family issue containers do not reduce source ownership or audit work.

A read-only Git-blob inventory found 974 source-markdown candidates after removing test/fixture directories and generated slots. It totals 5,108,034 JavaScript characters. The routes resolve to 304 whole frozen files, with no unresolved target. The remaining 670 files total 3,702,292 characters, including 397,790 header characters. Thus about 3.30M characters remain before command, output, third-party and other protections. These are candidate bounds, not a completed scope register. Measure actual eligible bytes and total owned bytes separately.

Planning assumptions: three to five source-reading passes, output generation and repair/audit overhead. At roughly three to five characters per token, reserve **6-15M aggregate agent tokens**, not a price quote. Reserve **200-500 agent-hours**, including code prerequisites and repeat audits. With two rewrite lanes and scan/audit capacity, budget roughly **two to six working weeks**, subject to measured throughput and merge/check time. These are estimates, not observed rates. Re-estimate after the pilot and first shared leaf. Price only from actual recorded model usage.

The pilot has six fixed live trials. Do not multiply that by every leaf or invent 24 trials per skill. Name each additional locked high-risk run obligation and judge in the actual contracts. Record numeric run caps and stop child work at the bound (`forks/conservation-proof.md:46-48`).

A rewrite leaf's observable done-criteria should say:
1. A1. Its eligible instructions retain every rule, condition, number, example, reason and force, with zero independent audit losses.
2. A2. Frozen headers, routes, route targets, command order/count and registered output bytes remain unchanged.
3. A3. Its affected readers and route contexts preserve contract values and reach, with no new structured findings.
4. A4. Its owned behavior passes the exact mapped checks, and any assigned live outputs pass the pinned judge.
5. A5. Its post-fix base, accepted revision, consumed source set, sizes and limits are recorded by the acceptance owner.

Put commands and proof mechanics in design/readiness. Do not make done-criteria test filenames, assertion counts or a blanket repository-health claim (`shapes.md:133-150,252`). A changed-test selector is insufficient alone: it can select nothing (`workflow/scripts/run-test-changed.ts:161-174`). Map named readers and orphan verifiers too.

## 7. D7: close scope and handoff gaps without widening work

Options: hand off the whole rollout now or finish this chart's unresolved decisions first. Recommend finishing K5, K7, K11 and the remaining Fog before emitting lifecycle files. That is the handoff rule, not another personal approval step (`shapes.md:250`; `CHART.md:18-21`).

F1. Keep separate base references. Lifecycle ownership checks use the branch base. Rewrite proofs use the local post-fix base. Otherwise an intended K4 change appears as a conservation failure, or a rewrite loss is hidden inside its fix.
F2. Subcommand preservation changes the denominator and the reachable opportunity. Do not update frozen route procedures to modernize them. Evidenced K4 fixes remain separate before-base commits. The rewrite cannot use them as a second wording pass (`forks/protected-text.md:51`; `forks/contradictions.md:67`).
F3. Acceptance artifacts are not leaf-owned `issues/` changes. The harness emits evidence for the chart/lifecycle owner to record on main. Leaf What and ownership stay on source and proof code (`shapes.md:250`). Do not create an audit-document leaf under this issue lifecycle.
F4. Clarify the remaining run-budget wording before handoff. Leaf-shape Carries says IA-only 3+3 (`forks/leaf-shape.md:7`), while CHART carries the named high-risk set and conservation-proof still describes other gated skills (`CHART.md:10`; `forks/conservation-proof.md:41-55`). Budget six certain pilot calls and list any retained additional obligations explicitly. Do not silently cancel earlier model-run requirements.
F5. The K9 merge and current full baseline are prerequisites to the first rewrite, not evidence supplied by this slot. Record their actual revisions and results. A stale map or green prototype suite does not establish today's baseline (`CHART.md:17,44-45`; `slots/map-merged.md:166-169`).
