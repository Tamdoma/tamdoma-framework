# Implementation Brief - output-directory-preexistence

## Inherited Intent Snapshot

- Requested change: Give the `seo-analysis` blueprint phase's required `deliverable_dir` input a named creating owner that runs before dispatch, so the phase is dispatchable against real prior-phase artifacts without fixture fabrication.
- Execution outcome sought: A skill-local executable, invoked from the crawl phase's closeout, establishes `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` for the site actually under audit; the contract records that owner and its timing; and an honest-flow test proves the directory exists at dispatch without any harness fabricating it.
- Why this implementation matters now: The sibling issue `intra-phase-dependency-undispatchable` is blocked on this external prerequisite (block `cc173602-0c7c-48ff-b3d8-76ee74688411`), and its all-shipped-phase acceptance cannot resume while `seo/technical-seo-audit:seo-analysis` sits in `SIBLING_BLOCKED_PHASES`.
- Constraints and exclusions: Inherited unchanged from `planning/plan.md` `## Constraints And Exclusions` and restated as fences in `## Constraints` below.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Approved combined synthesis on the unified lane; execution begins when the issue reaches `I-ready`.
- Decision trigger: Which surface owns creation of the audit-run deliverable directory, and where the honest proof of at-dispatch existence lives.

## Scope

The single observed instance: the `seo-analysis` phase of `seo/technical-seo-audit`. One new skill-local script, one crawl-phase closeout step, blueprint contract prose plus one new phase-contract row, one honest-flow test with its negative control, one committed real crawl fixture tree, the removal of one `SIBLING_BLOCKED_PHASES` entry, and one portable follow-up seed for the general pattern.

## Non-Goals

No framework-wide rule that auto-creates declared `path` inputs, no `path_class` reclassification, no validator weakening, no abort-run cleanup machinery, no `seo-review` work, and no edit to the sibling issue's staged W1-W6 implementation or plans.

## Inputs Reviewed

`planning/plan.md`; `planning/a.md` (a-C1..a-C7 plus round-1 rebuttal); `planning/b.md` (b-C1..b-C5 plus round-1 rebuttal); the live surfaces listed under `## Grounding Anchors`.

## Decisions

**D1 — The crawl phase's closeout owns creation.** `phases/whole-skill-crawl` creates the directory after its existing C2 crawl-evidence checks and before analysis dispatch. Evidence: a-C1, b-C1 — it is the last pre-dispatch surface that knows a real crawl succeeded and holds the normalized slug, which `integrations/seo-spider/commands/pull.ts` `pull` returns as `site.slug` from `result.manifest.site_slug`. Consequence: creation is late and site-scoped, so an aborted run leaves at most one stray empty directory.

**D2 — A single-purpose skill-local script does the work.** Add `.claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts`: an exported pure destination resolver plus a CLI accepting the crawl-returned site slug. Evidence: a-C1, b-C2 — `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` is the host precedent for a deterministic skill-local script invoked from a subroutine. Consequence: the ownership step is executable and directly testable rather than prompt-authored shell. Reuse is mandatory: `rootSpecPath` and `ensureDirExists` from `.claude/hooks/infrastructure/paths.ts`, never raw `fs.mkdirSync`.

**D3 — Ownership is recorded in the blueprint, and enforced through a new `skill-gate-script` contract row.** Add the precondition to `### Crawl -> Analysis`, state the owner in `### seo-spider-crawl` phase intent, and add one new `### Blocking` row whose `enforced_by` and `blocks_at_kind` are `skill-gate-script` with `blocks_at_target` and `evidence` set to the D2 script path. Evidence: a-C2, b-C3 as amended by a's round-1 rebuttal — `enforced_by` is a closed enum with no markdown-subroutine value and the existing `technical-seo-audit-crawl-analysis-handoff` row's evidence is pinned to the validator by exact equality (`.claude/workflow/scripts/contracts-verify.ts` `ENFORCED_BY_VALUES`, `CANONICAL_EVIDENCE`, `CROSS_CHECK_MATRIX`), so b-C3's proposal to rewrite that row is refused by `contracts:verify`, while `CROSS_CHECK_MATRIX['skill-gate-script'].evidencePredicate` accepts `.claude/skills/<skill>/scripts/*.ts` exactly. Consequence: ownership is machine-checked, and the existing handoff-schema row stays correct and untouched.

