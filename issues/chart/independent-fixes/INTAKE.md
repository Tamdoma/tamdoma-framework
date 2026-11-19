# Intake: independent-fixes

## Scope

Destination: five independent fixes in framework: a timed-out test case no longer changes the next case env, a live but challenged dilutor source can be kept, a mockup content annotation can be closed through resolve, satellite homepage photos do not converge on one scene, and office coordinates reach the records. Proposed grouping (A, autopilot): one epic in framework, one issue per report.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#705
- GitHub: Tamdoma/tamdoma-framework#706
- GitHub: Tamdoma/tamdoma-framework#708
- GitHub: Tamdoma/tamdoma-framework#715
- GitHub: Tamdoma/tamdoma-framework#716
- Operator: door message 2026-11-19 (chart-issues arguments), mid-turn message 2026-11-19, late message 2026-11-19T01:23:02Z

## Source: Tamdoma/tamdoma-framework#705

# After a bun test case times out, its late createTempProjectRoot cleanup resets process-wide env under the next case, which then fails with a misleading error

Source: Tamdoma/tamdoma-framework#705
URL: https://github.com/Tamdoma/tamdoma-framework/issues/705

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

A timed-out case does not change the environment of the case that runs after it, so the next case passes or fails on its own behaviour.

## Observation

In `framework:verify` pass `7a0e9268` (2026-11-18, sha 07c71ab3a1), `reject-branch.test.ts` case `whole-network reject on 0.4.0 ... (L1)` timed out after 5000 ms (`killed 1 dangling process`, child status -1). The next case, `all-open reject returns reenter null`, then failed after 4283 ms with the reject CLI exiting 1. The second failure has nothing to do with that case's own behaviour. Its child stderr was not printed, because the assertion carries no message.

## Location

`.claude/hooks/tests/harness/temp-project-root.ts` (`createTempProjectRoot`, its `cleanup()`), used by `.claude/skills/admin-satellite-discard/test/fixture.ts` and about 120 test files in total. Seen in `test:satellite-update-discard` inside `framework:verify:core`.

## Reproduction

Reproduced 2026-11-18 on the unmodified tests by starving the test of CPU so a case times out, for example `systemd-run --user --scope -p CPUQuota=15% bun test --isolate ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` (5 fail: 3 timeouts, then non-timeout `Expected: 0, Received: 1` failures in the following cases). A trace logging the fixture root, the active spec root and snapshot existence showed the old case's cleanup running while the next case was building. Evidence and slot traces: chart `issues/chart/verify-load-flakes` (`slots/map-B.md` F3, `slots/map-C.md` Test 2 mechanism 2, `forks/repair-shape.md`). Happens only after a timeout or a throw mid-setup.

## Expected behavior

See the operator decision above.

## Urgency

Low to moderate. It only follows a timeout, so the run is already red, but it adds a misleading second failure (`UPDATE_BASELINE_MISSING`) that costs diagnosis time. Workaround: read the first failure in the file and ignore the ones after it. Leaf `verify-load-flakes` adds a 30 s per-test floor to `test:satellite-update-discard`, which removes the timeout in that suite at measured loads, and leaves this helper unchanged (operator pick 2a, 2026-11-18).

## Suspected cause

