# Position

Slot A (strategist), initial independent planning position. Written from `planning/plan.md`, the seed, and the live surfaces named below. `planning/b.md` was not read.

Interview scan:

- Scope — `asked` (batch 1, questions 1 and 3). Two things were open: where the legal artifact root is derived from and which blueprint scopes it covers, and whether the deliverable facet extends an existing primitive or builds a new one. Operator locked ambient derivation from the active workspace manifest for named scope only, and adopt-the-marker-plus-skill-bridge.
- Decision triggers — `asked` (batch 1, question 2). Which `outputs` keys may name the artifact root gates the shape of the change. Operator locked deliverables only; `log_path` stays `.spec`/`.temp`-only.
- Acceptance criteria — `asked` (batch 1, question 4). The seed's sixth criterion was untestable as written for subroutines that are only ever dispatched inside a multi-subroutine selection. Operator locked the per-blueprint-phase dispatchability assertion.
- Non-goals — `no material fuzz`. The seed's `## Constraints And Exclusions` names four prohibitions concretely and each maps to a live surface: containment not weakened generally, no caller-supplied artifact root, no relocation under `.spec/`, no unconditional deliverable optionality, no merging with the two sibling issues.
- Risk/rollout posture — `asked` (batch 1, questions 1 and 4). Blast radius across the 13 blueprints and the assertion reach were both undefined. Operator locked named-scope-only coverage with global scope logged as follow-up, and a per-phase assertion.

## What is actually broken

The seed frames this as two contracts authored against different vocabularies with nothing reconciling them. That framing is half right, and the half it gets wrong changes the whole shape of the fix.

**The vocabulary exists.** `path_class: workspace-artifact-root` is a closed, shipped, documented framework concept for exactly the notion "this path is the artifact root the active workspace declares." It is a closed constant (`.claude/hooks/types/contracts.ts:2`), enforced by `validateWorkspaceArtifactRoot` (`.claude/hooks/validation/validate-handoff-schema.ts:713-728`), and specified in four separate contract surfaces: `.claude/workflow/orchestrator/input-manifest.md:58,83`, `.claude/workflow/orchestrator/handoff-schema.md:188`, `.claude/workflow/orchestrator/invoke-contract.md:71`, and `.claude/docs/input-manifests.md:93,123`.

Its enforcement rule, read from the live predicate, is precisely the rule the operator locked in question 1:

- derive the workspace from the root activation sentinel `/.spec/orchestrator/state.md` (L714), never from a caller-supplied value;
- refuse when no workspace is active (L716-718);
- refuse when the workspace is `global`, "which has no physical `/global/` artifact root" (L719-721);
- otherwise require exact equality with, or descent from, `<workspace>/` (L723-727).

So the framework has already answered "where do this workspace's artifacts legitimately live, and how do we know that without trusting the caller." It answered it on the **input** side and never carried the answer across to the **output** side. `validateOutputPathPolicy` (`.claude/hooks/infrastructure/path-security.ts:63-76`) is a bare prefix allowlist that predates or ignores that concept.

That reframes the defect from "two contracts collide" to "one settled contract was applied to one half of the envelope." It is a smaller, better-evidenced fix, and it removes the design question of how to express artifact-root legality — the framework already decided.

**The log-only exemption also exists.** `validateSubroutineOutputModes` (L1186-1203) plus `loadSubroutineHandoffOutputMode` (`.claude/hooks/infrastructure/subroutine-registry.ts:109-136`) implement a working deliverable exemption, documented at `handoff-schema.md:220,229`. Exactly two subroutines adopt it, both under `dev-lens-connector`. The seed's claim that "there is no way for a contract to express 'log only'" is false, and I have recorded it as a divergence in the brief.

**What is genuinely missing**, then, is narrow and threefold:

1. `validateOutputPathPolicy` has no artifact-root branch, so all four `outputs` keys are held to `.spec`/`.temp` regardless of what the workspace declares.
2. The four log-producing subroutines the seed names have not adopted `handoff_output_mode: log-only`.
3. The log-only exemption keys off an explicit `handoff.subroutines` selection (L1189: `canonical.entries.length === 0` returns false), so a skill dispatched without one never reaches it — which is why `admin-activate-workspace` fails despite declaring `output-type: log`.

