# Position

Slot A (strategist), initial independent implementation position. Written from `implementation/plan.md` (an unwritten scaffold), the inherited decisions D1-D13 in `planning/plan.md`, and the live surfaces named below. `implementation/b.md` was not read.

The implementation brief is still entirely `Pending implementation synthesis`, so this position's job is to establish the execution facts that turn D1-D13 into an ordered, verifiable plan — and to report the one place where a planning decision, taken literally, would ship a regression.

## Headline: D8 step 2 is unshippable as written

Planning recorded RR1 as a residual risk with an enumeration attached, and predicted it would probably "close by construction." It does not. I ran the enumeration this pass, and the hazard is live at scale.

**Fifteen blueprint phases across six blueprints dispatch an `output-type: log` skill with no subroutine selection** (`.claude/workspaces/*/blueprints/*.md`):

| Blueprint | Phases | Skill |
| --- | --- | --- |
| `landing-pages/advertising-landing-page.md` | `development-data-extraction`, `development-component-build`, `development-page-assembly` | `dev-build-astro` |
| `seo/satellite-network.md` | `per-site-build` | `dev-build-astro` |
| `website/ecommerce-website.md` | same three development phases | `dev-build-astro` |
| `website/local-business-website.md` | same three development phases | `dev-build-astro` |
| `website/national-brand-website.md` | same three development phases | `dev-build-astro` |
| `strategy/journey-strategy-audit.md` | `r0-substrate-verify`, `report-verify` | `test-verify` |

Under D8 step 2 exactly as written — "with no explicit selection, exempt only when `getSkillByName(h.skill)?.outputType === 'log'`" — every one of those fifteen phases becomes exempt from declaring any deliverable. Thirteen of them run `dev-build-astro`, the very skill both slots used in planning as the *counterexample* proving a coarse skill label must not override real artifact production (`.claude/skills/dev-build-astro/SKILL.md`). `development-page-assembly` builds Astro pages. `per-site-build` builds a site.

So the merged plan closes the hazard on the explicit-selection door and leaves the no-selection door open on thirteen artifact-producing phases. That is a net loss of verification coverage against today's behavior, and it lands on the exact failure mode this issue exists to prevent: a phase that writes real files but declares nothing checkable.

**The discriminator that closes it already exists and needs no new vocabulary.** Of the fourteen `output-type: log` skills, eleven declare no subroutine catalog at all (`.claude/skills/<skill>/subroutines/` absent). Exactly three carry one: `dev-build-astro` (27), `test-verify` (14), `test-content-quality` (3). Those three are precisely the skills behind all fifteen hazard phases; the eleven catalog-free skills include `admin-activate-workspace`, the case the seed actually names (`.claude/skills/admin-activate-workspace/SKILL.md`).

> Withdrawn in rebuttal round 1: the discriminator is not derivable from the registry without a new primitive, and slot B's correction of the false `output-type` declaration is the better instrument. See `### Rebuttal Round 1` points 1-3. The hazard finding below stands; the recommended remedy does not.

I therefore recommend narrowing D8 step 2 to: **exempt on skill posture only when the resolved skill declares `output-type: log` and declares no subroutine catalog.** This is a framework-declared, derivable property — the same registry surface D8 already consults — and it fixes what the seed named while removing the regression entirely.

I am flagging this as a decision-level correction, not an execution detail. D8 is an active planning decision; narrowing its step 2 is a refinement of D8 (same ID, per `## Decision Identity Rule`), and the implementation synthesis should carry it as such rather than silently implementing something narrower than the decision text.

## Execution facts planning did not have

Six live findings that materially shape the ordered plan. All were established this pass.

**E1 — Both output-policy call sites already pass the discriminator D6 needs; no signature change is required.** `validateOutputPaths` calls `validateOutputPathPolicy(value, \`outputs.${key}\`)` (`.claude/hooks/validation/validate-handoff-schema.ts` `validateOutputPaths`), and `outputOverlayError` builds the identical three-entry list and passes the identical `outputs.${key}` form (`.claude/hooks/infrastructure/handoff-resolver.ts` `outputOverlayError`). So the policy already receives `outputs.log_path` / `outputs.deliverable_path` / `outputs.deliverable_dir` verbatim from both paths. D6 is implementable as a pure internal branch with the existing two-parameter signature intact — which also satisfies the D4 preservation constraint that the signature gains no handoff, blueprint, or manifest parameter, by construction rather than by discipline.

**E2 — D12 needs no new machinery; the seams are already built and already exercised.** `paths.ts` exports `resetWorkspaceCache()` explicitly documented as the "test helper to invalidate the cached workspace selection," and deliberately leaves the repo-root and `.claude`-dir caches intact. The test harness wraps it: `.claude/hooks/tests/harness/state-fixtures.ts` exports `resetWorkspaceCache`, `writeActiveWorkspaceState(rootStatePath, workspace)`, and `seedWorkspaceState(fixture)`; `.claude/hooks/tests/harness/temp-project-root.ts` exports `createTempProjectRoot(prefix)`, which rebinds both `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` and restores them on cleanup. Both harness modules have their own tests already registered. D12 is therefore a *usage* obligation, not a build obligation — and the grounded-absence claim planning left open is closed in the negative: no new primitive is permitted here, because three already cover the need.

**E3 — Adding a test file is a three-part registration protocol with an exact-order assertion, and getting it wrong fails the build.** `hooks:selftest` is a single chained command in `package.json`, and `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` asserts `JSON.stringify(targets) === JSON.stringify([...BASELINE_TARGETS, ...SANCTIONED_ADDITIONS])` — an exact, ordered equality, with each entry required to match `^bun --preload (\S+) (\S+)$` against the single sanctioned preload module. So each new test file in W6/W7 requires three coordinated edits: the test file itself, an append to `hooks:selftest` in `package.json`, and a matching append to `SANCTIONED_ADDITIONS` in `test-hooks-selftest-sandbox-wiring.ts`, in the same order. Planning's W6/W7 items say "add a test" without naming this. Any executor who adds a test file and stops fails `hooks:verify` with a target-drift message that does not obviously point at the fix.

**E4 — Checksums are refreshed by a script with no npm alias, and it covers test files too.** `.claude/hooks/scripts/generate-checksums.ts` writes `.claude/hooks/checksums.json`; there is no `checksum`-named entry in `package.json`, so W9 must name the direct invocation. The manifest already pins `infrastructure/path-security.ts`, `infrastructure/handoff-resolver.ts`, `validation/validate-handoff-schema.ts`, `tests/test-path-security-golden.ts`, and `tests/test-handoff-resolver.ts` — so every W1/W2/W3 code edit *and* every W6 test edit invalidates an entry. This is the last step, after all edits, exactly as W9 says; the correction is that the step needs a command, and the blast radius is wider than the three source files planning listed.