`createTempProjectRoot` writes `process.env.CLAUDE_PROJECT_DIR` and `process.env.TAMDOMA_TEST_SPEC_ROOT` and `cleanup()` restores the values it saved, whatever case is active. Main condition: bun starts the next case after a timeout while the timed-out case's body and `finally { fix.project.cleanup() }` still run (`reject-branch.test.ts`, L1 case). Contributing condition: production path helpers read the root from process env (`network-paths.ts` `networkControlRoot` calls `rootSpecDir()` with no path argument), so `publishSnapshot` in `deployed-snapshot.ts` writes the next case's snapshot into the wrong root, while `runReject` passes the case's own spec root to the child explicitly (`fixture.ts`), and the child halts on the missing deployed pointer.
Whose view: agent (chart door A, consultant slots B and C traced and reproduced).
Files read: `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/skills/admin-satellite-discard/test/fixture.ts`, `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`, `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`, `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`.
Not inspected or would disprove: the historical `7a0e9268` run lacks child stderr, so its exit 1 is consistent with this mechanism but not proven to be it. Not checked whether other suites using the helper hit the same overlap.
Related reports: none found (Tamdoma/tamdoma-framework, searches "temp-project-root" and "createTempProjectRoot cleanup", plus the filing account's reports from the last two days, all states, limits 10 and 40).

## Source: Tamdoma/tamdoma-framework#706

# Dilutor liveness halts DILUTOR_LIVENESS_UNVERIFIED on cited sources that load in a browser but answer scripts with a Cloudflare challenge, and the only remedy permanently withdraws the live URL

Source: Tamdoma/tamdoma-framework#706
URL: https://github.com/Tamdoma/tamdoma-framework/issues/706

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

During blueprint `satellite-network-v2` phase `network-build` (network `gill-aesthetic-lodi-ca-2026-11`, 10 sites, never deployed), `run-sites.ts` halted before rendering any site:

```
HALT DILUTOR_LIVENESS_UNVERIFIED: site-8 https://jcadonline.com/HydraFacial-treatment-active-acne-vulgaris/ challenge; site-9 https://jcadonline.com/august-2018-chemical-peels/ challenge
```

- Both URLs load normally in the operator's Chrome.
- `curl` gets 403 on both, even with a browser User-Agent.
- The same URLs passed liveness on 2026-11-17 (`verified_at` in `site-8/04-content/dilutors.json`).
- There is no way to record that a human verified a challenged URL, so the build stays blocked while the source is live.

The documented remedy is `predeploy-dilutor-swap.ts <network_id> <failed_url>`.
- It permanently withdraws the URL network-wide, even though the source works.
- For site-9 it created a `dilutor_refresh` idea.
- For site-8 it halted `PREDEPLOY_NO_CANDIDATES` (`eligible_on_citing_pages=4 after_linked=0`, page `can-food-or-anything-else-worsen-acne`), because that page already links every other eligible URL. The withdrawal was still recorded.

The operator wanted to keep both links, so the withdrawal entries and the update cycle were removed from the untracked ledger by hand.

## Location

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, the dilutor liveness pre-pass (around lines 805-835).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `fetchDilutorOnce`, `dilutorOutcome` and `probeDilutorUrl` (around lines 1136-1195).
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`.

## Reproduction

1. Have a network whose `dilutors.json` cites a URL behind Cloudflare bot protection that returns a `cf-mitigated: challenge` header to non-browser clients.
2. Run `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --sites <ids> --upgrade <renderer-upgrade.json>`.

It happened on both runs.

## Expected behavior

An operator can record a human-verified attestation for a URL classed `challenge` or `unverified` (not `dead`), perhaps with a TTL, and the pre-pass and the deploy audit accept it. Withdrawal is not the only remedy for a live source.

## Urgency

The build of a 10-site network is blocked by 2 live citations. Known workarounds:
- withdraw a live source permanently, run a citation refresh (`discovery/search-pools-citations`, `finalize/build-pools-file`, `finalize/dilutor-fit`, `finalize/topic-facts`), then re-enter at `content-review` and rerun every later phase;
- hand-edit content outside the framework.

## Suspected cause

- Main condition: `dilutorOutcome` maps a `cf-mitigated: challenge` response, or a final 401/403/429, to a blocking outcome. `render-sites.ts` halts on any non-`live` row, with no attestation input and no bypass. The check's own doc notes it uses one direct `fetch`.
- Contributing condition: the only supported remedy (#362, delivered as `predeploy-dilutor-swap`) treats every non-live URL as dead and withdraws it network-wide for good. So a source that only blocks scripts loses eligibility everywhere. When the citing page has no unused eligible URL left, the remedy also halts `PREDEPLOY_NO_CANDIDATES`.
- Whose view: agent, from the halt output, a curl probe and reading the code. The reporter confirmed that the pages load in Chrome.
- Files read: `render-sites.ts` (lines 795-835), `audit-core.ts` (lines 1130-1200), `check-dilutor-liveness.md`, the header of `predeploy-dilutor-swap.ts`, and `.claude/workspaces/seo/satellite-network/runbook.md` (lines 47-49). These are installed copies in the consumer repo, not the destination source.
- Not inspected: whether jcadonline.com blocks by IP reputation or by client fingerprint. A plain `fetch` from another host that returns 200 would narrow the cause to this host.
- Related reports:
  - Tamdoma/tamdoma-framework#313: challenge/403 caused by the probe's user agent. Closed, delivered by dilutor-probe-identity. Here even a browser UA gets 403.
  - Tamdoma/tamdoma-framework#362: no pre-deploy dilutor swap. Closed, delivered as predeploy-dilutor-swap, which is the remedy that withdraws live sources here.
  - Tamdoma/tamdoma-framework#624: swap on a live network. Closed, different path.
  - Tamdoma/tamdoma-framework#695: a working site reported dead (500) due to the Accept header. Open, a different status class and mechanism.
  - Searched Tamdoma/tamdoma-framework, all states, for "dilutor liveness" (limit 10), plus my reports created since 2026-11-16 (limit 30).

## Source: Tamdoma/tamdoma-framework#708

# Lens resolve cannot close any mockup content annotation: applied_content evidence must include a non-HTML file, but every evidence path must sit inside the mockup folder, and the writer deliverable does not

Source: Tamdoma/tamdoma-framework#708
URL: https://github.com/Tamdoma/tamdoma-framework/issues/708

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Observation

On a mockup Lens review, dev-lens-connector `connectors/resolve` resolved all 7 `applied_design` entries but refused the one `applied_content` entry.

- Annotation `2ab2dd46` (round 1, K-Beauty mockup) asked to drop the "K-Beauty in" prefix from 11 location headings.
- design-create-mockup `phases/whole-skill-mockup-refine` applied it to `final.html` and recorded `edit_evidence` naming `final.html` plus `service-pages/services-k-beauty.md`, the paired writer deliverable.
- Resolve halted `LENS_CLOSURE_EVIDENCE_UNREADABLE`. Evidence paths are read relative to the mockup `deliverable_dir`, and the writer file lives at `.spec/workspaces/website/deliverables/writing/pages/cosmediclasermd-k-beauty/service-pages/services-k-beauty.md`, outside it.
- Re-running refine to name only `final.html` fails at parse with `LENS_CLOSURE_PROOF_INVALID: ... paths must include at least one non-rendered surface`. The refine worker tested this on a scratch copy.

No evidence shape passes both checks, so the annotation can only be closed by hand in Lens.

Secondary: the refine manifest records one replacement per annotation. This comment changed 11 strings, so only the Ann Arbor heading was recorded as the replacement. The standard writer sync would therefore change 1 of the 11 headings. The operator synced all 11 by hand.

## Location

- `integrations/lens/closure-proof.ts:202` `assertContentPathCoverage`: requires at least one non-rendered (non-`.html`) path for `applied_content`.
- `integrations/lens/closure-proof.ts:189` `assertEvidencePathShape`: requires deliverable-relative paths, with no `..`.
- `integrations/lens/commands/closure-proof-input.ts:106` `assertContained` / `loadObservedContent`: reads evidence only inside the deliverable root.
- Workflow: design-create-mockup `mockup-refine`, then dev-lens-connector `resolve`, on a mockup review (`lens-review-state-v1`).

## Reproduction

1. Run a mockup Lens review in which the client leaves any text-change annotation.
2. Pull, then run refine. The text annotation gets disposition `applied_content` and its evidence names the writer deliverable.
3. Run resolve with `resolve_confirmed: true`. The content entry halts `LENS_CLOSURE_EVIDENCE_UNREADABLE`, while design entries resolve.

Frequency: every `applied_content` entry on a mockup review. Seen once, on 2026-11-18.

## Expected behavior

A verified mockup content edit can be closed through `connectors/resolve` without relabeling it or closing it by hand.

## Urgency

This blocks closing every client text-change comment on mockup reviews through the framework. Workaround: close the annotation by hand in Lens after checking the edit. Relabeling it as `applied_design` with only `final.html` also passes, but records the wrong disposition.

## Suspected cause

The E4 rule (non-rendered surface required) assumes the non-rendered surface sits under the same deliverable root as the rendered one. That holds for built-site review, where the deliverable root holds both the source `.astro`/`.json` and the rendered output. A mockup deliverable folder holds only HTML and assets, and the paired writer deliverable sits in a sibling `deliverables/writing/` tree. The containment check then makes E4 impossible to satisfy for mockups. The secondary one-replacement-per-annotation limit is a separate contributing gap in the refine manifest.

View: agent, from the reporter's resolve and refine runs.

Files read: `integrations/lens/closure-proof.ts` (lines 180-215), `integrations/lens/commands/closure-proof-input.ts` (lines 85-125), and the consumer's copies under the framework snapshot. These are vendored copies, not the destination source.

Not inspected: the destination's current source for these files, in case the rule has already changed; the refine subroutine's evidence-authoring step. Evidence that would disprove: a supported evidence-root option for mockup content entries.

Logs (consumer repo): `.spec/workspaces/website/logs/development/dev-lens-connector/2026-11-18-lens-resolve-k-beauty.md`, `.spec/workspaces/website/logs/design/design-create-mockup/2026-11-18-lens-refine-k-beauty-evidence.md`.

Related reports: Tamdoma/tamdoma-framework#9 (closed; built-site apply-site-annotations closure evidence for site-wide and image-baked edits, a different surface). Searched Tamdoma/tamdoma-framework, all states, limit 10: "non-rendered surface", "closure evidence applied_content", "LENS_CLOSURE_EVIDENCE_UNREADABLE", "mockup refine resolve", "lens resolve writer deliverable", plus the filing account's reports since 2026-11-16 (limit 30).

## Source: Tamdoma/tamdoma-framework#715

# Satellite homepages converge on near-identical empty treatment-room photos (7 of 10 sites) and every review gate passes

Source: Tamdoma/tamdoma-framework#715
URL: https://github.com/Tamdoma/tamdoma-framework/issues/715

Origin repo: MDConsultingNY/drc360

Unverified intake.

## Observation

In a satellite-network-v2 run (10 med spa sites, renderer 1.17.3), 7 of the 10 homepages ended up with the same kind of photo: a wide shot of an empty treatment room with a reclining treatment chair. Each room was different, but on the rendered homepages the photos read as the same picture.

Every gate passed: photo-gate, rendered review, review-verify (0 repairs) and the network-variety unit. The operator caught it only at the human gate, and reports the same outcome on several earlier satellite networks.

## Location

satellite-network-v2: `network-photo-gate` (photo-gate placement lane), `network-rendered-review` (site units and the `network-variety` unit), `network-review-verify`.

## Reproduction

1. Run satellite-network-v2 for a med spa niche with 10 sites, and give each site its own clinic setting for photos.
2. Place a homepage photo per site that satisfies the photo relevance rule. The natural fit is the site's treatment room.
3. Run rendered review and review-verify. All homepage photos pass, and the variety unit reports no same-design pair.

Seen on this network and, per the operator, on several earlier ones.

## Expected behavior

Homepage photos across one network should not all show the same kind of scene. A network whose homepages converge on one subject should be flagged before the human gate.

## Urgency

The operator reruns the review loop at the human gate. Workaround: vary the homepage scene type per site by hand (consultation, front desk, staff at work, equipment close-up), then rerun photo-gate, network-build, review-prep, rendered review and review-verify. Lifestyle scenes are not a workaround (see below).

## Suspected cause

Two conditions together:

1. **The relevance rule narrows every homepage to a clinic interior.** Photo relevance rule `1.0.0` in `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (placement agent instructions) says "A home page shows a credible spa or business setting." The rendered review judges every placed photo by that same rule. In a med spa niche, the most obvious subject for every site is the treatment room. Tested: when the homepages were swapped for lifestyle scenes (home kitchen, park path, home window seat), review-verify halted `PHOTO_REPAIR_REQUIRED` on the window-seat homepage photo: "no visible spa, clinic or business element, so it is not a credible spa or business setting".
2. **No check compares photo subject across sites.** The photo-gate placement guidance varies only placement types ("sameness of placement types across sites is never a failure"). The `network-variety` unit (`rendered-review-verify.md`, `_shared/libraries/variety-findings.schema.json`) does record an `imagery` reason per site pair, but its verdict is `same_design`. On this network the 45 home-kind pair reasons described photo treatment (frames, corners, icon styles), not what the photos show, and all 45 were `same_design: false`. Ten different treatment rooms with a chair therefore pass.

View: both. The operator saw the pattern, and the agent traced the rule text and the variety findings.

Files read: `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/skills/test-rendered-satellite-batch/SKILL.md`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, `.claude/skills/_shared/libraries/variety-findings.schema.json`. These are the installed consumer copies, not the framework source.

Not inspected: the `network-variety` unit subroutine text that tells the worker what `imagery` covers. The prompts were written by the operator's agent per site, so the agent's own prompt choices contributed. The rule explains why non-clinic homepages are not an option.

Related reports: #616 (rendered review re-judges unchanged photos under rule 1.0.0; a different defect in the same rule's review path). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-16 (limit 30), "photo relevance rule" (limit 10), "variety imagery" (limit 10).

## Source: Tamdoma/tamdoma-framework#716

# Office coordinates are fetched from DataForSEO business info but dropped from gbp-profiles.yaml, so local schema plans leave [LAT]/[LONG] open

Source: Tamdoma/tamdoma-framework#716
URL: https://github.com/Tamdoma/tamdoma-framework/issues/716

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

Coordinates are filled automatically, with no operator step.

## Observation

Buffalo Exterminators seo-planning (2026-11-18) left office coordinates as an open item: "no business record holds office latitude and longitude. Add them through admin-add-business-records or drop `geo` before build, or the schema verifier reports `SCHEMA_RESIDUAL_TOKEN`" (project log `logs/testing/test-audit-technical-seo/2026-11-18-buffalo-seo-planning.md:52`). The LocalBusiness templates carry `geo` with `[LAT]`/`[LONG]` tokens (`test-audit-technical-seo/subroutines/planning/schema-recommendation.md:221-222,274-275,334-335,375-376`).

The framework already fetched the coordinates. The saved DataForSEO business-info responses hold `latitude`/`longitude` for each office's place id:
- Buffalo `ChIJs1WF1tt80G0RbtlXTVjq0pc`: 42.8754464, -78.8559144 (`.spec/shared/dataforseo/business-info/business-info-ba3167d3742a1a6f.json`)
- Niagara Falls `ChIJ3a5HS-inX4YRMlaEWHsHPAE`: 43.088544, -78.9658773 (`business-info-85318164dc2530d5.json`)
- Sanborn `ChIJC1rJs2Bj04kRrj0aPmFfn_U` (service-area profile): 42.8962391, -78.864442 (`business-info-67d9d7fa6b9cd9a1.json`). This is not in Sanborn, because Google hides a service-area business's address.

The agent then read the same values from the Google Maps place pages through blepsis (operator-requested, 2026-11-19). They match exactly for Buffalo and Niagara Falls. So the data exists in the pipeline and is lost between the listing and the record.

## Location

`admin-add-business-records/scripts/build-gbp-profiles.ts:125-139` (the `Listing` it builds keeps title, place_id, phone, category, additional_categories, address and identifiers; it drops latitude/longitude). `admin-add-business-records/SKILL.md:84` (the `facts/gbp-profiles.yaml` shape has no coordinate field). Consumer: `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` LocalBusiness `geo`.

## Reproduction

1. Local multi-office site: run admin-add-business-records for the offices, so the business-info listings are saved under `.spec/shared/dataforseo/business-info/`.
2. Run seo-planning.
3. The schema plan leaves `[LAT]`/`[LONG]` open and asks the operator for coordinates.
Frequency: every local site with a storefront (PLB) office.

## Expected behavior

Not provided: where the coordinates should be stored. The operator decision above covers the rest.

## Urgency

Medium. It blocks a clean build: the schema check fails on leftover tokens unless the operator adds coordinates by hand or drops `geo`. Workaround: the operator appends coordinates to `locations/<office>/info.md` by hand.

## Suspected cause

Agent view, supported: `build-gbp-profiles.ts` maps the DataForSEO listing into a fixed `Listing` type without the coordinate fields, and the `gbp-profiles.yaml` shape (`SKILL.md:84`) has no place for them. So schema planning finds no record. Contributing: the service-area (SAB) listing's coordinates are Google's hidden-area placeholder and must not be published. The project schema plan already omits `geo` for the Sanborn SAB branch (project `schema-recommendations.md:179`).
Files read: `build-gbp-profiles.ts:1-40,100-180`, `admin-add-business-records/SKILL.md` (grep), `schema-recommendation.md` (grep), the three saved business-info JSON files, project `facts/gbp-profiles.yaml`, project schema plan and log. Installed copies (release 33ddfafc53).
Not inspected: `check-business-facts.ts` office shape checks; whether `fetch` of business info always returns coordinates.
Related reports: none found. Searched Tamdoma/tamdoma-framework all states "coordinates latitude", "gbp-profiles geo", limit 8.

## Source: operator door message 2026-11-19

Door start message (2026-11-19, A's terminal t1xr, chart-issues arguments), verbatim:

I just pulled another series of issues. You will use 3 consultants: Slot B will be Claude Fable 5.2 on medium effort. Slot C will be AGY with Neon on high effort. And slot D will be Pi with Muse Wonderful 1.0 on high effort, which is default. Most of these issues are coming from the netreachconsulting herdr session, buffalo-exterminators space. We were fixing the problems directly in there today (me together with the m-buffalo-exterminators tab agent). So, if you need any clarifications, you can always ask that agent over there. You have my full permission. Some of these decisions have already been made. I need you to think about these problems  systemically From a systems thinking perspective, tell the consultants to do that as well. We need to fix things on a systemic level. For lifecycle implementation, use Opus 5.5 high effort as slot A. When you are done with one chart, give it to the w-framework agent so it can fire akrogon next. Full autopilot mode, including the signposts.

Mid-turn message (2026-11-19, same terminal), verbatim:

I'm going to sleep. You and the watcher agent have full autonomy over night. Don't let anything stop you from charting, implementing, and merging the issues. I should not be involved in this at all. You have my full permissions to do whatever is needed.

## Source: operator message 2026-11-19 (late, A's terminal t1xr)

Verbatim:

I forgot to add, if you find holes in my decisions, you can fight it and come up with better solutions. Thanks, good night!

## Agent findings

- Seed decision sections: account check run 2026-11-19 after pull 2026-11-19T01:05:22Z; author and every body editor `ivanjuras`, permission `admin`; no body edit at or after the pull time.