**D4 — The crawl phase does not declare the directory as an output.** `whole-skill-crawl.md` `outputs:` stays exactly `crawl_dir` and `log_path`. Evidence: a-C3, conceded by b's round-1 rebuttal — declaring it would make the crawl phase the owner of the analysis pack, contradicting the blueprint's placement of that pack under `### seo-analysis`, and `validateOutputPaths` only warns on a missing output parent, so the declaration would buy no enforcement.

**D5 — Bootstrap and the integration are untouched.** No change to `.claude/hooks/infrastructure/ensure-spec-exists.ts` or `integrations/seo-spider/`. Evidence: a-C4, b-C1, b's `## Simpler Alternative` — the bootstrap hook resolves only the workspace manifest's `default_artifact_root` and has no site or blueprint context, and creating audit directories inside the general `seo-spider pull` integration would fire for unrelated consumers such as `dev-build-redirects`.

**D6 — The honest proof lives in `.claude/hooks/tests/test-blueprint-output-declarations.ts`, and does not route through `dispatchHandoff`.** Evidence: b-C4 for the location, a-C5 as amended by a's round-1 rebuttal for the construction. The file is already the last entry of `hooks:selftest` (`package.json`), which runs inside `hooks:verify:core` and therefore `framework:verify:core`, so no new `test:*` entry is added — a-C5's new runner plus new package script is withdrawn. But `dispatchHandoff` → `populateInputs` → `manifestValue` → `fixturePath` calls `fs.mkdirSync(absolute, { recursive: true })` for every required `type: path` input and returns the fabricated path, so routing the honest case through it would have the harness create the very directory under test. The honest case therefore assembles the `seo-analysis` handoff literally — real `manifest_path`, real `site_slug`, the real audit-run `deliverable_dir` — and calls `validateHandoffSchema` under `createHandoffValidationContext`, reusing the file's existing `blueprintValidationContext` helper.

**D7 — Remove the `seo-analysis` sibling skip; treat it as regression coverage, not proof.** Delete the one `SIBLING_BLOCKED_PHASES` entry so the all-shipped-phase test admits the phase again. Evidence: b-C4, conceded by a's round-1 rebuttal; `planning/plan.md` `## Acceptance Criteria` 3 needs the skip gone for the sibling's acceptance to resume. Consequence, stated plainly: that generic path still populates its inputs through `fixturePath`, so it proves the phase's canonical encoding, never at-dispatch existence. D6 is the proof; D7 is the coverage.

**D8 — The proof runs against a committed real crawl output tree.** Capture one sanitized SEO Spider crawl output tree once — `latest.json`, a `manifest.json` with `status: complete`, and its declared raw exports — commit it with capture provenance, and use it as the honest case's prior-phase evidence. Evidence: `planning/plan.md` `## Acceptance Criteria` 2, a-C5, b-C4. A live crawl at verification time and a hand-authored tree are both excluded.

**D9 — The honest case asserts this issue's contract, not the sibling's.** Assertions: `deliverable_dir` absent before the preparer runs; present and empty after; `findings.json` absent; and `validateHandoffSchema` returns no error naming `deliverable_dir`. The negative control skips the preparer and asserts exactly `Input path "deliverable_dir" references non-existent file: <path>`. Evidence: a-C6, adopted by b's round-1 rebuttal, plus the live composition rule. This is a deliberate narrowing of both positions' "zero validation errors": `resolveEffectiveInputManifest` flat-concatenates every carried subroutine's required inputs, so the triage leaf's `findings_path` — produced inside the phase by the ingest leaf — is also required at dispatch today. That is the sibling issue's defect, not this one's; asserting zero errors here would make this issue's proof depend on the sibling that depends on it.

**D10 — Record the residue; implement none of it.** Add the input-versus-output vocabulary tension to `## Doc/Code Tensions` (a-C7) and file one portable follow-up seed report for the general "first writer expects its output directory to pre-exist" pattern (b-C5). `planning/plan.md` `## Scope Of The Problem` licenses both and forbids implementing the general rule here.

**D11 — Named advisory execution constraints** (`advisory-quality-standards.md`, applicable surfaces only). For `prepare-analysis-directory.ts`: cyclomatic complexity at most 10 per function, at most 3 declared parameters, at most 50 physical lines per function body, and zero new unused exports — the exported resolver's consumer is the D6 test, which is what keeps it from being dead code. For the markdown surfaces (`whole-skill-crawl.md`, `technical-seo-audit.md`): one H1, no skipped heading levels, and machine-parsed text — frontmatter keys, `outputs:` entries, phase-contract table columns, step heading forms — preserved byte-for-byte except where D3 and the new step change them.

