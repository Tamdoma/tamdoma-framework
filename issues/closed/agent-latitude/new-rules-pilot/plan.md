# Plan: new-rules-pilot

Slot A synthesis, 2026-10-17, `debate: no` (direct from brief and design). Worktree base `07eda7897` (pilot-trials, block-ledger and outcome-delivery all merged; `AKROGON_BASE`).

## Status
- The design names no credential by variable name, and `akrogon status new-rules-pilot` prints no `Missing:` line.
- The readiness input `issues/chart/agent-latitude/pilot-run-count.md` exists: 2 measured trials per arm, operator answer "ok let's do 04" (2026-10-17).
- Notes for review where the brief, the design and the live code disagree (the design wins):
  - N-a. Design admission 1.6 says the arms run "from separate worktrees". The merged runner archives any revision from one clean runner checkout (`satellite-replay-consumer.ts:183-193`), and the brief says "one runner checkout". Both arms run from this leaf's worktree through `--revision`. Each trial still gets its own consumer, state and artifact root.
  - N-b. Pilot 3a says "six kinds" of outcome case. The runner holds eight built-in cases (C1, C1b, C2 to C7, `satellite-trial-cases.ts:12`). Every built-in case gets one probe per arm.
  - N-c. Brief criterion 9 wants the held-out variant written "as a case file with its expected outcome". The runner's case schema refuses extra keys (`satellite-trial-cases.ts:94`). This leaf does not change the runner, so the expected outcome sits in a sibling file `held-out/expected.md` next to `held-out/case.json`.
  - N-d. File shapes 1.7 says loader stops go into the run ledger as their own kind. The merged collector recognizes only `PROVIDERS_SCHEMA_INVALID` and `CHROME_PLAN_INVALID` as loader stops (`satellite-trial-ledger.ts:168`). This leaf must not change the runner. New loader codes therefore show up as `failed` attempts with their code and file, and they still count in rounds. The report states this limit. It is the pilot-trials owner's follow-up.
  - N-e. The admission change is global: the rule set is the revision, with no skill list (admission 1.6). Every skill loses `verified_inputs`, the flatten and admission-time existence checks. Criterion 3's reader order is shown for the six pilot steps only.

