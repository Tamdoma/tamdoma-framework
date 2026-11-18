# Leaf review E: installed-site-recovery

## redirect-region

The `Open for the plan:` settles now: the verifier reads the region from the file's markers, then compares the marked lines against the map recomputation it already does (`buildApprovedContext` and `expectedForms` in `verify-redirect-continuity.ts`). Recomputing the physical region from the map cannot work, because criterion 4 requires telling a region line apart from an identical foreign line outside the markers, and the verifier's inputs carry no `pages_root` to re-derive slash variants from source routes. Markers are the writer's half of the shared definition; recomputation is the parity half. No other disagreement.

## redirect-rebuild-route

Two Opens settle. `output_path` is not needed: required inputs come from the selected route's subroutine frontmatter (that is where #676's four refusals came from, `build-verify.md:9-31` via `validate-handoff-schema.ts:888`), so `phases/rebuild.md` declaring only `project_path` is sufficient, and the build writes inside that project. Criterion 4's proof command exists and is not `skills:scan`: `contracts-verify.ts:5-7` refuses extension phases whose routed-skill routes are missing or undeclared, run as `contracts:verify` (`package.json:10`). The gates consumer claim also verifies: every gate in `verification-gates.json` carries `routes`, so `gateBindingMatches` (`verification-gates.ts:402-404`) returns false for `rebuild` and the runner skips it (line 575).

## build-origin-recovery

The Open settles: a grep over `.claude` for `has no .build-published.json record` returns only `verification-gates.ts:313` itself. Nothing parses the wording, and no test pins it.

One disagreement: the design's fallback proof for criterion 3, running the integration's `astro:build:done` hook on a temp directory, cannot meet the criterion as written. It proves the record is written, not that "the same gate then binds `dist_root`", because binding also requires the record's `built_at` to fall inside the dispatch window (`resolveGateDistRootUncached`, the predates-dispatch branch). Criterion 3 needs one case at the gate-runner boundary in `verification-gates.test.ts`, with the fixture built after the window opens.

## walk-rewind

The first Open settles: the checked tuple writers already share one home. `enter-blueprint.ts:17` imports `enterBlueprintChecked` and `reconcile-phase.ts:18` imports `reconcileChecked`, both from `../../hooks/infrastructure/hook-state`. A `rewindChecked` beside them keeps the pattern, and `rewind-phase.ts` stays a thin CLI like its siblings. Criterion 4 is meetable inside the Owned list: `phase_reset` occurs in exactly four files under `.claude` (`validate-phase-sequence.ts`, `enforcement/rules/phase-sequence.ts`, `invoke-contract.md`, `interaction-checkpoints.md`), all owned or named. No other disagreement.

## accepted-residue-close

One unstated constraint decides where the printed command may go: `record-residue-acceptance.ts` stdout is parsed as JSON today (`check-residue-acceptance.test.ts:79`, `JSON.parse(run.stdout)`). A recheck command printed as an extra stdout line breaks that parser and the runbook flow at `residue-triage.md:38`. The design should state the channel now: a field in the existing JSON summary or a stderr line. Criterion 1 is meetable either way, but an implementer following the design's "print" literally will break an existing case that still catches real acceptance bugs. No other disagreement: the excuse can key obligations to problems because `triageProblemId` is a deterministic hash of kind, location, obligation and evidence revision (`residue-triage.ts` `makeProblem`), so a re-read log reproduces the same ids the acceptance recorded.

## shared-pack-recovery

The design cannot meet criterion 4 as written. It says the new command uses `readPromotionRecord` from `shared-promotion.ts`, but that function is not exported (`shared-promotion.ts:223`, plain `function`), and it folds an absent file, an unparsable file and a non-mapping file into the same null (lines 223-244). A command built on it cannot refuse a malformed record while archiving an absent one. The leaf's Owned list must include exporting an absent-versus-malformed distinction from `shared-promotion.ts` itself (file presence read separately from parse), and the record-less refusal branch at lines 390-402 needs the same split so it names the command only for the absent case. No other disagreement.

## main-session-writes

The Open settles with one rule still to state. A window exposes no skill name: `DeclaredOutputWindow` (`hook-state-core.ts:342-352`) carries `handoff_path` and paths only, so the matched window's skill comes from reading that handoff's skill field, then `isInlineSkill` (`skill-registry.ts:482`). `matchDeclaredOutputWindow` returns a boolean over all live windows, so the validator needs a variant returning the covering windows. When two live windows cover one path, one inline and one forked, neither the Taken text ("that window's dispatch skill") nor the design says which governs. State it in the leaf before planning: admit the main caller only when every covering window is inline, which is the reading that keeps B's concurrent-fork case closed. No other disagreement; the `{version, decisions: []}` literal matches the mapping-decisions schema's only two required keys.