## Ground First

- [x] `.claude/hooks/infrastructure/paths.ts` — `rootSpecPath`, `ensureDirExists`, `resolveInRepo`. Why: the helpers D2 must reuse instead of raw `fs.mkdirSync`; `ensureDirExists` is already existence-guarded and recursive.
- [x] `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — CLI argument handling, repo path resolution, exit codes, and its import of `integrations/seo-spider/shared`. Why: D2 must match these conventions rather than invent new ones.
- [x] `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — `## Crawl Process`, the `### C<n>.` heading form, and the `outputs:` frontmatter. Why: D1's new step must follow C2 and match the numbering; D4 forbids touching `outputs:`.
- [x] `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `### seo-spider-crawl`, `### Crawl -> Analysis`, and the `### Blocking` table header. Why: D3 edits all three; the new row must carry all ten columns in order.
- [x] `.claude/workflow/scripts/contracts-verify.ts` — `ENFORCED_BY_VALUES`, `BLOCKS_AT_KIND_VALUES`, `CROSS_CHECK_MATRIX`. Why: D3's row is legal only under the `skill-gate-script` entry's `blocksAtKinds` and `evidencePredicate`.
- [x] `.claude/hooks/tests/test-blueprint-output-declarations.ts` — `fixturePath`, `populateInputs`, `dispatchHandoff`, `blueprintValidationContext`, `validatePhaseOutputPolicy`, `SIBLING_BLOCKED_PHASES`, and the `test`/`finish` harness usage. Why: D6 reuses `blueprintValidationContext` and must bypass `populateInputs`; D7 deletes one map entry.
- [x] `.claude/hooks/validation/validate-handoff-schema.ts` — `validatePathInput`, `resolveEffectiveInputManifest`, `createHandoffValidationContext`, `validateHandoffSchema`. Why: D9's asserted error string and the `findings_path` narrowing both come from here.
- [x] `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` and `spider-findings-triage.md` — the required input lists. Why: D6's handoff must carry `manifest_path`, `site_slug`, `deliverable_dir`, and `findings_path` exactly as declared; D9 asserts on `deliverable_dir` only.
- [x] `package.json` — `hooks:selftest`, `hooks:verify:core`, `framework:verify:core`. Why: D6 depends on the target file already being wired; confirm before assuming no new script is needed.

## Execution Checklist

1. **Create the owning script.**
   - [x] Write `.claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts` exporting a pure resolver that maps a site slug to `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` via `rootSpecPath('workspaces', 'seo', 'deliverables', 'seo', 'technical-seo-audit', siteSlug)`. Basis: D2. Verify: the resolved path equals the blueprint's `### seo-analysis` path with `<site-slug>` substituted.
   - [x] Give it a single-purpose CLI accepting the crawl-returned slug, creating the directory through `ensureDirExists`, matching `build-redirect-inventory.ts` argument handling and exit codes. Basis: D2. Verify: `bun .claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts --site-slug <slug>` exits 0 twice in a row and leaves one directory.
   - [x] Refuse an empty, whitespace-only, or path-separator-bearing slug with a specific error naming the received value. Basis: D2, D11. Verify: three negative invocations each exit non-zero with the offending value in the message.
   - [x] Write nothing inside the created directory — no marker, no placeholder, no `findings.json`. Basis: D9, `planning/plan.md` `## Constraints And Exclusions`. Verify: the directory is empty after a successful run.
   - [x] Keep every function inside the D11 bands and add no export the D6 test does not consume. Basis: D11. Verify: `bun run hooks:typecheck` passes; substitute dead-code evidence is the direct `resolveAnalysisDirectory` import and call in the D6 test because the repository's `dead-code` command cannot analyze `.claude/**` without the absent root `knip.json`.

