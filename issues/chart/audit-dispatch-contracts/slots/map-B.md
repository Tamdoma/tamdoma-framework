# Slot B independent territory map

Read-only investigation, 2026-10-12. Repository: `/home/ivan/Work/infra/tamdoma/framework`, branch `main`, HEAD `23cd3d8c949af473e4149891b251131ce530754b`. I did not read A's map, change repository files, run mutating akrogon commands, or close GitHub reports. The final source-tree diff check for `.claude`, `integrations`, and `package.json` was empty. Existing lifecycle-file changes were left alone.

## Evidence and limits

Grounding read: `docs/reference-index.md:5`, `.claude/skills/AREA.md:14`, `.claude/hooks/AREA.md:12`, `.claude/workflow/AREA.md:9`, `integrations/docs/README.md:3`, and `learnings/LESSONS.md`. Particularly relevant observations are routed manifests replacing skill manifests (`learnings/LESSONS.md:41`), fixtures hiding producer/consumer gaps (`learnings/LESSONS.md:108`), identity preservation (`learnings/LESSONS.md:110`), and in-memory results not establishing durable evidence (`learnings/LESSONS.md:117`).

“Present” below means the reported mechanism remains in current-main code or executable instructions. It does not mean I reran a paid API audit, live deployment, or complete Claude Skill session. “Reproduced” names an actual probe performed in this pass. Confidence is high unless qualified. All paths below are repository-relative unless absolute or linked to an external source.

- **E1:** `bun run test:motion-probe` exited 0. All four Playwright tests passed, then the real blepsis probe matched their observations on reveal, accordion, drawer, and disconnected pages. The runner writes and cleans private temporary directories (`.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js:19`, `:28`, `:118`). All four browser runtime directories reported removal.
- **E2:** An inline Bun probe called the real `paginate` and `checkContextDelivery` functions with a temporary transcript. A valid ten-page prompt returned `status: ok`. Adding a separate, sidechain, `isMeta: true` host system-reminder before or after that prompt returned `context-delivery prompt-ambiguous (more than one candidate prompt)`. Temporary files were removed. Reader: `.claude/hooks/infrastructure/context-delivery.ts:75`, `:88`, `:122`.
- **E3:** An inline Bun probe called the real `resolveEffectiveInputManifest`. Setup requires `["handoff"]` for technical SEO and `["handoff","target_url"]` for backlink portfolio. The real template helper left `seo/<site-slug>/backlink-pulls/<run_id>/` unchanged, while square-bracket keys resolved. Functions: `.claude/hooks/validation/validate-handoff-schema.ts:1319`, `.claude/hooks/infrastructure/subroutine-registry.ts:67`.
- **E4:** In a disposable Git repository with `.spec/` ignored, the promotion's exact `git add -A -- <local> <shared>` shape exited 1 for ignored paths. A separate declared `seo/` directory containing an old unrelated file and a new target file appeared as `?? seo/`; staging that literal directory staged both files. This proves the Git behavior used by `.claude/hooks/infrastructure/shared-promotion.ts:285` and `.claude/hooks/infrastructure/git-ops.ts:74`, `:110`, not a full hook replay. The temporary repository was removed.

## Per-report findings

### F213 · #213: unsupported Wrangler whoami flag

**Present. Exact duplicate of #185.** Preflight still calls `wrangler.json(["whoami", "--json"])` and expects an account object (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:86`). The pin remains 4.54.0 (`.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt:1`). Both the simple shim and newer offline test surface accept the invented interface (`.claude/skills/dev-cf-pages-deploy/test/_helpers/wrangler-shim.mjs:13`, `test/offline-cloudflare/self-test.test.ts:105`). #185 records the same command, pin, CLI rejection, and expected outcome (`issues/seeds/185-dev-cf-pages-deploy-preflight-calls.md:9`, `:18`, `:33`).

Root cause: preflight and its test doubles agree with each other, but not the reported pinned CLI. No live deployment or pinned CLI call was rerun here. Locally cached Wrangler packages were 4.148.0, so they cannot validate 4.54.0. Destination **D1**, existing `satellite-deploy-truth` (`issues/chart/satellite-deploy-truth/CHART.md:4`, `:13`). Recommend closing #213 as duplicate of #185, keeping #185 as the undelivered owner.

### F214 · #214: cadence input production and explicit paths

