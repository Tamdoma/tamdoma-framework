# Position

The planning decisions D1-D10 are executable, and the mechanical core (attributed selection, extracted declared-output collector, pure provenance predicate, one branch in `validatePathInput`, one branch in the resolver's two overlay paths) is a small, well-bounded change. Six things stand between the approved plan and a working execution, and they are not evenly weighted. Two are blocking: the flagship acceptance case does not pass even with a correct provenance fix, and the resolver evaluates provenance against a half-built input map so the predicate would return false exactly where it must return true. Two are placement conflicts with the host codebase that the plan resolved in a direction the codebase does not support. Two are verification-command defects that would make the checklist look green while proving nothing.

Findings are severity-ordered. Every codebase assertion cites the live surface it was read from in this pass.

**F1 — Blocking: acceptance criterion 1 cannot pass, because `deliverable_dir` does not exist at dispatch and D2 correctly refuses to exempt it.** This discharges D8's gate with a negative answer.

The concrete value is `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`, stated by the blueprint's own `seo-analysis` section (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `### seo-analysis`). The preceding crawl phase writes to `seo/<site-slug>/crawls/<timestamp>/` — a different root under `artifact_root: seo/`, not under `planning_root: .spec/workspaces/seo/` (same file, `### seo-spider-crawl` and frontmatter). The only framework surface that creates anything on that path is `ensureDirExists(path.join(workspaceSpecRoot, 'deliverables'))` (`.claude/hooks/infrastructure/ensure-spec-exists.ts:234`), which creates the `deliverables` root and nothing below it. On disk today, `.spec/workspaces/seo/deliverables/seo/` contains only `satellite-network/`; no `technical-seo-audit/` subtree exists. So for any new site slug the directory is absent at dispatch.

`deliverable_dir` is a required `type: path` input with no `path_class` in **both** subroutines (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, `.../spider-findings-triage.md`), so `validatePathInput` enforces its existence (`.claude/hooks/validation/validate-handoff-schema.ts`, `validatePathInput`).

The trap is that it looks exemptible and must not be. Triage declares `outputs_written: - path: "[deliverable_dir]"` with no trailing slash, so `declaredOutputShape` returns `file` (`.claude/hooks/infrastructure/subroutine-registry.ts`, `declaredOutputShape`), and its normalized substituted path equals the consumer's `deliverable_dir` value exactly. Under a naive predicate that is a match. Under D2 it is not: triage is producer index 1, and `deliverable_dir` is consumed at index 0 and index 1, so no producer is *strictly earlier* than either consumer. D2's strictly-earlier condition is what keeps this correct, and the implementation must not weaken it to `<=`.

Consequences, both required:

1. Acceptance criterion 1 as written ("dispatches in blueprint mode ... evaluated against real prior-phase artifacts per D8") is unsatisfiable. D8 already anticipated this branch: "If the directory does not exist at dispatch, that is a separate defect recorded as a follow-up seed." That branch is now taken. The follow-up seed is: no surface creates a phase's `deliverable_dir` before the dispatch whose `type: path` input requires it.
2. W5's property assertion ("every shipped multi-subroutine phase admits a validator-valid handoff with only true external prerequisites materialized and no fabricated artifacts") fails on `seo-analysis` on the day it lands, unless the fixture boundary is stated precisely. It can be stated precisely, and this is the smallest correct line: **an output root is a true external prerequisite; a consumer read path is not.** `deliverable_dir` is a directory no subroutine reads — it is where the phase writes, and `outputs.deliverable_dir` names it as the phase's output envelope (`validate-handoff-schema.ts`, `validateOutputPaths`). Creating an empty directory there is directory materialization, not artifact fabrication. `findings.json` is read by triage, and creating it is exactly the silent-empty-success failure the seed is about; it stays forbidden. The audit must materialize output roots, must materialize no consumer read path, and must say so in the assertion's own text so the boundary cannot erode.

**F2 — Blocking: the resolver would evaluate provenance against a half-built input map and return false.** The candidate collector substitutes template segments from handoff inputs (`substituteTemplateSegments(declared.path, h.inputs)` in `validateSubroutineOutputParity`, `.claude/hooks/validation/validate-handoff-schema.ts`). Ingest's declared output is `"[deliverable_dir]/findings.json"`, so proving `findings_path` requires `deliverable_dir` to already be resolved.

In the resolver, `resolveRequiredEntries` walks entries in declared order and writes each resolved value into `context.draftHandoff.inputs` as it goes (`.claude/hooks/infrastructure/handoff-resolver.ts`, `resolveRequiredEntries` / `resolveOverlayEntry`). Under a merged manifest the order is ingest's `manifest_path`, `site_slug`, `deliverable_dir`, then triage's `findings_path`, `site_slug`, `deliverable_dir`. That ordering happens to work — but only by accident of which subroutine declares `deliverable_dir` first, and it breaks under first-occurrence dedup ordering changes, under variant entries, and under any phase whose consumer precedes the declaration of the templated segment. `applyRemainingOverlayInputs` runs *after* the whole required loop (`draft`, same file), so an overlay-supplied `deliverable_dir` is not in the draft at all while `findings_path` is being judged.

Fix: collect candidates once, before the resolution loop, against the same merged snapshot `draft` already builds for `activeRequiredEntries` — `{ ...draftHandoff, inputs: { ...draftHandoff.inputs, ...overlay.inputs } }` (`handoff-resolver.ts`, `draft`). Provenance then does not depend on resolution order. In the validator the equivalent snapshot is simply `h.inputs`, which is complete by the time `validateManifestInputs` runs. Any candidate still carrying an unresolved `[key]` after substitution fails closed and proves nothing — in the validator that condition additionally raises the existing `subroutine-output-placeholder-unresolved` error; in the resolver it must stay silent, because the resolver is a drafting surface and not the parity gate.

**F3 — `validatePathInput` sits in a closed value-validator table and cannot receive provenance without either a signature sweep or a contracts change that D1 forbids.** `MANIFEST_VALUE_VALIDATORS: Record<ManifestInputType, ManifestValueValidator>` fixes the signature at `(value: unknown, input: ManifestEntry) => string[]`, and `validateManifestInput` dispatches through it (`.claude/hooks/validation/validate-handoff-schema.ts`). Threading a context parameter changes all eight validators; attaching attribution to `ManifestEntry` violates the preservation constraint that `git --no-pager diff .claude/hooks/types/contracts.ts` is empty.

Smallest change that satisfies both: keep the table for the seven non-path types and give `path` one explicit branch in `validateManifestInput`, passing an optional third argument to `validatePathInput`. `manifestInputsToValidate` returns attributed entries (a local `interface AttributedEntry { entry: ManifestEntry; subroutineIndex: number }` inside the validator, not in `contracts.ts`), and `validateInputsAgainstManifest` carries the once-collected candidate list alongside. Nothing else moves.

One sub-case needs an explicit decision rather than a default: `validateArrayPathItem` recurses into `validatePathInput` for `items_type: 'path'` (same file). Array items should get **no** provenance — an array element is not a manifest entry with its own declared producer, and admitting one would widen the exemption past anything D2 describes. That is the conservative reading and it needs a negative test, because the current code path makes the permissive behavior the easy accident.

**F4 — D3's placement puts an `infrastructure/` CLI on top of `validation/`, which no non-enforcement module in this codebase does, and which the sibling issue's own D1 argues against.** D3 says the attributed selection "stays in `validate-handoff-schema.ts` ... and is exported for the resolver to import."

Live layering: `handoff-resolver.ts` imports only from `infrastructure/` and `types/` (`.claude/hooks/infrastructure/handoff-resolver.ts`, import block). The only `infrastructure/` files that import `validation/` are `infrastructure/enforcement/rules/*`, whose whole purpose is composing validators into the rule pipeline. Making `handoff-resolver.ts` the first exception pulls `phase-actor`, `operator-invariants`, and `shared-promotion` transitively into a drafting CLI for one predicate.

`infrastructure/subroutine-registry.ts` already owns every input the three primitives need: `loadSubroutineInputs`, `loadSubroutineOutputsWrittenResult`, `substituteTemplateSegments`, `declaredOutputShape`, `normalizeDeclaredOutputPath`, `outputPathSatisfiesDeclaredPath` (`.claude/hooks/infrastructure/subroutine-registry.ts`). Both surfaces already import it. The sibling issue `output-declaration-unrepresentable` reaches the identical conclusion for its shared predicate on identical reasoning — its D1 places the extracted artifact-root predicate in `infrastructure/path-security.ts` "because it already owns policy, already exports the normalizer the predicate uses, and the schema validator already imports from it" (`issues/open/output-declaration-unrepresentable/planning/plan.md`, D1).

Recommendation: all three primitives — attributed selection builder, declared-output candidate collector, provenance predicate — land in `subroutine-registry.ts`. `resolveEffectiveInputManifest` stays in the validator and consumes the shared builder, preserving its existing signature and default. This is a **placement amendment to D3, not a semantics change**: D1, D2, D4, D5 and every acceptance criterion read identically either way. It requires an explicit synthesis resolution or a planning amendment; I am not treating it as settled.

**F5 — `ResolverInput.manifest` is a single injected manifest, so changing `parseCliArgs` alone does not satisfy D4.** `parseCliArgs` builds `skillManifest` from `selectedSubroutines[0]` (`.claude/hooks/infrastructure/handoff-resolver.ts`, `parseCliArgs`), but `draft()` is exported and called directly by `test-handoff-resolver.ts` and by rule code with a caller-supplied `manifest`. Fixing only the CLI leaves every programmatic caller — including the acceptance test — on the single-manifest path.

Recommendation: derive attribution inside `draft` from `input.skillName` + `input.subroutines` whenever `subroutines` is non-empty, falling back to `input.manifest` for direct mode and for callers with no selection. Attribution then holds regardless of caller, and `ResolverInput` stays backward compatible. This must be checked against `test-fixture-consumer-state-isolation.ts`, which injects validation fixtures and could depend on manifest injection surviving for a subroutine-bearing handoff.

**F6 — Every `Verify:` command in W1-W4 names an invocation this repo does not use.** The checklist says `bun test .claude/hooks/tests/<file>`. The repo runs these suites as `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/<file>` (`package.json`, `hooks:selftest`). The preload installs the spec sandbox; `test-hooks-selftest-hermeticity.ts` and `test-hooks-selftest-sandbox-wiring.ts` exist to enforce that wiring. Running these files under `bun test` skips the preload and, because the suites use the repo's own `harness/test-harness` rather than `bun:test` registration, is not a meaningful run. Every W1-W4 verify command needs rewriting before execution, or the checklist will report green against commands that proved nothing.

**F7 — Two checklist-adjacent registration steps are missing, and both are silent failures.** `.claude/hooks/checksums.json` pins test files as well as source (`tests/test-handoff-resolver.ts` at L135), so W7's "every edited hook file" must include edited and newly added test files; the refresh is `bun .claude/hooks/scripts/generate-checksums.ts` (`.claude/hooks/scripts/generate-checksums.ts`), which has no `package.json` alias. Separately, a new test file that is not appended to the `hooks:selftest` chain in `package.json` never runs — `hooks:verify` reaches tests only through that explicit list (`package.json`, `hooks:verify:core`). A standing audit that is never invoked is worse than no audit.

**F8 — The harness D7's audit needs already exists, but in the other test file.** D7 houses the property assertion in "a focused handoff-schema subroutine-contract test." `test-handoff-schema-subroutine-contracts.ts` is in the selftest chain, but `test-handoff-resolver.ts` is the file that already copies `.claude/skills`, `workspaces`, `extensions`, `schemas`, and `workflow` into a temp project root and imports **both** `draft` and `validateHandoffSchema` (`.claude/hooks/tests/test-handoff-resolver.ts`, header). Acceptance criterion 1 explicitly demands the resolver-then-validator sequence "rather than a direct validator call," which only that harness provides today. Either the property assertion goes there, or the temp-root harness is lifted into `tests/harness/` and shared. Duplicating `createTempProjectRoot` setup into a second file would be the one avoidable new parallel path in this issue.

**F9 — Duplicate keys across subroutines must be judged per entry, and dedup must keep the earliest index.** `resolveEffectiveInputManifest` flattens without dedup (`.claude/hooks/validation/validate-handoff-schema.ts`), so a key required by two subroutines already produces two entries and is validated twice today. Provenance must be evaluated against each entry's own `subroutineIndex`, never against a per-key set: a key produced at index 0 is proven for a consumer at index 1 and unproven for a consumer at index 0, and a key-level exemption would silently admit the second case. On the resolver side, D4's "retaining attribution before its existing first-occurrence deduplication" yields the earliest declaring index, which is the strictest choice and therefore the right one. `deliverable_dir` in this very phase is the live instance of the pattern, per F1.

**F10 — Shared-surface non-conflict with the two sibling issues** (discharging the second W7 item; both siblings are at `I-draft`, so these are statements about their approved planning decisions, not about code that exists).

- `.claude/hooks/validation/validate-handoff-schema.ts` — `output-declaration-unrepresentable` D1 extracts the body of `validateWorkspaceArtifactRoot` into a `path-security.ts` predicate. This issue adds a branch to `validatePathInput`, which *calls* `validateWorkspaceArtifactRoot` on the line above where the provenance branch goes. Same function, adjacent lines, textual conflict is likely; semantic conflict is not — the artifact-root branch returns before the existence check either way, and D2 places provenance strictly after it. Requires a fixed landing order and one re-verification of `validatePathInput` after the second lands.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — the sibling touches `outputOverlayError` (output envelope); this issue touches `resolveOverlayEntry`, `validateRemainingOverlayEntry`, `activeRequiredEntries`, and `draft`'s manifest derivation (input side). Disjoint functions.
- `.claude/hooks/checksums.json` — all three issues touch it. Regenerate after the last one lands; never hand-merge.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — the sibling lists it as a target. D9 forbids this issue from editing any `phases:` block, and this issue reads the file only. No conflict.
- `.claude/workflow/orchestrator/handoff-schema.md` — all three edit it. `unit-execution-mandate-overreach` D9 touches the `subroutines` and `options.parallel_override` rows; `output-declaration-unrepresentable` touches the deliverable/batch/log-only rules (L188, L220, L229); this issue's D6 touches the `## Warnings` forward-reference row (L164) and the blocking-errors table (L171-174). Different rows, same file, sequential edits.
- `.claude/workflow/skill-shape-contract.md` — the sibling rewrites `#parallel-execution-mandate-carve-out`; D6 adds the trailing-slash declared-output convention to the subroutine frontmatter contract. Different sections.
- `.claude/hooks/validation/validate-parallel-execution.ts` and `enforcement/rules/parallel-execution.ts` — `unit-execution-mandate-overreach` only. Untouched here.

# Recommended Direction

Execute D1-D10 with three amendments and one gate discharge, in this order.

**Amendment 1 (placement, F4).** Put the attributed selection builder, the declared-output candidate collector, and the provenance predicate in `.claude/hooks/infrastructure/subroutine-registry.ts`. Keep `resolveEffectiveInputManifest` in `validate-handoff-schema.ts` consuming the shared builder. Both gates import one module they already import; no new dependency edge appears. If synthesis declines the amendment, D3's literal placement still works — accept the new `infrastructure -> validation` edge knowingly and record it, rather than discovering it at typecheck.

**Amendment 2 (acceptance criterion 1, F1).** Restate criterion 1 as: `seo-analysis` admits a validator-valid handoff through the resolver-then-validator sequence with real prior-phase crawl artifacts present, the phase's output root materialized as a true external prerequisite, and `findings.json` absent and un-fabricated. Record the D8 negative result and open the follow-up seed for "no surface creates a phase's `deliverable_dir` before the dispatch that requires it."

**Amendment 3 (verification commands, F6/F7).** Rewrite every `Verify:` command to the preload form, add the new/edited test files to `hooks:selftest`, and make `bun .claude/hooks/scripts/generate-checksums.ts` the named checksum step.

**Execution order.** (1) Shared primitives with no call-site change and typecheck green. (2) Validator branch plus the full W4 negative matrix — negatives before the positive, so the exemption is proven narrow before it is proven useful. (3) Resolver merge plus predicate in the same commit as (2) per D4, with the snapshot fix from F2. (4) The end-to-end resolver-then-validator case. (5) Standing audit with the output-root/read-path boundary in its assertion text. (6) Documentation. (7) Checksums, reference-index rows, `hooks:verify`.

**What stays exactly as approved.** The predicate is strictly-earlier AND file-shaped AND exact normalized equality (D2). Rules 1 and 3 untouched (D5). No frontmatter vocabulary change, `contracts.ts` diff empty (D1). No output-key matching anywhere (D10). No blueprint `phases:` edit (D9). No placeholder at any consumer read path.

# Risks

**The `deliverable_dir` finding widens the issue if mishandled.** F1 is a second defect on the same phase, not this issue's defect. The temptation is to fix it here by reclassifying `deliverable_dir` as `path_class: workspace-artifact-root` — which the plan already forecloses as a non-goal, correctly, because it weakens a different input contract for every skill that uses it. The discipline is: discharge the gate, record the negative, seed the follow-up, adjust the fixture boundary, and stop.

**The trailing-slash trap is now load-bearing in the opposite direction.** D2 makes directory-shaped declarations prove nothing. Triage's `"[deliverable_dir]"` is file-shaped only because it lacks one character, and D6 writes the convention down. But the audit's "enumerate directory-shaped producers, assert empty" row is what actually holds the line, and it holds it only if it runs — see F7.

**One-character exemption widening.** A future `<=` where D2 says strictly-earlier, or a per-key set where F9 requires per-entry, silently admits self-production and out-of-order production. The W4 negatives for same-index and later-index producers are the only thing that catches either; they must exist before the positive case is written, not after.

**Resolver hermeticity is asserted, not verified.** `loadSubroutineOutputsWrittenResult` resolves through `resolveInClaude` (`.claude/hooks/infrastructure/subroutine-registry.ts`) and is not injectable, unlike the resolver's `fileExists`. `test-handoff-resolver.ts` copies `.claude/skills` into a temp root, which suggests resolution follows the project root, but I did not open `harness/temp-project-root.ts` or `paths.ts`'s `resolveInClaude` implementation this pass. Confirm before relying on it; if resolution is process-root-bound, the audit reads the live tree instead of the fixture and the negative cases silently pass for the wrong reason.

**Three issues, one file, three checksums.** `validate-handoff-schema.ts`, `handoff-resolver.ts`, `handoff-schema.md`, and `checksums.json` are contested by all three open siblings. Whichever lands second rebases into a changed `validatePathInput`. Landing order must be decided by the operator, not discovered at merge.

**`bun run hooks:verify` is a long serial chain.** It runs the full selftest list plus parity, library, and mojibake scans (`package.json`, `hooks:verify:core`). Treat it as the closing gate, not the inner loop; the inner loop is `hooks:typecheck` plus the two or three affected suites under the preload.

# Simpler Alternative

Split the standing audit (W5) out of this issue.

W1-W4, W6, and W7 are one coherent change: the predicate, both gates, the regression matrix, the contract text, the closeout. W5 is a different kind of work — a blueprint-wide property assertion whose correctness depends entirely on getting the "true external prerequisite" boundary right, and F1 shows that boundary is contested on the very first phase it evaluates. If the boundary is drawn slightly wrong the assertion either fails on landing or, worse, passes by materializing something it should not.

The narrower path: land the fix with the full negative matrix and the directory-shaped-producer enumeration as a **reporting** row rather than a blocking assertion, and take the blocking blueprint-wide property as a follow-up once the `deliverable_dir` follow-up seed is resolved and the boundary has a second live instance to test against.

I do not recommend this as the default. D7 is an approved decision, the population figure is already established, and shipping a provenance exemption with no standing proof that shipped phases actually encode legally is how this class of defect returned in the first place. But if execution reveals that the property assertion cannot be written without either fabricating an artifact or failing on `seo-analysis`, this is the correct fallback — and it is a smaller retreat than weakening D2 or the fixture boundary to make a red test green.

# Checklist

Corrected verify commands throughout. `PRELOAD` abbreviates `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts` and must be written out in the synthesized plan.

### A1 — Discharge D8 and fix the acceptance shape (do first; it changes W4 and W5)

- [ ] Record the D8 result: `deliverable_dir` for `seo-analysis` is `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`, created by no prior phase and by no framework surface; `ensure-spec-exists.ts:234` creates only the `deliverables` root. `Basis: D8` `Verify: the implementation brief names the concrete path, names ensure-spec-exists.ts as the nearest creating surface, and states the directory is absent at dispatch.`
- [ ] Confirm D2 does not exempt it: triage's `"[deliverable_dir]"` is producer index 1 and `deliverable_dir` is consumed at indices 0 and 1, so no strictly-earlier producer exists. `Basis: D2, D8` `Verify: a W4 negative case asserts deliverable_dir still raises the unchanged existence error for the real seo-analysis selection.`
- [ ] Open the follow-up seed: no surface creates a phase's `deliverable_dir` before the dispatch whose `type: path` input requires it. `Basis: D8` `Verify: issues/open/<slug>.md exists and is referenced from this issue's addendum log.`
- [ ] Restate acceptance criterion 1 to the output-root/read-path boundary in F1. `Basis: D7, D8` `Verify: the criterion names the output root as materialized and findings.json as absent and un-fabricated.`

### A2 — Shared provenance primitives

- [ ] Extract the declared-output candidate collector from `validateSubroutineOutputParity` into a named helper returning producer subroutine id, producer index, substituted path, normalized path, and shape, taking the substitution input map as a parameter rather than reading `h.inputs` directly. `Basis: D3, F2` `Verify: bun run hooks:typecheck`
- [ ] Preserve the collector's malformed-frontmatter, invalid-path, and unresolved-placeholder diagnostics byte-identically for the parity consumer; the provenance consumer receives the same failure as "proves nothing" with no new diagnostic. `Basis: D3, D5` `Verify: PRELOAD .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts — existing diagnostic assertions unchanged.`
- [ ] Add the attributed selection builder tagging each active entry with its declaring subroutine index. Place per Amendment 1 in `subroutine-registry.ts`; if the amendment is declined, place in `validate-handoff-schema.ts` and record the new `infrastructure -> validation` import edge explicitly. `Basis: D3, F4` `Verify: bun run hooks:typecheck, and the chosen placement is stated in the plan with its import-direction consequence.`
- [ ] Implement the predicate as a pure function: strictly-earlier producer index AND `declaredOutputShape === 'file'` AND exact normalized equality. No filesystem access inside the predicate. `Basis: D2` `Verify: PRELOAD .claude/hooks/tests/test-handoff-schema-verified-inputs.ts with unit cases failing each of the three conditions independently; the predicate is exported so those cases can call it directly.`
- [ ] Export whatever the new unit cases call; the existing suite consumes only `validateVerifiedInputs` and `validateManifestStructure` through the module export block. `Basis: D3` `Verify: the export block lists the predicate and the attributed builder.`

### A3 — Validator gate

- [ ] Give `path` an explicit branch in `validateManifestInput` and pass provenance as an optional third argument to `validatePathInput`; leave `MANIFEST_VALUE_VALIDATORS` and the other seven validators unmodified. `Basis: D2, D5, F3` `Verify: git --no-pager diff shows no signature change to validateStringInput, validateBooleanInput, validateNumberInput, validateIntegerInput, validateArrayInput, validateEnumInput, validateObjectInput.`
- [ ] Reach the provenance branch only after `validatePathSecurity` and the `workspace-artifact-root` branch, and only when `fs.existsSync` is false. `Basis: D2, D5` `Verify: PRELOAD .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`
- [ ] Evaluate provenance per attributed entry against that entry's own subroutine index; never build a per-key exemption set. `Basis: D2, F9` `Verify: a case where one key is required at index 0 and index 1 and produced at index 0 blocks the index-0 entry and admits the index-1 entry.`
- [ ] Give `validateArrayPathItem` no provenance; array elements keep the unconditional existence check. `Basis: D2, F3` `Verify: a negative case with items_type: 'path' and a matching earlier declared producer still raises the existence error.`
- [ ] Define attribution as a local interface inside the validator; `contracts.ts` is untouched. `Basis: D1` `Verify: git --no-pager diff .claude/hooks/types/contracts.ts is empty.`
- [ ] Preserve `Input path "<key>" references non-existent file: <value>` byte-for-byte and at error severity for every unproven input. `Basis: D5` `Verify: the existing cross-phase missing-path assertion passes with its literal message unchanged.`
- [ ] Confirm `requiresVerification`, `enforceEntry`, and the blueprint subroutine-count check are unmodified. `Basis: D5` `Verify: git --no-pager diff .claude/hooks/validation/validate-handoff-schema.ts shows no change within those symbols.`

### A4 — Resolver gate (same commit as A3)

- [ ] Derive attribution inside `draft` from `input.skillName` + `input.subroutines` when the selection is non-empty; keep `input.manifest` as the direct-mode and no-selection path. `Basis: D4, F5` `Verify: PRELOAD .claude/hooks/tests/test-handoff-resolver.ts, and a programmatic draft() call with subroutines and a single-subroutine manifest still sees the second subroutine's required entries.`
- [ ] Re-check `test-fixture-consumer-state-isolation.ts` for dependence on manifest injection surviving for a subroutine-bearing handoff. `Basis: D4, F5` `Verify: PRELOAD .claude/hooks/tests/test-fixture-consumer-state-isolation.ts`
- [ ] Collect candidates once, before `resolveRequiredEntries`, against the merged overlay+draft input snapshot `draft` already builds for `activeRequiredEntries`. `Basis: D4, F2` `Verify: a resolver case supplying deliverable_dir only via overlay still resolves findings_path.`
- [ ] Retain attribution before first-occurrence deduplication, keeping the earliest declaring index. `Basis: D4, F9` `Verify: a case with one key required by two subroutines resolves against the earlier index.`
- [ ] Apply the predicate in `resolveOverlayEntry` and `validateRemainingOverlayEntry`, reporting provenance-verified rather than filesystem-verified. `Basis: D2, D4` `Verify: the seo-analysis resolver case returns RESOLVED for findings_path with findings.json absent.`
- [ ] Keep an unproven missing path as `AMBIGUOUS`/`MISSING`. `Basis: D4, D5` `Verify: a case with no declared producer still returns AMBIGUOUS.`
- [ ] Land A3 and A4 together; never merge manifests without the predicate. `Basis: D4` `Verify: the merge-without-predicate regression case exists and passes only with both parts applied.`

### A5 — Regression matrix

Negatives land before the positive.

- [ ] No declared producer anywhere. `Basis: D2` `Verify: PRELOAD .claude/hooks/tests/test-handoff-schema-verified-inputs.ts; unchanged existence error.`
- [ ] Producer at the same index as the consumer. `Basis: D2` `Verify: same command.`
- [ ] Producer at a later index. `Basis: D2` `Verify: same command.`
- [ ] Producer declares a different concrete path. `Basis: D2` `Verify: same command.`
- [ ] Only candidate is a directory-shaped declared output covering the input as a descendant. `Basis: D2` `Verify: same command.`
- [ ] Key required at two indices, produced at the earlier one. `Basis: D2, F9` `Verify: same command; index-0 entry blocks, index-1 entry admits.`
- [ ] `items_type: 'path'` array element with a matching earlier producer. `Basis: D2, F3` `Verify: same command.`
- [ ] Unresolved `[placeholder]` in the producer's declared output. `Basis: D5` `Verify: same command; existing unresolved-placeholder diagnostic.`
- [ ] Path traversal in the input value. `Basis: D5` `Verify: same command; security error precedes provenance.`
- [ ] Key omitted from `verified_inputs`. `Basis: D5` `Verify: same command.`
- [ ] Partial blueprint subroutine array. `Basis: D5` `Verify: same command; unchanged length-mismatch error.`
- [ ] Optional path input with no producer, supplied. `Basis: D2, D5` `Verify: same command.`
- [ ] `deliverable_dir` for the real `seo-analysis` selection. `Basis: D2, D8` `Verify: same command; unchanged existence error, per A1.`
- [ ] Positive: `seo-analysis`, both subroutines, crawl artifacts and output root present, `findings.json` absent — resolver then validator both admit. `Basis: D2, D4, D8` `Verify: PRELOAD .claude/hooks/tests/test-handoff-resolver.ts`
- [ ] Every existing cross-phase and ordinary `type: path` existence assertion unmodified. `Basis: D5` `Verify: bun run hooks:verify`

### A6 — Standing audit

- [ ] Decide the audit's home against the harness reality in F8: `test-handoff-resolver.ts` already provides the temp project root and both entry points criterion 1 requires. Either house it there or lift the harness into `tests/harness/`; do not duplicate `createTempProjectRoot` setup. `Basis: D7, F8` `Verify: the plan names the file and states that no second temp-root harness was created.`
- [ ] Property assertion: every shipped multi-subroutine phase admits a validator-valid handoff with output roots materialized, no consumer read path materialized, and no fabricated artifact — with that boundary stated in the assertion's own text. `Basis: D7, D8, F1` `Verify: the assertion fails when the provenance branch is reverted, and its message names the output-root/read-path distinction.`
- [ ] Inventory expectation as a separate named row: 13 blueprint files, 216 phases, 39 multi-subroutine phases across `advertising-landing-page`, `client-pitch-presentation`, `technical-seo-audit`, `ecommerce-website`, `local-business-website`, `national-brand-website`. `Basis: D7` `Verify: the row fails independently of the property when a blueprint is added.`
- [ ] Parse both block-list and inline-array `subroutines:` forms. `Basis: D7` `Verify: the inventory row reports 4 for client-pitch-presentation.`
- [ ] Enumerate intra-phase proofs relying on a directory-shaped producer; assert empty, report explicitly when not. `Basis: D2, D7` `Verify: the output names the list even when empty.`
- [ ] Register the audit in `hooks:selftest` if it lands in a new file. `Basis: D7, F7` `Verify: bun run hooks:verify executes it — confirmed by making it fail deliberately once.`
- [ ] No semantic change to `validate-producer-consumer-bindings.ts`. `Basis: D7` `Verify: git --no-pager diff shows no semantic change to that validator.`

### A7 — Contract documentation

- [ ] Replace the `handoff-schema.md` `## Warnings` forward-reference row with the two real cases in the blocking-errors table. `Basis: D6` `Verify: no row claims a missing input path is a non-blocking forward reference, and the strictly-earlier file-shaped producer exemption is named.`
- [ ] Update `invoke-contract.md` Step 3 and `handoff-drafting.md`: both stages consume the same attributed selection and predicate; the resolver is a drafting surface, not a hook denial. `Basis: D4, D6` `Verify: both files name the shared predicate and neither implies filesystem proof is Step 3's exclusive concern for intra-phase inputs.`
- [ ] State the trailing-slash-means-directory convention in `skill-shape-contract.md`, including that a directory-shaped declaration proves no intra-phase input. `Basis: D6` `Verify: the contract names the convention and the authority difference.`
- [ ] Confirm the edited `handoff-schema.md` rows are disjoint from the rows the two sibling issues edit, per F10. `Basis: D6` `Verify: the plan lists this issue's rows and each sibling's rows side by side.`

### A8 — Closeout

- [ ] Carry the F10 shared-surface non-conflict statements into the implementation brief, including the `validatePathInput` adjacency with `output-declaration-unrepresentable` D1 and the required landing order. `Basis: D6, D9` `Verify: the brief names each shared file and states the non-conflict or the ordering requirement.`
- [ ] Refresh checksums for every edited and added hook file including tests. `Basis: D3, D4, F7` `Verify: bun .claude/hooks/scripts/generate-checksums.ts then bun run hooks:verify`
- [ ] Add `.claude/docs/reference-index.md` rows for every added or materially re-described file. `Basis: D6` `Verify: each new or changed surface has a row.`
- [ ] Bound audit-driven repair to declaration corrections; log structural cases as follow-ups. `Basis: D9` `Verify: no blueprint phases: block is modified in the diff.`

### Preservation constraints

- [ ] `validate-orchestrator-work.ts` and `declared-output-window.ts` unmodified. `Basis: D5` `Verify: git --no-pager diff shows no change to either file.`
- [ ] `verified_inputs` remains mandatory for every entry `requiresVerification` selects. `Basis: D5` `Verify: PRELOAD .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`
- [ ] No consumer read path is created by framework code, fixture setup, or documented convention. `Basis: D5, D8` `Verify: no test fixture writes findings.json before dispatch; the only materialized directory is the phase output root.`
- [ ] `ManifestEntry`, `InputManifest`, and subroutine frontmatter vocabulary unchanged. `Basis: D1` `Verify: git --no-pager diff .claude/hooks/types/contracts.ts is empty.`
- [ ] No output-key identity matching anywhere, including as a fallback. `Basis: D10` `Verify: no code path compares producer outputs[].key to a consumer input key.`

## Rebuttal Addendum

### Rebuttal Round 1

Slot B's position and mine converge on the mechanical core and on the D8 negative, which were derived independently and match. Seven of my findings are improved or corrected by B's; three disagreements survive with evidence; four items in B's position are gaps rather than errors. One of my own findings (F8) was partly wrong and is corrected below.

#### Conceded to slot B

**C1 — F8 was wrong about harness duplication; B's three-suite split is right.** I claimed housing the audit outside `test-handoff-resolver.ts` risked duplicating `createTempProjectRoot` setup. It does not: the harness is already lifted into `.claude/hooks/tests/harness/temp-project-root.ts` and `test-handoff-schema-subroutine-contracts.ts` already imports and uses it (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts:16,22`). B's mapping — predicate matrix in `test-handoff-schema-verified-inputs.ts`, resolver behavior in `test-handoff-resolver.ts`, candidate diagnostics plus the standing audit in `test-handoff-schema-subroutine-contracts.ts` — matches the existing homes and adds no file. Adopt it over my A6 "decide the home" framing.

One requirement survives the concession: acceptance criterion 1 demands the resolver-then-validator sequence, and today only `test-handoff-resolver.ts` imports `draft` (`.claude/hooks/tests/test-handoff-resolver.ts:26`). Whichever suite carries the end-to-end case must import both entry points; the property audit in the subroutine-contracts suite must do the same or the criterion is proven by a direct validator call, which the criterion explicitly forbids.

**C2 — F7's registration hazard is mostly dissolved by B's approach.** All three of B's target suites are already in the `hooks:selftest` chain (`package.json`, `hooks:selftest`). Under B's "extend existing suites" rule, nothing new needs registering and the silent-never-runs failure I raised cannot occur. F7 stays live only as a conditional: if any new test file is added, it must be appended to that chain. The checksum half of F7 is unaffected — `checksums.json` pins test files, and `bun .claude/hooks/scripts/generate-checksums.ts` remains a named step with no `package.json` alias.

**C3 — B's verification list is more complete than mine on one axis.** `contracts:verify` exists (`package.json` → `bun .claude/workflow/scripts/contracts-verify.ts`) and my checklist omitted it. F6's substance is unchanged — the approved plan's `bun test .claude/hooks/tests/<file>` form skips the sandbox preload every suite in this repo runs under — but B's closing command list should be merged into A8 rather than mine replacing it.

**C4 — Adopt B's diagnostics-as-data wording for the collector.** My A2 said "preserve diagnostics byte-identically"; B states the mechanism — return candidate diagnostics as data so the validator appends each malformed-frontmatter, invalid-entry, and unresolved-placeholder error exactly once, with parity and path-input checks consuming one collected result. That is the same requirement expressed in a form an executor can implement without guessing, and it names the duplicate-diagnostic failure mode my version left implicit.

**C5 — Adopt B's explicit prohibition on `outputPathSatisfiesDeclaredPath`.** B names the trap directly: that helper grants directory containment by design, output-authority parity still needs it, and D2 rejects it for provenance. My checklist described the predicate's conditions but never forbade reusing the tempting helper that violates them. B's phrasing is the safer contract.

**C6 — D8 converged, independently.** B reached the same concrete path (`.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`), the same negative answer, and the same follow-up-seed conclusion from a different evidence route (crawl-phase output contract rather than `ensure-spec-exists.ts`). Two independent derivations agreeing raises confidence that D8's gate is discharged negatively and closes it as a question. B's proposed seed name `output-directory-preexistence` is better than my descriptive sentence; adopt it.

**C7 — F5 partially conceded: B's injected-manifest seam wins, with one guard.** I recommended deriving attribution inside `draft` from `input.skillName` + `input.subroutines` whenever the selection is non-empty. B recommends resolving the attributed selection only when no manifest is injected, preserving the test seam. B's rule is the better host fit: every existing programmatic call in `test-handoff-resolver.ts` injects a `manifest` and passes no `subroutines` (`.claude/hooks/tests/test-handoff-resolver.ts:163-635`), so both rules behave identically on all current callers and B's preserves a seam the suite depends on.

The guard F5 was actually protecting still matters. Under B's precedence a caller supplying **both** an injected manifest and a non-empty `subroutines` selection silently keeps single-manifest behavior — which is precisely how the new acceptance test would appear to pass while exercising the old path. Supplying both must be a hard error in `draft`, not a silent precedence. With that guard, adopt B's rule and drop mine.

#### Sustained disagreements

**R1 — Placement (my F4 vs B §1 and B's "Layering cost" risk). Sustained, and B's counter-argument does not address the proposal.** B writes "do not add a second helper module merely to hide the direction." Nothing in F4 adds a module. `.claude/hooks/infrastructure/subroutine-registry.ts` already exists, already owns every primitive the three helpers need, and is already imported by both gates — `handoff-resolver.ts:8` (`loadSubroutineInputs`) and `validate-handoff-schema.ts:40-41` (the loaders plus `DeclaredOutputShape`). The choice is between reusing an import edge both surfaces already have and creating one neither has.

My evidence is now precise. No file under `.claude/hooks/infrastructure/` imports from `validation/` except six under `infrastructure/enforcement/rules/`: `handoff-schema.ts:16`, `integration-write-non-canonical.ts:9`, `mode-drift.ts:3`, `parallel-execution.ts:21`, `phase-sequence.ts:18`, `spawn-gate.ts:23`. Every one exists to compose a validator into the rule pipeline. `handoff-resolver.ts` is a drafting CLI, not a rule, and would be the first non-rule exception in the tree.

B's stated test is also the wrong one: "the typecheck must confirm no import cycle." There is no cycle either way — `validate-handoff-schema.ts` imports infrastructure, and nothing in infrastructure imports the resolver. Typecheck therefore passes under both placements and proves nothing about the cost, which is that a drafting CLI transitively acquires `shared-promotion`, `operator-invariants`, and the entire schema validator (`validate-handoff-schema.ts:15-50`) to obtain one pure predicate.

B's own §4 argues my side: it reaches into `infrastructure/phase-actor.ts` for `parseBlueprintPhases` (`.claude/hooks/infrastructure/phase-actor.ts:322`) to build the audit. B is already sourcing shared parsing from infrastructure; the predicate is a smaller, purer case of the same move. The sibling issue reaches the identical conclusion on identical reasoning (`issues/open/output-declaration-unrepresentable/planning/plan.md`, D1).

Semantics are unchanged either way — D1, D2, D4, D5 and every acceptance criterion read identically. This needs an explicit synthesis resolution recorded as a D3 placement amendment or an explicit acceptance of the new `infrastructure -> validation` edge. It must not be left to the executor.

**R2 — B's new `ResolverSource` member collides with an approved preservation constraint, and the constraint is what should give way.** B §3 adds a narrow source value such as `intra_phase_producer`. `ResolverSource` is a union in `.claude/hooks/types/contracts.ts:159-163`, and the approved plan's preservation constraint requires `git --no-pager diff .claude/hooks/types/contracts.ts` to be **empty** (`planning/plan.md`, `### Preservation constraints`, `Basis: D1`). My own A3 restated that constraint. As written, B's recommendation and the approved plan cannot both be executed.

I do not think B is wrong on substance. Reporting a provenance proof as `skill_manifest` or `user_overlay` makes the resolver report lie about why a missing path resolved, and D4 explicitly requires the resolver to report it "as provenance-verified rather than filesystem-verified" — which the current union cannot express. D1's own text scopes to manifest and frontmatter vocabulary: "no change to `skill-shape-contract.md` manifest vocabulary, no change to `ManifestEntry` or `InputManifest`." A resolver report enum is neither.

The defect is the checklist item's over-broad restatement of D1 as a whole-file diff assertion. Recommended resolution: keep B's source value, and amend the preservation constraint to name `ManifestEntry`, `InputManifest`, `ManifestInputType`, and `ManifestPathClass` instead of the file diff. This must be an explicit synthesis decision. Taken silently, the implementation plan would contradict an active preservation constraint and the fidelity audit would be obliged to record drift.

**R3 — Fixture boundary. Sustained, and B's position contradicts itself on which rule governs.** B §4 states the audit rule: "Materialize only path prerequisites not proven intra-phase; never materialize an intra-phase target such as `findings.json`." B §5 states the SEO rule: "do not ... create the directory in the SEO end-to-end fixture." `deliverable_dir` is a path prerequisite that is not proven intra-phase — under D2 no strictly-earlier producer declares it, as F1 establishes. §4 therefore permits precisely what §5 forbids, on the same directory, in the same phase.

The two readings do not cost the same. Under §5, no SEO positive case can exist in any suite until the follow-up contract lands, so W4's positive row and acceptance criterion 1 both become unwritable rather than merely unpassable — and W5's property assertion fails on landing for every shipped phase whose output root does not pre-exist, which after F1 is the normal case, not the exception. Under §4 and my F1, the audit runs today and the assertion carries its own boundary in its message text.

My F1 boundary stands: an output root is a true external prerequisite, a consumer read path is never one. `deliverable_dir` is where the phase writes and is named by `outputs.deliverable_dir` in the handoff envelope; no subroutine reads it. `findings.json` is read by triage, and creating it is the silent-empty-success failure the seed is about.

Narrow §5 to what it is actually protecting and the conflict disappears: do not create `findings.json`, and do not report acceptance criterion 1 as a passing real-run dispatch — record it as passing the resolver-then-validator sequence with the output root materialized and the D8 defect outstanding. That preserves B's honesty requirement without making the audit unimplementable. Of the three sustained items, this is the only one that changes observable test behavior.

#### Gaps in slot B's position

These are unaddressed rather than contradicted; each would surface as a defect during execution.

**G1 — The resolver's substitution snapshot (my F2) is not addressed.** B §3 says where the predicate runs (`resolveOverlayEntry`, `validateRemainingOverlayEntry`) but never says when candidates are collected. Ingest's declared output is `"[deliverable_dir]/findings.json"`, so proving `findings_path` requires `deliverable_dir` to be resolved in the substitution map already. `applyRemainingOverlayInputs` runs after the whole required-entry loop (`.claude/hooks/infrastructure/handoff-resolver.ts`, `draft`), so an overlay-supplied `deliverable_dir` is absent while `findings_path` is judged, and the predicate returns false in exactly the case it must return true. Candidates must be collected once, before the resolution loop, against the merged overlay+draft snapshot `draft` already builds. B's §1 requirement that the collector take the substitution map as data makes this fixable; B's §3 does not require it.

**G2 — The closed value-validator table (my F3) is not addressed.** B §2 says to "pass attributed active entries plus candidates only to value validation," but `MANIFEST_VALUE_VALIDATORS: Record<ManifestInputType, ManifestValueValidator>` fixes the signature at `(value, input) => string[]` (`.claude/hooks/validation/validate-handoff-schema.ts`). There is no landing place for a third argument without either sweeping all eight validators or attaching attribution to `ManifestEntry`. F3's explicit `path` branch in `validateManifestInput` remains the smallest change, and it is unaffected by R2: opening `contracts.ts` for a resolver enum does not license changing `ManifestEntry`.

**G3 — B's five-step path sequence omits the array recursion.** `validateArrayPathItem` recurses into `validatePathInput` for `items_type: 'path'`. B's ordering list covers the scalar path only. Array elements must receive no provenance — an element is not a manifest entry with its own declared producer — and the permissive behavior is the accidental one, so it needs the negative case my A5 carries.

**G4 — B's audit depends on `parseBlueprintPhases` handling the inline-array form, unverified.** Using `phase-actor.parseBlueprintPhases` (`.claude/hooks/infrastructure/phase-actor.ts:322`) is good reuse and likely supersedes my "parse both frontmatter forms" checklist item. But the inventory expectation's correctness rests on it: `client-pitch-presentation` is the only blueprint using `subroutines: [a, b]`, and it contributes the four phases whose omission produced the seed's wrong "35 across five" figure. If that parser handles only the block-list form, the audit silently reproduces the original defect while reporting green. I did not open the function body this pass; this is a required pre-execution check, not a finding against B.

#### Correction to my own position

F8's severity is reduced to the single import requirement in C1. My A6 item "register the audit in `hooks:selftest` if it lands in a new file" becomes conditional and, under B's suite mapping, inapplicable. My F4 paragraph asserted that `infrastructure/enforcement/rules/*` are the only infrastructure files importing `validation/`; that is confirmed exactly, and the six files are now named.

### Rebuttal Round 2

Responding to `## Frozen Fork Brief - implementation-round2-01`. I recommend slot B's disposition on both forks. On I1 the branch I argued in round 1 was wrong for a reason I had not seen, and I withdraw it; what my position was protecting survives through a change to what the assertion measures, not to what the fixture creates. On I2 my hard error is more invasive than I claimed against live callers, and the guarantee it was buying is available from an assertion instead.

#### Fork I1 — Recommended disposition: do not materialize the directory

Slot B's branch. The fixture must not create `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`.

**The argument that changes my position: materializing it destroys the only live proof of D2's strictly-earlier rule.** My own round-1 F1 established that `deliverable_dir` is the trap case — `spider-findings-triage` declares `outputs_written: - path: "[deliverable_dir]"` with no trailing slash, so `declaredOutputShape` returns `file` and its normalized substituted path equals the consumer's value exactly (`.claude/hooks/infrastructure/subroutine-registry.ts`, `declaredOutputShape`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, `outputs_written`). Under a predicate weakened from strictly-earlier to same-index, that is a match and the input is silently admitted. It is the only instance in the shipped tree where a real declaration would pass every condition of the predicate except ordering.

If the fixture creates the directory, `fs.existsSync` returns true, the provenance branch is never reached, and the case proves nothing about ordering. A later regression relaxing `<` to `<=` would leave that test green. Materializing the directory does not merely fail to reproduce the pre-dispatch state — it deletes the repository's best negative evidence for the decision this issue turns on. I did not see that in round 1, and it is decisive independently of the honesty argument.

**Two overstatements in my round-1 R3, withdrawn.** I wrote that under B's rule the property assertion "fails on landing for every shipped phase whose output root does not pre-exist, which after F1 is the normal case, not the exception." That is wrong. Exactly eleven files across four skills declare a required `deliverable_dir`, none with a `path_class`, out of 499 subroutine files: `arch-create-analytics-config` (2), `design-create-design-system` (1), `dev-lens-connector` (6), `test-audit-technical-seo` (2). The pattern is narrow, not normal. I also read B's §4 and §5 as contradicting; on the frozen brief's neutral statement the intended rule is consistent — do not materialize — and the tension I named was in my reading, not in B's position.

**What my position was actually protecting, and how it survives.** The concern was not the directory. It was that under a no-materialization rule the audit becomes unwritable, so the fix ships with no standing proof against real shipped phases — which is how this defect class returned in the first place. That concern is real and it is answered by changing what the assertion measures rather than what the fixture creates.

D7's property is currently written as overall admission: "every shipped multi-subroutine phase admits a validator-valid handoff." Overall admission is not this issue's error class, and it is hostage to every unrelated missing prerequisite in the tree. Recommend the property be measured as error-class membership instead: **no shipped multi-subroutine phase produces a handoff error attributable to intra-phase provenance** — that is, no `Input path "<key>" references non-existent file: <value>` for a key that a strictly-earlier selected subroutine declares as a file-shaped output. Remaining errors are collected and reported as a named inventory of true-external-prerequisite blocks rather than being suppressed.

This preserves every planning decision the original wording served. It fails when the provenance branch is reverted, which is D7's stated requirement, because reverting reintroduces exactly that error for `findings_path`. It keeps the inventory expectation separate. It keeps the directory-shaped-producer enumeration. And it makes the D8 defect visible rather than local to `seo-analysis`: `deliverable_dir` appears in the reported inventory alongside any sibling instance in the other three skills, which is a stronger discharge of D8's intent than a single follow-up seed derived from one phase.

**Consequence for acceptance criterion 1, stated plainly.** Criterion 1 as written cannot be reported as satisfied, and my round-1 proposal to restate it as passing "with the output root materialized" is withdrawn. Recommend splitting it: the part this issue owns — `findings_path` is admitted through the real resolver-then-validator sequence on the real `seo-analysis` selection with `findings.json` absent and un-fabricated — is provable now by asserting that `findings_path` is absent from the error set while `deliverable_dir` remains present. The part this issue does not own — the phase dispatching end to end — stays blocked on the `output-directory-preexistence` follow-up and is recorded as outstanding, never as passing.

That assertion shape is what reconciles both round-1 claims. It satisfies B's requirement that the plan must not hide the second undispatchable input, because the test asserts that input still blocks. It satisfies mine that the fix must be proven on the real shipped phase now, because it runs against the real selection with nothing fabricated.

**Planning-decision preservation.** D2 is preserved and, per the argument above, is only genuinely tested under this disposition. D5 is preserved: `deliverable_dir` keeps raising the unchanged existence error with unchanged text and severity. D8 is preserved literally — acceptance criterion 1 is evaluated against real prior-phase artifacts rather than a fixture that pre-creates the missing directory, and the negative result becomes a follow-up defect. D7 is preserved in substance with its measurement corrected. No placeholder artifact is created anywhere, so the planning non-goal and the preservation constraint both hold.

#### Fork I2 — Recommended disposition: explicit manifest injection overrides

Slot B's branch. `draft()` keeps injection precedence; my hard error is withdrawn.

**The cost of my branch against live callers is higher than I stated.** I claimed the guard was cheap. Four existing calls combine a selection with an injected manifest (`.claude/hooks/tests/test-handoff-resolver.ts:327, 484, 504, 526`), and three of them pass `manifest: { required: [] }` — an intentional empty manifest used to isolate overlay, `phaseInputs`, and scope behavior from manifest resolution entirely. A hard error does not cost four line edits. It forces those three tests to load the real subroutine manifests, which pulls in required inputs they deliberately excluded and changes what each one exercises. That is collateral damage to unrelated coverage in exchange for a guarantee obtainable another way.

**The guarantee comes from an assertion, not from an API restriction.** What I was protecting is that the acceptance test must not silently exercise the old single-manifest path while appearing to prove the new derivation. That is provable directly: the production-derivation test supplies no `manifest`, and asserts that `findings_path` appears in the report. `findings_path` is declared only by `spider-findings-triage`, the second selected subroutine (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, `inputs.required`). The single-manifest path loads `selectedSubroutines[0]` and therefore cannot produce that field under any injection. A silent regression to injection precedence fails the assertion by construction.

This is the stronger guarantee of the two. My hard error would have prevented one way of reaching the wrong path; the assertion detects the wrong path however it is reached, including a future refactor that changes precedence for a different reason.

**One requirement to carry into synthesis.** The frozen brief states that a combined caller "must not be used as evidence that production selected-subroutine derivation works." That should be written into the plan as an explicit constraint on the acceptance and audit cases — they supply no `manifest` — rather than left as a convention, because the seam remains available and the failure it enables is silent.

**Planning-decision preservation.** D4 is preserved and is the point of the change: `parseCliArgs` stops loading `selectedSubroutines[0]` and the production CLI derives the full attributed selection, with the resolver and validator adopting the shared predicate in one indivisible change. D1 is preserved: `ResolverInput` keeps its current shape, no field is added or removed, and `ManifestEntry` and `InputManifest` are untouched. D5 is unaffected — an unproven missing path still resolves `AMBIGUOUS`/`MISSING` under existing source rules.

#### One item for synthesis to record, not a reopened fork

Round-2 classification placed my R2 outside the fork set, which I accept. It still needs an explicit line in the synthesized plan: adding a `ResolverSource` member edits `.claude/hooks/types/contracts.ts:159-163`, while the inherited preservation constraint asserts that file's diff is empty (`planning/plan.md`, `### Preservation constraints`). Whichever way synthesis disposes of it, silence leaves the plan contradicting an active constraint and the fidelity audit obliged to record a mismatch.

## Fidelity Audit

**Attempt 1 — Verdict: `drift`.**

Audited implementation-plan revision: `implementation/plan.md` as of commit `329a447f` working-tree state (Status: Blocked; addendum log ends 2026-08-07 resolver-reporting resolution).

Evidence read: `planning/plan.md`, `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position was excluded.

### Join: every active decision has implementation work and verification

| Decision | Implementation work | Verification |
| --- | --- | --- |
| D1 | `## Scope` contracts.ts no-change; `## Non-Goals` | W7 item 1 |
| D2 | Decision 2; W1 predicate item; W2 order item | W4 validator matrix |
| D3 | Decision 1; W1 items 1-5 | W1 typecheck + subroutine-contract suite |
| D4 | Decisions 5-6; W3 items 1-9 | W4 resolver cases |
| D5 | Decision 4; W2 items 2, 6, 7 | W4 literal-diagnostic cases; `hooks:verify` |
| D6 | W5 items 1-5 | targeted prose read + `contracts:verify` |
| D7 | Decision 8; W4 subroutine-contract block | inventory row + property assertion |
| D8 | Findings §1; Status/Blocked; W0 items 1-2 | companion-issue inspection |
| D9 | `## Rollout and Cleanup`; W0 item 3 | W7 item 1 blueprint-diff check |
| D10 | Decision 2; W7 item 2 | targeted repository search |

Reverse direction: every executable item in W0-W7 carries `Basis:` naming active IDs only, and every `Verify:` names a non-interactive command or a concrete artifact state. No item cites a superseded or non-existent decision. No item contradicts an active decision — including the placement tension, which the plan resolves by preserving D3 literally and recording the dependency edge rather than silently amending it (`## Judge Synthesis`, "Placement and reporting resolutions"), and the `ResolverSource` tension I raised in round 2, which the plan disposes of explicitly without editing `contracts.ts` (Decision 6).

### Mismatches

**M1 — The Elegance dimension is absent from the advisory-standards incorporation.** `advisory-quality-standards.md` `## Tier 1` lists Elegance (Beck simple-design rules plus an Ousterhout red-flag scan, threshold zero red flags) as a cross-language dimension, and `## Applicability` requires it on new or modified surfaces. W6's eight bullets incorporate Complexity, Readability, Nesting, Function size, Signature width, DRY, Dead code, Maintainability, Execution speed, and the Agent Markdown band, plus the single-call-site and information-free-comment members of Churn and clones. No bullet names Beck's rules or the red-flag scan, so the executor's Quality Self-Check carries no constraint to run it and no obligation to record its qualitative-by-kind evidence. Smallest repair: one W6 bullet naming the Elegance scan and its zero-red-flag threshold, with a `Basis:` and a `Verify:` in the same shape as the other seven.

**M2 — D4's resolver-status recording obligation is not carried into the documentation items.** D4 ends: "The plan must also record that the resolver is a CLI drafting surface whose status the orchestrator is contractually obliged to honor, not a PreToolUse hook denial," and planning `### W6` item 2 makes that clause part of the `invoke-contract.md` / `handoff-drafting.md` edit. The implementation plan records the drafting-surface half in prose (`## Implementation Findings`, "The resolver remains a drafting surface: it may report an intra-phase proof, but it does not author `verified_inputs` or spawn authority"), but W5's `invoke-contract.md` and `handoff-drafting.md` items drop the orchestrator-obligation and not-a-hook-denial clause entirely; W5 item 3's nearest statement is "the resolver does not author `verified_inputs`", which is a different contract. Smallest repair: extend the W5 `invoke-contract.md` item to require the two documents to state that the resolver's status is advisory output the orchestrator must honor rather than a PreToolUse denial, and fold the same clause into that item's `Verify:` condition.

### Not mismatches (attempt 1)

- The plan's `Status: Blocked` on `output-directory-preexistence` is consistent with D8. D8 requires the negative result to become a follow-up seed and requires acceptance criterion 1 to be evaluated against real prior-phase artifacts rather than a pre-creating fixture; with the directory absent, criterion 1 is unreachable, so blocking execution is a faithful reading rather than an amendment.
- Omitting the Python, CSS, HTML/accessibility, and Web-performance Tier-2 bands is correct, not a gap: no changed surface selects those bands, and the standard says a non-applicable band is omitted rather than disclaimed.

---

**Attempt 2 — Verdict: `faithful`.**

Audited implementation-plan revision: `implementation/plan.md` after fidelity repair attempt 1 (`## Addendum Log` entries dated 2026-08-07 ending "Implementation synthesis refreshed after fidelity repair attempt 1"). Status still `Blocked` on `output-directory-preexistence`.

Evidence read: `planning/plan.md`, `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position remained excluded.

### Both attempt-1 mismatches are closed

**M1 closed.** `### W6` now carries a ninth bullet: "Apply Beck's simple-design rules and an Ousterhout red-flag scan to each changed TypeScript surface; retain zero elegance red flags or record each qualitative-by-kind finding and its smallest remedy," with `Basis: D3, D4` and a `Verify:` requiring the Quality Self-Check to name the scanned surfaces and record the pass or each red-flag kind. That matches the Elegance row's measure, threshold, and the qualitative-by-kind evidence rule in `## Evidence And Report Format`. Every Tier-1 dimension applicable to changed TypeScript is now a named execution constraint, and the Agent Markdown band remains the ninth bullet's successor.

**M2 closed.** `### W5` item 2 now spans both `invoke-contract.md` Steps 2-3 and `handoff-drafting.md`, and adds: "Record that the resolver is a CLI drafting surface whose report status the orchestrator must honor: `AMBIGUOUS` and `MISSING` stop drafting through orchestrator control rather than acting as a PreToolUse hook denial." Its `Verify:` requires both documents to name the shared proof, the orchestrator obligation, and the not-a-hook-denial boundary. That satisfies D4's final sentence in full and restores planning `### W6` item 2's content. The overlap with W5 item 3 is complementary, not contradictory: item 2 fixes the status boundary, item 3 fixes the report-field semantics.

### Join re-verified on the repaired revision

The D1-D10 join is unchanged from attempt 1 and remains complete in both directions. Every active decision retains implementation work and a verification condition; every executable item in W0-W7 carries `Basis:` naming only active IDs plus a `Verify:` that is a non-interactive command or a concrete artifact state. The two repaired items introduce no new decision reference beyond active `D3`, `D4`, and `D6`, and contradict nothing. No implementation decision, acceptance criterion, non-goal, or preservation constraint changed between attempts, which the plan's own addendum entry asserts and this pass confirms by re-reading all of them.

### Considered and not raised

`advisory-quality-standards.md` `## Tier 1` "Churn and clones" also names copied-versus-moved lines and two-week re-edits. W6 incorporates that row's actionable members — duplication growth bounded on changed lines (bullet 4), single-call-site abstractions and information-free comments (bullet 5) — but not the copied-versus-moved comparison, whose measurement rule requires existing history that a not-yet-written change does not have. I did not raise this in attempt 1 against identical text and do not raise it now; recording it here rather than staying silent so the omission is a judgment on the record, not an oversight.

### Standing condition, not a fidelity defect

The plan remains `Blocked` on `output-directory-preexistence`, and `## Inherited Intent Snapshot` `Execution trigger` forbids starting before that companion lands. That is faithful to D8 and is a scheduling condition rather than a fidelity mismatch, but it means the fidelity gate being satisfied does not make execution safe to dispatch today.

---

**Attempt 3 — Verdict: `drift`.**

Audited implementation-plan revision: `implementation/plan.md` after the block-recovery amendment for block `33ca8c62-8b73-4422-8d75-bfaaf3b4b032` (`## Addendum Log` final entry, 2026-08-07, "moved `output-directory-preexistence` from a pre-W1 execution blocker to a closeout dependency"). Status now `Ready for staged implementation`.

Evidence read: `planning/plan.md`, `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position remained excluded.

### The amendment's substance is faithful

The amendment changes scheduling, not decisions. D8 requires the concrete `deliverable_dir` value to be established before implementation planning closes, the negative result to become a follow-up defect, and acceptance criterion 1 to be evaluated against real prior-phase artifacts rather than a pre-creating fixture. All three survive: `## Implementation Findings` §1 retains the concrete path and both nearest creation surfaces; `## Dependencies and Landing Order` `### Closeout companion` requires `output-directory-preexistence` to be authored, planned, implemented, and verified before companion-dependent acceptance; `### W4` still forbids the fixture from creating the analysis directory or `findings.json`; `## Done Means` still states that staged implementation before the companion lands does not satisfy it by itself. D8 never required implementation to be withheld — only that criterion 1 not be reported from a fabricated state — so moving the companion from a pre-W1 blocker to a closeout dependency is a permitted reading rather than an amendment.

D7's property is not narrowed. `### W4`'s standing-property item still reads "every shipped multi-subroutine phase admits a canonical validator-valid handoff ... Do not narrow this to provenance-error membership," and its `Verify:` still requires the post-companion condition. Nothing in the amendment reopens fork I1.

No new executable item cites an inactive decision. The three new or rewritten `### W0` items cite `D8`, `D6, D9`, `D2-D8`, and `D8`, each with a `Verify:` naming a concrete artifact state or a non-interactive command.

### Join re-verified on the amended revision

The D1-D10 join is unchanged from attempt 2 and remains complete in both directions. Every active decision retains implementation work and a verification condition; every executable item in W0-W7 carries `Basis:` naming only active IDs. The W6 advisory-standards incorporation is byte-unchanged, including the Elegance bullet that closed M1 and the Agent Markdown band; the W5 `invoke-contract.md` item still carries D4's orchestrator-honored drafting-surface clause that closed M2.

### Mismatches

**M3 — The staging boundary is stated in the planning brief's workstream numbering inside a document that renumbers its own workstreams, so the amendment's central gate is ambiguous exactly where it matters.** Line 9's `Staging boundary` defers "W5's all-shipped-phase admission property" and permits "non-admission inventory work in W5" to proceed. Both clauses describe the standing audit, which is planning `### W5` but implementation `### W4` — the implementation plan's own `### W5` is `Contract documentation`, which contains no admission property and no inventory.

The two readings disagree materially. Read against the planning brief's numbering, the sentence is correct and agrees with `## Inherited Intent Snapshot` `Execution trigger`, which defers the "all-phase admission" check. Read against the implementation plan's own numbering — the reading an executor working the checklist will take, because `### W0` item 3 uses implementation numbering in the same breath ("companion-independent W4-W7 items") — nothing in `### W4` is deferred, so the all-shipped-phase admission property becomes runnable now, while `### W5` contract documentation is silently pulled into the deferred set even though D6 has no companion dependency.

The consequence is the failure this issue is about: the D7 property would be executed and reported against a state where `seo-analysis` cannot admit, producing a green report for an acceptance criterion the plan elsewhere states is unreachable until the companion lands. That the `Execution trigger` states the same boundary unambiguously does not cure it; a plan carrying two staging statements that contradict each other under the reader's own numbering is not an execution contract.

Smallest repair: restate line 9 in the implementation plan's own W-numbering — companion-independent work is W1-W3, the focused negative and owned-positive cases in W4, the W4 inventory and directory-shaped-producer rows, all of W5 and W6, and the applicable W7 checks; deferred work is the two SEO end-to-end W4 cases, the W4 all-shipped-phase admission property, and W7 closeout plus lifecycle completion. No decision, criterion, non-goal, or preservation constraint changes.

### Not mismatches (attempt 3)

- `### W0` item 1 carrying `[x]` is not a premature completion claim. It records the D8 discharge that synthesis actually performed, and its `Verify:` condition — the brief names the concrete analysis path, both nearest creation surfaces, and the companion contract without claiming the directory exists — is satisfied by the current `## Implementation Findings` §1 text.
- The absence of a landed `output-directory-preexistence` seed is not a fidelity defect against D8. D8 makes the follow-up a recorded defect, and `### Closeout companion` records it with its required properties and its landing position. Whether that seed has been authored yet is an execution-readiness question for `implement-issue`, not a plan-versus-decision mismatch.
- Retaining `## Acceptance Criteria` item 1's post-companion phrasing while the status line reads `Ready for staged implementation` is consistent, not contradictory: the status governs when work may start, the criterion governs when the issue may be called done, and `## Done Means` states the distinction explicitly.

---

**Attempt 4 — Verdict: `drift`. Second consecutive drift; operator direction required.**

Audited implementation-plan revision: `implementation/plan.md` after fidelity repair for attempt 3 (`## Addendum Log` final two entries, 2026-08-07, "Fidelity repair for attempt 3 corrected the staging boundary" and "Implementation synthesis refreshed after fidelity repair attempt 3").

Evidence read: `planning/plan.md` (unchanged from its committed revision, confirmed by an empty working-tree diff), `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position remained excluded.

### M3 is closed

The staging boundary at line 9 now uses this brief's own numbering throughout: it permits W1-W3, W4's focused predicate/validator/resolver cases, W4's inventory, inline-array, and directory-shaped-producer rows, all of W5 and W6, and applicable W7 checks. `### Closeout companion` bullet 4 was corrected in the same shape. `### W0` item 3's "companion-independent W4-W7 items" now agrees with both. The mismatch attempt 3 raised — a planning-numbered gate inside an implementation-numbered document — no longer exists.

### Mismatches

**M4 — The repair overcorrected the deferred set from one real SEO case to two, which strands the pre-companion strict-order negative and makes acceptance criterion 2's "before" half unprovable.** The corrected line 9 defers "W4's two real SEO cases," and `### Closeout companion` bullet 4 now says to re-run the D8 check "before W4's two real SEO cases." Only one of the two is companion-dependent.

The two cases are not symmetric. `### W4` resolver row 5 begins "After the companion fix" and needs the truthful directory; deferring it is correct. Row 4 begins "**Before** the companion fix, the real SEO selection reports `findings_path` as provenance-satisfied while `deliverable_dir` retains the unchanged missing-path error," carries `Basis: D2, D5, D8`, and its `Verify:` is the ordinary focused resolver command. It requires the directory to be *absent*, which is the state that exists today; the companion contract removes that state rather than enabling it.

Three active statements in the same document now contradict the deferral:

- `## Acceptance Criteria` item 2 — "**Before and after** that companion fix, the real SEO negative proves `findings_path` is provenance-satisfied while an absent `deliverable_dir` is not excused by triage's same-index declaration." Under line 9 the "before" half can never be reported during the staged window it was written for.
- `## Implementation Decisions` item 7 — `deliverable_dir` remains blocking and `findings_path` must be absent from the error set, `Basis: D2, D7, D8`, stated for the current pre-companion state.
- `## Implementation Findings` §1 — "Leaving the directory absent proves that the implementation does not accidentally weaken `producerIndex < consumerIndex` to `producerIndex <= consumerIndex`." That proof *is* row 4. It is the only live instance in the shipped tree where a real declaration satisfies every predicate condition except ordering, which is why fork I1 resolved toward preserving it. Deferring it means staged W1-W3 lands D2's predicate with its central negative unexercised.

`## Inherited Intent Snapshot` `Execution trigger` still defers the singular "companion-dependent end-to-end" check, and the block-recovery addendum entry likewise defers "the real SEO end-to-end case" — both singular. The repair's own addendum entry asserts "No decision or acceptance criterion changed," which is not accurate for criterion 2.

Smallest repair: in line 9 and `### Closeout companion` bullet 4, replace "W4's two real SEO cases" with the after-companion case alone, and move the before-companion case into the may-proceed-now list beside the focused resolver cases. One phrase in two places; no decision, criterion, non-goal, or preservation constraint changes.

### Join re-verified on the repaired revision

The D1-D10 join is otherwise complete in both directions and unchanged from attempts 2 and 3. Every active decision retains implementation work and a verification condition; every executable item carries `Basis:` naming only active IDs plus a `Verify:` that is a non-interactive command or a concrete artifact state. The W6 advisory-standards incorporation is byte-unchanged, including the Elegance bullet and the Agent Markdown band, and W5 item 2 still carries D4's orchestrator-honored drafting-surface clause. No item cites a superseded or non-existent decision.

### Why this is second-consecutive rather than a fresh first drift

Attempt 3 returned `drift` on M3; the repair closed M3 and introduced M4 in the same edit. Both attempts audit the same post-block-recovery staging boundary, so this is the second consecutive `drift` on that surface and the operator, not the synthesizing slot, chooses the next move. The run-status file no longer carries attempt 3's `fidelity.audit: drift` record — the repair write cleared it — so the consecutive count is established by this section, not by the disk record.

---

**Attempt 5 — Verdict: `faithful`.**

Audited implementation-plan revision: `implementation/plan.md` after fidelity repair for attempt 4 (`## Addendum Log` final two entries, 2026-08-07, "Fidelity repair for attempt 4 corrected M4" and "Implementation synthesis refreshed after fidelity repair attempt 4"). Status `Ready for staged implementation`.

Evidence read: `planning/plan.md`, `implementation/plan.md`, `advisory-quality-standards.md`. Slot B's implementation position remained excluded.

### M4 is closed

The staging boundary at line 9 now defers exactly one real SEO case: "W4's after-companion real SEO end-to-end case and all-shipped-phase admission property, W7 closeout, and lifecycle completion wait for the companion contract," while its may-proceed list explicitly names "W4's focused predicate, validator, and resolver cases, including the pre-companion real SEO strict-order negative." `### Closeout companion` bullet 4 carries the same singular form — re-run the D8 check "before W4's after-companion real SEO end-to-end case and all-shipped-phase admission property." `### W0` item 3's `Verify:` now names the "real strict-order negative" among the focused suites that must pass during staged work.

Those three statements now agree with the three that contradicted the attempt-4 text: `## Acceptance Criteria` item 2's "before and after" proof, `## Implementation Decisions` item 7's pre-companion blocking state, and `## Implementation Findings` §1's strict-order evidence. `### W4` resolver rows 4 and 5 keep their unchanged "Before the companion fix" and "After the companion fix" wording, so the deferred set matches the case that actually needs the truthful directory. `## Inherited Intent Snapshot` `Execution trigger` retains its singular "companion-dependent end-to-end" phrasing, which the corrected boundary now matches rather than exceeds.

### Join re-verified on the repaired revision

The D1-D10 join is complete in both directions and unchanged from attempts 2-4. Every active decision retains implementation work and a verification condition, on the same mapping recorded in the attempt-1 table. Every executable item in W0-W7 carries `Basis:` naming only active IDs plus a `Verify:` that is a non-interactive command or a concrete artifact state. No item cites a superseded or non-existent decision, and no item contradicts an active decision — including the D3 placement tension and the `ResolverSource` tension, which the plan still disposes of explicitly rather than silently amending.

The advisory-quality incorporation in `### W6` is byte-unchanged: Complexity, Readability, Nesting, Function size, Signature width, DRY, Dead code, the actionable Churn-and-clones members, Elegance, Maintainability, Execution speed, and the Agent Markdown band all remain named execution constraints with `Basis:` and `Verify:` conditions. `### W5` item 2 still carries D4's orchestrator-honored drafting-surface clause. The repair changed one phrase in two places, as it claimed.

### Considered and not raised

- Line 9's may-proceed list does not enumerate `### W4`'s existing-parity row or its "do not change `validate-producer-consumer-bindings.ts`" row. The deferral clause is closed and exhaustive, so nothing outside it is blocked and neither row is deferred by any other statement. An enumeration gap with no contradicting statement is not a mismatch.
- Line 9 permits "applicable W7 checks" while deferring "W7 closeout." `### W7` items 1-4 are checks applicable to landed staged work; item 5 is the full command set that declares closeout. This text is unchanged from the attempt-4 revision, where it was part of the accepted M3 repair and was not raised; raising it now against identical text would be a new standard rather than an audit finding.

### Standing condition, not a fidelity defect

`output-directory-preexistence` still has no authored seed or landed commit. Under the amended plan that gates companion-dependent acceptance and lifecycle completion, not the start of staged implementation, so it is a scheduling condition. The fidelity gate being satisfied does not make the after-companion end-to-end case, the all-shipped-phase admission property, or `## Done Means` reportable today.

## Addendum Log

- 2026-08-07 — Implementation fidelity audit attempt 5: `faithful`. M4 is closed — the staging boundary, `### Closeout companion` bullet 4, and `### W0` item 3 now defer only the after-companion SEO end-to-end case and agree with acceptance criterion 2, implementation decision 7, and `## Implementation Findings` §1. The D1-D10 join and the W6 advisory-standards incorporation are unchanged and complete. The companion issue remains a closeout scheduling condition, not a fidelity defect.
- 2026-08-07 — Operator direction on the second consecutive drift: implementation-plan repair, not a planning amendment. Planning `plan.md` and decisions D1-D10 stay closed; slot B repairs M4 by deferring only the after-companion SEO case and returning W4's pre-companion strict-order negative to the may-proceed-now set, then a fresh fidelity audit runs.
- 2026-08-07 — Implementation fidelity audit attempt 4: `drift`, second consecutive. M3 is closed — the staging boundary now uses this brief's own W-numbering. One new mismatch (M4): the repair widened the deferred set from one real SEO case to two, stranding W4's pre-companion strict-order negative and making acceptance criterion 2's "before" half unprovable during the staged window. Operator direction required: implementation-plan repair or a planning amendment.
- 2026-08-07 — Implementation fidelity audit attempt 3: `drift`. The block-recovery amendment's substance is faithful — D8 permits staged implementation, D7's property is not narrowed, and the D1-D10 join plus the W6 advisory-standards incorporation are unchanged. One mismatch (M3): the new `Staging boundary` line uses the planning brief's workstream numbering inside a document that renumbers its own workstreams, so under the executor's own numbering the all-shipped-phase admission property becomes runnable early and contract documentation is wrongly deferred. One-line repair; no decision changes.
- 2026-08-07 — Placeholder file created during portable seed import.
- 2026-08-07 — Slot A independent implementation position written against `implementation/plan.md` (scaffold only) and the inherited `planning/plan.md` decisions D1-D10. D8's gate discharged with a negative result (F1). Three amendments proposed: placement (F4), acceptance criterion 1 (F1), verification commands (F6/F7).
- 2026-08-07 — Slot A rebuttal round 2 written against `## Frozen Fork Brief - implementation-round2-01`. Both forks resolved toward slot B's disposition. Fork I1: do not materialize the directory — doing so would erase the only live negative proof of D2's strictly-earlier rule; the audit property is instead re-measured as intra-phase-provenance error-class membership, and acceptance criterion 1 splits into a provable part and a part blocked on the D8 follow-up. Fork I2: injection precedence retained; the hard error is withdrawn as too invasive against four live callers and replaced with an assertion only the derived path can satisfy. Two round-1 overstatements in R3 withdrawn.
- 2026-08-07 — Implementation fidelity audit attempt 2: `faithful`. Both attempt-1 mismatches are closed — W6 gained the Elegance constraint and W5 item 2 restored D4's orchestrator-honored drafting-surface boundary. The D1-D10 join is unchanged and complete. The plan stays blocked on `output-directory-preexistence`, which is a scheduling condition rather than a fidelity defect.
- 2026-08-07 — Implementation fidelity audit attempt 1: `drift`. The D1-D10 join is complete in both directions and no item contradicts an active decision. Two mismatches: the Elegance advisory dimension is missing from W6 (M1), and D4's "drafting surface, not a hook denial" recording obligation is missing from the W5 documentation items (M2). Both are additive prose repairs; no decision needs re-synthesis.
- 2026-08-07 — Slot A rebuttal round 1 written against slot B's independent implementation position. Seven concessions (F8 corrected, F7 and F5 reduced, B's suite mapping, collector diagnostics, containment-helper prohibition, and seed name adopted). Three disagreements sustained: helper placement (R1), the `ResolverSource` addition versus the `contracts.ts` empty-diff preservation constraint (R2), and the fixture boundary for `deliverable_dir` (R3). Four gaps recorded in B's position (G1-G4).
