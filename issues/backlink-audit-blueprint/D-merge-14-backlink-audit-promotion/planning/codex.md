# Position

Codex recommends approving [14] only after the planning brief is tightened into an execution contract that matches the live backlink skill, not just the original scaffold. The current direction is correct: [14] should finish the blueprint by wiring the four phases, creating `finalize/promote-deliverable`, enforcing the hard non-promotion rules, and proving the whole pipeline with the [05] fixture set. The risk is not the direction; the risk is letting old scaffold language or older seven-artifact assumptions survive into implementation.

The promotion path should be curated and explicit. `finalize/promote-deliverable` must promote exactly the nine canonical analytical artifacts:

- `report-team.md`
- `report-client.md`
- `findings.json`
- `classification.csv`
- `cluster.csv`
- `competitor-benchmark.csv`
- `diff.json`
- `link-grades.json`
- `toxic-links-summary.json`

Everything else in the run remains run-local. That means the three disavow files, `raw/toxic-links.csv`, `pass-2-note-team.md`, `pass-2-note-client.md`, `manifest.json`, and the `raw/` tree are exclusions, not forgotten leftovers. This matters because the promoted pack becomes the prior pack for `analysis/diff-vs-prior-run`; it must be complete enough for the next run to diff, but clean enough that a user never mistakes disavow artifacts for promoted client/team deliverables.

The implementation should treat promotion as its own strict transaction rather than relying on "copy whatever is in the run folder." The subroutine should resolve `site_slug` and the run root from the manifest, verify every required promoted artifact exists before changing the target, stage the curated artifact set, replace the target only after verification, and roll back to the previous target state on any failure. The target is:

```text
.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/
```

The plan should call out an important framework-fit detail: the existing shared promotion automation promotes canonical deliverable roots from `.spec/workspaces/<workspace>/deliverables/<category>/<name>/` to `.spec/shared/deliverables/<category>/<name>/`. That mechanism is useful context, but it is too broad to be the only contract here unless the implementation stages one curated site-specific pack and verifies the `<site-slug>` contents explicitly. [14] should not broaden the shared-promotion framework just to solve this blueprint. Keep the special filtering logic inside `finalize/promote-deliverable`.

Phase wiring should replace the blueprint scaffold dispatch comments with ordered subroutine lists. The live skill table already contains the relevant leaves, including late additions from [15] and [16]. The planning synthesis should make these non-optional:

- `prep/justification-gate` belongs in `backlink-preflight` after `prep/target-resolution`.
- `data/ahrefs-backlinks-pull` belongs in the API-mode `backlink-pull` sequence between referring-domain pull and competitor discovery support.
- `analysis/toxicity-tiering` belongs in `backlink-analysis` after anchor clustering and before downstream benchmark/detector/report consumers.
- `analysis/ahrefs-spam-signals` belongs in `backlink-analysis` after the patent topicality detector and before disavow build.
- `analysis/disavow-tail-build` still runs before report rendering and validation, but all three disavow outputs remain run-local.

The blueprint constraints block should not be decorative. Each constraint should be tied to an enforcing surface: preflight doctors for source validity, validators for report restrictions, `diff-vs-prior-run` for the canonical-pack rule, `justification-gate` and report renderers for caveat banners, and `promote-deliverable` for artifact inclusion/exclusion. If a constraint cannot be mapped to a subroutine or validator, it should either become a concrete verification item or be removed from the implementation contract.

The smoke acceptance should be more than a happy-path fixture run. Codex recommends the planning synthesis require four smoke variants because each one protects a different contract:

- Clean CSV smoke: fixture input runs through preflight, pull, analysis, validation, review auto-approval, and promotion; all nine canonical artifacts land; no excluded artifacts land.
- Poison report smoke: inject `Branded 35-55%` before validators; validators fail; promotion does not run; the canonical target remains unchanged.
- Unjustified override smoke: `disavow_justification.status == "unjustified-with-override"` still produces disavow files with caveat banners, reports surface the caveat, validators clear, and promotion still excludes disavow artifacts.
- Cumulative smoke: simulate a second run with a prior canonical pack and prior disavow source; `disavow-cumulative.txt` unions correctly but remains run-local.