**Present. Substantial overlap with #188, plus explicit ledger-path scope.** The parser accepts only network root and run-mode switches, then hardcodes both filenames (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:251`, `:773`). It requires four external input files (`:787`) and describes loading approved pools without producing them (`subroutines/prep/load-approved-pools.md:15`). #188 already reports the missing producer and config-name mismatch (`issues/seeds/188-write-satellite-publish-cadence-cannot.md:11`, `:13`).

Root cause: the maintenance reader lacks a complete upstream input contract. Existing provider “pools” are a different product: names, slugs, QA, neighborhoods, and citations, not automatically an approved outbound authority pool (`.claude/skills/arch-discover-providers/SKILL.md:117`). Destination **D2**, existing `satellite-current` (`issues/chart/satellite-current/CHART.md:4`, `:12`). Retain #214 until its explicit config/ledger path requirement is incorporated. It adds no reason to create another chart.

### F215 · #215: favicon identity

**Present. No inspected existing-chart duplicate.** The icon link uses the logo asset (`.claude/skills/dev-render-satellite/scripts/render-page.ts:491`). SVG bootstrap writes logo, background, and OG template only (`.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs:22`). The network pairwise metric type has no favicon metric (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:236`).

Root cause: there is no separately represented favicon identity flowing from allocation through render to network comparison. Important current-main constraint: the v2 `svg_only` branch deliberately does not write the image manifest (`.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs:1`, `:18`). Porting only the consumer's `favicon.mark_hash` manifest field would miss that branch. Destination **D3**.

### F216 · #216: technical SEO requires a nested handoff

**Present and manifest resolution reproduced by E3. Same root cause as the first half of #222.** The four named technical SEO phase manifests declare `handoff` as an input (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md:8`, `whole-skill-crawl.md:8`, `whole-skill-planning.md:8`, `whole-skill-validation.md:8`). The meta-create-skill phase repeats it (`.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md:8`). The validator reads `inputs[input.key]`, so the existing envelope does not satisfy this declaration (`.claude/hooks/validation/validate-handoff-schema.ts:995`).

Root cause: an invocation envelope was declared as a nested business input. Destination **D4**. The old `handoff-contract-gaps` chart was handed off and owns different resolved contracts (`issues/chart/handoff-contract-gaps/CHART.md:7`, `:26`). This is a follow-up, not evidence that those old fixes failed.

### F217 · #217: shared promotion into ignored .spec

**Present. Git failure reproduced by E4.** `.spec/` is ignored as consumer-owned runtime state (`.gitignore:3`). Promotion moves files, writes metadata and a forwarding marker, then stages both ignored roots (`.claude/hooks/infrastructure/shared-promotion.ts:273`, `:282`, `:285`). The first failure blocks progression (`.claude/hooks/posttool/posttool-core.ts:231`).

Root cause: promotion couples a filesystem operation to a Git operation incompatible with the repository's state policy. The report's “never advances” is too absolute: after the partial move, a later invocation can return `alreadyPromoted` from the marker/destination test without retrying the failed staging (`.claude/hooks/infrastructure/shared-promotion.ts:319`). That is a retry-consistency pitfall, not proof the first failure is harmless. Destination **D5**. Step commits explicitly exclude `.spec/`, reinforcing the policy conflict (`.claude/hooks/infrastructure/step-commit.ts:31`).

### F218 · #218: structured data always marked not captured

**Present.** The manifest writer accepts a state parameter, but the live crawl caller still sets it to `not_captured` unconditionally (`integrations/seo-spider/shared.ts:590`, `:690`). Full exports include only the structured-data summary tab, and the analysis deliberately suppresses schema summaries when extraction is unproven (`integrations/seo-spider/shared.ts:144`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:86`).

Root cause: the crawl has no verified extraction-capability evidence, and selecting a summary export does not enable or prove extraction. Screaming Frog documents extraction as disabled by default and separately configurable for JSON-LD, Microdata, and RDFa. [Configuration guide](https://www.screamingfrog.co.uk/seo-spider/user-guide/configuration/), checked 2026-10-12. Destination **D6**. A manifest-only change to `enabled` would invent evidence. Live VPS profile state was not inspected.

### F219 · #219: page speed and field data absent

**Present.** No export tier includes PageSpeed, while the analysis handler is conditional and absent handlers become data gaps (`integrations/seo-spider/shared.ts:111`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:117`, `:142`). Destination **D7**. This shares the crawl boundary with #218 but has a separate observable outcome, external credential, coverage rules, and quota behavior.

