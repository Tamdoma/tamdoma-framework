# Intake: seo-audit-pipeline

## Scope

Destination repo framework. The technical SEO audit and fix pipeline records correct results: sitemap orphans count only followed links, spider findings ingest runs one script, redirect continuity reads wrangler.toml, and consumption-finalize records its consumer. Grouped by A under full autopilot (split by root mechanism, signpost 7a). Seeds #687 #693 #700 #701.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#687
- GitHub: Tamdoma/tamdoma-framework#693
- GitHub: Tamdoma/tamdoma-framework#700
- GitHub: Tamdoma/tamdoma-framework#701
- Operator: door t1xr 2026-11-18T17:46:05Z, message below

## Source: operator door t1xr 2026-11-18T17:46:05Z

chart all, full autopilot. Don't chart these ones, we'll chart them manually: [Image #3]. These are very important, so we have to go through those together later because I want to be involved in this process. These are the ones that are for fixing the information architecture and wireframing process that we built just recently, yesterday, and in the last seven days.

[Image #3, transcribed by A:]
Framework issues filed today:
- #694: IA v4 output drops the Page Summary and Template Registry, and page-plan.yaml has no TYPE or pageType.
- #696: page keywords keep "near me", hubs get no wider area, and geo service pages have no keyword rule.
- #697: the region is picked by volume alone, and regions that name an office city are refused.
- #703: no service-in-geo-area or commercial pages are planned, and the added ones fail the page plan check.
- #704: the page plan check refuses a homepage that is also the main office's landing page.
- #707: titles and H1s ignore the IA keyword (filed just now).

Context: the operator was answering A's offer "Do you want me to chart #685 to #704? Reply `chart all`, or name the issues to start with. Add `autopilot` if I should run it without asking."

## Source: Tamdoma/tamdoma-framework#687

# map-sitemap-membership counts inlinks from nofollow sources as real links, so sitemap pages linked only from noindex,nofollow archives are not reported as orphans

Source: Tamdoma/tamdoma-framework#687
URL: https://github.com/Tamdoma/tamdoma-framework/issues/687

Origin repo: MDConsultingNY/face-med-store

Unverified intake.

## Observation

A `technical-seo-audit` run on https://facemedstore.com (crawl `2026-11-17T18-00-24Z-db6a5f8b`, Screaming Frog, `all_inlinks.csv` + `internal_all.csv`) produced a `sitemap_membership` section with no orphan rows for 9 indexable sitemap posts that crawlers can't reach through any followed link.

The site's 23 blog category archives output `<meta name="robots" content="noindex, nofollow">`. Each of the 9 posts is linked only from those archives, or from other posts in the same orphaned set. The mapper treated those links as real inlinks.

The analysis worker had to work out the effective orphans by hand during ingest (decision D2, finding W15 in the run log).

## Location

`.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`, the orphan rule in the sitemap-membership pass. It runs in `technical-seo-audit` phase `seo-analysis`, during `validation/spider-findings-ingest`.

## Reproduction

1. Crawl a site where some indexable sitemap pages are linked only from pages carrying `noindex, nofollow` meta robots, or only through link rows with `Follow` = false.
2. Run the `seo-analysis` phase.
3. `sitemap_membership` emits no `sitemap_only_orphan` row for those pages.

It happens every time on that site shape.

## Expected behavior

A source should count as a linking page only when the link row has `Follow` true and the source page is not nofollow, whether by meta robots or X-Robots-Tag. Otherwise the destination should be reported as `sitemap_only_orphan`, or under a separate fact such as `nofollow_only_inlinks`.

## Urgency

The audit under-reports orphaned pages. On this site, 9 posts and part of a 74-page depth problem were caught only because the analysis worker checked by hand. The workaround is a manual followed-inlink check during ingest.

## Suspected cause

Supported hypothesis: after the #683 fix, upstream main marks a page linked when any hyperlink row in `all_inlinks.csv` has an internal source other than the page itself:

```ts
const linkedInternally = hyperlinkRows.some((row) => {
  const source = stripFragment(lc(row, "Source"));
  return source !== destination && isInternalSource(source, destination);
});
```

That check reads neither the row's `Follow` column nor the source page's robots directive. The robots directive is in `internal_all.csv` Meta Robots / X-Robots-Tag, or in `directives_all.csv`.

Whose view: agent and reporter.

Files read:
- The upstream main copy of `map-sitemap-membership.ts`, fetched through the GitHub contents API.
- The local vendored copy. It is the older pre-#683 release `ef1d6085a` with an `Inlinks = 0` rule, unmodified locally, and not the destination source.
- The run log `.spec/workspaces/seo/logs/testing/test-audit-technical-seo/2026-11-18-seo-analysis.md` in the origin repo.

Not inspected: whether the SF version's `all_inlinks.csv` always includes the `Follow` column, and whether nofollow detection belongs in the mapper or in triage.

Related reports:
- Tamdoma/tamdoma-framework#683 (closed). Same orphan rule. It fixed self-links only, and this is a different gap.
- Searched `orphan nofollow`, `nofollow inlinks` and `effective orphan`, all states, limit 5 to 10. None found.

## Source: Tamdoma/tamdoma-framework#693

# technical-seo-fix consumption-finalize completes without writing the consumer record to the audit pack promotion.yaml: no tool appends consumers, and the main session is blocked from writing .spec/shared

Source: Tamdoma/tamdoma-framework#693
URL: https://github.com/Tamdoma/tamdoma-framework/issues/693

Origin repo: MDConsultingNY/maintenance-bar

Unverified intake.

## Observation

On release `04fea969`, the `website/technical-seo-fix` blueprint for maintenancebar.com reached `consumption-finalize` (`skill: manual`, `actor: system`, `checkpoint: true`) after `verify-applied-fixes` passed. The blueprint's phase intent says this phase appends a consumer record to the selected pack's `promotion.yaml`:

```yaml
consumers:
  - workspace: website
    blueprint: technical-seo-fix
    consumed_at: <ISO8601>
    consumer_artifact_dir: ...
    status: applied
```

When the main session tried to write that record to `.spec/shared/deliverables/seo/technical-seo-audit/promotion.yaml` with the Edit tool, it was refused:

```
[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=.../.spec/shared/deliverables/seo/technical-seo-audit/promotion.yaml type=artifact windows=none caller=main owning_route=none
```

After the operator approved the checkpoint with `A`, state.md moved to `phase: completed` (`current_phase_index: 11`). But `promotion.yaml` still reads `consumers: []`, so the blueprint closed without the record its own intent requires.

## Location

Blueprint `website/technical-seo-fix` (`.spec/schema.md` copy), phase `consumption-finalize`. Record writer `.claude/hooks/infrastructure/shared-promotion.ts:318-330` (`writePromotionMetadata`). Write guard `orchestrator-write` (PreToolUse).

## Reproduction

1. Run `website/technical-seo-fix` against a promoted `technical-seo-audit` pack through `verify-applied-fixes` PASS.
2. At `consumption-finalize`, try to append the consumer record from the main session. The guard refuses.
3. Approve the checkpoint with `A`. The blueprint completes and `consumers` stays `[]`.

Seen once.

## Expected behavior

`consumption-finalize` writes the consumer record before or as the phase completes, through some supported writer, or refuses to complete while the record is missing.

## Urgency

The SEO workspace's pack shows no consumer, so the "applied" status and the hand-back to the verification re-crawl that the blueprint describes are not recorded. Any downstream logic that reads `consumers` sees the pack as unconsumed. No workaround that stays inside the framework was found. The record was left empty rather than forced.

## Suspected cause

The only writer of `promotion.yaml` (`shared-promotion.ts:318-330`) emits `consumers: []` at promotion time. No inspected code appends a consumer entry. `consumption-finalize` is a `manual`/`system` phase with no skill or route that owns `.spec/shared/.../promotion.yaml`, and the `orchestrator-write` guard blocks main-session writes to that path (`owning_route=none`). So the phase intent has no executor, and completion does not check for the record.
Whose view: agent.
Files read: `.claude/hooks/infrastructure/shared-promotion.ts` (lines 315-335, 380-440), `.claude/hooks/posttool/posttool-core.ts` (lines 185-200), `.claude/hooks/posttool/skill-completion.ts` (lines 855-875), and the `.spec/schema.md` copy of `technical-seo-fix`. All are the consumer's installed framework copy at release `04fea969`, not the destination source.
Not inspected: whether any orchestrator runbook or checkpoint-resolution code path writes `consumers` on `A` for `actor: system` phases. A writer there that this run failed to trigger would disprove the "no executor" part.
Related reports: Tamdoma/tamdoma-framework#661 (closed; main session could not write declared deliverables, which is a different path class, since this path is `.spec/shared`). Tamdoma/tamdoma-framework#684 (open; same `promotion.yaml` record, different failure: a legacy unrecorded pack blocks promotion). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-16 (limit 40), "consumption-finalize consumer record" (limit 8), "promotion.yaml consumers" (limit 8).

## Source: Tamdoma/tamdoma-framework#700

# verify-redirect-continuity crashes with "JSON Parse error: Unrecognized token '#'" when --wrangler-config names a site's wrangler.toml, because validateWrangler reads the config only as JSON

Source: Tamdoma/tamdoma-framework#700
URL: https://github.com/Tamdoma/tamdoma-framework/issues/700

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

On release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`, during `technical-seo-fix` with the redirect-continuity extension on doctorlanna.com, the independent continuity oracle stopped with an uncaught exception instead of a verdict when given the site's existing Wrangler config, `website/wrangler.toml`:

```
171 |   const config = JSON.parse(stripJsonComments(fs.readFileSync(configPath, "utf8"))) as {
                            ^
SyntaxError: JSON Parse error: Unrecognized token '#'
      at validateWrangler (.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:171:23)
      at verifyRedirectContinuity (.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:371:34)
```

The file is a valid Wrangler TOML config that `npx wrangler deploy` uses for this site:

```toml
# Cloudflare Workers (Static Assets) deploy config for the static Astro build.
name = "doctor-lanna"
compatibility_date = "2026-06-10"
```

No report was written. The run passed only after the operator converted the TOML values into a JSON copy in a scratch folder and passed that path instead.

## Location

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:161-171` (`stripJsonComments`, `validateWrangler`), `:371`, `:420` (`--wrangler-config`)
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` (optional input `wrangler_config_path`, "Optional Wrangler static-assets config when deployment prep already exists")
- Blueprint `website/technical-seo-fix` with extension `redirect-continuity`, verify phase

## Reproduction

1. Use a site whose existing deploy config is `wrangler.toml` (here `website/wrangler.toml`, created outside the framework).
2. Run `bun .claude/skills/test-verify/scripts/verify-redirect-continuity.ts --inventory <inventory> --approved <approved map> --public-redirects website/public/_redirects --dist-root website/dist --report <report> --wrangler-config website/wrangler.toml`.
3. The script throws `SyntaxError: JSON Parse error: Unrecognized token '#'`. Every run with this input.

## Expected behavior

Not provided.

## Urgency

Blocks the redirect-continuity verify step for any site that deploys with `wrangler.toml`, which is likely for sites `technical-seo-fix` works on that the website blueprints did not build. Workaround: pass a hand-made JSON copy of the TOML values.

## Suspected cause

Supported hypothesis: `validateWrangler` assumes JSON or JSONC (`JSON.parse` after stripping `//` and `/* */` comments), matching the `wrangler.jsonc` that `dev-cf-workers-deploy` writes. The subroutine accepts any existing Wrangler config path, and Wrangler also reads `wrangler.toml`, so a TOML path reaches `JSON.parse`. The parse error is not caught or turned into a verifier error, so no report is produced.

View: both (reporter observation, agent reading of the script).

Files read: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:150-175` and `:405-425`, `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md:15-50`, `.claude/skills/dev-cf-workers-deploy/SKILL.md` (lines naming `wrangler.jsonc`). These are the consumer's installed copies from release `cdaafb3`, not the destination source.

Not inspected: whether other framework scripts that read Wrangler configs have the same assumption.

Related reports: Tamdoma/tamdoma-framework#676 (closed; technical-seo-fix on a site not built by the website blueprints, a different phase and defect), Tamdoma/tamdoma-framework#675 (closed; redirect emission on the same site). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-16 (limit 30), "wrangler toml", "wrangler config JSON parse", "verify-redirect-continuity", "validateWrangler" (limit 5-8). No covering report found.

## Source: Tamdoma/tamdoma-framework#701

# spider-findings-ingest has no ingest script: each seo-analysis run writes and deletes its own session script to turn ~35 export handlers into findings.json, so cross-run comparisons rest on a re-written transform

Source: Tamdoma/tamdoma-framework#701
URL: https://github.com/Tamdoma/tamdoma-framework/issues/701

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

On release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`, two `seo-analysis` dispatches of `seo/technical-seo-audit` for doctorlanna.com recorded the same decision in their logs:

- `2026-11-17-c91c3a5d-...` D2: "The repository has no ingest script, so a session script built `findings.json` and was deleted after the run. The two mappers ran as specified."
- `2026-11-18-2e0ee6c8-...` D2: "The repository has no ingest script, so a session script built `findings.json` and was deleted after the run. Before use, it was replayed on the prior run `2026-11-17T19-55-48Z-b0fb186a` and matched the git HEAD pack finding for finding ..."

The second run produced 4,239 findings across 35 handler rows from a 2,529-URL full-tier crawl. That dispatch used about 270K subagent tokens and 14 minutes. Its job included comparing every prior plan code against the previous pack, so the agent first had to show that its new script reproduced the previous pack before trusting the comparison.

`scripts/` holds `check-ingest-input-completeness.ts`, `build-page-inventory.ts`, `map-sitemap-membership.ts`, `rank-pagespeed.ts`, `extract-schema-values.ts` and others, but no script that runs the Handler Registry.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (Process steps 3-8, Handler Registry)
- `.claude/skills/test-audit-technical-seo/scripts/` (no registry runner)
- Blueprint `seo/technical-seo-audit`, phase `seo-analysis`

## Reproduction

1. Run `seo/technical-seo-audit` through `seo-analysis`.
2. Read the analysis log: the findings pack is built by a session-written script that is deleted after the run.

Seen in 2 of 2 analysis runs whose logs record the step (a third, earlier run's log does not say how it was built).

## Expected behavior

Not provided.

## Urgency

The transform from CSV exports to findings is rebuilt from prose on every run, so finding facts, categories and counts can drift between runs of the same site, and "resolved / remains / new" comparisons depend on the agent rebuilding the same transform. It also costs a large share of each analysis dispatch. Workaround: the agent replays its script on the prior run and checks it matches before use, as the second run did.

## Suspected cause

Supported hypothesis: the subroutine specifies ingest as a handler table for the agent to carry out (match exports, check required columns, emit facts, write `findings.json`), and only the steps before and after it (completeness check, page inventory, sitemap membership) are scripts. On a full-tier bundle with tens of exports and thousands of rows, the agent writes a script to do it, and nothing keeps that script between runs.

View: both (reporter observation from the logs, agent reading of the subroutine and scripts folder).

Files read: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:1-130`, directory listing of `.claude/skills/test-audit-technical-seo/scripts/`, the two analysis logs under `.spec/workspaces/seo/logs/testing/test-audit-technical-seo/`. These are the consumer's installed copies from release `cdaafb3`, not the destination source.

Not inspected: whether the framework repo holds an ingest runner that the release does not ship, and the deleted session scripts themselves.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-16 (limit 30), "spider-findings-ingest script", "findings.json ingest", "ingest handlers script", "ingest deterministic", "handler registry findings" (limit 5-8).

## Agent findings

Reproduced at framework HEAD e2592cf56 on 2026-11-18 by A, B, C, D and E (slots/map-merged.md):

- #687: `map-sitemap-membership.ts` counts any non-self internal `Hyperlink` row and reads neither `Follow` nor source robots. Charted as leaf followed-orphans (forks/orphan-rule.md).
- #693: already fixed by 25ea36ea5 (#661), which the reporting release 04fea969 contained. The run read a stale `.spec/schema.md` copy. Closed as delivered (forks/promotion-consumers.md).
- #700: `validateWrangler` runs `JSON.parse` on any config, so a valid `wrangler.toml` or trailing-comma JSONC throws with no report, and the extension hard-codes `website/wrangler.jsonc`. Charted as leaf wrangler-config (forks/wrangler-config.md).
- #701: ingest Process steps run about 28 handlers as agent work, so every run writes its own script. Charted as leaf ingest-runner (forks/ingest-runner.md).