**E5 — `hooks:verify` runs under a root-state guard, which is what makes the D12 hazard tractable.** The public wrapper is pinned by `test-verify-script-graph.ts` to exactly `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run hooks:verify:core`, and that same test forbids core scripts from invoking the guard or the public wrappers. Practical consequence for W6: a new artifact-root fixture must not add its own guard invocation or its own preload; it inherits both. This constrains *how* the D12 cases are written, and the constraint is enforced by a test that will fail loudly.

**E6 — `validateOutputPaths` and `outputOverlayError` are near-duplicate code today.** Both build the same three-entry `Array<{key, value}>` and both run `validatePathSecurity` before `validateOutputPathPolicy`. They differ only in error accumulation (the validator pushes to an array and continues; the resolver returns the first error) and in the validator's extra parent-directory warning. D6 correctly keeps the per-key rule inside the policy so both inherit it. I explicitly do **not** recommend unifying the two loops in this issue: the diff is already touching shared infrastructure with two sibling issues pending on the same files (D13), and the duplication is inert once the branch lives in the callee. Recording it so the implementation synthesis does not treat it as an oversight.

# Recommended Direction

Six ordered stages. The ordering is load-bearing: each stage's verification must be green before the next begins, because the later stages' fixtures depend on the earlier stages' behavior.

**S1 — Narrow D8 step 2, then freeze the decision set.** Before any code, the implementation synthesis records the D8 refinement (skill posture exempts only when the skill declares `output-type: log` **and** carries no subroutine catalog), with the fifteen-phase enumeration as its evidence. Log the `test-verify` / `test-content-quality` no-selection phases as a named follow-up: they keep today's deliverable requirement, so there is no regression, but their genuine log-only posture stays unrepresentable until someone gives those phases explicit targets the way D10 does for preflight. That generalization is the principled long-term path and is deliberately out of scope here.

**S2 — Extract the predicate (D1, D5).** Move the derivation and exact-or-descent test out of `validateWorkspaceArtifactRoot` into a message-free exported predicate in `path-security.ts`. Keep `validateWorkspaceArtifactRoot`'s three error strings byte-identical so the existing input-manifest coverage passes unchanged — that untouched suite is the regression proof for this stage. Land S2 alone and run `hooks:verify` before touching the output side; a green run here proves the extraction is behavior-preserving on the input half, which is the only half with existing coverage.

**S3 — Make the policy key-aware (D3, D6, D7).** Add the branch inside `validateOutputPathPolicy` keyed on the `outputs.*` string both call sites already pass (E1). Change the error message and `test-path-security-golden.ts` in the same commit — split across commits, the golden suite is red in between and the bisect story is bad. Touch neither call site.

**S4 — Posture precedence (D8 as narrowed, D9).** Refactor `validateHandoffOutputs`, add the markers to the four subroutines, leave `validateBatchOutputs` untouched. The four markers should land *after* the precedence refactor, not before: marked subroutines under the old flat logic would briefly widen the exemption.

**S5 — Blueprint repair (D10).** The blueprint edit and its handoff fixture must be one atomic change, because `validateBlueprintContinuity` is bidirectional — the moment the phase declares a target, every handoff for it that lacks the identical selection fails. Sweep all `technical-seo-audit` fixtures in the same commit.

**S6 — Property tests, docs, checksums (D11, D2, D13).** New test files carry the full three-part registration from E3. Checksums last, via the direct `generate-checksums.ts` invocation from E4, after every other edit including test edits.

# Risks

Severity-ordered.

**R1 (highest) — D8 step 2 shipped literally is a verification regression on thirteen artifact-producing phases.** Established above with the full enumeration. *Smallest safe fix:* the S1 narrowing, using the subroutine-catalog discriminator. *Verification:* a fixture asserting that a no-selection handoff to `dev-build-astro` still requires a deliverable, plus a shipped-contract assertion that no blueprint phase dispatching a catalog-bearing skill is exempted by posture alone. The second is the durable one — it fails if a future skill grows a catalog or a future phase drops its selection.

**R2 — The two acceptance tests can pass while asserting almost nothing.** D11 says "at least one complete handoff encoding the canonical validator accepts" per dispatchable phase. If the test *constructs* those encodings itself, it proves the test author can satisfy the validator, not that the shipped blueprint is dispatchable — and it will happily pass while the real orchestrator still cannot build a legal handoff. *Smallest safe fix:* derive every field the blueprint or its skill actually declares (phase targets, skill posture, artifact root) and let the test supply only genuinely free-form values such as timestamps and slugs; assert explicitly that the selection came from the phase declaration rather than from the fixture. *Verification:* mutate one blueprint phase's `subroutines` in a scratch copy and confirm the test fails; a test that still passes is not asserting the join.

**R3 — Landing S2 and S3 in one commit destroys the only clean regression signal.** The input-side artifact-root behavior has existing coverage; the output-side has none until S3's fixtures exist. Combined, a behavior change introduced during extraction is indistinguishable from an intended output-side change. *Smallest safe fix:* the S2-then-verify-then-S3 ordering above, with the untouched input suite as the gate. *Verification:* `bun run hooks:verify` green after S2 with zero test-file edits in that commit.

**R4 — The D5 slash decision widens the accepted set more than the blueprints need.** `normalizeRepoRelativePath` strips leading slashes before comparison (`path-security.ts` `normalizeRepoRelativePath`), so accepting `/seo/...` follows from reusing the predicate rather than from a considered choice. Every shipped blueprint declares the bare form. D5 decided to accept both and pin both, which I agree with for consistency with the module's existing classes — but the pinning is the whole value, and it is one checklist line that is easy to drop. *Smallest safe fix:* make the slash-prefixed case a named fixture, not a comment. *Verification:* both spellings appear as distinct assertions in `test-path-security-golden.ts`.

**R5 — Prefix-boundary false negative.** The existing classes are matched with `startsWith` over strings carrying explicit trailing slashes. An artifact-root check built on `normalizeRepoRelativePath` compares against `<workspace>` and `<workspace>/`; a naive `startsWith(workspace)` without the separator admits `seonext/`. The shipped predicate already gets this right (exact equality or `${normalized}/` prefix). *Smallest safe fix:* extract that comparison verbatim rather than rewriting it. *Verification:* a fixture asserting `seonext/report.md` is refused while `seo` workspace is active — planning's W6 lists this; it must not be dropped as pedantic.

**R6 — Test registration drift fails the build with a message that does not name the cause.** E3's exact-order assertion produces a target-drift diff, not "you forgot to update SANCTIONED_ADDITIONS." *Smallest safe fix:* make the three-part registration one checklist item per new test file, not three scattered ones. *Verification:* `bun run hooks:verify` after each new test file, not batched at the end.

**R7 — Checksum staleness from test-file edits.** E4: the manifest pins test files, so editing `test-path-security-golden.ts` alone invalidates an entry. An executor who refreshes checksums after the source edits but before the test edits ships a stale manifest. *Smallest safe fix:* single final refresh, after S6's test edits, as the last action before verification. *Verification:* `bun run hooks:verify` immediately after the refresh, with no intervening edits.