2. **Wire the crawl-phase closeout.**
   - [x] Add `### C3. Establish the Analysis Deliverable Directory` to `whole-skill-crawl.md`, after C2, invoking the D2 script with the slug returned by the C1 pull result. Basis: D1, D2. Verify: the step follows C2, names the exact command, and matches the file's existing `### C<n>.` heading form.
   - [x] Leave `whole-skill-crawl.md` `outputs:` frontmatter unchanged. Basis: D4. Verify: `outputs:` still lists exactly `crawl_dir` and `log_path`.
   - [x] Make no edit to `ensure-spec-exists.ts` or anything under `integrations/seo-spider/`. Basis: D5. Verify: `git --no-pager diff --name-only` lists neither path.

3. **Record and enforce ownership in the blueprint.**
   - [x] Add one precondition bullet to `### Crawl -> Analysis` naming the audit-run deliverable directory as existing before analysis dispatch. Basis: D3. Verify: the bullet sits alongside the existing `manifest.json` and raw-exports preconditions.
   - [x] Add one line to `### seo-spider-crawl` phase intent stating that the crawl closeout establishes the site-scoped analysis deliverable directory after crawl verification. Basis: D3. Verify: the phase-intent list reads as one current contract with no duplicate ownership claim under `### seo-analysis`.
   - [x] Add one `### Blocking` row: `enforced_by` `skill-gate-script`, `blocks_at_kind` `skill-gate-script`, `blocks_at_target` and `evidence` both `.claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts`, `produced_by` `seo-spider-crawl`, `consumed_by` `seo-analysis`, with a new `PCC-SEOA-` failure code that does not collide with 001-003. Basis: D3. Verify: `bun run contracts:verify` reports no coverage finding, and `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-contracts-verify.ts` passes.
   - [x] Leave the existing `technical-seo-audit-crawl-analysis-handoff` row byte-identical. Basis: D3. Verify: `git --no-pager diff` shows no change on that line.
   - [x] Leave both analysis subroutines' input declarations byte-identical. Basis: D3, `## Constraints`. Verify: `git --no-pager diff` shows no change under `subroutines/validation/`.

4. **Commit the real crawl fixture.**
   - [x] Capture and commit one sanitized SEO Spider crawl output tree — `latest.json`, `manifest.json` with `status: complete`, and every raw export the manifest declares — under the repository's existing test-fixture placement for this file's harness. Basis: D8. Verify: the tree satisfies the crawl phase's own C2 checks, and every file the manifest inventories resolves.
   - [x] Record capture provenance (source crawl, date, sanitization performed) beside the fixture without inventing manifest rows. Basis: D8. Verify: the provenance note names the real crawl and lists what was redacted.

5. **Prove at-dispatch existence.**
   - [x] Add one `test(...)` case to `.claude/hooks/tests/test-blueprint-output-declarations.ts` that stages the D8 tree, asserts the audit-run directory is absent, invokes the real D2 script, and asserts it is present and empty. Basis: D6, D9. Verify: the case fails if the script invocation is removed from it.
   - [x] In the same case, assemble the `seo-analysis` handoff literally — `mode: 'blueprint'`, both declared subroutines, `manifest_path` from the fixture, the real `site_slug`, and the resolved `deliverable_dir` — without calling `dispatchHandoff` or `populateInputs`, and validate it with `validateHandoffSchema` under `blueprintValidationContext`. Basis: D6. Verify: the case's source contains no call to `dispatchHandoff` or `populateInputs`.
   - [x] Assert `findings.json` is absent inside the directory before validation, and assert no returned error names `deliverable_dir`. Basis: D9. Verify: the assertion message quotes the exact key so a future rename fails loudly.
   - [x] Add the negative control: skip the script invocation and assert the returned errors include `Input path "deliverable_dir" references non-existent file: ` followed by the resolved path. Basis: D9. Verify: the asserted prefix matches `validatePathInput` in `.claude/hooks/validation/validate-handoff-schema.ts` exactly.
   - [x] Clean up anything the case created under the fixture root, matching the file's existing end-of-run `fs.rmSync(FIXTURE_ROOT, ...)` posture. Basis: D6, D11. Verify: a second consecutive run passes without manual cleanup.

6. **Restore generic admission.**
   - [x] Delete the `seo/technical-seo-audit:seo-analysis` entry from `SIBLING_BLOCKED_PHASES`, leaving the map and its `unexplainedSkip` allowlist otherwise unchanged. Basis: D7. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts` passes with no skip for the phase.
   - [x] If that generic case fails for a reason other than `deliverable_dir`, stop and report rather than widening this issue. Basis: D7, D9, `## Constraints`. Verify: the failure text is quoted in the execution log with its owning issue named.

