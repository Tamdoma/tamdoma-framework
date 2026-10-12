# Cross-audit identity: blind notes, Slot B

Read 2026-10-12 on main. HEAD observed during inspection: `26514e8f4aeb40f610e75e5f6149eb846238a6a4`. No A or merged notes were read. No outside calls, client changes, or writing lifecycle commands were made.

`B = .claude/skills/test-audit-backlink-portfolio`, `T = .claude/skills/test-audit-technical-seo`, and `W = .claude/workspaces`, relative to `/home/ivan/Work/infra/tamdoma/framework`.

## Q1. Backlink audit receives the technical SEO pack explicitly, or a shared site-to-artifact identity resolver is introduced?

### 1. Pick, reason, cost

**D1. Pass the selected technical SEO pack explicitly.** Make coverage's existing `shared_pack_root` a supported optional production input rather than a testing-only override. Remove its default derivation from the backlink `site_slug`. The orchestrator carries the selected producer pack root through setup and analysis, and the run manifest records the source binding or an explicit absence. Coverage reads that root's declared `findings.json`. A pack path is a read reference, not a separately chosen backlink output root.

When a technical audit has just produced the reviewed shared pack, use its actual published path. For an existing pack, select the concrete producer path, as the website technical-fix workflow already does. Do not construct it by replacing dots in the backlink slug, reverse a slug into a domain, or search alternative spellings until a file happens to exist. Validate the producer's target/crawl provenance and finding schema against the backlink target. Folder spelling is not target identity. Foreign URLs within an otherwise correct findings pack are filtered as the existing coverage contract requires, not mistaken for evidence that the whole pack belongs to another site.

Reason: removes the failing inference at the consumer boundary, works with existing hyphenated packs, and respects the already settled backlink identity resolver. Only two inspected audit families use site-scoped packs here. The satellite audit uses network identity. There is no demonstrated need to migrate every SEO producer to one folder convention to repair this read.

Cost: thread the optional reference through the blueprint, top-level skill inputs, phase declarations and manifest; pair its technical producer schema with the coverage reader under systemic 2a. Selection has to happen once, and an ambiguous legacy pack may need operator identification. A rolling shared pack can change between phases, so bind the consumed revision/content fingerprint and detect a changed source on replay rather than silently changing the audit. A path alone does not make an input immutable.

**D2. Distinguish absence from a bad supplied reference.** With no technical pack, keep the existing coverage route: attempt the already documented sitemap source, then return `unavailable` with a reason if it yields no usable candidates. That state is informational and does not block the backlink audit. It must not become `zero`, a missing-page recommendation, or an automatic technical crawl. An explicitly supplied missing, unparseable or wrong-site pack is an invalid declared input and should fail at validation, not disappear into the absence branch. A valid correct-site pack with no usable URL evidence can take the existing sitemap/unavailable route with its reason recorded.

### 2. Rejected options and reasons

- **O1. Introduce a shared site-to-artifact resolver for all audits now.** A helper can centralize lookup rules, but does not remove the need to know which producer pack and revision is intended. If it changes producer naming, it also needs migration of local and remote crawls, `latest.json`, workspaces, shared packs and consumers. If it preserves names, it still needs producer-specific rules or explicit bindings. That is a larger dependency than the observed reader defect requires, and technical crawl-run binding already belongs to seo-crawl-evidence.
- **O2. Standardize all slugs by changing one audit's convention.** Changing backlinks to hyphens contradicts its settled dotted identity, separates new promotion/prior-run paths from old dotted packs, and affects vocabulary admission and resume. Changing the spider to dots separates new lookups from existing hyphenated local/remote crawl roots and technical packs. Neither is a safe incidental change to coverage.
- **O3. Try both dotted and hyphenated paths, or turn every dot into a hyphen in the consumer.** This hides a producer/reader mismatch and makes behavior depend on whichever historical folder exists. The spider transform is lossy and also includes URL path text. It cannot be reversed to establish identity. Two matching folders would require an unexplained preference and could select stale evidence.

### 3. Evidence: tier, source, date

**F1. Operator evidence, #226 intake and locks, read 2026-10-12.** `issues/chart/backlink-audit-run/INTAKE.md:34` records `callbullseye.com` versus `callbullseye-com`. The operator's 2026-10-12 correction prioritizes impact. `issues/chart/audit-dispatch-contracts/forks/run-identity-binding.md` Taken 1a binds backlink identity through the skill-owned resolver. Taken 4a explicitly leaves technical crawl-folder binding to seo-crawl-evidence, whose `CHART.md:16` retains it as unresolved. Promotion-layout and pull-handoff keep the nine-file dotted backlink destination and exactly four prior-pack reads. This fork should remove cross-audit path guessing without reopening those locks.