## Re-derived population

Established this pass by reading the tree, not carried from the seed:

- **13 blueprint files**, every one declaring an `artifact_root` outside `.spec/`. Eleven are `workspace_scope: named` (`landing-pages/`, `pitch/`, `seo/` ×4, `strategy/`, `website/` ×4). Two are global scope: `_template.md` (`docs/`) and `fixture-extension-proof.md` (`fixture-extension-proof/`).
- **Four subroutines** declare `log_path` as their only output, matching the seed exactly: `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`, `.../batch/page-assembly-batch.md`, `.../finalize/content-extraction-finalize.md`.
- **14 of 69** top-level skills declare `output-type: log`; 46 declare `artifact`; 9 declare neither.

# Recommended Direction

Carry the framework's existing artifact-root decision across to the output envelope, adopt the existing log-only marker, and bridge the skill-level posture. Five moves, all reuse.

**A1 — Extract the artifact-root predicate and give `validateOutputPathPolicy` a third accepted class.** Lift the workspace-derivation and descent test out of `validateWorkspaceArtifactRoot` (L713-728) into a shared, message-free predicate — natural home `.claude/hooks/infrastructure/path-security.ts`, beside `getWorkspaceSpecPrefixes`, which already imports its ambient source from `./paths`. Have `validateWorkspaceArtifactRoot` keep its input-specific error messages and consume the predicate; have `validateOutputPathPolicy` accept a path that satisfies it. This is a DRY extraction of a working primitive, and it keeps a single definition of "legal artifact root" for both halves of the envelope.

**A2 — Do not add a declaration to outputs.** `handoff.outputs` is a flat object of path strings with no per-key metadata, unlike a manifest entry which carries `path_class`. Adding an `outputs.path_class` field would make the artifact-root claim a **caller-supplied value**, which is exactly what the seed's first constraint forbids and what question 1's locked answer rejects. The legality must be *derived*: the path either does or does not descend from the sentinel-named workspace root, and the handoff gets no say. Reuse the predicate, not the declaration mechanism.

**A3 — Apply the new class to `deliverable_path` and `deliverable_dir` only.** Per question 2, `log_path` keeps the `.spec`/`.temp` allowlist. `validateOutputPaths` (L1357-1382) already iterates the three keys as a labelled list, so this is a per-key branch inside an existing loop, not a new code path. `handoff-resolver.ts`'s `outputOverlayError` iterates the identical list and must be changed in lockstep.

**A4 — Adopt `handoff_output_mode: log-only` on the four named subroutines**, subject to R1 below, which materially limits three of them.

**A5 — Bridge the skill-level posture.** `validate-handoff-schema.ts` already imports `getSkillByName` (L15), and `SkillInfo.outputType` is already parsed from `output-type` frontmatter into a closed `'artifact' | 'log'` union (`skill-registry.ts:20,133-135,173`). So the bridge in `validateHandoffOutputs` is a single additional disjunct: a handoff whose resolved skill declares `output-type: log` is exempt from the deliverable requirement. No new loader, no new frontmatter field, no new vocabulary. This is what unblocks `admin-activate-workspace` and the other 13 log-posture skills.

**Why derived-from-sentinel beats a prefix list.** A prefix list would have to enumerate all eleven named roots, and would then admit `website/` while the `seo` workspace is active — legalizing exactly the cross-workspace scatter containment exists to stop. The sentinel-derived predicate admits only the *active* workspace's root, which is strictly tighter than an enumerated allowlist and needs no maintenance when a workspace is added.

**Documentation repair.** `handoff-schema.md`'s output rules must state the third accepted class and that it is derived, not declared; `input-manifests.md:93` should stop implying `workspace-artifact-root` is input-only.

# Risks

Severity-ordered. The first two are concrete contradictions already present in the locked answers, not hypotheticals.