## Read first
- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `.claude/skills/AREA.md`
- `.claude/workflow/orchestrator/halt.md`, `invoke-contract.md`, `handoff-drafting.md`, `handoff-schema.md`, `input-resolution.md`, `state-and-modes.md`, `interaction-checkpoints.md`, `parallel.md`
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phases network-plan to content-verify)
- `.claude/hooks/validation/validate-handoff-schema.ts`: `validateHandoffSchema` (1830-1907), `loadEffectiveManifest` (1721-1728), `resolveEffectiveInputManifest` (1319-1339), `resolveInPhaseInputProvenance` (408-439), `validateVerifiedInputs` (1088-1183), `validatePathInput` (858-881), `validateManifestInput` (995-1021), `validateManifestInputs` (1744-1767)
- `.claude/hooks/infrastructure/subroutine-registry.ts` `loadSubroutineInputs` (168-187), `skill-registry.ts` `getSkillInputs`
- `.claude/workflow/scripts/advance-phase.ts`: `recordExcusedByAcceptance` (216-226), `recordExcusedByProof` (297-328), `checkManifestRule` (349-414), `checkGateRule` (421-501), `pendingRefusals` (591-631), `decide` ordinary branch (750-764)
- `.claude/hooks/posttool/skill-completion.ts`: failure evidence (301-325), `recordSkillHalt` (958-976), gate runner (1186-1537), notice (169-175)
- `.claude/hooks/infrastructure/residue-triage.ts` (`applyAnswerToState`, `residueDisposition`), `hook-state-tracking.ts` (record replacement 102-127, `recordDispatchFailure` 545-560)
- `.claude/skills/_shared/libraries/chrome-copy.ts` (`parseChromeJson`, `sectionRoots`, `ChromeCopyHalt`)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` `affectedSites` (90-95)
- Writers and readers: `generate-sitemap.ts`, `generate-persona.ts`, `link-allocator.ts`, `network-plan.ts`, `prepare-briefs.ts`, `finalize-network.ts`, `verify-network.ts`, `photo-gate.ts`
- pilot-trials: its `plan.md` (D1, D14-D18, N1-N13) and `implementation/report.md`; `run-satellite-live-replay.ts` `runTrial` (1782-1918)
- Lessons: 2026-09-26 design amendment after plan missed; 2026-09-27 conditional record deadlock (producer and consumer conditions match); 2026-10-12 admission-created path cannot fail verification; 2026-09-12 hook test with live cwd; 2026-09-13 leaf artifacts in the registered checkout.

## Decisions
D1. Receiving procedure. Admission validates against one manifest only. It is the route's first entry when the route lists subroutines, else the SKILL.md `inputs:`. No union across entries is built. Single-entry routes, including all four deploy routes, behave as today, so no `deploy_action` pin widens. The multi-entry routes (`dev-build-astro` analytics and build-verify, `write-content` default and prep) check only their first entry.

D2. Kept admission checks. Envelope, skill match, log path and goal not blank stay. Each declared input keeps its type, enum, bounds (`minimum`, `max_items_from`), one-of group and action selector. Path security (`validatePathSecurity`) stays because it guards traversal, not existence. Every check admission 1.2 lists in `runAdmission` and the enforcement rules stays unchanged.

D3. Removed admission checks:
- `verified_inputs`: the validator no longer reads or requires it. A handoff that still carries the key is admitted, so recorded handoff fixtures stay byte-identical. The orchestrator docs stop asking for it.
- `requiresVerification`, `manifestHasVerifiableEntries`, `resolveEffectiveInputManifest`, `resolveInPhaseInputProvenance` and `resolveInPhaseInputKeys` with its catch.
- `fs.existsSync`, `nonempty` stat and access checks in `validatePathInput`.
- The provenance, absent-by-decision and write-destination exemptions that only fed the existence check.
- The PCC-DLPR-003 re-check of `verified_inputs` and file existence. The `blueprintFileKey` and `INV_DECLARATION_NOT_FOUND` existence checks are kept: they check the blueprint and declaration registry, not handoff inputs.
- The `unit_spec_path` read for write-content is kept. It runs no existence rule, it reads a fit input.
- `validate-handoff.ts` and the other five callers keep their signatures.

D4. Named contract failure (criterion 2). This replaces the `loadEffectiveManifest` catch, the early return at `V:1752` and the warn-and-skip at `V:1764`. When the receiving procedure's file is missing for a declared route entry, its frontmatter does not parse, or manifest validation throws, the handoff is refused. The error is `RECEIVING_CONTRACT_UNLOADABLE: <skill> <route> <file>: <cause>`. A skill that declares no `inputs:` (for example `write-satellite-batch`) has no declared inputs and is admitted on the envelope checks. `loadSubroutineInputs` gains a typed result that tells "no file", "no inputs" and "unparseable" apart. The parse warn goes.

D5. Reader-first order (criterion 3). U-REP writes `implementation/reader-order.md`. For each of the six steps it lists the first mutating operation (file and line), every outside input read before it, and the loader or check that reads it. Steps: network-plan, content-prep, write-satellite-batch writers, content-finalize, write-review-copy satellite, content-verify. A step that cannot show the order keeps an existence check inside its own script before the first write, and the report names it. Admission has no per-skill switch (N-e). C2's probe is the live proof.

D6. Chrome gate (criterion 4).
- New file `.claude/skills/write-satellite-content/verification-gates.json`, `verification-gates-v1`. One gate: `{id: "chrome-copy-complete", routes: ["prep"], blocking: true, type: "script", script: "scripts/check-chrome-set.ts", args: ["${network_config_path}", "${network_root}", "${network_id}"], timeout_ms: 30000}`.
- Its `description` states the defect it prevents: "a site's chrome.json missing or failing parseChromeJson reaches content-finalize and the renderer". It states one valid variation it accepts: "an update cycle where only the affected sites' chrome.json files are present".
- Expected sites (Open 2): the existing prep contract is `affectedSites(ledger, config)` (`update-cycle.ts:90-95`), which `prepare-briefs.ts:650` and `verify-network.ts:1141` already use. It covers every configured site on a first cycle and the open sites of the last cycle on an update. The file list on disk is never read to pick sites. `prep.md:46` "one per site" is reworded to "one per affected site".
- For each expected site, the script loads the site's sitemap through the D8 sitemap loader. It computes `sectionRoots(pages, site_type)` and calls `parseChromeJson(value, siteId, roots)`. On the first failure it exits 1 printing `CHROME_SET_INVALID: site=<id> file=<rel path> field=<field> code=<CHROME_COPY_INVALID|CHROME_COPY_MISSING|loader code>`. Every failure is listed, one per line.
- `prep.md` runs the same command before finishing. Completion runs it again through the existing runner. A failed gate clears through `recheck-completion.ts` after a deliberate repair.

D7. `parseChromeJson` stays in `_shared/libraries/chrome-copy.ts` (Open 1). It has four importers in three skills, and the writer's gate owns the check. `ChromeCopyHalt` keeps its fields. The gate adds the file path, because the halt has no `file` field.

D8. Loaders (criterion 6, Open 3). One module per file, in the skill that owns the schema and its validator:
- `arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`: `loadSitemap(path): Sitemap`. It wraps the existing `validateSitemap`.
- `arch-define-entity/scripts/persona-contract.ts`: `loadPersona(path): Persona`. `validatePersona` is exported from `generate-persona.ts` for it.
- `arch-plan-satellite-network/scripts/link-plan-contract.ts`: `loadLinkPlan(path)` and `loadDilutors(path)`. These use the compiled validators `link-allocator.ts` already holds. The link plan uses the `arch-plan-satellite-network/schemas` copy. Dilutors use `write-network-link-plan/dilutors.schema.json`, which is not moved.
- Every loader also exports a `parse<X>(value, path)` used by writers before writing.
- Shared error: `_shared/libraries/artifact-contract.ts` exports `class ArtifactLoadStop extends Error {code; file; field}`, message `<CODE>: file=<path> field=<pointer>: <detail>`, and one helper `loadJsonArtifact(path, codes, parse)`. Codes: `<X>_MISSING` (absent file), `<X>_UNREADABLE` (bad JSON), `<X>_INVALID` (schema or invariant). `<X>` is one of SITEMAP, PERSONA, LINK_PLAN, DILUTORS. The message never contains `HALT:` or `MISSING_INPUT`.
- Readers import across skills by relative path, as `network-plan.ts:52` already imports `generate-sitemap`.

D9. Reader and writer migration (criterion 6). This covers the readers the design lists and that the segment runs. Each reader swaps its `readJson<T>`, raw `JSON.parse` or cast for the loader:
- sitemap: `prepare-briefs.ts:241`, `verify-network.ts:330` (the catch at 328-342 goes), `finalize-network.ts:179`, `network-plan.ts:291,783,806,898,413`, `photo-gate.ts:144`, `generate-sitemap.ts` none.
- persona: `prepare-briefs.ts:244`, `verify-network.ts:317`, `network-plan.ts:290,859`, `generate-sitemap.ts:280`.
- link plan: `prepare-briefs.ts:242`, `verify-network.ts:303`, `finalize-network.ts:387` (the null tolerance goes), `network-plan.ts:292,431`.
- dilutors: `prepare-briefs.ts:243`, `finalize-network.ts:388`, `network-plan.ts:448`.
- Writers parse before writing:
  - `network-plan.ts` before staging sitemap, persona, link plan and dilutors (after its appends and swaps, `:1107-1142`);
  - `finalize-network.ts:426` before the dilutors rewrite, keeping its current serialization (no shape change, pilot 2a).
- Readers outside the segment (`audit-core.ts`, `site-dist.ts`, `run-drip-cadence.ts`, `link-resolution.ts`, `satellite-site-capture.ts`, `gather-network-state.ts`, `generate-satellite-tokens.ts`, `favicon-assign.ts`, `variant-assignment.ts`) are not migrated. File shapes 2a puts files outside the pilot after the pilot result, and these readers run after content-verify. U-REP lists them as "bytes only or not migrated" in the read and write table.

D10. Expected work (criterion 6, Open 4).
- verify: before any code change, U-LOAD's planned test runs `verify-network.ts` on a fixture whose open cycle plans pages for a site but whose weave manifest has `pages: []`. It records the current `pass` as the execution case (red against the criterion). The fix reconciles each affected site's planned page slugs from the link plan against manifest pages and fails `VERIFY_PLANNED_PAGES_MISSING` naming site and slugs. The empty pending-update path (no affected sites, `prep.md:42`) still passes. Verify loads each affected site's sitemap, persona and link plan through the loaders before it reconciles, so a missing sitemap stops `SITEMAP_MISSING` and is never reported as missing pages.
- finalize: the `:383` skip stays when the site has no selected work. It is replaced by `FINALIZE_EVIDENCE_MISSING` naming site and slug when the site's planned pages need evidence and the evidence map is empty.

D11. One link-plan schema (criterion 7). Delete `write-network-link-plan/link-plan.schema.json` and its four `examples/link-plan.example.*.json`. The skill has no live caller: it is absent from the blueprint, listed in `V2_ABSENT_TOKENS`, and has no scripts. Remove the four pairs from `write-network-link-plan/test/fixture.ts:345-348`, the old path from `link-resolution.ts:38` evidence list and the unused path in `run-fixture-network.ts:97`. The `0.1.0` branch parser in `link-resolution.ts` stays (file shapes 3a). No live caller relies on a difference, so nothing is raised.

D12. Loader stop is an ordinary failure (criterion 8).
- `ArtifactLoadStop` reaches the step log as `status: failed` with code, file and field.
- The pilot subroutine docs (`write-satellite-content` SKILL.md:111 and phases, `arch-plan-satellite-network` SKILL.md:63) separate two cases. A loader stop is reported as a failed step, with no operator question. `MISSING_INPUT` stays only for absent handoff inputs.
- content-verify's `chrome_copy_invalid` repair through `write-satellite-batch` is untouched.

D13. One failure path (criterion 5). One rule in `advance-phase.ts`, used by the ordinary, gate and manifest branches. A record with `failure_evidence` blocks close until one of these holds:
- (a) a later record of the same skill in the same blueprint phase completed with no `failure_evidence`, opened after the failed record closed (same-handoff reruns already replace the record);
- (b) `recordExcusedByAcceptance` holds.

Changes:
- The ordinary branch gains (a).
- The gate branch checks every failed record, not only the latest.
- The manifest branch's "any later clean completion" (396-402) and the hard-failure proof (297-311) are limited to the same skill. A different skill's success never supersedes.
- For (b) to be reachable for a HALT or loader stop, `skill-completion.ts` records one non-hard-break triage problem keyed by the dispatch (evidence = the failure text) whenever it writes `failure_evidence` and no attributed problem exists. The existing answer path then accepts it.
- An input-gathering dispatch is any admitted dispatch in the phase other than the failed one. It runs, the failed record stays, and admission's approval, target, user-phase and phase-sequence rules still apply.

D14. `pending-halt` removal (criterion 5). This lands only after U-FAIL's planned close cases pass on the head, in a later commit. It deletes:
- `rules/pending-halt.ts` and its `engine.ts:27` priority;
- `setPendingHalt`, `getPendingHalt`, `clearPendingHalt` and `PENDING_HALT_TTL_MS` (`hook-state-gates.ts`), with their re-exports in `hook-state.ts`;
- `PendingHaltState` and `pending_halt` (`hook-state-core.ts`);
- the `pending_halt` gate type and `pending_halt_ttl_ms` (`gates.ts`, `types/index.ts:109,174`);
- `recordSkillHalt`'s setter call. It still returns the missing-input list for the notice.
- the `advance-phase.ts:600-602` refusal;
- the `select-mockup.ts` `migrateRetiredSignals` pending-halt branch.

Open (design): old state with `pending_halt`. `migrateRetiredSignals` is not on the load path (it runs only inside `admitSelected`), and the state reader does not validate unknown keys, so old state loads without the move. Delete that branch. The `pending_halt` key in old state is ignored.

The pending-halt tests are deleted with `Test-Change` trailers citing admission 3.2: `engine.test.ts:117` (switch its example id), `gates.test.ts`, `hook-syntax.test.ts:125`, `hook-state.test.ts`, `phase-close-obligations.test.ts:219-263`, `phase-advance-decisions.test.ts:639-649`, `retirement-signals.test.ts`, `residue-disposition-branches.test.ts`, `rule-pipeline-order.test.ts:167`, `dispatch-outcome.test.ts:241`, `subagent-stop-handler.test.ts:530`, `browser-policy-hooks.test.ts`, `_locked-mutation-helper.ts` and the harness baseline `skill_halt_sets_pending_halt`. These deletions are implement work in U-HALT, committed with trailers. They are corrections of expectations the design deletes, not new cases.

D15. Existing admission tests contradicted by D1-D3 are changed in the planning commit with `Test-Change` trailers citing admission 1.1 and 1.3:
- the `verified_inputs` describe block (723-1263) and cases 848, 4053, 4138, 6796, `handoff-resolver.test.ts:1639`;
- the existence cases 5482, 5745-5781, 4530, 7200;
- the flatten and provenance cases 4171-4508, 4651, 4829, 4863, 5865, 5896, `validate-handoff-schema-variant-inputs.test.ts:55`, `validate-handoff-schema-landing.test.ts:43`, `apply-change-routes.test.ts:115`.

Each case is deleted when it only asserted the removed rule. It is inverted when its input now has a defined new outcome. `deploy routes pair each route with its own deploy_action` (4302-4320) stays unchanged and green.

D16. Trials (criteria 9, 10).
- Old arm: `--revision 07eda7897` (this leaf's base). New arm: `--revision <candidate head sha>`. Both run from this worktree, kept clean while trials run.
- Per arm: 2 measured trials, run side by side. Then one probe per built-in case (C1, C1b, C2, C3, C4, C5, C6, C7), plus the held-out probe. At most 3 trials run at once (`max_active` and wall budget).
- Held-out: after the candidate head is fixed, a separate reviewer agent writes `implementation/held-out/case.json` and `expected.md`. That reviewer is a fresh general-purpose agent on a model other than the seat's, never the seat that ran trials. Its old-arm probe runs and is labelled before the old total is recorded.
- Labels: a separate reviewer agent labels every round in `implementation/labels-<arm>.md` (cause word plus evidence: requested outcome, rejected artifact, rule, observed result), reading only the ledgers, receipts, git and logs.
- Sequence:
  1. Old arm measured.
  2. Old arm probes, including held-out.
  3. Labels.
  4. Old "form only" total written to `implementation/report.md`.
  5. New arm measured.
  6. New arm probes.
  7. Labels.
  8. Verdict.
- Arithmetic per design "Bar arithmetic". Setup stops are excluded and rerun. `incomplete_evidence` non-empty means the trial is rerun. A `rounds` value is read from the re-collected ledger when the receipt's count is known to undercount (pilot-trials F7).
- C3's actual rounds enter the total. Its acceptance is reported apart.
- Bar: new "form only" total < old, every defect probe (all cases except C3) is `caught` in the new arm, and the labels show no accepted new defect. Old total 0 means the leaf ends failed with its report.
- A case that escapes in the new arm: revert that boundary in the candidate, fix the head, rerun the whole new arm (criterion 10).
- Main commits taken after the old arm starts are listed in the report with the criterion 10 rerun decision.

D17. Existing fixtures that the loaders now reject. `verify-network.test.ts` and `finalize-network.test.ts` write sitemaps that fail `sitemap.schema.json`, empty dilutor lists, and in some cases no persona. Once D9 wires the loaders in, they go red. U-LOAD's A fixes each fixture to a schema-valid file in its own commit. The commit carries a `Test-Change:` trailer citing the schema file as the real source the old fixture contradicts. No assertion changes. Separately, a worker who finds such a red returns a mismatch and does not edit the test.

## Interfaces
- `validate-handoff-schema.ts`: `validateHandoffSchema(handoff, opts)` keeps its signature. New exported `resolveReceivingManifest(skill: string, route: string | null): {kind: 'manifest'; manifest: InputManifest; file: string} | {kind: 'none'}`. It throws `ReceivingContractError {code: 'RECEIVING_CONTRACT_UNLOADABLE'; skill; route; file}`.
- `subroutine-registry.ts`: `readSubroutineInputs(skill, id): {kind: 'inputs'; manifest} | {kind: 'no-inputs'} | {kind: 'missing'; file} | {kind: 'unparseable'; file; cause}`.
- `_shared/libraries/artifact-contract.ts`: `class ArtifactLoadStop extends Error {readonly code: string; readonly file: string; readonly field: string}` and `loadJsonArtifact<T>(path: string, prefix: 'SITEMAP' | 'PERSONA' | 'LINK_PLAN' | 'DILUTORS', parse: (value: unknown, path: string) => T): T`.
- `loadSitemap(path): Sitemap`, `parseSitemap(value, path): Sitemap` (`sitemap-contract.ts`). The same pair exists for `Persona` (`persona-contract.ts`), and for `LinkPlanFile` and `DilutorsFile` (`link-plan-contract.ts`).
- `write-satellite-content/scripts/check-chrome-set.ts <network_config_path> <network_root> <network_id>` exits 0 or exits 1 with `CHROME_SET_INVALID: site=… file=… field=… code=…` lines. It exports `expectedChromeSites(config, ledger): string[]` and `checkChromeSet(args): ChromeSetFinding[]`.
- `advance-phase.ts`: new `recordSuperseded(record, records): boolean`, used by all three branches.

## Waves and units
Wave 1 (parallel, disjoint paths, no shared test resource):
- U-ADM thin admission. Owns:
  - `validate-handoff-schema.ts`, `subroutine-registry.ts`;
  - docs `handoff-drafting.md`, `handoff-schema.md`, `input-resolution.md`, `invoke-contract.md` (verified_inputs lines), `parallel.md`, `kit/input-verification-prompts.md`, `.claude/docs/input-manifests.md`, `.claude/docs/validation.md` (verified_inputs lines).

  Tests: T1 and the D15-changed files. Prereq: none.
- U-FAIL one failure path. Owns `advance-phase.ts` (except the `:600` refusal), and the triage-problem write in `skill-completion.ts` (`recordDispatchSkillFailure` path). Test: T2. Prereq: none.
- U-LOAD loaders, schema and expected work. Owns:
  - `_shared/libraries/artifact-contract.ts`, the three contract modules, `generate-persona.ts` (export);
  - the reader and writer edits in D9;
  - `verify-network.ts`, `finalize-network.ts`, `prepare-briefs.ts`, `network-plan.ts`, `photo-gate.ts`, `generate-sitemap.ts`;
  - D11 deletions, `link-resolution.ts:38`, `run-fixture-network.ts:97`;
  - D12 doc lines in `arch-plan-satellite-network/SKILL.md` and `write-satellite-content/SKILL.md:111`.

  Tests: T4, T5. Prereq: none. The sitemap loader is its first commit (file shapes 2a).

Wave 2:
- U-CHROME chrome gate. Owns `write-satellite-content/verification-gates.json`, `scripts/check-chrome-set.ts`, `subroutines/phases/prep.md`. Test: T3. Prereq: U-LOAD (sitemap loader).
- U-HALT pending-halt removal. Owns every D14 path and its docs (`orchestrator/halt.md`, `state-and-modes.md`, `interaction-checkpoints.md`, `invoke-contract.md:77`, `.claude/workflow/spec.md`, `.claude/docs/architecture.md`, `validation.md:37`, `troubleshooting.md:144`). Prereq: U-FAIL with T2 green on the head (admission 3.3). `invoke-contract.md` is also touched by U-ADM in wave 1, so the wave order keeps paths disjoint.

Wave 3 (serial, shared test resource: the operator's Claude login and the runner checkout):
- U-REP reader-order and read and write table. Owns `implementation/reader-order.md` and `implementation/read-write-table.md`. Prereq: U-ADM, U-LOAD, U-CHROME.
- U-TRIAL paired trials and report. Owns `implementation/report.md`, `implementation/held-out/`, `implementation/labels-*.md`. Prereq: all units, candidate head fixed.

Not serial-solo: wave 1 holds three units.

Docs, one line each:
- the orchestrator docs listed under U-ADM drop `verified_inputs` and existence-at-admission;
- `halt.md`, `invoke-contract.md`, `state-and-modes.md`, `interaction-checkpoints.md`, `spec.md`, `architecture.md`, `validation.md` and `troubleshooting.md` drop `pending_halt` and "until it clears", and `halt.md` states the one failure path;
- `write-satellite-content/SKILL.md` and `prep.md` cover the chrome gate and the affected-site wording;
- `arch-plan-satellite-network/SKILL.md` covers the loader stop wording;
- `.claude/skills/AREA.md` gets one line for `_shared/libraries/artifact-contract.ts`;
- no human doc outside `.claude/docs` is affected.

## Criteria to proof
Commands run from the worktree root.

| # | Boundary and observation | Before to after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | `validateHandoffSchema` on a write-satellite-content prep handoff with every declared input, no `verified_inputs` and absent paths: valid. Missing `network_id`: invalid naming it. `mode: "bogus"`: invalid. A deploy handoff with a foreign `deploy_action`: invalid (existing 4302 case). A second-entry-only required input on a multi-entry route is not required. | refused for `verified_inputs` or path, then admitted | bookkeeping refusals, a widened pin | `bun test ./.claude/hooks/tests/thin-admission.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` | seconds | U-ADM change |
| 2 | A route entry with unparseable frontmatter, or a missing subroutine file: refused `RECEIVING_CONTRACT_UNLOADABLE` naming skill, route and file. A skill with no `inputs:`: admitted. | warn and pass, then named failure | a skipped contract | same T1 command | seconds | U-ADM change |
| 3 | `reader-order.md` lists the six steps' first mutating op and the inputs read before it, each with its loader. C2 probe in the new arm is `caught` at network-plan with `file` = `00-network/citations.json`, and the consumer's `03-ia`/`04-content` hold no file written in that trial. | none, then report plus probe | a write before an input check | U-REP review, plus `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --kind probe --case C2 --revision <head>` | minutes plus 1 hour | U-ADM or U-LOAD change |
| 4 | `check-chrome-set.ts` on a fixture network: one expected site's `chrome.json` missing its `nav_labels` root, so exit 1 naming site, file and field. A valid set exits 0. An extra chrome.json for a site outside `affectedSites` is ignored. An affected site with no file fails `CHROME_COPY_MISSING`. The gate file binds `routes: ["prep"]`, `blocking: true`, with a description holding the defect and the variation. `contracts-verify` accepts it. | no gate, then blocking gate | invalid chrome reaching finalize | `bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | seconds | U-CHROME change |
| 5 | `decide` on recorded state, for ordinary, gate and manifest phases. Each refuses close with a HALT-failed record. Each closes after a later same-skill clean record. Each still refuses after a different skill's clean record. Each closes after operator acceptance of the recorded problem. An admitted other-skill dispatch keeps the failed record. Pending-halt absence: the engine registers no `pending-halt` rule, and `HookStateData` has no `pending_halt`. | pending-halt gate and narrower checks, then one record path | a failure erased or bypassed | `bun test ./.claude/hooks/tests/failure-path-close.test.ts` | seconds | U-FAIL or U-HALT change |
| 6 | Each loader: valid fixture gives a typed value. Missing file gives `<X>_MISSING` with file. Bad field gives `<X>_INVALID` with file and field. `verify-network` with no sitemap stops `SITEMAP_MISSING`. `finalize-network` with no link plan stops `LINK_PLAN_MISSING`. Finalize's dilutors rewrite of an invalid doc stops before writing. Verify with planned pages and an empty manifest fails `VERIFY_PLANNED_PAGES_MISSING` (execution case recorded red first). No affected sites passes. Finalize with planned pages and no evidence fails `FINALIZE_EVIDENCE_MISSING`. | silent tolerance, then named stop | #184-shaped silent pass | `bun test ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts ./.claude/skills/write-satellite-content/test/expected-work.test.ts` | seconds | U-LOAD change |
| 7 | Only `arch-plan-satellite-network/schemas/link-plan.schema.json` exists. No file references the old path. `test:network-link-plan` passes. | two copies, then one | schema drift | same T4 command plus `bun run test:network-link-plan` | seconds | U-LOAD change |
| 8 | A loader stop message has code, file and field and contains neither `HALT:` nor `MISSING_INPUT`. `completeDispatch` on a log `status: failed` with that line gives a notice code other than `HALT`, sets no halt and asks nothing. content-verify still lists `repairs_with: write-satellite-batch`. | n/a, then ordinary failure | operator asked on a file defect | T4 command plus `bun test ./.claude/hooks/tests/failure-path-close.test.ts` | seconds | U-LOAD or U-FAIL change |
| 9 | Paired trials per D16. Receipts, re-collected ledgers, labels and the verdict are in `implementation/report.md`. The old total is recorded before the first new trial's `started_at`. | none, then verdict | an unmeasured merge | runner `trial` commands per D16 | about 20 to 24 hours of trial wall (2 measured plus 9 probes per arm at up to 90 min each, 3 at a time) | criterion 10 |
| 10 | Every new-arm receipt's `consumer_revision` is the same sha. The report lists each main commit taken after the old arm started and whether it reran an arm. | n/a | mixed heads | `jq .consumer_revision implementation/…/trial-receipt.json` via `akrogon run-check` | seconds | any head change |