The report's permanent reliance on PSI for CrUX needs correction before handoff. Google plans to remove CrUX field data from PSI and recommends the CrUX API instead. Its documentation permits keyless PSI but recommends keys for automated use. The reported keyless 429 is an observed environment failure, not a universal API rule. [PSI guide](https://developers.google.com/speed/docs/insights/v5/get-started), checked 2026-10-12. CrUX can have no data for a URL or origin, so “every page has field metrics” cannot be a completion criterion. [CrUX API guide](https://developer.chrome.com/docs/crux/guides/crux-api), checked 2026-10-12.

### F220 · #220: reveal probe mismatch

**Delivered. Current-main command passed in E1.** The directly relevant commit is `4584cf7cb` (2026-10-10), “re-activate probe tab before scrolled snap; poll for post-scroll visibility”. Current code reactivates the tab immediately before the scroll measurement and polls visibility (`.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs:42`, `:162`, `:451`). Commit `6cc020b2f` (2026-10-11) extended bounded waits and reason reporting.

Recommend closing #220 as delivered by `4584cf7cb`, corroborated by this passing test on `23cd3d8c9`. One pass does not establish a universal absence of load flakes. The broader probe-waits work is already represented under merge-flow (`issues/closed/merge-flow/ISSUE.md:5`), so create no new destination.

### F222 · #222: backlink dispatch inputs and placeholders

**Present and both mechanisms reproduced by E3.** The setup phase requires `handoff` and uses angle-bracket output placeholders (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:10`, `:43`). Pull, analysis, and review repeat the nested-input mistake (`whole-skill-pull.md:10`, `whole-skill-analysis.md:11`, `whole-skill-review.md:11`). The resolver substitutes square brackets only (`.claude/hooks/infrastructure/subroutine-registry.ts:67`), and output parity checks those resolved paths (`.claude/hooks/validation/validate-handoff-schema.ts:327`).

Destination **D4** with #216. These are two root causes within the same dispatch outcome. Do not close all of #222 as a duplicate of #216, because the output path defect remains distinct. The broad `/seo/` workaround explains the trigger for #224 but does not eliminate #224's independent ownership defect.

### F223 · #223: checkpoint gate never armed after fork

**Reported symptom is explained by #225 for the recorded backlink scenario. Independent completion regression remains unproven.** Current SubagentStop already calls the shared completer (`.claude/hooks/posttool/subagentstop-skill.ts:78`). A failed context-delivery check prevents progression (`.claude/hooks/posttool/skill-completion.ts:179`, `:281`, `:294`). Reading a log acknowledges it and clears the read gate, without rerunning completion (`.claude/hooks/posttool/posttool-read.ts:93`, `:102`).

The report's deferred-Read model is stale relative to the handed-off SubagentStop contract (`issues/chart/skill-fork-lifecycle/CHART.md:8`). Destination **D8** with #225. Do not blindly restore completion in the Read hook. **Low confidence:** the earlier manual `seo-review` anecdote is the same root cause. Manual checkpoints arm on entry, a different path (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:181`, `:213`). Keep that residual question until the original dispatch failure/entry evidence is checked. Do not close the entire report as a duplicate yet.

### F224 · #224: step commit absorbs old untracked files

**Present. Git behavior reproduced by E4.** Without work-item paths, `resolveStepOutputs` returns the whole `deliverable_dir` (`.claude/hooks/infrastructure/step-commit.ts:60`, `:87`). The commit path scans current Git status inside that directory and stages every returned descendant (`:157`, `:165`, `:175`). There is no dispatch-start ownership comparison in that flow. Git can return an untracked directory as one entry (`.claude/hooks/infrastructure/git-ops.ts:74`).

Root cause: permission to write a directory is treated as proof the current step owns every change inside it. Destination **D9**. Fixing #222 narrows one trigger but does not establish ownership for any other directory-producing skill. The recent `fbff19eed` step-commit commit concerned fixture isolation, not this runtime selection mechanism. Existing output windows contain authority and timestamps, not a file-change baseline (`.claude/hooks/infrastructure/hook-state-tracking.ts:83`).

### F225 · #225: host reminder counted as another prompt