Codex also recommends a lightweight registry verification step. After creating `subroutines/finalize/promote-deliverable`, run the repository's subroutine registration/update path and verify every subroutine named in the blueprint resolves through the backlink skill table. This should explicitly include `prep/justification-gate`, `data/ahrefs-backlinks-pull`, `analysis/toxicity-tiering`, `analysis/ahrefs-spam-signals`, and `finalize/promote-deliverable`.

# Recommended Direction

Proceed with [14], but synthesize the planning brief before implementation so the main body reflects all addendum changes. The final planning decision should:

1. Define `finalize/promote-deliverable` as a curated, transactional promotion subroutine with a fixed nine-artifact allowlist and a fixed exclusion list.
2. Update `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` from scaffold dispatch prose to ordered phase wiring.
3. Preserve the existing four-phase shape and the two checkpoints: preflight checkpoint and review checkpoint with `actor: user`.
4. Fill the blueprint constraints block with enforceable constraints only, and name the enforcing subroutine or validator for each.
5. Require clean, poison, unjustified override, and cumulative smoke variants against the fixture surface.
6. Require subroutine registry verification after `promote-deliverable` is added.

# Risks

Highest risk: leaking disavow artifacts into the canonical pack. This is both a product risk and a workflow risk. Users may treat promoted shared deliverables as approved client/team artifacts; disavow files need separate human judgment and should remain raw-run artifacts.

Second risk: partial promotion corrupting the prior pack. If `findings.json`, `diff.json`, `link-grades.json`, or `toxic-links-summary.json` are missing while reports are present, the next run can produce a misleading diff or fail late. The promotion subroutine should fail before target mutation when any of the nine artifacts is absent.

Third risk: stale phase wiring. The current blueprint file is still scaffold-level and omits concrete subroutine lists. The live skill has grown beyond the original plan with `prep/justification-gate`, `data/ahrefs-backlinks-pull`, `analysis/toxicity-tiering`, and `analysis/ahrefs-spam-signals`; implementation must wire the current table, not the earlier sketch.

Fourth risk: using the shared promotion automation at the wrong granularity. Existing automation thinks in deliverable roots, while this issue needs site-slug-specific, curated artifact promotion. The implementation should either stage exactly the curated site pack before invoking shared promotion semantics or perform the site-specific transaction directly inside `promote-deliverable`.

Fifth risk: validators appearing in the plan but not proving phase blocking. The poison smoke is mandatory because a clean pass only proves valid reports can pass; it does not prove invalid reports block promotion.

# Simpler Alternative

The tempting simpler alternative is to promote the whole run folder and let downstream users ignore unwanted files. Reject it. It violates the explicit disavow exclusion and turns raw audit state into shared deliverable state.

A narrower simpler alternative is to ship only the phase wiring and defer promotion. Reject it for this issue because [14] is the final integration point; without promotion, the blueprint is still not end to end and [10]'s prior-pack path remains unproven.

The acceptable simplification is to keep implementation documentation lightweight: make `promote-deliverable/SUBROUTINE.md` the contract, avoid adding new framework-level promotion abstractions, and verify with fixture smoke plus registry checks.

# Checklist

- [ ] Planning synthesis reconciles the main brief with late [15] and [16] addenda.
- [ ] Promotion allowlist contains exactly nine artifacts.
- [ ] Promotion exclusion list names all three disavow files, `raw/toxic-links.csv`, pass-2 notes, `manifest.json`, and `raw/`.
- [ ] Promotion contract verifies all nine inputs before target mutation.
- [ ] Promotion rollback restores the previous target state on failure.
- [ ] Blueprint preflight phase includes `prep/input-source-select`, `prep/target-resolution`, source-specific doctor, and `prep/justification-gate`.
- [ ] Blueprint pull phase includes API-mode anchors, referring domains, backlinks, competitor discovery, competitor pull, and final CSV normalisation; CSV mode normalises fixture files only.
- [ ] Blueprint analysis phase includes classification, clustering, toxicity tiering, benchmark, patent detectors, spam signals, service coverage, temporal sanity, diff, disavow build, both renderers, and both validators in dependency order.
- [ ] Review phase remains a user checkpoint and runs `finalize/promote-deliverable` only after approval.
- [ ] Constraints block maps every constraint to an enforcing subroutine, validator, or verification step.
- [ ] Clean smoke proves reports, disavow outputs, validators, and nine-artifact promotion.
- [ ] Poison smoke proves validator failure blocks promotion.
- [ ] Unjustified override smoke proves caveat banners render while disavow artifacts remain unpromoted.
- [ ] Cumulative smoke proves cumulative disavow union works while the cumulative file remains run-local.
- [ ] Registry verification confirms every named phase subroutine resolves, including `finalize/promote-deliverable`.

