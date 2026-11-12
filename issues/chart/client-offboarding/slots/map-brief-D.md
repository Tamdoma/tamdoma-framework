# Opening map, chart client-offboarding, slot D

You are slot D, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker. Report #604 (feature request, seen on Skinsation Aesthetics): when a client cancels, no framework flow hands over what was built, so one session copied git-tracked `website/`, stripped framework traces (comments citing `.spec/`, skill and Lens names; JSON `_comment`/`_source`/`$source` keys; `.render-coverage-report.json`, `.indexability-intent.json`, `.schema-recommendations.json`; `"source": "lens-annotation"` values), removed agency origins from the CSP in `public/_headers` and Lens notes from `_redirects`, moved 79 gallery videos (460 MB) off the agency R2 bucket into `public/videos/`, disconnected agency services (Formspark ids, Botpoison script and dependency, CSP entries), excluded `.env*`, compared a normalized baseline build against the cleaned build, zipped it and wrote a client `DEPLOY.md`. Expected: one flow produces every deliverable (source package, optional built landing pages, media off agency storage, deploy guide, list of agency accounts and services to hand over or disconnect), an operator gate picks what is included, never ships framework files or agency secrets, and checks the cleaned build against the original.

Session direction: charted to the smallest version that delivers the reported outcome with existing skills and libraries, naming the outcomes it defers (signposts 2a); fewer parts, reuse one shared part instead of adding a parallel one (1a, 3a); fix the producer so bad output cannot be made, a new blocking check only where nothing else can guarantee the property and the failure would reach production silently (4a); proofs from real artifacts on this machine first, then free calls, paid only inside an approved budget (5a); no migration of live sites (6a). Ask whether the cleanest answer removes a whole class: for example, if build output carried no framework traces in the first place, would stripping still be needed?

## Inputs

- Intake (operator words and #604 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/INTAKE.md
- Session direction: /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/forks/signposts.md, sections "## Taken" and "## Needs". "Recorded, no row" says the flow's per-run choices are asked by its own operator gate at run time and proven on a synthetic export. No live or paid call is approved.
- Live surfaces at HEAD 49522eb576 (the report cites a consumer copy, so re-check each claim):
  - Flow containers: .claude/workspaces/*/blueprints/ and manifest.yaml files, .claude/extensions/ (README.md, the four extensions) and .claude/docs/extensions.md, .claude/skills/admin-mini-blueprint and admin-design-mini-blueprint (transient one-walk blueprints), admin-satellite-network-decommission and admin-satellite-decommission* (closest existing end-of-client flows), .claude/workflow/orchestrator.md.
  - What the export strips or rewires: dev-build-astro (verification-gates.json; where comments citing `.spec/` and composition paths and the three report files are written), _shared/libraries/csp/ (effective-policy.ts, scripts/write-policy.ts: how CSP origins are compiled, and whether agency origins come from inputs that could be dropped), _shared/libraries/formspark/, _shared/subroutines/forms/formspark.md, _shared/schemas/forms-config.md, _shared/subroutines/validation/form-integration.md, dev-lens-connector (Lens review mode), dev-cf-workers-deploy (`_headers`, workers.dev), arch-create-analytics-config (GTM ownership), wherever gallery media goes to R2 (grep), and what in a website build reads `_comment`/`_source` keys.
  - Related: closed Tamdoma/tamdoma-framework#532 (shopify store handover gap); `gh issue view 532 -R Tamdoma/tamdoma-framework` is a free read.
  - Consumer evidence: /home/ivan/Work/personal/MDConsultingNY/Skinsation Aesthetics is an older copy (no export there); other consumer website repos under /home/ivan/Work may serve as read-only test material. Change nothing in any consumer repo.
- Practitioner references, with date read: agency client offboarding and website handover practice (what clients are owed, account ownership transfer, credentials, DNS and hosting handover), and how agencies package static-site handovers.
- Locks: the operator decides every change to what blocks (row N4). Never read .env files or token values (operator instruction, whole session).

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim (which traces a build carries, which agency services a site wires) still true or not, with file and section.
2. The underlying mechanism in two or three sentences.
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason. Include: what container the flow lives in (new blueprint or workspace, an extension, a single admin skill with a script, a mini-blueprint template, or a producer change so builds are clean by default plus a small export script); what is done by deterministic script versus agent judgment; how "never ship framework files or secrets" is guaranteed (allowlist of git-tracked files vs denylist of traces); where the inventory of agency services comes from (one record the build already writes, or re-detected from source); media off agency storage (copy into the package vs hand over the bucket); what "checks the cleaned build against the original" compares and how it normalizes; what the operator gate asks; the deploy guide (template plus facts vs written per run); smallest version and deferred outcomes.
4. Practitioner questions and pitfalls over the work's lifetime (large media, secrets in git history, third-party accounts the client must take over, DNS and domain transfer, analytics ownership, licence of fonts and stock images, sites later rebuilt by the framework while an export exists), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, real dependencies only.
6. Outside operations the leaves would name (R2 reads, Cloudflare, Formspark), and how each is proven without a paid or live write.
7. Anything redundant that can go with the work.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/slots/map-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/slots/map-D.md"