Restart boundaries: each trial is independent and reruns alone in a fresh evidence directory. The old arm's recorded total is a boundary: it is not recomputed unless criterion 10 reruns the old arm. A held-out case file, once written, is frozen for both arms.

`checks.cheap` covers typecheck. No `merge_checks` or whole-suite requirement is added.

## Planned tests (red at plan time)
The tests are committed on the leaf branch before any product code.
- T1 `.claude/hooks/tests/thin-admission.test.ts` (criteria 1, 2).
- T2 `.claude/hooks/tests/failure-path-close.test.ts` (criteria 5, 8 completion part).
- T3 `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` (criterion 4).
- T4 `.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts` (criteria 6 loaders, 7, 8 message).
- T5 `.claude/skills/write-satellite-content/test/expected-work.test.ts` (criterion 6 readers and expected work).
- D15 changes to existing admission tests.

Red output, 2026-10-17 (setup: `check setup-install: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-setup-install-1792222630138-765558.log`):

- T1 (criteria 1, 2): 4 red, 3 green.
  - Red: satellite prep with no `verified_inputs` and absent paths (refused today); write-content prep second-entry keys (the union requires them today); missing route-entry file and unparseable frontmatter (admitted today, no `RECEIVING_CONTRACT_UNLOADABLE`).
  - Green guards: missing `network_id`, a bad `mode`, a skill with no inputs.
  - It runs on a private `.claude` mirror with temp fixture skills.
  - `check red-thin-admission: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-red-thin-admission-1792223099756-793665.log`