7. **Record the residue.**
   - [x] Add the input-versus-output vocabulary tension to this brief's `## Doc/Code Tensions`, naming `.claude/docs/llm-context.md`, `validateOutputPaths`, and both analysis subroutines. Basis: D10. Verify: the entry exists and no subroutine input declaration changed.
   - [x] Write one portable follow-up seed report for the general output-directory-ownership pattern, referencing this issue as the observed instance and proposing no code. Basis: D10. Verify: the seed exists under the repository's seed location and this issue's diff contains no framework-wide path-validation change.
   - [x] Add `.claude/docs/reference-index.md` rows for the new script and the new fixture tree. Basis: D2, D8. Verify: `bun run docs:audit-drift` reports no unclassified drift.

## Constraints

- Do not reclassify `deliverable_dir`'s `path_class`, weaken any input-existence validation, or make any `type: path` input optional.
- Do not create placeholder or fixture artifacts inside the audit-run directory; establish the directory only.
- Do not edit the sibling issue `intra-phase-dependency-undispatchable`'s staged W1-W6 implementation, its plans, or its issue root.
- Do not generalize: no framework-wide auto-creation of declared `path` inputs, no `seo-review` changes, no other blueprint touched. The general pattern is deferred to the D10 follow-up seed.
- Do not add abort-run empty-directory cleanup.
- Do not add a new `package.json` script; the target test file is already wired through `hooks:selftest`.
- Do not route the honest case through `dispatchHandoff`, `populateInputs`, `manifestValue`, or `fixturePath`.

## Verification

- Targeted: `bun .claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts --site-slug <slug>` (twice, then the three refusal cases); `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts`; `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-contracts-verify.ts`; `bun run contracts:verify`; `bun run docs:audit-drift`.
- Gate: `bun run hooks:typecheck`, then `bun run hooks:verify`, then `bun run framework:verify`.
- Advisory: `bun run duplication`, `bun run architecture`, `bun run dead-code` over the changed surface, reported per `advisory-quality-standards.md` `## Evidence And Report Format`.
- Walk-through: from a clean tree, delete `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<slug>/` if present, run the D2 CLI for that slug, and observe the directory created and empty; then run the honest test and observe it pass; then remove the script invocation from the test and observe the negative control's `Input path "deliverable_dir" references non-existent file:` error.

## Acceptance Criteria

1. `prepare-analysis-directory.ts` exists, is invoked from `whole-skill-crawl.md` after C2, and creates exactly the site-scoped audit-run directory and nothing inside it.
2. The blueprint records the owner and its timing in phase intent, the `Crawl -> Analysis` handoff, and one machine-checked `skill-gate-script` contract row that `contracts:verify` accepts.
3. The honest-flow test proves, against a committed real crawl tree with no fabricated inputs, that `deliverable_dir` exists at dispatch and that removing the preparer reproduces the exact missing-path error.
4. `seo/technical-seo-audit:seo-analysis` no longer appears in `SIBLING_BLOCKED_PHASES` and the all-shipped-phase test passes without it.
5. The sibling issue can resume its blocked companion-dependent acceptance without modification to its approved plan.

## Done Means

`bun run framework:verify` passes; the diff touches only the surfaces named in `## Execution Checklist`; no `path_class`, validator, hook-infrastructure, or sibling-issue file changed; and the D10 tension entry plus follow-up seed exist.

## Risks And Open Questions

