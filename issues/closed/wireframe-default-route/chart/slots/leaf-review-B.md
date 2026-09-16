# B leaf review

Draft references below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/915ee1dd-05f4-4cb5-b783-b113a3a52904/scratchpad/handoff/`. Reviewed all 20 brief/design files against the Taken texts. No implementation or tests run.

## wireframe-default-route/route-and-parity

**R1:** `design.md:25` requires an “exported pattern table” that does not exist. `.claude/hooks/validation/validate-spec-path.ts:189` and `:369` define private builders; the exported `decideSpecPath` at `:584` returns allowed/message, not the matched family. Own the minimal classifier exposure in this file, without changing its lanes, rather than promising reuse of a nonexistent export while omitting the file from owned surfaces (`design.md:23`).

**R2:** `brief.md:14` tests path validity as if it proved worker write authority. `decideSpecPath` only validates a known category at `validate-spec-path.ts:597–610`; `.claude/hooks/pretool/declared-output-window.ts:22–27` grants only log/deliverable paths. Require an actual worker-write-path check. Its failure cannot be detected by the stated decideSpecPath test, so the conditional permission to edit authority is currently unreachable.

**R3:** `brief.md:4` instructs changing gate-order prose to match the current route, but the Taken text only adds a producer. `.claude/skills/arch-create-wireframe/kit/process-wireframing.md:178` requires traceability to halt before further finalize writes, consistent with SKILL.md:186. Silently rewriting that gate to follow merge is an additional behavioral decision, and the kit is not owned. Remove this unrelated order change or settle it explicitly.

**R4:** `brief.md:10` says “no pre-existing files,” although external IA/navigation inputs remain required (`subroutines/extraction/ia-deliverable.md:6–10`). Say no pre-existing in-phase artifacts. Add a negative case that missing external inputs and later-only producers still fail, alongside the outside-context parity negative case (`validate-handoff-schema.ts:353–365`).

## cf-workers-setup-friction/readiness-by-operation

**R5:** `brief.md:12` requires a configured-but-missing optional GitHub token to yield operator_secret. This directly contradicts the copied binding decision at `design.md:7` and `issues/chart/cf-workers-setup-friction/forks/readiness-semantics.md:17`: optional contract fields never generate operator_secret actions. Replace that criterion with the agreed non-secret outcome.

**R6:** `brief.md:4` and `:10` assume registry.repo_id exists while `design.md:17` forbids contract changes. `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts:33–49` has no registry repo_id; it belongs to smoke/provision input at `:60` and `:75`. The registry schema also forbids additional account fields (`dev-cf-workers-deploy/data/deploy-accounts.schema.json:24`). Use the existing operation input, not an invented registry field.

## cf-workers-setup-friction/deploy-path-reproduction

**R7:** `brief.md:4` has the wrong successful assets-directory value. With repo_subdirectory `website` and output_dir `website/dist`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:287–297` returns `dist`, not `website/dist`. Otherwise a correct reproduction is classified as a defect. Keep output_dir as a clone-relative descriptor, separate from normalized local filesystem fields.

**R8:** `brief.md:11` requires a new test even when no defect reproduces, contradicting its own no-source-diff requirement and the record-only outcome at `design.md:7` / `issues/chart/cf-workers-setup-friction/forks/deploy-path.md:17`. A passing disposable reproduction record is sufficient in that branch.

## cf-workers-setup-friction/registry-allowlist

**R9:** `design.md:15` suggests placing content checks where the spec-path decision already inspects content. It never does: `.claude/hooks/validation/validate-spec-path.ts:584` takes only path/workspace, and `:634` only filePath. Own a concrete content-validation surface, such as the existing frontmatter/schema path called at `.claude/hooks/index.ts:69`, and its necessary registry schema wiring. The current owned list cannot deliver the blocking content criterion.

**R10:** `brief.md:4` and `:11` treat any non-env-name registry value as a secret. Legitimate label, GitHub owner, provider account ID and subdomain values are required at `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json:13–20`. Restrict env-name validation to credential-reference fields. Include a positive complete-registry case and a negative malformed credential-reference case. Token-shaped guessing is not a defined contract.

## selftest-spec-safety/fixture-isolation