**Reproduced in E2.** `isPromptCandidate` accepts any nonempty, non-summary, non-tool-result sidechain user message for the agent, including the reported host reminder (`.claude/hooks/infrastructure/context-delivery.ts:75`). `firstPrompt` rejects two candidates and also maintains a separate first-entry identity check (`:111`, `:122`, `:123`). Completion then records the failure and skips gates/progression (`.claude/hooks/posttool/skill-completion.ts:189`, `:281`, `:294`).

Root cause: host control text and the actual skill prompt are conflated. Destination **D8**. Tests must cover the reminder before and after the prompt because adjusting only candidate counting can leave the first-entry check broken. Skipping all `isMeta` entries is incorrect because the actual injected prompt is also meta (`.claude/hooks/infrastructure/context-delivery.ts:72`).

### F226 · #226: bundled backlink blockers and side findings

**Core blockers present. Composite overlap, not one safely closable duplicate.** The pass-2 HALT is explicitly required while no structured-output runtime is available (`.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md:85`). The promotion contract expects all nine files at the root and rejects unknown root artifacts (`subroutines/finalize/promote-deliverable.md:72`, `:80`). Those repeat #227/#230 and #228's first item.

Its extra findings must not disappear during deduplication. Classification/cluster writers declare no disk output (`subroutines/analysis/anchor-classification.md:13`, `anchor-cluster-keywords.md:16`). Technical SEO slug derivation uses hyphens, while backlink target identity preserves domain dots and service coverage uses that backlink slug (`integrations/seo-spider/shared.ts:383`, `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md:23`, `subroutines/analysis/service-page-coverage.md:24`). The justification manifest stores notes but no structured protected-domain set (`subroutines/prep/justification-gate.md:45`). Route artifact work to **D11**, prose validation to **D12**, disavow protection to **D14**, and cross-audit identity to **D15**.

### F227 · #227: missing phase persistence and mismatched artifact paths

**Present.** Pull returns an in-memory object, while a separate analysis dispatch requires it (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md:18`, `whole-skill-analysis.md:17`). Normalisation explicitly does not persist the result (`subroutines/data/csv-normalise.md:219`). The writers place files in `analysis/` and `raw/`, while promotion requires root files (`subroutines/analysis/diff-vs-prior-run.md:25`, `ahrefs-spam-signals.md:18`, `toxicity-tiering.md:25`, `subroutines/finalize/promote-deliverable.md:73`). Classification and clustering explicitly return values without writing the CSV files promotion requires (`subroutines/analysis/anchor-classification.md:13`, `anchor-cluster-keywords.md:120`).

Root cause: phase boundaries and disk artifacts have no consistent producer/consumer contract. Destination **D11**, together with #230 and the corresponding parts of #226. A fixture hides this mismatch by creating the missing CSVs, adding `run_root`, and copying writer outputs into the expected root itself (`.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts:314`). A green smoke run cannot settle this report.

### F228 · #228: backlink prose, discovery, signals, and disavow scope

**Mixed report.** The six items need separate dispositions:

1. **Present:** pass-2 HALT repeats F226. Destination **D12** (`.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md:85`).
2. **Coverage gap plausible, exact consumer result unverified:** the generic spam-anchor seed list is narrow (`kit/spam-signals/generic-anchors.md:15`), and Tier 0 cannot contribute a disavow detector (`subroutines/analysis/disavow-tail-build.md:141`). “Disavow is always empty” is unsupported. The contract intentionally requires two detector families, and multiple Ahrefs signals still count as one (`:178`). Destination **D14**. Preserve that distinction when evaluating the reported anchors.
3. **Present:** clustering permits missing `cluster_id`, but the discovery runner types it as required, groups rows without checking it, then calls SERP for each group (`subroutines/analysis/anchor-cluster-keywords.md:97`, `scripts/run-ahrefs.ts:155`, `:518`, `:555`). An unmatched row can create the bogus group or hit the sort's `localeCompare` on an absent ID, depending on row composition. Destination **D13**.
4. **Confirmed contract posture, proposed capability rather than proof every inline run is wrong:** normalise/classify/cluster are specified as in-memory procedures (`subroutines/data/csv-normalise.md:13`, `subroutines/analysis/anchor-classification.md:13`, `anchor-cluster-keywords.md:16`). They have fixture implementations, but those do not establish a production pipeline (`scripts/smoke-promotion.ts:323`). Decide executable ownership within **D11**.
5. **Present risk, no harmful emitted file reproduced:** disavow collapses by root domain with a small suffix fallback (`subroutines/analysis/disavow-tail-build.md:106`, `:125`, `:178`). Destination **D14**. Host-level scope must be retained before detector aggregation, not repaired only during formatting.
6. **Partly contradicted by the spec, live gap plausible:** CSV-mode competitor sidecars can supply brand tokens, and API-mode prose mentions SERP titles (`subroutines/data/csv-normalise.md:158`). However, discovery's retained competitor record has no title or brand field (`scripts/run-ahrefs.ts:53`, `:583`). Destination **D13**. Exact benchmark impact remains unmeasured without the reported input data.

### F229 · #229: SKIP bypasses gate without advancing

**Present and distinct from #223/#225.** The user command sets only override fields and announces that the next phase may proceed (`.claude/hooks/userprompt/userprompt-controls.ts:204`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts:450`). Admission accepts the override (`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts:69`), while completion still requires the current phase slot and a dispatch after phase entry (`.claude/hooks/posttool/posttool-core.ts:346`). Approval uses a separate progression path (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:333`, `:414`).

Root cause: admission state changes without a corresponding workflow transition. Destination **D10**. Repair the transition semantics before designing recovery for already completed downstream runs. Do not simply replay paid pulls or credit stale runs from file existence.

### F230 · #230: missing run_root and bookkeeping rejected by promotion

**Present. Partial overlap with #226/#227, with its own missing-root claim.** Setup's manifest skeleton omits `run_root`, while promotion requires reading it from that manifest (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:84`, `subroutines/finalize/promote-deliverable.md:41`, `:72`). Framework outcome evaluation places its store and lock beside the manifest (`.claude/skills/_shared/scripts/unit-outcomes.ts:120`, `:540`), and completion invokes it for handoffs with `manifest_path` (`.claude/hooks/posttool/skill-completion.ts:212`). The promotion smoke implementation rejects every extra entry except `raw`, including bookkeeping and `analysis/` (`.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts:193`).