- **Mutual dependency with the sibling issue.** `resolveEffectiveInputManifest` flat-concatenates each carried subroutine's required inputs, so `findings_path` — written by the ingest leaf inside the same phase — is required at dispatch today. This issue therefore cannot assert zero validation errors for `seo-analysis`; D9 narrows the assertion to `deliverable_dir`. Full honest admission is the sibling's acceptance evidence, and it lands only when both fixes are in the same tree.
- **The invocation is prose; only the script is executable.** An agent can skip the C3 step. The D6 test proves the script's behavior and the D3 contract row makes the ownership machine-visible, but a live run that skips C3 still fails at dispatch — loudly, with the same error as today.
- **Empty directories are invisible to git.** The destination can never be committed, so every proof run must create it fresh; D9's absent-then-present assertion turns that into the test's central check.
- **The committed crawl tree ages.** If the SEO Spider export shape changes, the fixture silently stops representing a real crawl. Mitigation: assert the fixture manifest's `status` is `complete`, matching the crawl phase's own C2 check.
- **Open question, deferred by decision:** whether the framework should own output-directory establishment generally. D10 hands this to a follow-up seed; nothing here presumes the answer.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured index; consulted for the shipped-test and fixture-runner rows and for the absence of any output-directory-ownership row.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` - the owning surface's step numbering and `outputs:` contract.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` - declares required `manifest_path`, `site_slug`, `deliverable_dir`.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` - declares required `findings_path`, `site_slug`, `deliverable_dir`.
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` - skill-local script conventions the new script matches.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` - phase intent, `Crawl -> Analysis` handoff, and the `### Blocking` contract table.
- `.claude/workflow/scripts/contracts-verify.ts` - closed `enforced_by`/`blocks_at_kind` enums and the `skill-gate-script` evidence predicate.
- `.claude/hooks/tests/test-blueprint-output-declarations.ts` - `fixturePath` fabrication, `dispatchHandoff`, `blueprintValidationContext`, `SIBLING_BLOCKED_PHASES`.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validatePathInput` error text and `resolveEffectiveInputManifest` composition.
- `.claude/hooks/infrastructure/paths.ts` - `rootSpecPath`, `ensureDirExists` reuse targets.
- `integrations/seo-spider/commands/pull.ts` - the returned normalized `site.slug`.
- `package.json` - `hooks:selftest` → `hooks:verify:core` → `framework:verify:core` wiring.
- `issues/config.yaml` - grounding configuration for this pass.

## Doc/Code Tensions

- `spider-findings-ingest.md` and `spider-findings-triage.md` declare `deliverable_dir` as a required existing `path` input, while `ensure-spec-exists.ts` creates only `<workspaceSpecRoot>/deliverables` and the workspace manifest's repo-root `default_artifact_root`. This issue resolves it by naming the crawl closeout as the producer.
- Input-versus-output vocabulary: `.claude/docs/llm-context.md` names `deliverable_dir` as an output field for shipped artifacts and `validateOutputPaths` treats it as an output key that only warns on a missing parent, while both `seo-analysis` leaves declare it as a required existing input. Recorded, not acted on (D10).
- `.claude/hooks/tests/test-blueprint-output-declarations.ts` `fixturePath` creates every required `type: path` input before validating, so the generic shipped-phase sweep cannot detect a missing-owner defect by construction. Recorded as the reason D6 bypasses it; the general fix belongs to the D10 follow-up.
- `.claude/docs/reference-index.md` carries no row assigning any surface responsibility for creating a phase's declared deliverable directory; D3's contract row is the first such assignment and is registered per checklist item 7.

### Quality Self-Check

Assessed inventory: the new directory-preparation TypeScript script, the modified blueprint-output test, the two modified Agent Markdown contracts, the reference-index rows, the sanitized crawl fixture tree and provenance note, and the portable issue seed. The script is imported by the test, and the contract surfaces point to its CLI; no parallel directory-creation helper was added.

V-06 attempted the repository analyzers (`duplication`, `architecture`, `dead-code`) but they analyzed nothing because the package references absent root configuration files (`jscpd.json`, `dependency-cruiser.config.cjs`, and `knip.json`); those dimensions therefore have no claimed result. Hand measurement found `parseSiteSlug` cyclomatic complexity 3 (base 1, one `if`, one `||`), maximum nesting 1, 8 physical body lines, and one parameter; the resolver has complexity 1 and one parameter. The changed Agent Markdown files retain one H1 and no skipped heading levels.

- AQ-SIZE-01 - low - Function size - the new honest-flow test body is 98 physical lines against the 50-line advisory threshold; the smallest remedy is extracting fixture staging and handoff construction, but that would add single-use abstractions and is not promoted by the implementation contract.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-11
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Broad re-review, not delta-scoped — the trigger was missing prior evidence (cycle 1's slot-A verdict never reached `run-status.yaml`, so no recorded verdict stood for this cycle). Re-read the whole `2e8d13b9..37c24a36` change against D1-D11 and reproduced the full gate `bun run framework:verify` (exit 0) plus the preparer CLI twice, its three refusal cases, and both targeted hook tests; relied on `mergeGate` entry V-15 only after reproducing its command, and on no stale entry. Both cycle-1 findings are repaired: the fixture index row now sits in `## Hooks` beside `.claude/hooks/tests/`, and execution checklist item 1's last box is resolved with the substitute dead-code evidence. Cycle 1 moved to `implementation/history.md`. No new blocking findings.