**R1 (highest) — Three of the four log-only subroutines cannot be exempted this way, because batch handoffs unconditionally retain the deliverable.** `validateBatchOutputs` (L1174-1184) requires `outputs.deliverable_dir` whenever `work.items` is non-empty, and it runs *after* the log-only branch, so it is not exempted by it; `handoff-schema.md:220` states this explicitly ("Batch `work.items` handoffs always retain the `deliverable_dir` requirement"). Two of the three `dev-build-astro` subroutines are named `batch/…`, and the third is `finalize/…` for the same batching flow. Meanwhile `validate-subroutine-output-posture.ts:28` forbids a log-only subroutine from declaring an envelope deliverable at all. Marking a batch subroutine `log-only` therefore risks producing a subroutine that is *unsatisfiable in both directions* — refused for lacking `deliverable_dir` and refused for declaring one. *Smallest safe fix:* establish, before implementation planning closes, whether those three are ever dispatched with `work.items`. If they are, they are out of scope for A4 and belong to a separate decision about batch log-only posture; only `whole-skill-setup.md` is safely markable. *Verification:* construct a handoff for each of the three with and without `work.items` and read the actual validator output; assert the outcome in a fixture rather than assuming it.

**R2 — Acceptance criterion 5 cannot pass as written under the locked scope answer, and the contradiction is the framework's, not the plan's.** Criterion 5 asks for a test that every shipped blueprint's `artifact_root` is a legal output location. Two of the thirteen are global scope, and `validateWorkspaceArtifactRoot` (L719-721) refuses `global` outright on the stated ground that it "has no physical `/global/` artifact root" — a settled framework decision, documented identically at `input-manifest.md:83` and `invoke-contract.md:71`. So under question 1's locked answer the criterion is unsatisfiable for `_template.md` and `fixture-extension-proof.md` by design. *Smallest safe fix:* narrow criterion 5 to named-scope blueprints and record the global-scope gap as an explicit, named follow-up rather than an unmet criterion; do not silently drop it. Note that `_template.md` is an authoring template rather than a dispatchable blueprint, but `fixture-extension-proof.md` is exercised by `test-extension-verify-gates.ts`, so the gap is not purely theoretical. *Verification:* the narrowed test enumerates blueprint files, partitions them by `workspace_scope`, asserts legality for the named partition, and asserts the global partition is *knowingly* excluded with the follow-up referenced.

**R3 — `activeWorkspace()` is module-cached, and fixture runners build temporary project roots.** `paths.ts:136-139` caches the sentinel read for the process lifetime. `verify-connector-fixtures.ts` materializes a temporary deliverable root and delegates envelope validation to the canonical handoff validator; making output legality depend on ambient workspace state introduces a cache-order dependency that the input side already carries but that no output-path test exercises today. *Smallest safe fix:* make the fixture behavior an explicit implementation step — confirm `invalidateCache()` or equivalent is called where a fixture changes the effective root, and add a case that fails if the cache leaks a prior workspace into an output check. *Verification:* `bun run test:lens-connector` plus `bun run hooks:verify`.

**R4 — The policy's pinned error message becomes false.** `test-path-security-golden.ts:71-78` asserts the exact string `outputs must target /.spec/ or /.temp/ directories`. After A1 that sentence misdescribes the rule, and a stale message is what sends the next orchestrator down the fabrication path this issue exists to close. *Smallest safe fix:* update the message and the golden assertion together, in the same step, and have the new message name the third class and its derivation source so the reader knows *why* their path was refused. *Verification:* the golden test's new expected string is read back from the live message, not hand-copied.

**R5 — The two call sites can drift.** `validateOutputPathPolicy` is called from `validate-handoff-schema.ts:1368` and `handoff-resolver.ts:193`. The per-key branch in A3 must exist at both, or the delta/overlay path will accept or refuse differently from the full-envelope path. *Smallest safe fix:* put the per-key decision inside the shared policy function (accept a key-role argument) rather than duplicating a branch at each call site. *Verification:* a fixture that runs the same outputs object through both paths and asserts identical verdicts.

**R6 — The skill-level bridge widens the exemption further than the subroutine marker does.** A5 exempts every handoff whose skill declares `output-type: log` — 14 skills — regardless of subroutine selection, where the existing marker exempts only an all-log-only explicit selection. If a log-posture skill genuinely produces a deliverable in some mode, that mode silently loses its verification anchor. *Smallest safe fix:* check the 14 against their `produces` entries and confirm none declares a deliverable; if any does, the bridge needs a narrower condition than posture alone. *Verification:* a test asserting no `output-type: log` skill declares a `produces` deliverable, so the invariant the bridge relies on is enforced rather than assumed.