**F2. Better-than-training evidence, inspected backlink code, read 2026-10-12.** `B/scripts/resolve-run-identity.ts:84-106` normalizes the host and defaults to its last two dot-segments, with a checked override for the documented suffix cases. `B/libraries/url-normalisation.md:16-22` gives dotted apex `site_slug` and canonical HTTPS target URL. `resolve-run-identity.ts:148-162` checks recorded slug/run against the manifest path on resume. The closed `issues/closed/audit-dispatch-contracts/backlink-run-identity/brief.md` confirms these delivered requirements. No other open or closed slug-normalization issue was found by the scoped search.

`B/subroutines/analysis/diff-vs-prior-run.md:52` composes the backlink prior-pack path from that same bound slug. `W/seo/blueprints/backlink-portfolio-audit.md:138` names the corresponding promotion destination. Changing this slug would change prior-run identity, not just fix a technical-pack read.

**F3. Better-than-training evidence, technical producer code and a pure local call, checked 2026-10-12.** `integrations/seo-spider/shared.ts:383-390` lowercases the URL, removes protocol/leading `www`, drops query/fragment, and replaces non-alphanumeric runs with hyphens. It does not isolate the hostname before deriving the slug. `:634-639` uses it for local and remote site roots. `:691-715` writes that slug in the manifest and returns the concrete crawl paths. `:724-736` reads `latest.json` under the supplied slug.

Read-only call to the actual exported function:

```text
bun -e 'import {siteSlugFromUrl} from "./integrations/seo-spider/shared.ts"; for (const target of ["https://callbullseye.com/","https://www.robertbpayne.com/","https://a.b.com/","https://a-b.com/","https://callbullseye.com/plumbing/"]) console.log(JSON.stringify({target,slug:siteSlugFromUrl(target)}));'
```

Observed `callbullseye-com`, `robertbpayne-com`, `a-b-com`, `a-b-com`, and `callbullseye-com-plumbing`, respectively. This proves the local transform and a collision/path sensitivity. It does not prove a remote crawl or promotion. Do not silently change this integration in the coverage fix.

`T/subroutines/phases/whole-skill-crawl.md:48` passes the integration-returned slug to `scripts/prepare-analysis-directory.ts:3-4`, which places analysis under `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<producer-slug>`. `W/seo/blueprints/technical-seo-audit.md:72-73` promotes to the same producer slug under shared deliverables.

**F4. Better-than-training evidence, reader and handoff inventory, read 2026-10-12.** Searches covered skills, workspace blueprints and integrations, excluding fixtures/tests/recordings:

| Reader or workflow | Current identity/path behavior |
|---|---|
| C1. Backlink `analysis/service-page-coverage` | `:18-24,49,87` takes backlink manifest identity and defaults another audit's pack path from it. This is the direct faulty cross-audit composition found. |
| C2. Website `technical-seo-fix` | `W/website/blueprints/technical-seo-fix.md:85-87,133-134` enumerates actual technical packs and carries the selected producer slug, shared path and promotion record. It does not substitute a website/backlink slug for the technical slug. |
| C3. Technical redirect inventory | `T/scripts/build-redirect-inventory.ts:5,147-157,260` imports the spider's own slug/root function, follows its `latest.json`, then reads the referenced crawl. A spider naming change would affect this reader. |
| C4. Spider project/latest reader | `integrations/seo-spider/commands/project.ts:16-17` and `shared.ts:724-736` share the integration's producer slug. They are not evidence for deriving a technical pack from a backlink slug. |

Website creation blueprints invoke technical SEO, but no additional cross-audit slug-derived pack reader was found there. The other SEO workspace blueprints are `data-led-pr-campaign` and `satellite-network-v2`: the former names PR artifact paths, while the latter carries `network_id` and uses network paths (`satellite-network-v2.md:94`). Its audit skill receives network identity, not one universal site-audit slug. References in `_shared/libraries/r1-r7-execution-method.md` describe audit outputs but do not define another technical-pack lookup.

`W/seo/blueprints/backlink-portfolio-audit.md:169-183` carries backlink `site_slug`, `run_id` and `manifest_path` within that audit, but no technical-pack reference. `B/subroutines/phases/whole-skill-analysis.md:9-22` likewise has none. Technical SEO's `Crawl -> Analysis` handoff carries its own existing manifest/exports/deliverable directory (`technical-seo-audit.md:85-93`). No cross-audit handoff joins the two today. The explicit reference must be declared and passed, not merely added as a testing argument on the leaf.

**F5. Better-than-training evidence, client folders, read 2026-10-12.** Observed local paths under `/home/ivan/Work/mutual`:

| Client | Existing artifact spelling and evidence |
|---|---|
| M1. Robert B Payne | `United Comfort Group/Robert B Payne/seo/robertbpayne-com/` holds the April crawl and June backlink run. Crawl manifest records `robertbpayne-com`; backlink manifest records `robertbpayne.com`. Shared technical pack is under `technical-seo-audit/robertbpayne-com/`; shared backlink pack is under `backlink-portfolio-audit/robertbpayne.com/`. |
| M2. Comfort First | `United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/` and its shared backlink pack are dotted. No technical shared findings pack was found locally. June coverage records `unavailable`, reason `shared-pack-missing`. |
| M3. Bullseye | `United Comfort Group/Bullseye Home Services/seo/callbullseye.com/` holds a June backlink manifest. No local hyphenated crawl or technical shared findings pack was found. The October mismatch is intake evidence, not a reproduced October pack in this filesystem. |
| M4. Arimed | `Arimed/seo/arimed-eu/latest.json` points to its April crawl. Technical findings exist under the hyphenated workspace deliverable directory. No shared technical findings pack was found locally. Workspace output alone is not proof of publication. |

For M1, the dotted technical lookup does not exist. The real shared technical `findings.json:2-4` records `site=https://www.robertbpayne.com/`, `site_slug=robertbpayne-com` and Windows crawl provenance. It has 620 findings, 525 with `address`, including third-party hosts. Twenty-three distinct target addresses have apex/first-level depth before exclusions. Its own target URL establishes identity more reliably than renaming its folder. June backlink coverage records `sitemap-fallback` despite this technical pack's presence. This supports the failure mechanism, but historical outputs do not prove the new writer/reader contract.

M1's old backlink manifest/path disagree, so it cannot be resumed through the current locked resolver. Passing a technical-pack reference fixes cross-audit consumption, not that historical resume defect. No old paid raw folder should be silently renamed or its manifest rewritten as part of this choice.

**F6. Better-than-training evidence, absence and diff contracts, read 2026-10-12.** `B/subroutines/analysis/service-page-coverage.md:85-89,128-132` already tries technical findings, then sitemap, then informational `unavailable`, never a phase block or a zero-page verdict. `:110-115` has bounded reasons for missing/no-usable pack or sitemap evidence. Preserve that distinction when the reference is optional.

`B/libraries/run-diff-contract.md:46-50` currently excludes `unavailable` from its coverage states. `B/scripts/verify-diff-fixture.py:88-92` also reads `service_page_coverage`, while the real findings writer/client outputs use `coverage_findings`. The settled pull-handoff requires the new diff to follow the real writer, so the no-pack state must be carried through that repair rather than coerced to zero. An unavailable-to-covered change can be a change in evidence source, not a newly created page.

### 4. Pitfalls and removals

- **R1. Wrong-site or stale input is accepted because a filename exists.** Validate the selected producer pack's schema and target/crawl provenance before paid work when it already exists. Bind the source revision/content fingerprint for replay. Reject invalid explicit input. A pack created during the route is checked after its producer, per systemic 4a. Do not require every address to have the target host, because technical findings legitimately include external pages.
- **R2. A slug cleanup loses existing crawl pointers, paid runs or prior promoted packs.** Keep producer-local paths and the locked backlink slug unchanged. Carry read references across audit boundaries. A future naming migration needs its own scope and compatibility decision, not implicit dot/hyphen probing in this reader.
- **R3. No pack is presented as missing service pages.** Declare absence and preserve the existing sitemap/unavailable outcome. Pair coverage, consolidation, diff and report readers on a schema that can express `unavailable`. Proof must include a genuine absent pack, valid pack without usable addresses, and an explicitly invalid/wrong-site pack.
- **R4. Fix exists only in leaf prose or test overrides.** Thread the reference through real skill/phase declarations and blueprint handoffs, record it in the run manifest, and have analysis use the same production reader as proofs. Use writer-produced technical findings and verify a second backlink audit consumes its own promoted four-file prior input while the technical source path remains independently bound. Do not add a tenth promoted backlink artifact or a fifth prior read. Live sitemap behavior was not probed under this read-only/no-outside-call brief.

### 5. Additional questions

- **Q2. Is a missing technical pack optional evidence or a prerequisite for the whole backlink audit?** Recommend optional evidence as the existing coverage contract states. If complete technical coverage is required instead, that is an explicit prerequisite and cost change, not a path-normalization fix.
- **Q3. What source revision is bound when an existing rolling shared pack is selected?** Recommend recording its fingerprint and producer crawl provenance, then refusing a silently changed source on replay. If uninterrupted replay after later promotion is required, decide whether a source snapshot is needed. An explicit path and a shared resolver both face this issue.
- **Q4. Can findings-derived URLs support a proven zero coverage verdict?** The Robert technical pack's shallow addresses include a 404 finding for `/toys-for-tots/`, and the reader derives candidates from diagnostic addresses rather than a complete verified live-page inventory. Passing the correct pack does not establish completeness, page health or freshness. Settle the evidence needed for zero/one/covered and how unavailable/source changes appear in the diff before an implementer guesses. Keep deeper-page inclusion and URL matching changes outside this identity fix unless separately chosen.