#### Fix Checklist

None.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIZE-01 — low — Function size — the honest-flow test body in `.claude/hooks/tests/test-blueprint-output-declarations.ts` measures 98 physical lines against the 50-line advisory threshold. Unchanged by the repair; the remedy would introduce single-use helpers and the case reads as one linear proof, so no promotion is recommended.
- Measurement coverage: the analyzer-backed dimensions (DRY, dependency shape, dead code) have no attached report because `duplication`, `architecture`, and `dead-code` reference absent root configs (`jscpd.json`, `dependency-cruiser.config.cjs`, `knip.json`) and target `issues/.scripts herdr skills/*` rather than `.claude/**`. Hand sweep over the changed surface found zero new unused exports, files, or dependencies, no clone family, and the two changed Agent Markdown files each keep one H1 with no skipped heading levels.
- Residual risk, not a finding: `parseSiteSlug` refuses empty, whitespace-only, and separator-bearing slugs as D2 requires, but a literal `..` slug passes the guard and normalizes to the parent deliverables directory. The slug is the normalized `site.slug` from `integrations/seo-spider/commands/pull.ts`, and the outcome is a no-op on an existing directory, so no hardening is required by the contract.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-11
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Full-change review of `2e8d13b9..37c24a36` against D1-D11 found no required fixes. Reproduced V-15's `bun run framework:verify` and the targeted V-01 commands (exit 0), plus `hooks:typecheck` and an isolated rerun of `hooks:verify` (exit 0); relied on no stale entry. The initially concurrent `hooks:verify` run was invalidated by cross-command `.temp` interference and was not used.

#### Fix Checklist

None.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIZE-01 — low — Function size — the honest-flow test callback in `.claude/hooks/tests/test-blueprint-output-declarations.ts` is 98 physical lines against the 50-line advisory threshold. The smallest remedy is extracting fixture staging and handoff construction, but that would add single-use helpers to a linear proof, so no promotion is recommended.
- Measurement coverage: `duplication`, `architecture`, and `dead-code` could not measure the changed `.claude/**` surface because their root configuration files are absent; `quality` also targets repository paths absent from this checkout. A hand sweep found no new unused export, dependency, or duplicated implementation path, and the changed Agent Markdown retains valid heading structure.

## Addendum Log

- 2026-08-11: Review - B, full-change mode, merge-ready awaiting verdict write: 0 required fixes; 2 advisory lines, highest severity low; reproduced V-15's full gate, V-01's targeted commands, `hooks:typecheck`, and an isolated `hooks:verify` (all exit 0), relied on no stale entry; analyzer-backed advisory dimensions were unavailable because their configured roots/config files are absent.
- 2026-08-11: Review - A, broad re-review (trigger: no recorded verdict for the cycle), merge-ready awaiting peer verdict: 0 required fixes, both cycle-1 items verified repaired; 3 advisory lines, highest severity low; analyzer-backed advisory dimensions unmeasurable in this repository; reproduced V-15's `bun run framework:verify` (exit 0) and V-01's targeted commands, relied on no stale entry. Cycle 1 and the older log lines moved to `implementation/history.md`. Phase written `C-fix -> C-ready`; verdict recorded through `status-verdict`.
- 2026-08-11: Repair pass moved the technical SEO crawl fixture index row into `## Hooks` and resolved the final execution checkbox with direct consumer evidence for the exported resolver.
- 2026-08-11: Review - A, full-change mode, not yet merge-ready: 2 required fixes (reference-index row placement, one unresolved checklist box); 2 advisory items, highest severity low; analyzer-backed advisory dimensions unmeasurable in this repository; reused V-11 and reproduced V-01's targeted commands plus `framework:verify`. Phase written `C-ready -> C-fix`, run status `repair.execute`; the slot-A `not-yet-merge-ready` verdict could not be recorded because `status-verdict` requires `next_step: check.review` while the skill's own output order writes `status-write` first, and no legal path returns the token without fabricating a repair record.
- 2026-08-11: Implementation quality self-check recorded; repository analyzers were attempted but blocked by absent root config files, and AQ-SIZE-01 records the long honest-flow test body.
- 2026-08-11: Placeholder file created during portable seed import.

Older log lines are in `implementation/history.md`.