## Rebuttal Addendum

Claude and Codex are aligned on the main planning decision: [14] should not ship as a light wiring pass. It needs the nine-artifact promotion contract, the expanded disavow/raw exclusions, the late [15]/[16] phase inserts, enforceable constraints, and smoke coverage that proves both success and blocking behavior. I agree with Claude that the final synthesis should adopt four smoke variants, target-only dispatch verification for `analysis/toxicity-tiering`, explicit registration checks, and a non-decorative constraints block.

I recommend three corrections before synthesis.

First, the preflight order in Claude's proposed wiring should be adjusted to match the live `phases/whole-skill-setup` contract. The current setup subroutine initializes the manifest, runs `prep/input-source-select`, then `prep/target-resolution`, then the source-specific doctor, then `prep/justification-gate`. Claude's order places both source doctors before `target-resolution`. That order risks diverging from the already-shipped setup surface and from the manifest fields later phases trust. The synthesis should use:

```text
prep/input-source-select
prep/target-resolution
prep/ahrefs-credentials-doctor OR prep/csv-ingest-doctor
prep/justification-gate
```

Second, Claude's cumulative smoke wording has an internal contradiction. The whole promotion contract says all disavow files remain raw-run artifacts and are never promoted. The cumulative smoke cannot therefore "read prior canonical pack's disavow.txt" unless the plan silently violates its own exclusion rule. The synthesis should keep the cumulative smoke, but change the source of prior disavow data to a prior raw run path recorded in manifest or smoke setup. The promoted canonical pack remains the prior analytical pack for `diff-vs-prior-run`; the prior disavow source remains raw-run state.

Third, Claude's "hard-fail on unknown files in the run folder" is a useful anti-leakage instinct, but it should be scoped. A blanket recursive unknown-file fail across the entire run folder could turn harmless execution metadata, logs, or future raw evidence files into promotion blockers even though the promotion operation is supposed to move a fixed allowlist and exclude known raw/audit artifacts. The better rule is: `promote-deliverable` must promote only the nine allowlisted files, must explicitly verify the known exclusions are absent from the target, and may hard-fail on unknown top-level deliverable-like files in the candidate promotion scope. It should not inspect `raw/**/*` as a set of unknowns after `raw/` has already been explicitly excluded.

I would also keep Codex's framework-fit caution in the synthesis. Existing shared promotion automation works at deliverable-root granularity; [14] needs site-slug-specific curated promotion. Claude's staging model is compatible with that, but the plan should state the boundary clearly: do not broaden framework-level promotion machinery unless implementation evidence proves it is necessary. Keep the filtering and rollback contract local to `finalize/promote-deliverable`.

With those corrections, Claude's expanded checklist is stronger than the original planning brief and should be merged into the synthesized plan. The merged path should adopt Claude's specificity on smoke variants, constraints, excluded-artifact verification, and target-only dispatch, while preserving Codex's narrower stance on live setup order, raw disavow provenance, and avoiding framework-wide promotion changes.

## Addendum Log

- 2026-05-04: Codex rebuttal addendum written against Claude's independent planning position. Codex agrees with the expanded four-smoke, nine-artifact, target-only dispatch, and enforceable-constraints direction, but asks synthesis to correct preflight order, cumulative-smoke disavow provenance, and the scope of unknown-file hard-fail behavior.
- 2026-05-04: Codex independent planning position written from `planning/plan.md` and live repo surfaces. Position recommends curated transactional promotion, full late-addition phase wiring, enforceable constraints, four smoke variants, and registry verification before implementation approval.