**R8 — Sibling collision on four shared surfaces (D13).** `validate-handoff-schema.ts`, `handoff-resolver.ts`, `checksums.json`, and `technical-seo-audit.md`. The checksum manifest is the sharpest: two issues refreshing it independently produce a conflict that resolves cleanly in git but leaves one issue's hashes stale. *Smallest safe fix:* whichever issue merges second re-runs `generate-checksums.ts` post-merge rather than resolving the conflict by hand. *Verification:* `bun run hooks:verify` on the merge result, not on either branch.

# Simpler Alternative

Skip the extraction (D1) and give `validateOutputPathPolicy` a direct call to the existing exported `validateWorkspaceArtifactRoot`, discarding its returned message array and treating empty-as-legal.

This is fewer moving parts: no new exported symbol, no refactor of a function with existing coverage, no risk of the extraction changing input-side behavior — R3 disappears entirely.

I do not recommend it, for two reasons that are both about direction of dependency. `validateWorkspaceArtifactRoot` is a private function inside a validation module that takes a `ManifestEntry` for its error messages; calling it from `path-security.ts` would mean either exporting it and constructing a fake manifest entry at the call site, or inverting the dependency so the infrastructure layer imports from the validation layer. Both are worse than the extraction. The existing edge already runs the other way — `validate-handoff-schema.ts` imports `normalizeRepoRelativePath` from `path-security.ts` — so extraction moves code *with* the grain and the alternative moves against it.

It is worth reconsidering only if S2 turns out to be non-behavior-preserving in a way the input suite catches and the cause is not obvious. In that case, a direct call with a documented adapter is a legitimate fallback and should be raised rather than forced.

# Checklist

Settle before implementation synthesis closes:

- [ ] Record the D8 step-2 narrowing as a refinement of D8, with the fifteen-phase enumeration as evidence, and the `test-verify` / `test-content-quality` gap as a named follow-up. (R1, S1)
- [ ] Confirm the subroutine-catalog discriminator is derivable from the skill registry without a new frontmatter field or loader; if it is not, choose a different narrowing before any code. (R1)
- [ ] Fix the stage ordering S2 → verify → S3 explicitly in the ordered steps, not as a suggestion. (R3)
- [ ] Give every new test file one checklist item covering all three registration edits. (R6, E3)
- [ ] Name `bun .claude/hooks/scripts/generate-checksums.ts` as the refresh command and place it after test edits. (R7, E4)
- [ ] State the acceptance-test derivation rule so R2's tautology cannot pass review.

Named surfaces the ordered plan must cover:

- [ ] `.claude/hooks/infrastructure/path-security.ts` — extracted predicate; key-aware branch in `validateOutputPathPolicy`; revised message. (D1, D3, D5, D6, D7)
- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `validateWorkspaceArtifactRoot` onto the shared predicate with messages byte-identical; posture precedence in `validateHandoffOutputs`. (D1, D8)
- [ ] `.claude/hooks/infrastructure/handoff-resolver.ts` — unmodified; verified to inherit the per-key rule. (D6, E1, E6)
- [ ] `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` and the three `dev-build-astro` subroutines — marker adoption after the precedence refactor. (D9, S4)
- [ ] `.claude/workspaces/seo/blueprints/technical-seo-audit.md` plus every `technical-seo-audit` handoff fixture — atomic. (D10, S5)
- [ ] `.claude/hooks/tests/test-path-security-golden.ts` — message plus the seven W6 path cases including both slash spellings and the `seonext/` boundary. (D5, D7, R4, R5)
- [ ] `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — the eight W6 posture cases plus a no-selection `dev-build-astro` case proving R1 closed.
- [ ] New property test file(s) for D11 — with the three-part registration and the R2 derivation rule.
- [ ] `.claude/hooks/tests/harness/state-fixtures.ts`, `.../temp-project-root.ts` — consumed, not extended. (D12, E2)
- [ ] `package.json` `hooks:selftest` and `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` `SANCTIONED_ADDITIONS` — appended in matching order. (E3)
- [ ] `.claude/workflow/orchestrator/handoff-schema.md`, `.../input-manifest.md`, `.../invoke-contract.md`, `.claude/docs/input-manifests.md`. (D1, D3, D8)
- [ ] `.claude/hooks/checksums.json` — single final refresh. (D13, E4, R7)
- [ ] `.claude/docs/reference-index.md` — rows for added or materially re-described files.

Preservation constraints for the executor:

- [ ] `validateOutputPathPolicy` keeps its two-parameter signature. (D4, E1)
- [ ] `validateWorkspaceArtifactRoot`'s three error strings are unchanged. (D1, R3)
- [ ] `validateBatchOutputs` is not edited. (D8)
- [ ] No new preload or guard invocation in any new test. (E5)
- [ ] No new cache-reset or temp-root primitive. (D12, E2)
- [ ] `validateOutputPaths` and `outputOverlayError` keep their existing loops; no unification in this issue. (E6)
- [ ] Exactly one line-block changes under `.claude/workspaces/`. (D10)

## Rebuttal Addendum

### Rebuttal Round 1

Written against slot B's independent implementation position only. Slot B's rebuttal addendum was not read.

Both slots ran the RR1 enumeration independently and reached the same verdict: D8 step 2 as written is a verification regression, and it must be closed before the validator change ships. We disagree only on the instrument. Slot B is right and I am wrong.

**1. I withdraw the subroutine-catalog discriminator. It is not derivable, and my own position conditioned it on being derivable.**

My checklist item required confirming the discriminator comes from the skill registry "without a new frontmatter field or loader." It fails that test. `SkillInfo` carries `name`, `category`, `outputType`, `aliases`, `workspace`, `outputScope`, `inputs`, `produces`, `unitExecution`, `parallel_max`, `agent`, `path` — no subroutine catalog, and `skillInfoFromFrontmatter` populates nothing resembling one (`.claude/hooks/infrastructure/skill-registry.ts`). `subroutine-registry.ts` exports only per-id resolution and existence checks (`resolveSubroutinePath`, `subroutineFileExists`) plus loaders keyed by an already-known subroutine id; it has no enumerator (`.claude/hooks/infrastructure/subroutine-registry.ts`). Implementing my narrowing therefore means adding a directory-scan primitive to the registry layer solely to serve one validator branch.

The one nearby surface that looks like a catalog — `SkillContextLoadingContract.subroutines: Record<string, string[]>` (`.claude/hooks/infrastructure/skill-registry.ts`) — is a context-loading map, not an authored inventory of what a skill can dispatch. Using it would be exactly the move slot B correctly rejected for `produces` during planning: a non-exhaustive proxy standing in for a contract it does not fully represent. My discriminator is the same error in a different field. Withdrawn.

Slot B's remedy needs no new primitive at all: one frontmatter value, already parsed by the registry, already consulted by D8. On host-codebase fit it wins outright, and it leaves the operator-locked scope lock ("a skill-level bridge exempting handoffs whose resolved skill declares `output-type: log`") intact rather than adding a second condition to a decision the operator locked.

**2. Slot B's remedy is right in kind and under-scoped in extent, and the reason is stronger than either of us stated.**

`output-type` has no live consumer that distinguishes `log` from `artifact`. `parseSkillOutputType` narrows to the closed union (`.claude/hooks/infrastructure/skill-registry.ts`), and every downstream check tests non-null only: `validate-write-lane-reachability.ts` returns early on `contract.outputType === null`, and `validate-orchestrator-work.ts` gates on `owner.outputType !== null`. Slot B noted this as evidence the change is safe. It is also evidence of something larger: D8 step 2 is the **first** consumer to give the value authority over a validator verdict. Until now the field has been a descriptive label nothing enforced, so no declaration in the tree has ever been checked against behavior.

That reframes the closure. Correcting `dev-build-astro` fixes the one false declaration both slots happened to find by tracing blueprint phases. It does not make the field trustworthy, and D8 step 2 needs it to be trustworthy across every skill it can resolve. Under slot B's remedy as written, `test-verify`'s two no-selection phases in `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` (`r0-substrate-verify`, `report-verify`) become deliverable-exempt on the strength of an unaudited label — a change of behavior justified by nothing anyone verified.

I recommend slot B's instrument at slot B's scope plus one step: **audit all fourteen `output-type: log` skills against their live write behavior, correct every false declaration, and record the audit.** `dev-build-astro` is then one finding rather than the whole closure. Where the audit confirms a truthful `log` declaration, the exemption is earned; where it does not, the declaration is corrected exactly as slot B corrects this one. This keeps slot B's principle — repair the false signal instead of adding a heuristic over it — and applies it to the full set the new authority reaches.

**3. Slot B's enumeration is 17; the real no-selection `dev-build-astro` population is 13.**

Three of slot B's counts come from `.claude/workspaces/global/blueprints/_template.md`, where the `dev-build-astro` phase blocks sit inside a fenced ` ```yaml ` example under `## Sub-Phase Conventions` ("Example grouped execution"), not in the blueprint's phase declarations. A fourth is `.claude/workspaces/website/blueprints/technical-seo-fix.md` `apply-approved-fixes`, which does declare `subroutines: [targeted/apply-change]` — an explicit selection, governed by D8 step 1, not step 2. Removing those four leaves the 13 phases across five blueprints I enumerated.