Destination **D11**. Keep #230 as a source until both root resolution and normal-run folder compatibility are delivered. The nine-file destination contract can remain strict while the source folder legitimately contains runtime metadata.

## Proposed destinations, forks, practitioner questions, and lifetime pitfalls

These are proposed chart outcomes, not operator decisions. Evidence is the F finding named in each entry. Options and failure consequences below are design judgments based on that evidence.

### D1 · Existing satellite-deploy-truth · #213 → #185

Outcome: the pinned deployment preflight validates the configured account using a real supported operation. Existing fork: `issues/chart/satellite-deploy-truth/CHART.md:13`.

**Q1:** Which account proof is authoritative? Prefer a documented account-scoped API read if the existing token can perform it. A proven newer Wrangler JSON interface is another option, with a wider pin upgrade. Parsing the 4.54.0 table is a narrower compatibility patch but binds the check to human-formatted output. In all cases, test the chosen principal/account mismatch, not merely whether a token is valid. The current runner receives both token and account ID (`.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts:24`). The door must prove the chosen operation on the intended identity before handoff. No such replacement proof was performed here.

### D2 · Existing satellite-current · #188, #214

Outcome: a completed network can execute cadence using supplied, traceable inputs. Keep its existing ideation fork separate within the same chart (`issues/chart/satellite-current/CHART.md:12`).