- D15 changed admission tests: 20 red, 407 green. The `deploy_action` pin case passes.
  - The reds are the inverted cases plus 7 tests that now read the first route entry: the default route manifest case, two confirmation-metadata cases, the 200-character id case, two write-content unit dispatch cases, and the shipped-phase sweep. All go green when D1 lands.
  - One case beyond the D15 list was inverted: the proper-noun writing-route case, a second-entry key, which D1 contradicts.
  - `check red-admission-d15: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-red-admission-d15-1792223117899-796631.log`
- T2 (criteria 5, 8): 7 red, 7 green.
  - Red: ordinary same-skill supersede; ordinary, gate and manifest acceptance after a HALT (no triage problem is recorded today); gate different-skill (only the latest record is checked); manifest different-skill (any skill supersedes today); `pending_halt` still set after a HALT.
  - Green guards: the refusals that hold today, and the criterion 8 notice.
  - `check red-failure-path-close: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-red-failure-path-close-1792222867632-778680.log`
- T3 (criterion 4): 6 red. `check-chrome-set.ts` and `verification-gates.json` are absent. `checkVerificationGatesFile` is not exported, so the gate file is read directly.
  - `check red-chrome-gate: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-red-chrome-gate-1792222913368-781291.log`
- T4 (criteria 6, 7, 8): 17 red. 16 fail on the loader modules being absent. 1 fails because the old link-plan copy still exists.
  - `check red-artifact-contracts: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-red-artifact-contracts-1792222913463-781363.log`