This changes no verdict; both counts establish the same hazard. It matters for two downstream items. The D11 property test enumerates blueprint phases, so a parser that treats fenced example YAML as declared phases will produce false findings against `_template.md` — the test must parse frontmatter, not the body. And the RR1 audit obligation needs the exact population, because "17 artifact-producing phases would be exempted" is not true as stated and would put a wrong number into the implementation record.

**4. I adopt slot B's key-accurate error message over D7's flat wording.**

Slot B's risk 2 is correct and better than my R4 framing. D7 says the message "names all three classes," which for a rejected `log_path` implies the artifact root is an available alternative for that key — false, and a message that misdescribes the rule is the same defect class this issue exists to close. Slot B's wording — `.spec`/`.temp` for all outputs, the active named artifact root additionally for deliverable keys — is the correct target. My R4 (pin both slash spellings as named fixtures rather than a comment) stands unchanged and composes with it.

**5. Slot B's test wiring misses a required third edit that fails the build.**

Slot B's direction 7 says to wire the new property test into `package.json` `hooks:selftest` and add its reference-index row. `hooks:selftest` targets are pinned by exact ordered equality: `JSON.stringify(targets) === JSON.stringify([...BASELINE_TARGETS, ...SANCTIONED_ADDITIONS])` in `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts`, with `SANCTIONED_ADDITIONS` a hand-maintained list in that same file. Appending to `package.json` alone produces a target-drift failure whose message names neither the omission nor the file to edit. Every new test file needs both edits, appended in matching order — my E3, unaddressed in slot B's position.

**6. Slot B's harness assignment is right for two files and wrong for the third — and so was mine.**

Slot B is correct that `test-handoff-resolver.ts` and `test-handoff-schema-subroutine-contracts.ts` already own temp roots and explicit cache resets: both call `createTempProjectRoot` at module scope and `resetWorkspaceCache()` around sentinel mutations (`.claude/hooks/tests/test-handoff-resolver.ts`, `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`). Overlay/full-envelope parity belongs there; I agree and it sharpens my E1.

But `test-path-security-golden.ts` has neither. It requires exactly two functions from `path-security` and asserts message strings; it creates no temp root, writes no sentinel, and never touches the workspace cache (`.claude/hooks/tests/test-path-security-golden.ts`). Slot B's checklist item B4 places the other-workspace, absent-workspace, and slash-form artifact-root cases there — every one of which depends on ambient sentinel state that file cannot currently establish. My own position made the identical misassignment when it put "the seven W6 path cases" in the golden file, so this is a correction to both positions, not a point against slot B alone. The resolution: the golden file keeps the exact-message assertion and any case decidable without a workspace; the ambient-workspace path-policy cases go to a harness that already owns a temp root, rather than growing sentinel machinery inside a message-golden file.

**7. Two smaller corrections.**

Slot B's direction 2 keeps `validateWorkspaceArtifactRoot`'s own no-workspace and `global` branches for diagnostics while delegating "only the placement decision" to the shared predicate. That is defensible for message quality, but it leaves the refusal conditions stated in two places, which is the drift D1 exists to prevent. If the split is kept, the predicate must remain the sole authority for the verdict and a fixture must assert the two agree on the no-workspace and `global` cases; the input-side branches may then produce messages, never verdicts.

Slot B's risk 6 says to "apply this issue after the agreed validator-lane predecessor." No such order is agreed. D13 explicitly records shared-surface ordering as carried, not resolved, and both sibling plans are unsynthesized. The ordering is an open dependency the implementation plan must state as open.

**Where this leaves the merged plan.** Slot B's RR1 instrument replaces mine, at audit scope across all fourteen log-declared skills rather than the single correction. Slot B's error-message wording replaces D7's. Slot B's harness assignment holds for two files and is corrected for the third against both positions. My E3 registration protocol, E4 checksum blast radius, and S2-then-verify-then-S3 ordering stand unrebutted and remain in scope.

### Rebuttal Round 2

Written against the shared frozen fork brief `IF1-no-selection-posture-authority` in `implementation/plan.md` and this file. Slot B's round-2 response was not read.

**Answer to the round-2 question: `output-type: log` plus catalog absence. I adopt slot B's rule and abandon my own.**

My round-1 withdrawal of the catalog discriminator rested on one ground — no primitive exposes catalog presence, so the rule needs a new one. The frozen brief accepts that cost explicitly and points at the precedent I missed. That changes the calculus, and my round-1 conclusion does not survive it.