**R11:** `brief.md:4` and `:10` expand two-site isolation into a file-wide prohibition, but `design.md:15` owns only the two sites/helpers. Other fixtures intentionally use repo-relative roots at `.claude/hooks/tests/validate-handoff-schema.test.ts:1872–1875`. Scope the criterion to the owned sites. Grepping literal repoRoot() also cannot prove indirect filesystem safety.

**R12:** The cited FIXTURE_ROOT/ARTIFACT_ROOT example is not a temp-root pattern: `validate-handoff-schema.test.ts:1872–1875` resolves `.spec/_test-input-manifest-vocabulary` and `website/_test-input-manifest-vocabulary` under the repository. `design.md:17` must use actual isolated-root support, not claim the cited example already provides it.

**R13:** `brief.md:11` checks preservation only for handoffs, leaving the second destructive target untested. Add an unrelated pre-existing website file to the same success/failure preservation scenario. The second deletion is `.claude/hooks/tests/validate-handoff-schema.test.ts:4994`.

**R14:** `brief.md:12` demands exactly the old pass count even though criterion 2 adds a test and siblings own baseline failures. Require the affected cases to pass, no cases removed, and any remaining baseline failures recorded. The binding scope isolates two sites (`issues/chart/selftest-spec-safety/forks/isolation.md:18`), not an exact global count.

## selftest-green-baseline/selftest-shell-runtime

**R15:** `brief.md:4`, `:7`, `:11` and `design.md:15` call :911 and :953 two tests. They are the declaration and spawn loop of one test (`.claude/hooks/tests/write-lane-reachability.test.ts:911–962`). Correct the inventory and acceptance count.

**R16:** `brief.md:4` prescribes fewer child launches before diagnosis and forbids a measured per-test timeout remedy. Neither restriction is taken in `issues/chart/selftest-green-baseline/forks/diagnosis-first.md:17`. Preserve per-command spawned-hook coverage at `write-lane-reachability.test.ts:953–960`; batching commands into one shell input changes what is being tested. Choose the remedy from the measured cause rather than adding an optimization requirement.

## selftest-green-baseline/selftest-batch-validity

No disagreement.

## selftest-green-baseline/selftest-skill-return

**R17:** The draft omits the earlier binding terminal-return contract: `issues/chart/hooks-reports-import/forks/skill-async-completion.md:19` says every Skill return is terminal. Carry it into design.md so a stale-test diagnosis cannot reintroduce async deferral.

**R18:** `brief.md:12` introduces “next post-hook pass” recovery, which is not the behavior under test. `.claude/hooks/tests/posttool-skill.test.ts:117–121` requires closure during the killed return's own hook call. Specify that same-return negative scenario and retain the async case at `:125–135`, rather than adding deferred cleanup semantics.

## apply-site-annotations-model/scripted-round-evidence

**R19:** `brief.md:4` and `design.md:15–17` add optional anchor shapes, a file count and runner behavior beyond the taken narrow use of existing evidence (`issues/chart/apply-site-annotations-model/forks/scope.md:17`). `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md:59–75` already carries paths/present/absent, and `integrations/lens/closure-proof.ts:37–41` defines that shape. Document scripted production and the two examples within this existing contract; do not invent new shapes.

**R20:** `brief.md:4` changes verification to present-in-every-touched-file. Existing semantics are present-in-at-least-one-evidence-path, absent-in-all-evidence-paths (`integrations/lens/closure-proof.ts:396–405`). touched_files is round-wide, so an image-owner file need not contain the unrelated founding-date literal. Keep per-entry evidence scope and the current verifier.

**R21:** `brief.md:4` puts the global content correction under applied_design. The agreed use distinguishes content corrections from asset src changes: existing applied_content carries applied_text (`apply-site-annotations.md:65–75`), while the image swap can use applied_design. The original seed reports both resolved successfully (`issues/seeds/9-apply-site-annotations-bounded-model.md`, Observation), contradicting `brief.md:7`'s claim that resolve could not verify the workaround.

**R22:** `brief.md:10` mandates a real resolve CLI success while `design.md:12` says no secrets and defines no local service fixture. `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md:51–65` requires confirmation and performs authenticated per-ID resolution. Specify an existing local runner test harness or test the actual proof verifier against files. Do not silently require live credentials and external annotation mutations for this documentation-sized change.

## spec-write-gate/derived-schema-placeholder

No disagreement.
