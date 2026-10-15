# Fork notes, Slot C: schema capture

Question: Q1 from forks/schema-capture.md. Capture structured data through an approved, versioned Screaming Frog profile and detailed exports, or a separate structured-data collector?

Sources checked locally 2026-10-13: INTAKE.md (#218, #219), forks/schema-capture.md, forks/page-speed-source.md, CHART.md Fog, `integrations/seo-spider/shared.ts`, `integrations/seo-spider/config.yaml`, `integrations/seo-spider/commands/pull.ts`, `integrations/seo-spider/docs/spider-config.md`, `integrations/seo-spider/docs/vps-setup.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` and `spider-findings-triage.md`, `integrations/tests/fixtures/seo-spider/structured_data_all.csv`.

Outside sources (checked 2026-10-12, recorded in forks/schema-capture.md Findings; not re-fetched here because this brief is read-only with no live calls, so exact strings below still need the proof in A3):

- S1. Screaming Frog SEO Spider User Guide, Configuration. https://www.screamingfrog.co.uk/seo-spider/user-guide/configuration/ Structured data extraction is off by default and is turned on per format (JSON-LD, Microdata, RDFa), with validation settings beside it.
- S2. Screaming Frog SEO Spider User Guide, General (includes command line use). https://www.screamingfrog.co.uk/seo-spider/user-guide/general/ Settings that have no CLI option need a configuration saved in the GUI and transferred to the machine that runs the CLI.

## 1. What the code already proves

- F1. The manifest label is a constant, not a measurement. `shared.ts:18` defines `enabled | not_captured`, `shared.ts:690` always picks `not_captured`, and `shared.ts:699` labels a run with no `--config` as profile `default`. So today the manifest says nothing true about either the profile or extraction.
- F2. The CLI plumbing for a profile exists. `shared.ts:492-494` passes `--config <configDir>\<name>.seospiderconfig`, `shared.ts:501-509` passes `--export-tabs`, `--bulk-export`, `--save-report`, and `commands/pull.ts:14` forwards `--config`. Nothing forces an approved profile: the flag is optional.
- F3. Only the `full` tier exports structured data at all, and only the summary. `shared.ts:144` has `Structured Data:All` in `full` only (`config.yaml:22` defaults to `full`, so a default run does request it). `shared.ts:150` bulk exports are links and redirects only. No tier requests a validation-detail export.
- F4. The reading side is already built and waiting. Ingest gates on the manifest at `spider-findings-ingest.md:74` and `:86`, summarises types and error counts at `:109`, and has a `structured-data-detail` handler for a `structured_data_validation` file at `:125`. Triage already grades both categories at `spider-findings-triage.md:101-105` and `:160-163`. F3 means the detail handler can never fire today.
- F5. The summary export carries counts and type names only. The fixture columns are `Errors`, `Warnings`, rich-result counts, `Total Types`, `Type-1` (fixture `structured_data_all.csv:1`). No property values. So summary plus validation detail can report "this page has Product schema with these validation errors". It cannot report the three findings #218 actually cares about: self-assigned `aggregateRating`, opening hours that disagree between pages, and an incomplete main `LocalBusiness`. The first two are valid schema on each single page.
- F6. What the CLI can and cannot set without the GUI. Can: which saved profile to load, which tabs/bulk exports/reports to write, crawl target and output (F2). Cannot, per S1 and S2: turn on per-format extraction or validation. Those live inside the saved configuration. There is no extraction flag in `buildScreamingFrogCommand` (`shared.ts:478-512`) to add a value to.
- F7. One config file on the VPS is proven plain text. Doctor reads `spider.config` with a line regex for `eula.accepted` (`shared.ts:991-993`) and `vps-setup.md:231` creates it with `Set-Content`. The format of `.seospiderconfig` is not proven anywhere in this repo. Do not assume its keys can be hand-written until someone has diffed a real file (A3).
- F8. Profile delivery today is names only. `shared.ts:761` lists `*.seospiderconfig` filenames on the VPS. No content, no hash, no upload path. The only transfer code is download (`scpDownload`, `shared.ts:421`). `spider-config.md:34-37` documents creation as RDP plus GUI File > Save As, and INTAKE #218 says the only profile on the VPS is `js-rendered.seospiderconfig`.

## 2. Options

### O1. Approved, versioned Screaming Frog profile plus detailed exports

One human GUI session builds the profile (extraction on for JSON-LD, Microdata, RDFa, validation on), based on the existing `js-rendered` profile so rendering and crawl limits do not change. The file gets a versioned name, a copy or hash is kept in the repo, it is copied to the VPS config dir (`config.yaml:20`), the `full` tier gains the validation-detail bulk export, and `shared.ts:690` writes `enabled` only when the run used that approved profile.

What it could break or invite later:

- R1. Silent drift. Anyone with RDP can edit the profile in the GUI and every later crawl changes with no diff anywhere. Mitigation is the versioned name plus hash check, neither of which exists yet (F8).
- R2. A new profile built from defaults instead of from `js-rendered` changes the whole crawl, not just schema: rendering mode, depth, user agent. Schema findings would improve while every other finding quietly shifts.
- R3. False confidence. Once the manifest says `enabled`, the audit stops printing a data gap, but per F5 it still cannot see the #218 findings. The gap message disappears before the capability arrives.
- R4. Version fragility. Export tab and bulk export names are exact strings passed to a pinned outside tool (`shared.ts:133-151`). A Screaming Frog upgrade can rename one, and the failure mode (crawl fails, or crawl succeeds with the file missing) is unknown until tested on the installed version.
- R5. The exact bulk-export string that produces `structured_data_validation` is not recorded in this repo. Guessing it from the ingest pattern name is how we got a handler that never fires (F4).

### O2. Separate structured-data collector

After a crawl, take the URL list from `internal_all.csv`, fetch each page again, parse JSON-LD, Microdata and RDFa ourselves, and write findings in the same shape ingest expects.

What it could break or invite later:

- R6. Two snapshots of the site. The collector sees the site at a different time, from a different machine and IP, possibly unrendered where Screaming Frog rendered. When schema findings disagree with the rest of the crawl, there is no way to say which snapshot was real. This cuts against the chart destination: findings only from demonstrably captured data.
- R7. We own validation forever. Schema.org vocabulary and Google rich-result rules change; under O1 the licence fee pays Screaming Frog to track that. Under O2 it becomes our maintenance queue, and stale rules produce wrong client findings.
- R8. A second full fetch of every page doubles load on client sites and doubles the chance of rate limiting or WAF blocks mid-audit. 156 pages is nothing; a 10,000 page crawl is a different conversation with the client.
- R9. It is the only option that can ever catch the F5 findings, because it holds property values and can compare pages against each other. That is real value, but it is a second step beyond capture, not a reason to build a parallel crawler now.

### O3. Skip the GUI, hand-edit config file keys over SSH

Treat the profile as text, write the extraction keys directly, deliver by copy. F7 proves this works for `spider.config` and proves nothing about `.seospiderconfig`. The extraction keys are not in this repo and not in S1/S2 as recorded.

What it could break or invite later: undocumented keys can be ignored silently by a new Screaming Frog version, which recreates exactly the #218 failure (manifest claims capture, export is empty) with better tooling around it. This option is only safe as a delivery method after A3 has diffed a GUI-saved file and shown which lines the GUI itself wrote. Then O3 collapses into O1 with scripted delivery.

### O4. Flip the manifest constant to `enabled`

Rejected. It invents evidence (already noted in forks/schema-capture.md). Ingest at `:86` would then read an empty summary as a confirmed "this site has no schema" result, which is worse than today's honest data gap.

## 3. Recommendation

Take O1, with O3 allowed only as its delivery mechanism after the A3 diff proves the file format.

Why, as the person who has to run audits with this every week:

1. Everything downstream already exists. Profile flag (F2), summary tab (F3), ingest gate, detail handler, triage rules (F4). The missing pieces are one profile, one bulk-export string, and one honest manifest value. O2 builds a second crawler next to a working one.
2. One crawl means one snapshot. Schema findings and every other finding describe the same rendered pages fetched the same way. That consistency is what makes a client report defensible.
3. Validation rules stay Screaming Frog's problem. We already pay for the licence and run their version pin; R7 is a cost with no client-visible benefit.
4. The human GUI cost is once per profile version, not once per audit. Delivery after creation is a file copy into a directory the integration already knows (`config.yaml:20`), and the manifest already records the profile name (`shared.ts:699`), so old crawls stay interpretable if the name carries a version and is never reused for changed content.

Two conditions, without which O1 is O4 with extra steps:

- D1. `enabled` must be earned per run, not asserted. Write it only when the run used the approved profile and the downloaded bundle actually contains the structured data summary (and, once added, the detail export). Keep the three-way distinction from the fork findings: extraction off, extraction on with zero schema found, extraction on with schema present. The current two-value enum (`shared.ts:18`) plus the ingest confirmed-zero rule (`spider-findings-ingest.md:86`) can express this only if `enabled` is gated on profile identity. A run with no `--config`, or with `js-rendered`, stays `not_captured`.
- D2. Say plainly in the audit output what this does not cover. Per F5 and R3, property-level and cross-page schema problems remain invisible. If a future audit needs those, that is a new, smaller question (a property-value export or collector over the same URL set), decided then with evidence in hand.

Also fix the adjacent lie in F1 while here: a run with no profile should not be recorded as profile `default` in the manifest.

## 4. Human-only prerequisites, needs, and the real proof

- A1. Human-only: one operator RDP session on the VPS to open Screaming Frog, load `js-rendered`, enable JSON-LD, Microdata and RDFa extraction plus validation, and Save As a new versioned name. Owner is still pending per forks/schema-capture.md Carries. No agent can do this step; S2 and `spider-config.md:34-37` both put profile creation in the GUI.
- A2. Needs: RDP access to the VPS, the Screaming Frog licence already on the VPS (doctor checks it, `shared.ts:959-985`), SSH env already required by `config.yaml:16-20`. No new API keys, no new accounts for the schema side. The PageSpeed fork's key need is separate and should not be folded into this profile work.
- A3. The real proof call, in order. (a) Before saving, copy the current `js-rendered.seospiderconfig` off the VPS; after saving the new profile, copy that off too and diff them. The diff is the recorded evidence of what the GUI wrote (settles F7 and whether O3 delivery is safe) and confirms nothing except extraction and validation changed (guards R2). (b) In the same GUI session, note the exact bulk export name for structured data validation from the installed version's own menus (settles R5). (c) Run one real crawl through the integration against a site known to have JSON-LD (callbullseye.com from #218 is the obvious candidate, 156 pages all carrying JSON-LD per the manual check) with `--config <new profile>` and the `full` tier, then check three things in the downloaded bundle: `structured_data_all.csv` has non-zero types, the validation detail file exists with the columns ingest requires (`spider-findings-ingest.md:125`), and `manifest.json` records the versioned profile name. (d) Run ingest on that bundle and confirm `structured-data-summary` findings appear and the `data_not_available` finding for structured data does not. Record the bundle as the pinned real-answer fixture, per shared-contracts 3a. A crawl of a site with no schema is the second proof: it must come back as confirmed zero, not as a data gap.

## 5. Pitfalls over the work's lifetime, and Fog that sharpens

- P1. Screaming Frog upgrades. Every upgrade can rename export strings (R4), change validation rules, or rewrite the config file. The recorded A3 bundle plus a doctor-style check that the approved profile name and hash are present on the VPS is the early warning. Today doctor checks licence and EULA only (`shared.ts:959-1014`); it never looks at profiles.
- P2. Profile proliferation. `spider-config.md:53-59` already suggests three profiles. Every profile that audits can run under is another profile that needs extraction on and a version. One approved audit profile, named in one place, or D1 becomes unenforceable.
- P3. Rendering decides what schema exists. JSON-LD injected by tag managers or client JS only appears under JavaScript rendering. The approved profile's rendering mode is therefore part of the schema evidence, and changing it later silently changes findings. Record it with the profile version.
- P4. Larger, slower crawls. Extraction and validation add per-page work to a 4 GB VPS (`vps-setup.md:29`). Watch crawl duration and memory on the first big site; a crawl that times out returns no evidence at all, which must land as `not_captured`, never as zero schema.
- P5. Interaction with the PageSpeed fork. Both forks touch the same crawl entry point. If PageSpeed also goes through Screaming Frog, its key setting lives in the same config files this work versions. Decide the profile question once, here, and let that fork inherit it. Do not create one profile per feature.
- P6. Fog sharpened: crawl-run folder binding (CHART.md Fog). `findLatestRemoteCrawlDir` (`shared.ts:296-318`) picks the newest folder under the site root by write time, and `executeCrawlAndFetch` downloads whatever it returns (`shared.ts:673`). While the manifest always said `not_captured`, binding the wrong folder only produced stale numbers. Under D1, the manifest's claim of capture is derived from the downloaded files, so binding a leftover or concurrent crawl's folder would manufacture capture evidence for a run that never captured anything. The `--skip-crawl` path has the same shape: it reuses the latest folder while the manifest would name the profile passed today (`shared.ts:699`), which may not be the profile that produced those files. This stops being fog the moment D1 lands: per-run binding (or at minimum refusing `enabled` on skip-crawl and on any folder not created by this run) is a prerequisite for an honest manifest, not a cleanup.

Recommendation in one line: O1, one versioned audit profile built once in the GUI from `js-rendered`, the validation-detail export added to `full`, and `enabled` written only for runs that used that profile and brought the files back.