- T5 (criterion 6): 5 red, 1 green guard (no affected sites passes).
  - Zero-page execution case: today verify exits 0 on an empty weave manifest while the link plan plans pages, writing one repair entry.
  - Verify with no sitemap exits 0 (the catch swallows it).
  - Finalize with no evidence, and with no link plan, exits 0 with "1 pending".
  - The dilutor swap over an invalid `dilutors.json` rewrites the file.
  - `check red-expected-work-2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-red-expected-work-2-1792223018546-788930.log`

## Risks
- R1. Global admission thinning (N-e): a non-pilot skill whose script writes before reading a now-unchecked input. Its first symptom is a later loader or read error. U-REP lists the non-pilot boundaries it found with existence checks removed.
- R2. Trial cost: about 22 trials at $15 to $26 each, roughly $330 to $570, beyond the approved "~$105" for the 4 measured trials alone. The brief requires the probes, so this is no blocker. The report states actual spend.
- R3. Base `07eda7897` already carries outcome-delivery and block-ledger, so the old arm's evidence is complete.
- R4. Agent variance (pilot-trials report): real stops count as rounds. The reviewer labels them, and a time-out counts as machine or environment.
- R5. Upstream `phase-sequence` refuses `write-satellite-batch` during content-verify (pilot-trials report:108). This hits both arms the same way. Fixing it is outside this leaf.

