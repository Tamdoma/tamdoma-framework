# Position

The promotion sub-issue is where the entire 14-issue tree is integrated. Every prior sub-issue produces components; this one wires them and proves they work end to end. The two highest-stakes decisions are the canonical artifact list (which becomes the contract every future blueprint version must respect) and the disavow-exclusion enforcement (because it's both a hard rule and easy to silently regress).

I take three positions:

1. **Promotion is transactional. All seven artifacts move or none do.** Partial promotion produces incoherent prior packs that break [10]'s diff on the next run. The transactional pattern is: stage all moves, verify all completed, then atomically commit (or roll back). On rollback, the target path returns to the prior canonical pack untouched — which is the right semantics, because "the prior canonical pack" is a real thing that future runs will diff against.

2. **The smoke run has two passes: clean and poison.** Clean smoke proves the pipeline works end to end. Poison smoke proves the validators actually fail when they should — by injecting "Branded 35-55%" into the rendered client report and confirming the source-citation check fails the phase. Skipping the poison case means we ship a pipeline that "passed all tests" but might not catch the very failure mode the validators exist to catch.

3. **Disavow exclusion enforcement is structural, not convention.** The promotion subroutine's contract names the exclusion list explicitly. The smoke run's verification step grep's the canonical pack for `disavow.txt` and hard-fails if found. A future regression that inadvertently includes `disavow.txt` in the promotion list is caught by the smoke run. The exclusion now extends to all THREE disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`) plus `raw/toxic-links.csv` (the per-link CSV is internal to the run and feeds [11]; only the aggregate `toxic-links-summary.json` promotes).

4. **The canonical artifact list grew to nine, not seven.** The original list (report-team.md, report-client.md, findings.json, classification.csv, cluster.csv, competitor-benchmark.csv, diff.json) is now joined by `link-grades.json` (from [15]) and `toxic-links-summary.json` (from [16]). The transactional contract still holds: nine artifacts move or none do. The order of declaration matters — it becomes the contract every future blueprint version must respect.

5. **Phase wiring grew with the methodology back-edits.** Preflight gains `prep/justification-gate` (5th subroutine; non-blocking). Analysis gains `analysis/toxicity-tiering` (target-only, between anchor-cluster-keywords and competitor-benchmark) and `analysis/ahrefs-spam-signals` (target + competitors, between patent-source-topicality and disavow-tail-build). The constraints block tracks both inserts. Phase wiring is part of the blueprint markdown; reorders require a blueprint version bump.

6. **The smoke run has four passes now, not two.** Clean smoke (pipeline works); poison smoke (validators fail when they should). Plus: unjustified-smoke (when `disavow_justification.status != "justified"`, all three disavow files render with caveat banner AND both rendered reports surface the banner) and cumulative-smoke (a second simulated run reads the prior canonical pack's disavow.txt and unions correctly into disavow-cumulative.txt; first-run cumulative equals per-domain). Skipping any pass leaves a known regression class uncovered.

The trap on this sub-issue is treating phase wiring as plumbing. It's the canonical contract — the order of subroutines per phase determines run-over-run reproducibility, the diff stability, and which findings appear in which report. Get the order wrong and the same input produces different findings across runs. Document the order, lock it in, and treat reorders as breaking changes.

A second trap: assuming the disavow exclusion is the only non-promotion rule. The exclusion list is the canonical contract; the promotion test injects each excluded artifact and verifies non-promotion for ALL of them — the three disavow files, both pass-2 notes, manifest.json, the entire raw/ folder, and `raw/toxic-links.csv` specifically (per [16]'s methodology contract).

# Recommended Direction

**Promotion subroutine** (`finalize/promote-deliverable/SUBROUTINE.md`):

```yaml
artifacts_to_promote:                         # nine artifacts
  - report-team.md
  - report-client.md
  - findings.json
  - classification.csv
  - cluster.csv
  - competitor-benchmark.csv
  - diff.json
  - link-grades.json                          # from [15]
  - toxic-links-summary.json                  # from [16]

artifacts_explicitly_excluded:
  - disavow.txt                  # per-domain disavow, NEVER promoted
  - disavow-tld-aggressive.txt   # TLD-collapsed disavow, NEVER promoted
  - disavow-cumulative.txt       # cumulative disavow, NEVER promoted
  - raw/toxic-links.csv          # per-link CSV from [16], stays in raw/
  - pass-2-note-team.md          # audit artifact, stays in raw/
  - pass-2-note-client.md        # audit artifact, stays in raw/
  - manifest.json                # run-internal, stays in raw/
  - raw/**/*                     # entire raw folder stays put

source_paths:
  run_root: seo/<site-slug>/backlink-pulls/<timestamp>/
  artifact_paths: <run_root>/<artifact-name>

target_path:
  .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/

transactional_contract:
  Step 1: Confirm all nine artifacts present at source. Block on missing.
  Step 2: Compute target path. Confirm site_slug in manifest matches target derivation.
  Step 3: Stage moves (write to target/.staging/ first).
  Step 4: Verify all nine landed at target/.staging/.
  Step 5: Atomic flip: replace target/<artifact> with target/.staging/<artifact>; remove .staging/.
  Step 6: Verify target now has all nine. Block on any missing.
  Step 7: Verify target does NOT contain any excluded artifact (grep for the three
          disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json). Hard-fail
          on any unexpected presence.
  Step 8: Roll back if any step fails. Roll back means: restore target to its pre-promotion state.

failure_modes:
  - missing-source-artifact (block, no changes to target)
  - target-locked (block)
  - staging-incomplete (roll back staging, no changes to target)
  - flip-failed (roll back staging, restore target to prior state)
  - excluded-artifact-leaked (hard-fail; target still rolled back)
```

**Phase wiring** (canonical order in `backlink-portfolio-audit.md`):

```yaml
backlink-preflight:
  checkpoint: true
  order:
    - prep/input-source-select
    - prep/ahrefs-credentials-doctor    # API mode only; CSV mode skips
    - prep/csv-ingest-doctor             # CSV mode only; API mode skips
    - prep/target-resolution             # writes target_site_tokens, toxicity_window_days
    - prep/justification-gate            # warn-and-record; never blocks

backlink-pull:
  checkpoint: false
  order:
    # API mode:
    - data/ahrefs-anchors-pull           # API mode only
    - data/ahrefs-referring-domains-pull # API mode only
    - data/ahrefs-backlinks-pull         # API mode only (per-link, from [15])
    - analysis/competitor-discovery      # API mode only
    - data/ahrefs-competitor-pull        # API mode only
    # both modes:
    - data/csv-normalise

backlink-analysis:
  checkpoint: false
  order:
    # classify target + each competitor:
    - analysis/anchor-classification
    - analysis/anchor-cluster-keywords
    # toxicity tiering (TARGET-ONLY; not dispatched on competitors):
    - analysis/toxicity-tiering          # from [16] — produces raw/toxic-links.csv
    # benchmark:
    - analysis/competitor-benchmark
    # patent detectors (target + each competitor):
    - analysis/patent-surge-detection
    - analysis/patent-context-fingerprint
    - analysis/patent-source-topicality
    - analysis/patent-branded-share
    # vendor-signals grader (target + each competitor):
    - analysis/ahrefs-spam-signals       # from [15] — produces LinkGradeFinding[]
    # coverage:
    - analysis/service-page-coverage
    # sanity check (postcondition):
    - validation/temporal-distribution-sanity
    # diff:
    - analysis/diff-vs-prior-run
    # disavow (consumes toxic-links.csv PRIMARY + LinkGradeFinding critical AUGMENTER + topicality AUGMENTER):
    - analysis/disavow-tail-build        # produces three disavow files
    # rendering:
    - report/render-team-report
    - report/render-client-report
    # validators (both reports independently, across five kits):
    - validation/source-citation-check
    - validation/anti-ai-smell

backlink-review:
  checkpoint: true
  actor: user
  order:
    - finalize/promote-deliverable       # only on user approval
```

`analysis/toxicity-tiering` runs target-only — the runner's dispatch reads `scope` from the per-subroutine contract and skips it on competitor passes. `analysis/ahrefs-spam-signals` runs target + competitors (mirrors patent-detector dispatch). `analysis/disavow-tail-build` runs target-only (consumers of disavow are target-scoped).

**Constraints block** (filled in `backlink-portfolio-audit.md`):

```markdown
## Constraints

1. API mode requires credential-and-quota dry run; cannot be skipped on caller convenience.
   Quota threshold accounts for anchors + referring-domains + backlinks pulls.
   Enforcement: prep/ahrefs-credentials-doctor.
2. No percentage-target prescriptions in deliverables. Output is pattern-risk findings.
   Enforcement: validation/source-citation-check (negative-rule pass).
3. No SEO-blog primary sources in any kit. Blogs admissible only when they cite a
   patent or a published study with sample size, and only as commentary.
   Enforcement: kit content review (manual) + validation/source-citation-check.
4. Spam bucket is always broken out separately. Never folded into Branded, Naked URL,
   Exact Match, or Generic.
   Enforcement: analysis/anchor-classification (5-bucket contract).
5. Diff vs prior run uses only the existing canonical-pack path at
   `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`. No parallel registry.
   Enforcement: analysis/diff-vs-prior-run.
6. All three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`,
   `disavow-cumulative.txt`) write to the raw folder. NEVER promoted. NEVER copied
   to the canonical pack. `raw/toxic-links.csv` (per-link CSV from [16]) also stays
   in raw; only the aggregate `toxic-links-summary.json` promotes.
   Enforcement: finalize/promote-deliverable exclusions list + Step 7 grep.
7. Both reports must clear both validators independently. Skipping the team report
   from validation is a regression.
   Enforcement: validation/source-citation-check + validation/anti-ai-smell.
8. Kit refresh is manual every six months. No automated kit-update path in this blueprint.
   Enforcement: documentation; not code.
9. `target_site_tokens` (per-target vocabulary for [16]) is mandatory. Empty block
   blocks the phase at preflight.
   Enforcement: prep/target-resolution.
10. The justification gate is non-blocking. When `disavow_justification.status !=
    "justified"`, all three disavow file headers AND both rendered reports surface
    an explicit caveat banner.
    Enforcement: prep/justification-gate (record) + analysis/disavow-tail-build
    (banner) + report/render-* (banner).
11. Master-cumulative warning is baked into all three disavow file headers
    ("A new upload to GSC REPLACES the entire previous disavow").
    Enforcement: analysis/disavow-tail-build.
12. Tier vocabulary (Tier 0/1/2/3 from [16]) is fixed and distinct from severity
    (info/low/medium/high/critical from [08]) and grade (clean/low/medium/high/
    critical/ungraded from [15]). Reports show all three with explicit labels.
    Enforcement: analysis/toxicity-tiering + analysis/ahrefs-spam-signals + report/render-*.
13. `toxicity_window_days` defaults to 90 (quarterly cadence). Per-target manifest
    may override before phase start.
    Enforcement: prep/target-resolution.
```

**Smoke run plan:**

```yaml
clean_smoke:
  setup: kit/fixtures/canonical-pull/, mode=user-csv, justification=justified
  steps:
    1. Drop fixture's raw files into a fresh run folder; manifest carries
       target_site_tokens populated and disavow_justification.status="justified".
    2. Invoke blueprint. preflight checkpoint clears (auto in smoke).
    3. Run pull phase: csv-normalise produces BacklinkPull (with links array).
    4. Run analysis phase to completion (including toxicity-tiering and ahrefs-spam-signals).
    5. Confirm files exist:
       - <run>/findings.json
       - <run>/report-team.md
       - <run>/report-client.md
       - <run>/classification.csv
       - <run>/cluster.csv
       - <run>/competitor-benchmark.csv (or empty if no competitors)
       - <run>/diff.json (with baseline=true on first run)
       - <run>/link-grades.json (from [15])
       - <run>/toxic-links-summary.json (from [16])
       - <run>/raw/toxic-links.csv (NOT promoted)
       - <run>/disavow.txt (per-domain; NOT promoted)
       - <run>/disavow-tld-aggressive.txt (NOT promoted)
       - <run>/disavow-cumulative.txt (NOT promoted; baseline content equals per-domain)
       - <run>/pass-2-note-team.md
       - <run>/pass-2-note-client.md
    6. Confirm both validators cleared (resolution against all five kits).
    7. Review checkpoint approves (auto).
    8. promote-deliverable runs.
    9. Verify canonical path has exactly the nine promotable artifacts.
    10. Verify all three disavow files did NOT promote (still at raw path).
    11. Verify raw/toxic-links.csv did NOT promote.
    12. Verify pass-2 notes did NOT promote.
    13. Verify manifest.json did NOT promote.
    14. Verify NO caveat banner in either rendered report (justification=justified).

poison_smoke:
  setup: same as clean_smoke
  injection: after report-client.md is rendered but before validators run, append the line
             "Industry standard is Branded 35-55%, Naked URL 15-25%."
  expected:
    - validation/source-citation-check fails on client report.
    - phase blocks. Review checkpoint never reached.
    - promote-deliverable does not run.
    - canonical path remains in its prior state (untouched).

unjustified_smoke:
  setup: kit/fixtures/canonical-pull/, mode=user-csv, justification=unjustified-with-override
  steps:
    Same as clean_smoke through step 5, but with disavow_justification.status set to
    "unjustified-with-override" and evidence "none".
  expected:
    - All three disavow files render WITH explicit caveat banner in headers
      (referencing Mueller's stance and the override).
    - report-team.md surfaces caveat banner above the [15] vendor-signals and
      [16] 4-tier sections.
    - report-client.md surfaces caveat banner above Recommended actions.
    - Validators clear (caveat banner is allowed prose).
    - promote-deliverable runs and promotes all nine artifacts.
    - All three disavow files remain in raw/ (banner does not change non-promotion).

cumulative_smoke:
  setup: simulated second run after a successful clean_smoke
  steps:
    1. Take clean_smoke's promoted canonical pack as the prior pack.
    2. Drop a new fixture (slightly different toxic-links seed) into a fresh run folder.
    3. Invoke blueprint through analysis phase.
    4. analysis/disavow-tail-build reads prior canonical pack's disavow.txt and
       unions it with this run's per-domain output.
  expected:
    - <run>/disavow-cumulative.txt contains union, deduped by lowercase host,
      sorted by section (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated).
    - Header note: "Cumulative file. Submitting REPLACES all prior disavow rules at GSC.
      Includes <N> prior entries plus <M> new entries from this run."
    - Per-domain disavow.txt does NOT include prior entries (this-run-only).
    - Validators clear.
    - promote-deliverable runs; all three disavow files still excluded from canonical pack.
```

# Risks

- **Phase wiring drift across runs.** A maintainer reorders subroutines for "performance" or "readability." Same input, different output. Mitigation: phase wiring is part of the blueprint markdown; changes require a blueprint version bump. The smoke run after wiring change confirms identical fixture → identical output.

- **Disavow exclusion regression.** A future seed adds "wait, also promote disavow.txt for archival." Mitigation: smoke run verification step is a structural test that catches the regression in CI. The exclusion is in the subroutine contract, not just convention.

- **Transactional rollback complexity.** Rolling back staged moves is fiddly across filesystems with different atomicity guarantees. Mitigation: stage to `target/.staging/`, verify, then atomic rename. On any failure, delete `.staging/`. If atomic rename fails partway, the previous canonical pack is still intact at `target/`.

- **Site-slug normalisation drift between [04] and [14].** Same target produces different slugs across phases. Mitigation: site_slug is computed once in [04] and read from manifest by all later phases including promotion. Verification step asserts the slug matches.

- **CSV mode pull-phase ordering.** CSV mode skips four pull subroutines. The phase wiring documents `(API mode only)` vs `(CSV mode only)` per subroutine; the dispatch in the phase runner reads `input_source` from manifest and skips appropriately. Mitigation: explicit dispatch documentation prevents the runner from getting confused.

- **Smoke run flakiness on pass-2.** Pass-2's self-prompted check has some inherent variance. Mitigation: the clean-pass smoke fixture's prose is deliberately bland (comes from the production renderer); pass-2 should consistently emit empty `tells` array. If it doesn't, the threshold for medium-severity is too low and needs recalibration in [13].

- **First live API run risk.** Post-merge, the user opts into a live run. Quota cost might be higher than expected. Mitigation: [04]'s credential doctor enforces the quota minimum; the live run does not start until quota is sufficient.

- **Constraints block as decoration.** A constraints block that lives in the markdown but is never read by code is documentation, not contract. Mitigation: each constraint is enforced by a specific subroutine or validator, and the constraints block names which one. E.g. constraint 1 → `prep/ahrefs-credentials-doctor`; constraint 6 → `finalize/promote-deliverable` exclusions list + Step 7 grep; constraint 7 → `validation/*` independent runs across five kits; constraint 9 → `prep/target-resolution` empty-tokens block; constraint 10 → `prep/justification-gate` + downstream banner contracts.

- **Excluded artifact leakage via implicit promotion.** A future maintainer adds a new analysis output and forgets to declare it in either `artifacts_to_promote` or `artifacts_explicitly_excluded`. Default behavior (silent inclusion or silent exclusion) hides the regression. Mitigation: `promote-deliverable` enumerates ALL files in the run folder and hard-fails on any file that is not on either list — no implicit dispositions. The promotion test exercises this by injecting a synthetic unknown file into the run folder and verifying the hard-fail.

- **Phase-runner dispatch confusion on toxicity-tiering scope.** `analysis/toxicity-tiering` is target-only but lives in the analysis phase alongside detectors that run on competitors too. A naïve runner dispatches it on every competitor pass, producing competitor toxicity tables that nothing consumes. Mitigation: phase wiring annotates `analysis/toxicity-tiering` as `target-only`; the runner reads `scope` from the per-subroutine contract and skips on competitor passes. Smoke test verifies competitors do NOT get toxic-links.csv files.

- **Smoke run skipping unjustified or cumulative variants.** A maintainer ships clean+poison-only "because they're enough." Mitigation: this sub-issue's acceptance criteria require all four smoke variants. Each variant exercises a distinct contract (clean = pipeline; poison = validators-fail; unjustified = banner; cumulative = dedup+sort).

- **Nine-artifact list drift via "but we already have this in raw/" reasoning.** Someone might argue `link-grades.json` or `toxic-links-summary.json` should "stay in the run folder for clarity." That breaks the canonical-pack contract — these are aggregate artifacts that future runs' diff phase needs to read from the canonical pack. Mitigation: the artifact list is part of the blueprint markdown; changes require a blueprint version bump and consultant review, not a routine commit.

# Simpler Alternative

Defer promotion to a follow-on issue, ship the blueprint without [14]. Rejected because the seed mandates an end-to-end smoke run at this sub-issue, and the validators can't be exercised end-to-end without a phase that consumes their pass/fail.

A second simpler alternative: promote everything in `<run>/`, let consumers ignore what they don't want. Rejected because that violates the disavow-exclusion rule and pollutes the canonical pack with audit artifacts.

A third simpler alternative: skip the poison smoke pass. Rejected because without it, we can't prove the validators actually fail when they should. The clean pass alone is necessary but not sufficient.

A fourth simpler alternative: keep only clean + poison and let the unjustified and cumulative cases be exercised manually. Rejected because both contracts (justification banner + cumulative dedup) regress silently. The unjustified case has multi-file enforcement (three disavow file headers + two rendered reports); a manual check is ad hoc and skippable. The cumulative case has dedup-and-sort logic where regressions are subtle (entries deduped by literal-line equality instead of lowercase-host normalisation, for example) and only the smoke run reliably catches them.

A fifth simpler alternative: promote all run-folder files as the canonical pack. Rejected because it violates the disavow exclusion (and now the toxic-links.csv / pass-2 notes / manifest exclusions). The canonical pack is the analytical deliverable, not an audit dump.

# Checklist

**Promotion subroutine**
- [ ] `subroutines/finalize/promote-deliverable/SUBROUTINE.md` — nine-artifact list, transactional contract, exclusion list.
- [ ] All three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`) excluded; documented and tested.
- [ ] `raw/toxic-links.csv` exclusion documented and tested (per [16]'s methodology contract).
- [ ] Pass-2 notes exclusion documented and tested.
- [ ] manifest.json exclusion documented.
- [ ] raw/ exclusion documented.
- [ ] Step 7 grep: target verified to NOT contain any excluded artifact after promotion.
- [ ] Hard-fail on unknown files in the run folder (no implicit dispositions).

**Phase wiring**
- [ ] `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` updated with full per-phase subroutine lists.
- [ ] Preflight: five subroutines (input-source-select, ahrefs-credentials-doctor, csv-ingest-doctor, target-resolution, justification-gate).
- [ ] Pull: API mode includes `data/ahrefs-backlinks-pull` (third pull from [15]).
- [ ] Analysis: `analysis/toxicity-tiering` (target-only) inserted between anchor-cluster-keywords and competitor-benchmark.
- [ ] Analysis: `analysis/ahrefs-spam-signals` (target + competitors) inserted between patent-source-topicality and disavow-tail-build.
- [ ] Disavow-tail-build runs after both toxicity-tiering AND ahrefs-spam-signals (consumes both).
- [ ] API-only vs CSV-only annotations on per-subroutine basis.
- [ ] Target-only vs target+competitors annotations on per-subroutine basis.
- [ ] Both checkpoints active (preflight true, review true with actor user).
- [ ] All handoff contracts populated.

**Constraints block**
- [ ] Constraints block filled with the thirteen items above.
- [ ] Each constraint linked to its enforcing subroutine or validator.
- [ ] New constraints (9, 10, 11, 12, 13) all have explicit enforcement points.

**Smoke run**
- [ ] Clean smoke pass: end-to-end against fixture (justification=justified), validators clear, promotion runs, no caveat banner in either report.
- [ ] Verify NINE canonical artifacts at promotion target.
- [ ] Verify all three disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json NOT at promotion target.
- [ ] Poison smoke pass: inject "Branded 35-55%" into client report; validators fail; promotion does not run; canonical path untouched.
- [ ] Unjustified smoke pass: justification=unjustified-with-override; all three disavow files render with caveat banner; both reports surface caveat banner; validators clear; promotion runs; non-promotion of disavow files preserved.
- [ ] Cumulative smoke pass: simulated second run reads prior canonical pack's disavow.txt; cumulative file unions correctly with dedup (lowercase host) and sort (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated).
- [ ] First-run cumulative equals per-domain disavow content; header note confirms baseline.

**Subroutine resolution check**
- [ ] Every subroutine name in phase wiring resolves through the skill registry.
- [ ] No phase references a subroutine that wasn't registered by [04] through [13], [15], or [16].
- [ ] Specifically verify: prep/justification-gate, analysis/toxicity-tiering, analysis/ahrefs-spam-signals, data/ahrefs-backlinks-pull all registered.

**Diff readiness**
- [ ] After clean smoke promotion, simulate a second run: confirm `analysis/diff-vs-prior-run` finds the prior pack and produces a populated RunDiff that includes deltas for link-grades.json and toxic-links-summary.json.

**Target-only dispatch verification**
- [ ] Smoke fixture includes at least one competitor; verify `analysis/toxicity-tiering` did NOT run on the competitor (no competitor-toxic-links.csv file).
- [ ] `analysis/ahrefs-spam-signals` DID run on competitors (mirrors patent-detector dispatch).

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register `promote-deliverable`.

**Sign-off prerequisites**
- [ ] Both consultants agree the nine-artifact canonical list, the transactional contract, the expanded exclusion list, the phase wiring order (including new inserts and target-only dispatch), the thirteen-constraint block, and the four-pass smoke run shape.
- [ ] Both consultants agree the caveat-banner contract (file headers + report banners) and the cumulative-file dedup-and-sort logic.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's independent position converges with mine on the load-bearing decisions: curated nine-artifact allowlist, transactional staging-and-flip with rollback, the expanded exclusion list (three disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json, raw/), the late-addition phase inserts (prep/justification-gate, data/ahrefs-backlinks-pull, analysis/toxicity-tiering, analysis/ahrefs-spam-signals), enforceable constraints with named enforcement surfaces, four smoke variants, and a post-creation registry verification step. That is the right convergence, and the synthesis should adopt it as the core decision rather than re-debating it.

Three places where Codex's independent position adds something I want to incorporate, and three places where it underspecifies something my position covers more concretely.

**What Codex contributes that I should adopt.**

1. **Framework-fit boundary on shared promotion automation.** Codex names a real trap I underweighted: the existing shared promotion automation works at deliverable-root granularity (`.spec/workspaces/<workspace>/deliverables/<category>/<name>/` → `.spec/shared/deliverables/<category>/<name>/`), but [14] needs site-slug-specific curated promotion with an exclusion list. Codex's rule — "keep the special filtering logic inside `finalize/promote-deliverable`; do not broaden framework-level promotion machinery" — is the right scope discipline. The synthesis should state explicitly that `finalize/promote-deliverable` owns the curated transaction end to end and does not require changes to any shared promotion abstraction. If implementation evidence later shows the shared automation is the right host, that becomes a separate framework issue, not a [14] expansion.

2. **Site-slug provenance assertion.** Codex's "resolve `site_slug` and the run root from the manifest" is more disciplined than my generic Step 2 ("Compute target path. Confirm site_slug in manifest matches target derivation."). The synthesis should adopt Codex's framing: site_slug is read from manifest (written once by [04]), the target is derived from manifest's site_slug, and the promotion verifies the derivation against manifest before any target mutation. This closes my "site-slug normalisation drift" risk with a concrete contract step instead of a verification afterthought.

3. **Validators-prove-blocking framing.** Codex's risk #5 — "validators appearing in the plan but not proving phase blocking" — sharpens the rationale for the poison smoke. My poison-smoke description names the injection and the failure expectation, but Codex's framing makes the contract explicit: a clean pass alone proves valid reports CAN pass; only the poison pass proves invalid reports BLOCK promotion. The synthesis should keep that framing in the smoke-run rationale so the poison case isn't ever cut as redundant with clean.

**Where Codex's independent position underspecifies relative to mine.**

1. **Target-only dispatch verification is missing as an explicit acceptance item.** Codex's checklist names the four phase inserts and lists them in dependency order, but does not include a verification step proving that `analysis/toxicity-tiering` did NOT run on competitors during the smoke run. Without it, a phase-runner regression that naively dispatches every analysis subroutine on every pass would silently produce competitor toxic-links tables that nothing consumes, violating [16]'s target-only methodology contract. My checklist requires the smoke fixture to include at least one competitor and assert no competitor-toxic-links.csv exists. The synthesis must keep that assertion as a first-class acceptance item, not a reviewer afterthought, because the target-only contract is invisible if no one tests for absence.

2. **Hard-fail on unknown top-level run-folder files is missing.** Codex's promotion contract verifies the nine artifacts exist before mutation and verifies exclusions are absent from the target after promotion, but does not address the case where a future maintainer adds a NEW analysis output and forgets to declare it on either the allowlist or the exclusion list. With only Codex's two checks, that file silently does not promote — a regression that hides until the diff phase fails on a missing artifact months later. My promotion contract enumerates files in the run-folder candidate scope and hard-fails on any that is not on either list. The synthesis should adopt this as a third structural check, with the scope clarified to avoid false positives (the candidate scope is top-level run-folder analytical outputs, not raw/**/* which is already excluded wholesale). The behavior I want is: every file in the run folder has a declared disposition, and silent inclusion or silent exclusion is impossible.

3. **Constraints block is named-as-enforceable but not enumerated.** Codex says the constraints block must tie each constraint to an enforcing surface and otherwise be removed, which is the right rule, but does not enumerate which thirteen constraints survive the rule or name the enforcement points. My position lists the thirteen items and ties each to a subroutine, validator, or documentation note (constraints 9–13 cover target_site_tokens mandatory, justification-gate non-blocking-with-banner, master-cumulative warning, three-vocabulary distinction, 90-day toxicity window). The synthesis should keep my enumeration so implementation has a concrete contract rather than a meta-rule it has to back-derive.

**Where I think Codex's framing of the cumulative smoke is correct enough to keep, with a clarification.**

Codex's independent position lists the cumulative smoke as "simulate a second run with a prior canonical pack and prior disavow source," and explicitly notes the cumulative file remains run-local. That phrasing is compatible with my contract: the cumulative file is built inside the new run from this-run's per-domain disavow plus the prior raw-run's disavow.txt, and it stays in raw/. The promoted canonical pack carries the analytical artifacts; the disavow source for cumulative union is the prior RAW run's disavow.txt, not the canonical pack. My checklist's "reads prior canonical pack's disavow.txt" wording is loose — disavow.txt is never in the canonical pack. The synthesis should keep my structural test (union, dedup by lowercase host, sort order) but tighten the source description: prior disavow data comes from the prior run's raw path (referenced via manifest or smoke setup), not from the canonical pack.

**Net.** The synthesis should land on a single brief that adopts Codex's framework-fit boundary and site-slug-from-manifest provenance, tightens my cumulative-smoke source language, and keeps my target-only dispatch verification, hard-fail-on-unknowns rule (with scoped wording), and enumerated thirteen-constraint block. That is one coherent execution contract, and it is implementable without further debate.

## Addendum Log

- 2026-05-04: Claude rebuttal addendum written against Codex's independent planning position. Adopts Codex's framework-fit boundary on shared promotion automation, the site-slug-from-manifest provenance step, and the validators-prove-blocking framing. Flags three underspecifications in Codex's position (missing explicit target-only dispatch verification, missing hard-fail on unknown run-folder files, no enumerated constraint list) and tightens the cumulative-smoke disavow source language to read from the prior run's raw path rather than the canonical pack.
- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: Body propagated per QA audit. Position now carries six numbered points (added expanded-disavow-exclusion, nine-artifact-list, methodology phase-wiring inserts, four-pass smoke run); the trap section names a second trap (assuming disavow exclusion is the only non-promotion rule). Recommended Direction's promotion subroutine YAML now lists nine artifacts (added link-grades.json from [15] and toxic-links-summary.json from [16]) and an expanded exclusion list (three disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json, raw/**/*); transactional contract gained Step 7 grep + `excluded-artifact-leaked` failure mode. Phase wiring updated: preflight includes prep/justification-gate (5th); pull includes data/ahrefs-backlinks-pull (third API pull); analysis includes analysis/toxicity-tiering (target-only) and analysis/ahrefs-spam-signals (target + competitors); annotations name target-only vs target+competitors dispatch. Constraints block expanded from 8 to 13 entries with explicit enforcement points for the new constraints (target_site_tokens mandatory, justification gate non-blocking with banner downstream, master-cumulative warning baked into headers, three-vocabulary distinction, 90-day toxicity window). Smoke run plan rewritten as four passes (clean / poison / unjustified / cumulative). Risks added excluded-artifact-leakage, target-only dispatch confusion, smoke-variant skipping, and nine-artifact-list drift. Simpler Alternative gained two more rejected options (skip-unjustified-and-cumulative-passes and promote-everything-in-run). Checklist Promotion subroutine / Phase wiring / Constraints / Smoke run / Subroutine resolution / Target-only dispatch / Sign-off all rewritten for the methodology integration.