**R7 — Hook checksums, deployed-copy parity, and sibling collision.** `.claude/hooks/checksums.json` pins every edited hook file, and `hooks:parity` guards deployed copies. `intra-phase-dependency-undispatchable` edits input validation in the same file this issue edits output validation in, and both will refresh the same checksum entry. *Smallest safe fix:* make the checksum refresh an explicit ordered step, and record the shared file in `## Dependencies` with the non-conflict stated. *Verification:* `bun run hooks:verify`.

# Simpler Alternative

Give the log-only exemption a path-shaped cousin instead of touching `validateOutputPathPolicy` at all: keep the prefix allowlist, and let a phase whose real artifacts land outside `.spec/` declare only `log_path`, with the artifacts recorded in the log rather than in the envelope.

This is genuinely simpler — no change to `path-security.ts`, no new accepted class, no golden-message churn, no ambient-caching risk — and it needs only A4 and A5, which are already required.

I do not recommend it, for the reason the seed's `## Violated Intent` section already gives. The deliverable field exists so an orchestrator can confirm on disk that a phase did what it claimed. Routing real artifacts through the log converts a checkable claim into prose, which is a quieter version of the same failure: verification that reports success without checking anything. It also leaves acceptance criterion 1 unmet outright. It is worth keeping on the table only if R1 and R3 make the artifact-root branch materially harder than it currently appears, and slot B should weigh it on that basis.

# Checklist

Planning-phase checklist. The execution-grade checklist belongs to `implementation/plan.md` after planning synthesis.

Settle before planning synthesis closes:

- [ ] Establish whether `batch/content-extraction-batch`, `batch/page-assembly-batch`, and `finalize/content-extraction-finalize` are dispatched with `work.items`. If so, scope them out of A4 and record why. (R1)
- [ ] Narrow acceptance criterion 5 to named-scope blueprints and name the global-scope follow-up explicitly. (R2)
- [ ] Confirm the derived-not-declared decision for outputs is recorded as a decision with an ID, since it is the load-bearing answer to the seed's first constraint. (A2)
- [ ] Confirm none of the 14 `output-type: log` skills declares a `produces` deliverable, and decide whether the bridge condition is posture alone or posture plus absence of declared deliverables. (R6)
- [ ] Decide where the shared artifact-root predicate lives — `path-security.ts` beside `getWorkspaceSpecPrefixes`, or `paths.ts` beside `workspaceSpecRelative` — and state the reason. Prefer the former; `path-security.ts` already owns policy and `paths.ts` owns resolution.
- [ ] Read `unit-execution-mandate-overreach` and `intra-phase-dependency-undispatchable` and record shared surfaces under `## Dependencies`. (R7)

Named surfaces the implementation phase will have to plan against:

- [ ] `.claude/hooks/infrastructure/path-security.ts` — shared artifact-root predicate; third accepted class in `validateOutputPathPolicy` (L63-76); revised error message.
- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `validateWorkspaceArtifactRoot` (L713-728) refactored onto the shared predicate; per-key branch in `validateOutputPaths` (L1357-1382); skill-posture disjunct in `validateHandoffOutputs` (L1205-1222).
- [ ] `.claude/hooks/infrastructure/handoff-resolver.ts` — `outputOverlayError` kept in lockstep with the per-key rule. (R5)
- [ ] `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` — adopt `handoff_output_mode: log-only`.
- [ ] `.claude/skills/dev-build-astro/subroutines/{batch/content-extraction-batch,batch/page-assembly-batch,finalize/content-extraction-finalize}.md` — adopt only if R1 clears them.
- [ ] `.claude/hooks/tests/test-path-security-golden.ts` — updated expected message. (R4)
- [ ] `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — artifact-root output pass, arbitrary repo path fail, cross-workspace root fail, `log_path` under artifact root fail, skill-posture exemption pass, `output-type: artifact` skill still requires a deliverable.
- [ ] New or extended blueprint-population test — per-phase dispatchability assertion (question 4) and named-scope artifact-root legality (R2).
- [ ] `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/input-manifest.md`, `.claude/docs/input-manifests.md` — output-side artifact-root class documented; `workspace-artifact-root` no longer described as input-only.
- [ ] `.claude/hooks/checksums.json` — refresh for every edited hook file. (R7)
- [ ] `.claude/docs/reference-index.md` — rows for every added or materially re-described file.

Preservation constraints that must survive into the implementation contract:

- [ ] `outputs.log_path` remains required on every handoff and remains restricted to `.spec`/`.temp` prefixes.
- [ ] An artifact-root output is accepted only when the root activation sentinel names a non-`global` workspace, and only for that workspace's own root; no enumerated multi-workspace allowlist.
- [ ] No `path_class`, prefix, or root value is ever read from the handoff itself.
- [ ] A path with no basis in `.spec/`, `.temp/`, or the active workspace's declared root is still refused, with a message that names all three classes.
- [ ] `work.items` batch handoffs keep the unconditional `deliverable_dir` requirement.
- [ ] Blueprint `artifact_root` values, workspace manifests, and the orchestrator-write guard are unmodified.

## Rebuttal Addendum

### Rebuttal Round 1

Read `planning/plan.md`, my own `# Position`, and slot B's independent position in `b.md`. B's rebuttal addendum was not read. Every claim below was re-verified against the live surface named, in this pass.

Headline: B found a real defect in my position that changes the shape of the concrete fix, and I concede it. B's posture precedence is also better than my version and I adopt it. Where I hold ground is the derivation source: B proposes building a resolver the framework already ships, and B's own risk 3 is a hazard that shipped predicate already closes.