**Q2:** Materialize a refreshable cadence-input bundle, or derive deterministic lists/inventories directly from authoritative current records? A bundle makes inspection and approval explicit but needs freshness/invalidation rules. Direct derivation removes duplicate state but can make the same cadence request change as source files change. Authority approval remains explicit in either option. Decide where relative config paths resolve and how explicit config/ledger paths are bound together. Test renamed configs, a relocated ledger, an empty legitimate banned set, and stale inventories. The current nonempty banned-list assertion itself needs a policy answer (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:544`).

### D3 · New satellite-favicon-identity · #215

Outcome: each rendered satellite has a separate favicon, and the audit detects prohibited reuse.

**Q3:** Does “same favicon” mean byte-identical files or the same underlying mark despite recoloring? A semantic mark ID catches shared shapes but needs stable allocation/version rules. Byte hashes are easy to inspect but permit identical-looking marks with different serialization. Decide whether old deployed sites retain their marks when new sites join. A redraw on each network change invites identity drift. Exercise the actual `svg_only` renderer path, retained versions, and a deliberate collision, not only the legacy image-manifest route (F215).

### D4 · New audit-dispatch-contracts · #216, #222

Outcome: these audit routes accept their documented handoffs with exact per-run output directories.

No operator fork is required to stop declaring the envelope as `inputs.handoff` or to use the resolver's established `[key]` syntax. Repair the owning manifests and the named meta-create-skill analogue, then exercise setup and the later routes. A framework-wide second placeholder language would widen this fix without solving a new requirement. The material contract question is **Q4:** who binds `site_slug` and generated `run_id` before dispatch, so output parity can resolve exact paths? Bind them in the handoff producer, or provide an explicit supported output-root input. Never regain admission by broadening to `/seo/` (F222, F224).

### D5 · New shared-promotion-state-policy · #217

Outcome: shared promotion completes consistently under the intended Git policy.

**Q5:** Should promotion honor ignored runtime state or force-track it? Recommend honoring the existing `.spec` policy, with filesystem promotion independent of staging. Force-add would create a new versioning policy inconsistent with `.gitignore:3` and `.claude/hooks/infrastructure/step-commit.ts:31`. If tracked consumer outputs must still be supported, define that case explicitly. Verify first attempt, retry after the move, interruption, and an existing destination. Current retry success can mask the first staging failure (F217).

### D6 · New seo-structured-data-capture · #218

Outcome: schema findings are based on demonstrably captured schema and validation evidence.

**Q6:** Use an approved, versioned Screaming Frog profile and detailed exports, or build a separate structured-data collector? Prefer the profile/export route while retaining the existing crawler, unless a concrete required schema check exceeds its capabilities. A separate collector owns rendering, format coverage, and validation independently. For either route, distinguish “capture disabled”, “capture enabled with zero schema”, and “schema present”. Test a known schema error through the actual ingest/report path. Detailed exports are needed for field-level findings (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:109`, `:125`).