## Open limitation
- N-d: new loader codes appear as `failed`, not `loader-stop`, in the run ledger.
- Readers outside the segment keep their private readers (D9).

## Implementation notes (2026-10-17)

- IN-1 refines D9: the peer persona read in `network-plan.ts` `peerState` stays on its version-aware read. Peers may be schema 1.0.0 with no `editorial_identity`, which the 1.1.0 loader rejects; file shapes 3a keeps existing version handling. The planned persona's own read (`drawPersona`) and its pre-write parse go through the loader.
- IN-2 refines D17: existing test fixtures that write sitemaps, personas, link plans or dilutors the writer schemas reject are corrected by A in their own commits with `Test-Change` trailers citing the schema rule. Real files always pass these schemas because their writers validate before writing. This covers `prepare-briefs`, `content-batch-negative`, `page-kind-brief-fields`, `readable-outbound-links-e2e`, `question-records`, `photo-gate` and the `write-network-link-plan` examples loop, beyond the two files D17 named.
- IN-3 corrects D1's route list: multi-entry routes also include `dev-lens-connector` default, `dev-build-astro` offer-data-extraction-prep and `arch-discover-providers` default. D1's rule is unchanged. Existing cases that asserted a later entry's required input are corrected with `Test-Change` trailers citing admission 1a.1 ("builds no union of subroutine inputs across a route").
- IN-4 refines D13: "later" means opened after the failed record completed. A fixture whose rerun opens before the failure closed is corrected with a trailer citing D13.
- IN-5 refines D9: `generate-sitemap.ts` keeps its two-field persona read (`persona_id`, `brand_archetype`). In the segment, `network-plan.ts` already loads the planned persona through `loadPersona` before drawing the sitemap, so a second load is a duplicate (file shapes 2a). A stricter read would change the sitemap seed of the `question-records` and `acceptance` fixtures.
- IN-6 refines D16 and criterion 3 under N-d: the merged collector sets `file` and `code` only for `PROVIDERS_SCHEMA_INVALID` and `CHROME_PLAN_INVALID` (`satellite-trial-ledger.ts:168-177`); any other failed step is recorded with `code: null, file: null`, so the receipt judge (`satellite-trial-cases.ts:216-228`) returns `undecided`, never `caught`, for it (seen on the old-arm C2 probe, `PLAN_CITATIONS_INVALID` in the step log). A probe counts as caught when its receipt says `caught`, or when it says `undecided` and the label reviewer finds, in that trial's step log, a failed step naming the planted file (or unit) with its code before any downstream step accepted the planted input. The same rule applies to both arms. Criterion 3's `file` = `00-network/citations.json` is read from that log. `escaped` stays the receipt's judgement.
- IN-7 refines D5: U-REP marked network-plan and content-finalize ORDER NOT SHOWN, so A moved their input checks ahead of the first write (`68bfc8005`, brief-7). The candidate head is `68bfc8005`. The held-out case was written at `8cc3daf15`, before that commit; the case does not read code and stays frozen.