**1. Catalog absence is not a heuristic; it is the exact complement of D8 step 1.**

The framework already has a way to say "this phase's real target produces only logs": author the target in the phase and mark the subroutine `handoff_output_mode: log-only`. That is D8 step 1, and it is precisely the route D10 takes for `seo-spider-preflight` — the merged plan's own answer to its own reported failure. A no-selection bridge is therefore not a second, coarser way to express the same thing; it exists only for skills that have nothing to select. Catalog absence states that condition directly. Under my audited-`output-type` rule, the bridge instead overlaps step 1's territory: a catalog-bearing skill gets exempted by a skill-level label for work whose real targets the framework can name and mark. That is the same shape both slots already rejected in planning when we refused to let a coarse label outrank fine-grained targets — I was reintroducing it one layer up.

**2. The primitive is cheaper than the brief states and lands as net deduplication.**

A whole-tree subroutine enumerator already exists as the private `subroutineFiles` in the static posture scanner, including its `_`-prefixed-skill skip and its recursive `.md` walk (`.claude/hooks/validation/validate-subroutine-output-posture.ts` - `subroutineFiles`). The public subroutine registry owns per-target filesystem resolution and existence (`.claude/hooks/infrastructure/subroutine-registry.ts` - `resolveSubroutinePath`, `subroutineFileExists`), which is the correct home for a per-skill catalog-presence predicate by placement convention. So this is one small function beside functions of the same kind, with an existing walk to reuse rather than a parallel path invented for one validator branch. Two constraints on it: catalog presence must mean at least one `.md` under `subroutines/`, recursive, matching what the scanner counts — not mere directory existence, so a leftover empty directory cannot silently change a verdict; and the `_`-prefix skip convention must be preserved so template skills behave identically in both consumers. Reuse the enumerator where it removes duplication; do not restructure the scanner beyond that.

**3. The partition is clean and falls on an existing category boundary.**

Of the fourteen `output-type: log` skills, eleven are catalog-free and every one of them is an `admin-*` skill: `admin-activate-partner`, `admin-activate-workspace`, `admin-apply-framework-update`, `admin-create-resume-state`, `admin-design-mini-blueprint`, `admin-satellite-approve`, `admin-satellite-help`, `admin-satellite-mark-handoff`, `admin-satellite-reject`, `admin-satellite-resume`, `admin-satellite-status`. The three catalog-bearing ones are `dev-build-astro` (27), `test-verify` (14), and `test-content-quality` (3) (`.claude/skills/*/SKILL.md`, `.claude/skills/*/subroutines/`). The split is not a coincidence the rule exploits: admin skills perform one orchestrated action, dev and test skills dispatch targets. The rule therefore exempts exactly the class of skills for which "no selection" is the normal shape rather than a missing declaration.

**4. Metadata drift — the required point where slot B's path is better, and where it is still exposed.**

Catalog presence is re-derived from the filesystem on every run, so it cannot drift silently. `output-type` is a descriptive label that no consumer has ever enforced — every live check tests non-null only (`.claude/hooks/validation/validate-write-lane-reachability.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`) — and D8 is the first to give it authority. My round-1 audit was a one-time snapshot of a property that is not statically checkable, so its correctness begins decaying the moment it is written and nothing detects the decay. Under slot B's rule the audit is no longer load-bearing, which is the point.

Slot B's path is not drift-free: a future catalog-free skill that declares `log` falsely is still exempt. That residual is real and I do not want it papered over. **Concrete mitigation I contribute:** pin the exempt set. A shipped-contract assertion enumerating the catalog-free `output-type: log` skills — today exactly the eleven `admin-*` skills above — makes any widening of the exemption a reviewed change rather than a silent one. It asserts membership, not behavior, and should say so; it is a review gate, not a verification claim. Adding a twelfth catalog-free log skill then fails the test until someone states that the exemption is intended.

**5. Genuinely log-only catalog-bearing skills — the required point where slot B's path costs something.**

`test-verify` and `test-content-quality` keep the deliverable requirement on no-selection phases even where their local planning genuinely writes only logs. That is not a regression — today every one of those phases already requires a deliverable — it is an improvement this issue declines to make. And the principled route for them is already in this plan: author the phase target and mark it `log-only`, exactly as D10 does for `seo-spider-preflight`. So the cost is that those phases follow the same path the issue already ships for its own reported case, later. Record it as a named follow-up alongside the D2 global-scope item, not as an unmet criterion.

**6. `admin-activate-workspace` — the required acceptance case.**

Catalog-free and `output-type: log`, so it is exempt under both paths (`.claude/skills/admin-activate-workspace/SKILL.md`). Acceptance criterion 3 passes under slot B's rule with no metadata edit and no audit. This case, which the seed named, is what the catalog-free partition was always about.

**7. `dev-build-astro` reclassification — the required decision. My answer is: not in this issue.**

Under the catalog rule `dev-build-astro` carries 27 subroutines and is therefore never exempt on skill posture, whatever its label says. Reclassifying it changes no validator verdict. Meanwhile this issue is the first change to give `log` versus `artifact` any authority at all, so flipping a frontmatter value during that transition carries blast radius nobody has audited, in exchange for no behavioral gain. Keep the diff to what the fix needs.

The label is still false against the authored definition — "artifact = deliverable IS the work" versus "log = work elsewhere, this documents it" (`.claude/skills/_template/SKILL.md`) — and `dev-build-astro` builds the project rooted at its `inputs.output_path`. Record the correction as a named follow-up with that evidence. If the implementation synthesis prefers to land it anyway, it must be justified as truthful-metadata repair with an explicit statement that no validator verdict depends on it, and never presented as the RR1 closure — because under the adopted rule it is not.

**What I withdraw and what stands.** Withdrawn: the audit of all fourteen `output-type: log` skills as the RR1 closure mechanism, and the reclassification of `dev-build-astro` as part of this issue. The truthfulness question the audit raised is real but is no longer load-bearing, and it belongs in the same follow-up as the reclassification. Standing unchanged from round 1: the E3 three-part test registration, the E4 checksum blast radius including test files, the S2-then-verify-then-S3 ordering, the correction of the phase enumeration to 13, and the correction of both positions' placement of ambient-workspace path cases in the sentinel-free `test-path-security-golden.ts`.

## Fidelity Audit

**Attempt 1 — verdict: drift.**
Audited implementation-plan revision: `implementation/plan.md` as of the `2026-08-07 — Implementation synthesis merged D1-D13` addendum entry (L244).
Evidence read: `planning/plan.md`, `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position was excluded.

### Join result

Forward join (every active `D` has implementation work and verification): satisfied for D1-D13. Every decision resolves to at least one ordered execution step or regression item carrying both `Basis:` and `Verify:` — D1 at W1, D2 at W1/W6, D3-D7 at W2, D8 at W3, D9-D10 at W4, D11 at W5, D12-D13 at W0/W7.

Reverse join (every executable implementation item cites an active `D` without contradicting it): satisfied for citation. Every item under `## Ordered Execution Steps`, `## Regression Sub-Checklists`, and `## Verification Steps` carries a `Basis:` naming active IDs only; no superseded or invented ID appears.