Practitioner prerequisite: if the needed setting cannot be expressed through the installed CLI, an operator must save and install the configured profile. Screaming Frog documents GUI-created profiles for settings without CLI options, including transfer to another machine. [General guide](https://www.screamingfrog.co.uk/seo-spider/user-guide/general/), checked 2026-10-12. Owner and installed-version proof are pending. Merely changing the manifest label is insufficient.

### D7 · New seo-performance-coverage · #219

Outcome: every eligible crawled HTML URL receives the requested mobile/desktop lab measurement attempt and a truthful field-data status in the audit.

**Q7:** Run PSI through Screaming Frog or use a resumable direct integration? The crawler route reuses URL discovery but adds remote-profile/key configuration. A direct route makes per-URL retry and resume explicit but adds a collector and report mapping. Screaming Frog documents `PSI.secretkey` and `--use-pagespeed`. [General guide](https://www.screamingfrog.co.uk/seo-spider/user-guide/general/), checked 2026-10-12. Preserve the user's every-page coverage request unless the operator explicitly narrows it.

**Q8:** What failure threshold holds the audit versus reports partial coverage? Define exhausted quota, unavailable target, lab failure, and absent CrUX separately. Keep URL-level and origin-level data visibly distinct, and preserve device and measurement time. Use a separate CrUX contract rather than depending on PSI's disappearing field-data channel (F219). API keys, enabled APIs, quota, and the remote holder if used are prerequisites to real proofs. No key was read or live PSI call made here.

### D8 · New fork-context-completion · #225 and the explained portion of #223

Outcome: host reminder messages do not invalidate an otherwise correctly delivered fork prompt, and successful completion reaches the existing checkpoint path.

No product fork is needed for the reproduced parser defect. Preserve failure for two actual candidate prompts, corrupt fingerprints, and missing pages. Treat the recognized host-only reminder consistently in both candidate and ordering logic. Do not skip arbitrary user text or every meta message. Use a real captured transcript plus E2-style boundary cases and a completion replay that demonstrates gate arming (F225).

**Q9, unresolved evidence:** does #223's earlier manual checkpoint failure have the same preceding dispatch failure, or a separate entry transition defect? Obtain the original phase-entry and failure records before claiming a duplicate. Keep SubagentStop as the completion owner under `issues/chart/skill-fork-lifecycle/CHART.md:8`; Read acknowledgment is not an alternative completion channel.

### D9 · New step-commit-output-ownership · #224

Outcome: an automatic step commit includes only changes attributable to that completed step.

**Q10:** Require explicit produced-file records, or capture a dispatch-start file baseline and compare at completion? Explicit records avoid scanning broad directories but every producer, including shell scripts, must provide trustworthy coverage. A baseline captures old untracked state but must define modified-existing files, deletions, renames, and concurrent writers. A time window alone cannot attribute another worker's write. Existing declared-output windows grant authority rather than ownership (`.claude/hooks/infrastructure/hook-state-tracking.ts:83`).

If attribution cannot be proved, prefer holding the automatic commit with a concrete reason over absorbing the directory. Test pre-existing untracked subdirectories, already-dirty tracked files, unrelated staged files, and changes by another dispatch. Narrowing #222 is useful but not sufficient (F224).

### D10 · New checkpoint-skip-transition · #229

Outcome: SKIP's reported action and the persisted phase position agree, so subsequent work is credited once.

**Q11:** Does SKIP waive checkpoint review and advance, or only allow work while deliberately remaining at the checkpoint? Recommend an explicit skip transition through the same progression writer as approval, retaining a distinct skipped outcome. The second interpretation needs both truthful messaging and rules for delayed credit, and is substantially more complex. Do not record skipped review as an ordinary approval. Inspect whether skipped checkpoints trigger the same output commit policy (F229).

**Q12:** Is recovery of already-completed next-phase work part of this change? If included, accept only dispatch-bound evidence compatible with the new phase visit. Do not infer completion from files or rerun paid pulls by default. The current slot/time check is intentional stale-run protection (`.claude/hooks/posttool/posttool-core.ts:346`).

### D11 · New backlink-artifact-continuity · #227, #230, artifact portions of #226/#228

Outcome: a separately dispatched backlink analysis can consume the completed pull and produce a promotable nine-artifact pack from a normal run folder.

**Q13:** Persist a normalized pull result or reconstruct it deterministically from immutable raw inputs at analysis entry? Prefer reconstruction if raw CSVs plus manifest capture every needed field. It removes a duplicate persisted representation. Persist a versioned result if classification state or metadata cannot be recovered. Neither option requires another paid API pull. Decide executable ownership for normalization/classification/clustering here, including the two missing CSV writers (F227).

**Q14:** Should writers move to one root layout, or should promotion map canonical source paths to the existing flat destination? Prefer an explicit source-to-destination map to avoid duplicating files merely for promotion. Derive the run directory from the manifest path unless there is a demonstrated need to store a second relocatable root. Keep exactly nine promoted artifacts while classifying bookkeeping separately from analytical extras. Do not ignore all `analysis/**` blindly. A real upstream-produced run folder must drive the test because the current smoke fixture fabricates compatibility (F227, F230).

Lifetime checks: a second audit must read the prior promoted pack, optional competitors must remain optional, raw evidence and disavow files must stay excluded, and interruption must not leave a mixed canonical pack. The last property is already promised by the promotion contract (`.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md:77`, `:85`).

### D12 · New backlink-report-validation · #226 and #228 pass 2

Outcome: the prose gate is executable and allows acceptable reports to reach review.

**Q15:** Supply a real schema-enforcing model runtime, or explicitly replace the unavailable blocking pass with an operator/agent review contract? The first preserves the current validator semantics but adds a real invocation, two report calls, error handling, and evidence capture. The second changes acceptance policy and therefore needs an operator decision. A warning labelled “skipped” must not masquerade as a passed validator. Keeping the declared unavailable-runtime HALT leaves the audit permanently blocked (`.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md:85`, `:198`). Prove both an acceptable report passing and a real blocking finding reaching the phase outcome.

### D13 · New backlink-competitor-evidence · #228 discovery and brand items

Outcome: competitor comparisons use defined target clusters and source-backed competitor brand identity.

The missing-cluster defect needs no new user policy: the producer already permits unmatched rows. Keep them in classification evidence, exclude them from cluster-specific SERP queries, and validate the boundary shape (F228 item 3).

**Q16:** Should competitor brand tokens come from explicit operator/sidecar input, retained source title evidence, or both with provenance? Explicit input costs operator effort but avoids invented names. Titles reduce manual work but require filtering ambiguous generic phrases. The current API result discards the title while the normalizer prose expects it (F228 item 6). Check that changing brand evidence changes benchmark buckets correctly. Do not add a fallback cluster solely to make every row queryable.

### D14 · New backlink-disavow-evidence-scope · #228 signal/scope items, #226 protected domains

Outcome: disavow recommendations have independent supporting evidence and cannot accidentally expand a tenant's scope to an entire shared platform or an explicitly protected domain.

**Q17:** Expand sourced spam-anchor evidence while keeping two detector families, or change the corroboration rule? Recommend retaining independent corroboration and measuring the missed-anchor case first. Counting two outputs from Ahrefs as two independent detectors would change the rule, not fix vocabulary coverage (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md:180`). Empty disavow output can be correct. Google says most sites do not need this tool and supports domain or subdomain entries. [Search Console guidance](https://support.google.com/webmasters/answer/2648487?hl=en), checked 2026-10-12.

**Q18:** Use a maintained public/private suffix boundary, an explicit host policy, or an operator-reviewed exact-host allowlist for scope? A suffix dataset needs version/update policy. A small platform list misses future platforms. Exact hosts avoid broad collapse but can produce more entries. Decide structured protected-domain ownership and how previous cumulative entries are handled. Scope must be chosen before aggregation so evidence on one tenant cannot corroborate another tenant through their shared parent (F228 item 5). The report has no emitted harmful file, so keep that distinction visible.

### D15 · New seo-cross-audit-identity · #226 service coverage item

Outcome: a backlink audit finds the intended technical SEO pack for the same site.

**Q19:** Pass the technical SEO manifest/pack explicitly or introduce one shared site-to-artifact identity resolver? Prefer explicit pack identity for this narrow consumer unless multiple live joins justify a common resolver. Renaming old stored slugs would create a migration and prior-run lookup problem. The current mismatch is concrete: technical SEO normalizes dots to hyphens, backlink target paths preserve dots, and service coverage composes a path from the latter (F226). Test both existing path forms and ensure a different site's pack cannot be accepted just because a folder exists.

## Ordering and chart overlap

- **A1:** Join #213 to D1 and #214 to D2. No report in this intake matches the effort-pin predicate outcome of `script-lane-effort` or the path-encoding outcome of `test-paths-with-spaces` (`issues/chart/script-lane-effort/CHART.md:4`, `issues/chart/test-paths-with-spaces/CHART.md:4`).
- **A2:** D4 and D8 are early enabling repairs for real Skill-lane audit demonstrations. Their implementation is independent. D5, D9, and D10 are separate lifecycle outcomes and need not be serialized merely because they touch completion/progression code. D11/D12 can be developed independently but both must be ready before proving backlink analysis through review/promotion (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md:181`).
- **A3:** D6 and D7 share a crawl entry point but different external evidence and completion criteria. Keep separate outcomes. D13–D15 need narrower recorded cases before broad classifier or identity changes. Source-file overlap alone does not create an implementation dependency.
- **A4:** Do not reopen the inspected historical charts as broad containers. `skill-fork-lifecycle` owns SubagentStop completion, while D8 repairs its context check. `phase-outcomes` owns unit outcome semantics, while D11 must coexist with its files (`issues/chart/phase-outcomes/CHART.md:36`). `update-phase-gate` concerns framework updates at user phases, and `split-phase-gates` concerns dev-build-astro verification routes (`issues/chart/update-phase-gate/CHART.md:4`, `issues/chart/split-phase-gates/CHART.md:4`). `verify-gate`/`merge-gate` concern check composition and merge behavior, with #220's underlying repair already landed (`issues/chart/verify-gate/CHART.md:4`, `issues/chart/merge-gate/CHART.md:4`).

## Closure recommendations

- **C1:** Close **#213 as duplicate of #185**. The older identity retains the undelivered deployment outcome. Evidence: F213.
- **C2:** Close **#220 as delivered by `4584cf7cb`**, with `6cc020b2f` as later hardening and E1 as current-main verification.
- **C3:** Keep **#214** as an additional D2 source until its explicit ledger/config path scope is recorded. Most of it duplicates #188, but do not silently discard the added scope.
- **C4:** Keep **#223** until its manual-checkpoint residual is explained. Its backlink symptom belongs with #225, but the whole report is not yet proven duplicate.
- **C5:** Keep **#226/#227/#228/#230** as composite sources across their named destinations. Deduplicate repeated implementation work, not the still-unowned portions of their reports. No other report in this intake has sufficient delivery evidence to close.

The strongest immediate signal is that current fixtures manufacture several contracts that the real audit workflow never produces. D4, D8, and D11 need evidence through their actual producer/consumer boundaries, not another fixture that supplies the missing values itself (`.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts:314`, `learnings/LESSONS.md:108`).