**C1 (conceded, load-bearing) — A4 cannot unblock `seo-spider-preflight`, and neither can A5.** B is right. `seo-spider-preflight` declares `skill`, `checkpoint`, and `scope: setup` and no `subroutines` key (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:10-13`), while `seo-analysis` immediately below it does declare one (L22-24), so the omission is authored, not an oversight of mine in reading. Continuity then refuses any handoff that supplies a selection the phase did not declare: `handoff-subroutines-without-phase-controller` (`.claude/hooks/validation/validate-handoff-schema.ts:234`). So the log-only marker on `phases/whole-skill-setup` is unreachable for that phase — `validateSubroutineOutputModes` returns `false` immediately on `canonical.entries.length === 0` (L1189). My A5 bridge does not rescue it either: `test-audit-technical-seo` declares `output-type: artifact` (`.claude/skills/test-audit-technical-seo/SKILL.md:9`), so the skill-posture disjunct never fires for this skill. My position therefore left the seed's own named preflight failure unfixed while claiming to fix it. B's repair — declare `subroutines: [phases/whole-skill-setup]` on the phase and carry the same selection in the handoff — is the only route to the locked scope, since inventing a machine-readable local-plan mechanism is excluded. Adopted; it belongs in the synthesized decision set with its own ID, not folded into A4.

One consequence B should carry that B's text does not state: the same continuity rule is bidirectional. Once the phase declares a target, `phase-subroutines-not-carried` (L230) makes that selection **mandatory** on every future handoff for `seo-spider-preflight`, and the length/order equality checks (L238, L244) pin it exactly. That is a contract tightening on a shipped blueprint phase, not a neutral annotation, and the fixture for `technical-seo-audit-preflight-crawl-handoff` (blueprint L99) must be updated in the same step or it starts failing.

**C2 (conceded) — B's explicit-selection precedence beats my flat disjunct, and it is the right answer to my own R6.** I proposed A5 as "a single additional disjunct" on skill posture. That is too wide, and B names the exact counterexample: `dev-build-astro` declares `output-type: log` (`.claude/skills/dev-build-astro/SKILL.md:9`) while its catalog contains selected subroutines that write project files — its batch entries take `output_path` with `path_class: workspace-artifact-root` and are dispatched per batch (`.claude/skills/dev-build-astro/SKILL.md:225-226`). Under my wording, an explicit artifact-producing selection under a log-posture skill would lose its deliverable requirement. B's ordering — explicit selection authoritative, skill posture only in its absence, batch unconditional — subordinates the coarser signal to the finer one and is strictly safer. Adopted in place of A5.

**C3 (self-correction) — my R1 is overstated and B is right that all four subroutines can be marked.** I claimed marking a batch subroutine `log-only` risks a subroutine "unsatisfiable in both directions." That is wrong on the live predicate. `checkSubroutineOutputPosture` keys `LOG_ONLY_ENVELOPE_DELIVERABLE_DECLARED` off the **subroutine's own declared `outputs` list**, not off the dispatching handoff (`.claude/hooks/validation/validate-subroutine-output-posture.ts:24-45`); none of the four declares a `deliverable_path` or `deliverable_dir` key, so marking is always legal. And `validateBatchOutputs` (`.claude/hooks/validation/validate-handoff-schema.ts:1174-1184`) runs unconditionally after the exemption, so under `work.items` the marker is simply **inert**, not contradictory. R1 downgrades from a blocker gating A4 to a single fixture obligation: assert that a `work.items` dispatch to a marked subroutine still fails without `deliverable_dir`, so the inertness is pinned rather than assumed. B's marking of all four stands.

**C4 (hold, B's largest gap) — B proposes to build a resolver the framework already ships.** B's move 1 adds "a small exported resolver beside the existing workspace/blueprint placement logic" deriving `<manifest.name>/`, and B's `# Simpler Alternative` offers a private `path-security.ts` helper as a fallback. Both create a second definition of "legal artifact root." One already exists and implements the operator's locked rule exactly: `validateWorkspaceArtifactRoot` (`.claude/hooks/validation/validate-handoff-schema.ts:713-728`) reads the sentinel through `activeWorkspace()`, refuses when no workspace is active (L716-718), refuses `global` by name (L719-721), and tests exact-equality-or-descent against `<workspace>/` (L723-727). It is the enforcement half of `path_class: workspace-artifact-root`, a closed shipped constant with four contract surfaces. B's position does not mention it anywhere.

The two derivations compute the same string for named scope, and that is checkable rather than assumed: `validatePlacement` returns `null` unless `workspacePackage === manifest.name` (`.claude/hooks/infrastructure/blueprint-resolution.ts:171-173`) and, for `workspace_scope: named`, unless `artifactRoot === \`${manifest.name}/\`` (L175-179); the `seo` manifest carries `name: seo`, `scope: named`, `default_artifact_root: seo/` (`.claude/workspaces/seo/manifest.yaml:1-3`). So B's `<manifest.name>/` and the predicate's `<workspace>/` coincide by construction. Building the second one is duplication of a working primitive, and B's fallback would make it a third.

I concede one point to B's framing inside this: the coincidence is a *consequence* of `validatePlacement`, not an independent guarantee, so the extraction must not merely assume it. That is precisely what the narrowed acceptance criterion 5 should assert — for all eleven named-scope blueprints, the sentinel-derived root equals the placement-forced root. That test converts B's concern into evidence instead of into a parallel resolver.

Note also that the extraction is cheap and directionally already established: `validateWorkspaceArtifactRoot` builds its comparison on `normalizeRepoRelativePath`, which is exported from `.claude/hooks/infrastructure/path-security.ts:8-10` — the dependency edge from the schema validator to the policy module exists today and points the right way.

**C5 (hold, narrower) — B's risk 3 is already closed by that predicate.** B warns that "using only the active workspace name would accidentally admit `global/`" and concludes scope must be checked through the package declaration. `validateWorkspaceArtifactRoot` L719-721 already refuses a `global` sentinel value by name, with the documented rationale that there is no physical `/global/` root. B is treating as an open hazard requiring new machinery a case the shipped predicate handles. This is the same evidence as C4 from a different angle: the reason to reuse is that the reuse already answers the objections raised against it.

**C6 (accepted, and it survives B's own precedence) — my R6 obligation is not discharged by B's ordering.** B's precedence protects the *selected* case. In the no-selection case B's step 2 exempts on skill posture alone, which is exactly as wide as my rejected disjunct — for `dev-build-astro` specifically, a phase that declares no subroutines would be exempted wholesale under B's rule too. So R6 stands unchanged as a planning obligation: confirm that no `output-type: log` skill declares a `produces` deliverable, and if any does, narrow step 2 to posture plus absence of a declared deliverable. B's precedence is the right structure; it does not remove the need for the invariant its second step rests on.

**C7 (accepted) — B's risk 4 is a real gap in my position.** `validateOutputPathPolicy` carries both slash forms for every existing class — `'/.spec/', '.spec/', '/.temp/', '.temp/'`, and `getWorkspaceSpecPrefixes` emits both as well (`.claude/hooks/infrastructure/path-security.ts:3-6, 63-70`). My A1/A3 never said which forms the artifact-root class admits. The predicate I want to reuse normalizes leading slashes away via `normalizeRepoRelativePath` (L8-10), which would make `/seo/...` acceptable and thereby be *looser* than the declared repo-relative form blueprints actually use. B is right that the fixtures must use `seo/...` and that the boundary must be decided rather than inherited. Added as an explicit decision item: state whether the artifact-root class admits the leading-slash form, and pin both the accepted and refused spellings in the golden fixtures.

**C8 (accepted, extends my R7) — the shared surface is a blueprint file, not only a hook file.** My R7 named `validate-handoff-schema.ts` and `checksums.json` as the collision surface with the two sibling issues. B's repair adds `.claude/workspaces/seo/blueprints/technical-seo-audit.md` to that set, and `unit-execution-mandate-overreach` targets the same blueprint's phases. B's read that the sibling's corrected mandate admits authored non-batch targets is plausible but is a claim about another issue's not-yet-synthesized plan, so it should enter this brief as a recorded dependency with an ordering requirement, not as a settled compatibility finding. `## Dependencies` should name the shared blueprint file explicitly alongside the shared hook file.

**Where we already agree, for the synthesizer:** ambient sentinel derivation with no caller-supplied authority; deliverable keys only with `log_path` unchanged; one shared `validateOutputPathPolicy` serving both call sites so the resolver overlay path cannot drift; named-scope-only coverage with the two global roots as a logged follow-up; acceptance criterion 5 narrowed to named scope; extending the two existing test suites rather than adding a parallel validator; the module-cached `activeWorkspace()` fixture hazard (my R3, B's risk 5). None of these is a fork.

**Remaining fork for synthesis:** exactly one — reuse-by-extraction of `validateWorkspaceArtifactRoot` (my A1, per C4/C5) versus B's new placement-derived resolver. It is a real fork because it changes observable behavior at the edges: the extracted predicate refuses `global` and normalizes leading slashes with a single definition shared by the input and output halves of the envelope, while a second resolver can diverge from the input side over time. Everything else above is a concession, an accepted obligation, or an agreement.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07 — Initial independent planning position written after the position interview. Operator locked 1-A (ambient derivation from the active workspace, named scope only), 2-A (deliverables only; `log_path` stays `.spec`/`.temp`), 3-A (adopt the existing `handoff_output_mode: log-only` marker plus a skill-level `output-type: log` bridge), 4-A (per-blueprint-phase dispatchability assertion). Population re-derived independently: 13 blueprint files (11 named scope, 2 global), 4 log-only-output subroutines matching the seed, 14 of 69 skills declaring `output-type: log`.
- 2026-08-07 — Established fact (slot A position pass): `path_class: workspace-artifact-root` already implements the operator's locked derivation rule on the input side (`validate-handoff-schema.ts:713-728`), documented across four contract surfaces. The fix is carrying an existing decision to the output envelope, not reconciling two vocabularies.
- 2026-08-07 — Slot A rebuttal round 1. Conceded three points to slot B: the log-only marker cannot reach `seo-spider-preflight` without an authored blueprint target (continuity `validate-handoff-schema.ts:234`), the skill-posture bridge must be subordinate to explicit subroutine selection, and R1's batch "unsatisfiable" claim was wrong (`validate-subroutine-output-posture.ts:24-45` keys off declared outputs, so all four subroutines are markable). Held on reusing the shipped `validateWorkspaceArtifactRoot` predicate instead of building a second resolver; that is the single remaining fork.