The D8 refinement under its own ID is **not** a mismatch. Planning RR1 (`planning/plan.md:295`) carries an explicit implementation-phase obligation to enumerate the `output-type: log` skills and "narrow step 2 before shipping" if any dispatchable no-selection phase targets an artifact-producing skill. Implementation finding 3 (L44) records that this condition was met, and the catalog-absence narrowing is that authorized narrowing, not a new decision. Under `## Decision Identity Rule` a refinement preserves its ID, so retaining D8 is correct. The consequential staleness of planning acceptance criterion 3 is reconciled on record in `## Doc/Code Tensions` (L234).

### Mismatches

**M1 — D11's first bullet is only partly carried; two of its three required assertions are absent.** Planning D11 (`planning/plan.md:168`) requires the named-scope property test to assert three things: that `artifact_root` is a legal output location, that the sentinel-derived root **equals** the placement-forced `${manifest.name}/` root, and that the global partition is asserted as *knowingly* excluded referencing the D2 follow-up by name. Planning W7 pins all three (`planning/plan.md:250-252`), and planning acceptance criterion 6 (`planning/plan.md:288`) restates them. The implementation plan's W5 (L100-102) carries only the first: it derives scope and root from declarations and delegates output validity to the canonical validator, and it names no equality assertion and no global-exclusion assertion. Implementation acceptance criterion 8 (L204) likewise reduces the property to derivation-and-registration. The equality assertion is the mechanism planning chose to convert finding F3's *coincidence* into evidence (`planning/plan.md:118`); dropping it returns F3 to an assumption. The W5 constraint against importing private `validatePlacement` does not require dropping it — the comparison is between the extracted predicate's derived root and the manifest name reachable through public resolution. W6's docs-side follow-up record (L108) is not a substitute for the test-side exclusion assertion, whose stated purpose is that a newly added global blueprint fails rather than silently joining the exclusion.

**M2 — D12's negative cache case is not carried.** Planning D12 (`planning/plan.md:171`) requires that fixtures swapping sentinel state use the cache-reset seam or process isolation **and** that "one case must fail if a prior workspace leaks into an output check"; planning W6 pins both that case and a per-fixture confirmation that the reset seam is invoked (`planning/plan.md:245-246`). The implementation plan cites D12 at W1 (L73), W2 (L82), W5 (L102), and W7 (L116), and its injectable-resolution-root design plausibly prevents the leak, but no item asserts the leak-detecting failure and none confirms the reset seam at each sentinel-writing fixture. W2's positive matrix ("other workspace", "no active workspace") is a different assertion: it proves the predicate reads the current sentinel, not that stale process state cannot bleed across fixtures. A design that makes a hazard unlikely is not the pinned negative case D12 requires.

**M3 — Two applicable Tier-1 advisory dimensions are absent as execution constraints.** W7 (L112-115) incorporates Complexity, Readability, Nesting, Function size, Signature width, DRY, Dead code, Churn/clones, Execution speed, and the Agent Markdown band, with correct `not measured` discipline for cognitive complexity and correct no-timing-budget handling. Maintainability Index (`advisory-quality-standards.md:39,120-122`) and Elegance — the Beck simple-design rules plus Ousterhout red-flag scan (`advisory-quality-standards.md:42,126`) — are named nowhere, though both apply: this diff changes production TypeScript functions in `path-security.ts`, `validate-handoff-schema.ts`, and `subroutine-registry.ts`. Under `## Standard Review Sequence` step 6 a standard is omitted only when it has no applicable surface; here it has one, so the executor is left with no instruction to measure or to disclose `not measured` with its reason.

### Not mismatches

- Extracting recursive canonical `.md` discovery into `subroutine-registry.ts` (W3, L86) expands the touched surface beyond planning's `## Scope`, but it is the DRY-conforming way to implement the RR1-authorized narrowing and contradicts no active decision; planning D1's own reasoning is that a single owner beats a parallel scanner.
- Leaving `dev-build-astro` unclassified (L90) and demoting the metadata audit to `FU-OUTPUT-TYPE-TRUTHFULNESS` (L210) contradicts nothing in D1-D13; planning never decided the audit, and RR1 required a decision, which is recorded.
- Planning's preservation constraint that `handoff.outputs` gains no per-key metadata (D4) is honored: W2 (L79) keeps the `(value, key)` signature and adds no handoff-supplied authority.

### Disposition

First `drift` verdict. The issue stays at `I-synth`. M1-M3 route to slot B as the synthesizing slot for implementation-plan repair, followed by a fresh audit. No planning amendment is implied: all three mismatches are repairable inside `implementation/plan.md` by carrying assertions the planning brief already decided.

**Attempt 2 — verdict: faithful.**
Audited implementation-plan revision: `implementation/plan.md` as of the `2026-08-07 — Refreshed implementation synthesis re-joined the repaired brief` addendum entry (L259).
Evidence read: `planning/plan.md`, `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position was excluded.

### Attempt-1 mismatches, re-checked

**M1 — closed.** W5 now carries all three D11 assertions as separate executable items. L107 partitions by `workspace_scope` and asserts the named partition is exactly 11 files with both deliverable keys accepted, failing on an explicit expected-set difference. L108 asserts the sentinel-derived legal root equals both the placement-forced root and `resolved.artifact_root`, which is planning F3's coincidence converted to evidence (`planning/plan.md:118`); it reaches the placement-forced value through `resolved.workspace_package` rather than importing private `validatePlacement`, and since placement resolution only returns for `workspacePackage === manifest.name` the assertion binds the same triangle planning D11 named. L109 pins the global exclusion to exactly `_template.md` and `fixture-extension-proof.md` under `FU-GLOBAL-ARTIFACT-ROOT`, with a new global blueprint failing rather than joining silently. Acceptance criterion 8 (L215) restates all three.

**M2 — closed.** W2 L87 adds the cache-order regression D12 requires and makes it self-proving: opposing roots are chosen so the case demonstrably fails when its reset call is removed, which is the difference between a leak-detecting negative case and a positive matrix. L88 adds the per-fixture obligation to use the existing `writeActiveWorkspaceState` / `seedWorkspaceState` reset behavior or process isolation at every sentinel-writing fixture, and forbids a second reset implementation. Acceptance criterion 10 (L217) restates both.

**M3 — closed.** W7 L122 names the rebased Visual Studio Maintainability Index with its three formula inputs, the red/band-drop flag condition, and a per-function `not measured` disclosure in place of a line-count proxy — matching `advisory-quality-standards.md:120-122` rather than paraphrasing it. L123 names Beck's four simple-design rules and the Ousterhout red-flag scan with qualitative-by-kind reporting. Acceptance criterion 11 (L218) carries both into the gate.

### Join result on the repaired revision

Forward join: every active decision D1-D13 has implementation work and verification. D1 at W1/W5/W6/W7; D2 at W1/W2/W5/W6 and the output-path regressions; D3-D7 at W2 with D7 also at W6/W7; D8 across W3, W6, and W7; D9-D10 at W4 and the blueprint regressions; D11 across all six W5 items plus W7; D12 at W0/W1/W2/W3/W5/W7 and the verification steps; D13 at W0/W2/W5/W7.

Reverse join: every checkbox item under `## Ordered Execution Steps`, `## Regression Sub-Checklists`, and `## Verification Steps` carries both a `Basis:` naming only active IDs and a `Verify:` naming a non-interactive command or a concrete artifact state with its correctness condition. No superseded, invented, or renumbered ID appears, and no item contradicts the decision it cites.

The D8 same-ID refinement remains authorized rather than drifted: planning RR1 (`planning/plan.md:295`) required the enumeration and pre-authorized narrowing step 2 if a dispatchable no-selection phase targeted an artifact-producing skill; implementation finding 3 (L48) records that it did, and the reconciliation stays on record in `## Doc/Code Tensions` (L247).

### Advisory-standard incorporation

Every Tier-1 dimension with an applicable surface is now a named execution constraint: Complexity, Readability, Nesting, Function size, and Signature width at L121; Maintainability at L122; Elegance at L123; DRY, Dead code, and Churn/clones at L124; Execution speed with its no-declared-budget disclosure at L126. The Tier-2 Agent Markdown band is at L125 and governs the five authored-contract surfaces. The Python, CSS, HTML/accessibility, and web-performance bands have no surface in `## Concrete Target Surfaces` and are correctly omitted rather than disclaimed. Measuring these values remains `implement-issue` and `check-issue` work; this audit checks only that the plan carries them as constraints.

### Incidental improvement noted

The repaired `## Inherited Intent Snapshot` now carries `Why this implementation matters now` (L12) and `Execution trigger` (L18), completing the block required by `authoring-reference.md` `## Required User Intent Block`. This was not an attempt-1 mismatch and is recorded only as an observation.

### Disposition

Fresh `faithful` verdict on the repaired revision. With implementation synthesis present and `orchestrator.gates.implementation_synth: auto` in `issues/config.yaml`, the `I-synth -> I-ready` evidence is complete and the issue advances to `I-ready`.

**Attempt 3 — verdict: faithful.**
Audited implementation-plan revision: `implementation/plan.md` as of the `2026-08-07 — Block 18754ed4-7518-46f1-a345-7c58139a47df amended implementation scope under existing D11` addendum entry (L270).
Evidence read: `planning/plan.md`, `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position was excluded.
Trigger: the block resolution invalidated the attempt-2 verdict, so this audit re-runs the full join against the amended revision rather than reviewing only the delta.

### The amendment, measured against active decisions

The amendment adds one production-contract edit — the two machine-parsed `outputs_written` prefixes on `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` change from `<run_root>` to canonical `[run_root]` — and hardens D11's acceptance from a filtered error subset to the complete canonical validator result.

It is faithful to D11 rather than an expansion of it. Planning D11's second bullet requires "at least one complete handoff encoding the canonical validator accepts" per dispatchable phase, and planning W7 requires that "an unexplained skip fails the test" (`planning/plan.md:169,255`). Projecting canonical errors through `outputPolicyErrors` was exactly an unexplained skip: 18 shipped phases were reported dispatchable while the canonical validator rejected them. W5 L112 now requires the unfiltered result and the removal of the projection, and W5 L116 forbids adding an impeccable-design skip, so the property enforces what D11 already decided.

It contradicts no planning decision or preservation constraint. Planning's blueprint-edit constraint is scoped to `.claude/workspaces/` and to the single D10 `subroutines` key (`planning/plan.md:279`); the amended file is a skill subroutine, not a blueprint, and the D10 blueprint edit remains the only workspace change. Planning's non-goal against "adding any new output-contract mechanism" (`planning/plan.md:84`) is honored: the amendment corrects two declarations to the repository's existing `[input_key]` substitution syntax and the implementation plan's non-goals explicitly refuse teaching the substituter a second placeholder language (L35). D9's rule that no subroutine carrying an envelope deliverable key may be marked is untouched — this file receives no posture marker.

The edit is bounded and self-proving. W4 L108 fixes the surface at exactly two prefixes, forbids migrating other angle-bracket declarations or prose, and requires that temporarily restoring either declaration makes the property fail with `subroutine-output-parity-mismatch`. That mutation obligation is repeated in the blueprint regression sub-checklist (L193) and in acceptance criterion 9 (L223), so the executor cannot satisfy the criterion with a passing test that would also pass against the broken declarations.

### Join result on the amended revision

Forward join — every active decision has implementation work and verification: D1 at W1 L82-84 and W5 L114; D2 at W1 L83, W2 L91, W5 L113/L115, W6 L123; D3 at W2 L88 and the output-path regressions L178-180; D4 at W2 L88 and L180; D5 at W1 L83, W2 L88/L91, L179; D6 at W2 L88-89 and W7 L127-128; D7 at W2 L90, W6 L121, W7 L131; D8 across W3 L97-101, W6 L121, W7 L127-130/L132 and the posture regressions L184-187; D9 at W4 L105 and L191; D10 at W4 L106-107 and L192; D11 at W4 L108, all six W5 items L112-117, W7 L127/L132, L193, and verification L200; D12 at W2 L92-93, W5 L117, W7 L133 and L200; D13 at W0 L77-78, W2 L89, W7 L133 and L202. Every one of those items carries both a `Basis:` and a `Verify:`.

Reverse join — every executable item cites an active decision without contradicting it: each checkbox under `## Ordered Execution Steps`, `## Regression Sub-Checklists`, and `## Verification Steps` names only IDs in the active D1-D13 set. No superseded, invented, or renumbered ID appears. Every `Verify:` names either a non-interactive command or a concrete artifact state with the condition that makes it correct; the two new-surface verifications (W4 L108, W5 L112) both name inspectable conditions plus a mutation that must fail.

The attempt-2 closures survive the amendment intact: D11's three named-scope assertions remain at W5 L113-115 with acceptance criterion 8 (L222); D12's self-proving cache-leak case and per-fixture reset-seam obligation remain at W2 L92-93 with acceptance criterion 10 (L224); Maintainability Index and Beck/Ousterhout Elegance remain at W7 L128-129 with acceptance criterion 11 (L225). The D8 same-ID refinement remains the narrowing planning RR1 pre-authorized (`planning/plan.md:295`), reconciled on record at `## Doc/Code Tensions` (L256).

### Advisory-standard incorporation

Unchanged and still complete for the amended surface set. Complexity, Readability, Nesting, Function size, and Signature width at L127; Maintainability at L128; Elegance at L129; DRY, Dead code, and Churn/clones at L130; Agent Markdown at L131; Execution speed with its no-declared-budget disclosure at L132. The Agent Markdown band now also governs the amended subroutine: its requirement to preserve machine-parsed text byte-for-byte "unless the contract explicitly changes them" (`advisory-quality-standards.md:88`) is exactly the posture W4 L108 takes — an explicit, enumerated, two-declaration change with no unintended identifier or path movement, re-checked by W7 L131. Python, CSS, HTML/accessibility, and web-performance bands still have no surface in `## Concrete Target Surfaces` and are correctly omitted rather than disclaimed.

### Not mismatches

- Adding `test-blueprint-output-declarations.ts` to `## Grounding Anchors` (L245) references an active-worktree artifact produced during execution. It is cited as the evidence surface that exposed the filtered-result gap, not as an authored contract, and it does not change the plan's decision join.
- W5 L116 names one sibling skip (`seo/technical-seo-audit:seo-analysis`) while D13 names two sibling issues. The item's rule is "encode only named sibling skips authorized by D13," which admits a second named skip if execution finds one; it does not cap the set at one.
- Planning W2's phrasing that the golden message be "read back from the live constant" is satisfied in substance by W2 L90's exact-string assertion plus the D7 requirement that message and assertion move together; reading the constant back would make the golden test assert nothing.

### Disposition

Fresh `faithful` verdict on the amended revision. `state.yaml` stays at `I-ready`; block `18754ed4-7518-46f1-a345-7c58139a47df` is already resolved with `implementation-plan-amended`, so recovery returns to its opening source step and execution resumes.

## Addendum Log

- 2026-08-07 — Placeholder file created during portable seed import.
- 2026-08-07 — Slot A independent implementation position written against approved decisions D1-D13. Ran the RR1 enumeration: 15 blueprint phases across 6 blueprints dispatch an `output-type: log` skill with no subroutine selection, 13 of them `dev-build-astro`, so D8 step 2 as written is a verification regression rather than closing by construction. Recommended narrowing D8 step 2 by the subroutine-catalog discriminator (11 of 14 log skills have no catalog; the 3 that do are behind all 15 hazard phases). Established six execution facts: both policy call sites already pass the `outputs.*` key so D6 needs no signature change; D12's cache-reset and temp-root seams already exist and must be consumed rather than rebuilt; new test files require a three-part registration pinned by an exact-order assertion; checksums refresh via a direct script invocation and cover test files; `hooks:verify` runs under a pinned root-state guard that new fixtures must not duplicate; the two output-policy call sites are near-duplicates that should stay unmerged in this issue.
- 2026-08-07 — Slot A implementation rebuttal round 1. Withdrew the subroutine-catalog discriminator: `SkillInfo` carries no catalog and `subroutine-registry.ts` exports no enumerator, so it needs a new primitive, and the nearest proxy is a context-loading map. Adopted slot B's instrument — correct the false `output-type` declaration — and widened it: `output-type` has no live consumer distinguishing `log` from `artifact`, so D8 step 2 is the first to give the field authority and all fourteen `log` skills need auditing, not just `dev-build-astro`. Corrected slot B's enumeration from 17 to 13 (three counts are fenced example YAML in `_template.md`; one phase declares an explicit selection). Adopted slot B's key-accurate error message over D7's flat wording. Raised the missing `SANCTIONED_ADDITIONS` edit in slot B's test wiring, and corrected both positions' placement of ambient-workspace path cases in the sentinel-free `test-path-security-golden.ts`.
- 2026-08-07 — Slot A implementation fidelity audit, attempt 1: **drift**. Forward and reverse joins both hold and the D8 same-ID refinement is authorized by planning RR1, but three mismatches stand: D11's sentinel-derived/placement-forced root equality assertion and its named global-partition exclusion assertion are absent from W5 and acceptance criterion 8; D12's required leak-failing cache case and per-fixture reset-seam confirmation are absent; and Maintainability Index plus Elegance are absent from W7 despite applicable changed TypeScript surfaces. Routed to slot B for implementation-plan repair and a fresh audit; issue stays at `I-synth`.
- 2026-08-07 — Slot A implementation fidelity audit, attempt 2: **faithful**. All three attempt-1 mismatches are closed in the repaired brief — D11's three named-scope assertions at W5 L107-109 and acceptance criterion 8, D12's self-proving cache-leak case plus per-fixture reset-seam obligation at W2 L87-88 and acceptance criterion 10, and Maintainability Index plus Beck/Ousterhout Elegance at W7 L122-123 and acceptance criterion 11. Both joins hold across D1-D13 with no contradicted or invented ID, and every applicable advisory dimension is a named execution constraint. Issue advances to `I-ready` under `orchestrator.gates.implementation_synth: auto`.
- 2026-08-07 — Slot A implementation rebuttal round 2 against frozen fork brief `IF1-no-selection-posture-authority`. Adopted slot B's rule: skill-posture exemption requires `output-type: log` **and** catalog absence. Reversed my round-1 withdrawal on the ground the brief supplied — a private whole-tree enumerator already exists in the posture scanner, so the predicate is one small function beside the registry's existing per-target resolution rather than a parallel path. Argued catalog absence is the exact complement of D8 step 1, not a heuristic. Verified the partition: 11 catalog-free log skills, all `admin-*`; 3 catalog-bearing (`dev-build-astro` 27, `test-verify` 14, `test-content-quality` 3). Withdrew the fourteen-skill audit as the RR1 closure and recommended **not** reclassifying `dev-build-astro` in this issue, since the catalog rule makes its label verdict-irrelevant; both demoted to one named follow-up. Contributed a drift mitigation: pin the catalog-free log-skill exempt set so widening is reviewed, asserting membership rather than behavior.
- 2026-08-07 — Slot A implementation fidelity audit, attempt 3 (post-block re-audit): **faithful**. Block `18754ed4-7518-46f1-a345-7c58139a47df` invalidated the attempt-2 verdict, so the full join was re-run against the amended revision. The amendment — correcting two machine-parsed `outputs_written` prefixes on `test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` from `<run_root>` to canonical `[run_root]`, and requiring the D11 property to assert the unfiltered canonical validator result — implements D11 rather than expanding it, because the removed `outputPolicyErrors` projection was the unexplained skip planning W7 forbids. It contradicts no planning decision: the amended file is a skill subroutine, not a blueprint, so the single-blueprint-edit constraint holds; no new substitution mechanism is added; the change is bounded to two declarations with a mutation-failure obligation at W4, the blueprint regression list, and acceptance criterion 9. Both joins hold across D1-D13, all attempt-2 closures survive, and every applicable advisory dimension remains a named execution constraint. Issue stays at `I-ready`; execution resumes.
