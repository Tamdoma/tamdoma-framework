# Design: content-batch

## Binding decisions, verbatim

### Chart destination (satellite-network-simplify CHART.md)
A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations.

### Content lane (forks/process-shape.md Taken)
Content lane (2026-09-25, operator "5b - parallelization counts in optimal context by batching. Check that first and challenge me if needed"): O2 batch lane, confirmed after the check (slots/lane-merged.md L1, all three): more than two concurrent writers need the batch lane; context is bounded per worker, not smaller; sessions rise and token cost is unmeasured; production content waits on C3 proof. Batch size moved to forks/content-batch.md.

### Q7 (forks/content-batch.md Taken)
Q7 (2026-09-25, operator "7a"): at most 8 pages per batch, all from one site. Paired 8 vs 12 comparison on real satellite prose by usage, repairs, voice consistency and wall time before changing the cap. Reason: recommended option (B, A); a smaller retry unit, and 8 is a starting bound.

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### Subscription correction (forks/process-shape.md findings, verbatim)
Superseded by operator 2026-09-25 (subscription, no API pricing): content as a script calling the Anthropic API is ruled out. Content stays one Skill call per site; scripts prepare page briefs (allowlist, provider context, link slots), detect violations and return page/paragraph diagnostics; the same subscription session writes prose, repairs flagged paragraphs and makes any semantic anchor judgment, recorded as model evidence (B check D2; anchor-text-probe.md:9-13 and banned-word-paragraph-scan.md:9-13 call a model today). Production finalization accepts session-written prose and does injection, front matter, manifest and validation without importing generation adapters; production provider selectors leave SKILL.md:55-58 and per-site.md:49; provider.ts:29-30 default and replay.ts:32-33,44-46 capture escape are removed from the production path; test replay fails on a cache miss; production is verified with API credentials absent and a network-call trap (B check D3). Zero production writer API calls.

The content lane Taken line replaced "one Skill call per site" with the batch lane. Line numbers at origin/main 30eb2e894: per-site.md:44-49, provider.ts:46-47, replay.ts:32-33 and 41-44.

### CHART.md
- Order: "C1 content production waits on C3 proof. C1 vocabulary, fixture, research, plan, build, gate and deploy do not. Full-network rollout needs one combined C1/C2/C3 same-HEAD acceptance (B D3)."
- Bug disposition: "Point fixes inside the new phases: ... #41 (operational pages out of editorial overlap), #47 (smell test scans all pools) ..."

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API.

## Excluded here
- `batch-lane.ts`, the partition rule, the `group` field and the boundary halts: batch-lane-module.
- The repairs envelope contract and the repair command's gate binding: gate-repairs. This leaf writes satellite findings into that envelope.
- `advance-phase` and its close branches: phase-advance. This leaf only names the branch each of its phases uses.
- Blueprint phase rows, `parallelizable` flags and `repairs_with` wiring: blueprint-route.
- Persona, sitemap, link allocation and image slots that the briefs read: plan-script.
- The page and manifest contract and the pool-path module: fixture-network. This leaf writes and reads them by citation.
- Pool content and the research session that writes it: research-pools.
- Per-persona 404 copy, the renderer and its reader of the page contract: satellite-build. Rendered review: satellite-review. Tokens: design-tokens.
- The combined same-HEAD run with a planted fault: live-replay.
- No cap change. The cap stays 8 until the Q7 paired comparison is run. That comparison is not in this tree.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- There is no auth and no secret. The leaf removes the only secret the writer read.
- Tests run the real prep, assembly, finalize, verify, audit and smell scripts on fixture files. Recorded bodies are real subscription output, labelled as recorded.
- The negative cases are criteria 3, 4, 6, 8, 10, 11 and 12.
- The flow is not browser-facing. Criterion 13 is a real subscription invocation that leaves the repairs file and page artifacts.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- `.claude/skills/write-satellite-batch/SKILL.md` (new).
- write-satellite-content: SKILL.md routes `prep`, `finalize` and `verify`, with `phases/per-site` and `dry-run-feasibility` kept.
- write-satellite-content subroutines under prep, finalize, validation and new targeted repairs.
- Four scripts, each the entrypoint of one step: `scripts/prepare-briefs.ts <network_id>`, `scripts/assemble-page.ts <brief_path> <body_path>`, `scripts/finalize-network.ts <network_id>` and `scripts/verify-network.ts <network_id> <gate_handoff_path>`.
- `data/page-brief.schema.json` and `data/page-evidence.schema.json`.
- `scripts/content-weaver-contract.ts`, which is reused.
- Deletion of `scripts/llm/` and `scripts/per-site-dispatch.ts`. `finalize-network.ts` replaces its manifest writer (per-site-dispatch.ts:115-175).
- The shingle page selection in audit-core.ts:476-479.
- A new shared pool smell script, called by acceptance.test.ts:146-172.
- The `applied_ideas` field in `data/page-evidence.schema.json`, `pageBodySha256` in content-weaver-contract.ts, the `dilutor_choice` unit subroutine in write-satellite-batch, and the update-idea rules in section "Update cycle units" in prepare-briefs.ts, assemble-page.ts, finalize-network.ts and verify-network.ts.

**Body hash.** Single producer. cadence-apply imports it.

```ts
// .claude/skills/write-satellite-content/scripts/content-weaver-contract.ts
export function pageBodySha256(pagePath: string): string;
// sha256 (:102) of parseMarkdownDocument(file bytes).body (:331); the page file's actual body, never a manifest field
```

**One path for every writer.** Batch workers and the legacy `phases/per-site` route share the same loop, so old-contract networks at the content phase also run with zero API calls. The session writes a body per brief, runs `assemble-page.ts` on its pages, and fixes each flagged paragraph. It reruns assembly until clean or until it records a refusal.
- Assembly reuses `injectClientLink`, `injectDilutors`, `runReviewPageChecks` and `assertMethodologyNote` from content-weaver-contract.ts. It never generates text, rerolls or calls a model.
- Banned-word detection stays a script. Rerolling becomes the session rewriting the flagged paragraph.

**Anchor judgments.** (F) The anchor probe becomes a worker instruction. After the body is final, the session judges every body anchor and writes the judgments into the page evidence together with `anchor_judgments_body_sha256`, the body hash it judged (B, fixture-network design.md, "Page and manifest contract").
- Assembly sets `generation.body_sha256` and checks that every body link has one judgment with a matching `anchor_text` and `target_url`. (B) Assembly and finalize copy `anchor_judgments_body_sha256` from the evidence unchanged and never compute it. Verify recomputes the final body hash and requires both fields to equal it.
- Any mismatch is a `links` finding for the page. The repair re-judges every anchor of the page. There is no per-paragraph hash.
- A NO verdict records the refusal reason `anchor_text_mismatch`.

**Repair kinds.** They map from `RefusalReason` (content-weaver-contract.ts:30-38):
- `paragraphs`: banned token, `unknown_proper_noun`, `unsourced_number`.
- `links`: `no_natural_host`, `topic_mismatch`, `anchor_text_mismatch`, `planned_position_impossible`, a missing or stale judgment.
- `review`: `methodology_note_missing` and the review page checks.
- Any other finding is unmapped and blocks (criterion 6).

**One repair entry per page.** (B) Verify writes exactly one repair entry for a page with findings, so C3 never dispatches two writers to one page. `items` lists every finding of that page. `kind` is the first present in the fixed order `paragraphs`, `review`, `links`. Every repair procedure resolves all listed items, whatever its kind, and ends by re-judging every anchor of the final body and writing a new `anchor_judgments_body_sha256`.

**Verify route.** It is script-backed on write-satellite-content, like content-quality-check. It writes the gate-repairs envelope with `blueprint`, `output_dir`, `units_per_batch: 8` and `gate_handoff_id`.

**Route-aware admission.** (both) The existing `inputs.variants` mechanism adds required keys when a `when` input matches (.claude/hooks/infrastructure/handoff-resolver.ts:123-140), as dev-cf-pages-deploy does with `deploy_mode` (SKILL.md:21-25). (F) Today every input is required per site (write-satellite-content/SKILL.md:17-49).
- `mode` becomes required, with values `per-site`, `dry-run-feasibility`, `prep`, `finalize` and `verify`.
- Base `required` keeps the keys every route needs: `network_config_path`, `providers_path`, `banned_token_path`, `universal_voice_bans_path`.
- (F) Variant `when: {mode: [per-site, dry-run-feasibility]}` requires the five per-site keys: `persona_path`, `sitemap_path`, `link_plan_path`, `dilutors_path`, `output_dir`. Under `prep`, `finalize` and `verify` none of the five is present.
- Variant `when: {mode: [prep, finalize, verify]}` requires `network_id` and `network_root`. `verify` also requires `gate_handoff_path`.
- The legacy blueprint phase's handoff gains `mode: per-site`. Its other keys and paths do not change.

**Batch manifest.** `output_dir` is the network artifact root in the repo-rooted form make-batch-handoffs.sh accepts (`/` prefix, :69-72): `/seo/satellite-network/<network_id>`. Unit paths are relative to it, and create prefixes them once (make-batch-handoffs.sh:102-106). `spec_path` is repo-relative. Literal manifest:

```yaml
blueprint: satellite-network-v2
output_dir: /seo/satellite-network/<network_id>
units_per_batch: 8
units:
  - unit_id: site-3/best-botox-clinics
    unit_type: topn_list                   # targeted/page-kind-topn_list
    group: site-3
    path: site-3/04-content/pages/best-botox-clinics.md
    spec_path: seo/satellite-network/<network_id>/site-3/04-content/briefs/best-botox-clinics.json
    evidence_path: seo/satellite-network/<network_id>/site-3/04-content/evidence/best-botox-clinics.json
```

A repair entry uses the same `unit_id`, `path`, `group` and `spec_path`, plus `kind` and `items`.

**Update cycle units.** (G4, D3, D7, Q41) The cycle record is plan-script design.md, "Update cycle record".
- Prep, finalize and verify run over `affectedSites` only.
- Prep resolves every `pending` idea of the open cycle for each affected site, before any unit is emitted:
  - An idea already listed in its page's evidence under this `cycle_id` was verified before its edit and is not resolved again. This keeps a resumed prep stable.
  - `refresh`, `internal_link`, `outbound_authority`: the page file `04-content/pages/<slug>.md` must exist and its slug must be in the current `weave-manifest.json`, or the idea is rejected `SOURCE_MISSING`. `pageBodySha256` of the page file must equal `source_body_sha256`, or the idea is rejected `SOURCE_CHANGED`. The resolved brief records that hash as `bound_body_sha256`. An `internal_link` target slug missing from the site's current sitemap is `SOURCE_MISSING`.
  - `dilutor_refresh` (D7): the source pages are the current manifest pages whose parsed body holds a Markdown link to `replace_url` (Q41 "from current content"). Zero pages rejects the idea `SOURCE_MISSING`. This covers the placeholder `https://old-dilutor.example/resource` (run-drip-cadence.ts:535). The choice unit's brief carries each source page's parsed body and its `pageBodySha256`, so the judgment reads a fixed input.
  - Every rejection is written through `setIdeaOutcome` and never halts the run.
- An existing page with one or more resolved page ideas becomes one edit unit carrying `review_only: true`. Create emits it even though the page file exists (.claude/skills/_shared/scripts/inject-context.ts:48, :211, make-batch-handoffs.sh:5, :104-105). All page ideas for one page are in that one unit, so one writer owns the page ("One repair entry per page"). Its brief adds `update: { cycle_id, ideas: CycleIdea[], bound_body_sha256 }`.
- A new page planned from an idea has no file and is an ordinary create unit whose brief adds the same `update` block with `bound_body_sha256: null`.
- Each resolved dilutor idea becomes one `dilutor_choice` unit with path `<site_id>/04-content/update-choices/<cycle_id>/<idea_id>.json`. Its brief carries the idea, the candidate URLs and the source bodies with their hashes. One session chooses once per idea, however many pages it spans.
- A choice file is valid when its `cycle_id`, `idea_id` and `candidate_urls` equal the idea's, `dilutor_url` is one of the candidates or `null`, and every `judged_sources` hash equals the current `pageBodySha256` of that page. Prep, finalize and verify use this one check.
- Prep writes `_batch-assignments.yaml` with ordinary batches of 8 units per site, in site order (Q7). No batch is sized by a dilutor idea.
- A page whose evidence already lists every idea of its unit under this `cycle_id`, with `body_sha256` equal to the current body, emits no unit. A choice unit whose file exists and is valid emits no unit, and one whose file is stale is emitted again with the current bodies. A resumed prep therefore never applies an idea twice.
- Worker rules, in write-satellite-batch:
  - A page unit applies every idea in the brief and records `applied_ideas: [{ cycle_id, idea_id }]` in the page evidence.
  - Internal and authority links are body links. Like every body link, they get an anchor judgment ("Anchor judgments"). They are not added to manifest `links[]`, which stays `client | dilutor`.
  - A `dilutor_choice` unit reads the source bodies in its brief and writes `{ cycle_id, idea_id, candidate_urls, judged_sources: { slug, body_sha256 }[], dilutor_url: string | null, session_id, tool_use_id }`, copying `judged_sources` from the brief and choosing one URL from `candidate_urls` that fits every source page, or `null`. It edits no page.
  - Workers write only their page, body, evidence or choice file. No worker and no assembly writes `link-plan.json` or `dilutors.json`.
- Before its first write for a unit whose `bound_body_sha256` is not null, `assemble-page.ts` recomputes `pageBodySha256` of the page file on disk. A new page has a null bound hash and no file, and skips this check. When the page evidence does not yet list the unit's ideas under this cycle and the hash differs from `bound_body_sha256`, it refuses `SOURCE_CHANGED` for that page and writes nothing. Finalize then rejects the page's ideas `SOURCE_CHANGED`.
- Finalize is one sequential process and the only writer of the shared plan files during a cycle:
  - It skips a choice file that is not valid. Verify then reports it.
  - For each valid choice file with a URL, it calls plan-script's `applyDilutorSwaps` on `04-content/link-plan.json` and `04-content/dilutors.json` with the idea's source pages, and writes both through temp files and renames. A rerun applies nothing new.
  - A valid choice of `null` rejects the idea `NO_REPLACEMENT_CHOSEN`. The swap is not applied and the pages keep the old link.
  - It writes page ideas `applied`, with the page slug, when the page evidence lists them and its `body_sha256` equals the current body. It writes a dilutor idea `applied`, with the slugs and URL, when every source page body links `dilutor_url`. Anything else stays `pending`.
- Verify findings, each mapped to its unit's one repair entry:
  - A page idea still `pending` after finalize is a `paragraphs` finding.
  - A choice file that is not valid is a `links` finding `dilutor_choice_stale` on the choice unit. Its repair judges again against the current bodies, which the repair brief carries with their hashes. Verify's repair round reruns finalize first, so a refresh edit made in the same phase is judged before any plan file changes.
  - A source page whose body still links `replace_url` after its swap is applied to the plan files is a `links` finding `dilutor_swap_pending` carrying `{ replace_url, dilutor_url }`. `injectDilutors` only fills `[[DILUTOR_PLACEHOLDER_n]]` markers in drafts (content-weaver-contract.ts:204-210), so it is not used here. The repair worker rewrites every Markdown link to `replace_url` in the published body into a link to `dilutor_url`, choosing its anchor, and records an anchor judgment for each ("Anchor judgments", "One repair entry per page"). Assembly of that repair refuses unless the body holds no `replace_url` link, the number of `dilutor_url` links equals the number of `replace_url` links before the repair, and every body link has an anchor judgment. C3 dispatches these repairs in ordinary batches of 8.

**Lane commands.** Prep runs batch-lane-module's `create`, finalize runs its `sync`, and a repair round runs gate-repairs' `repair` with the verify gate handoff. The argument lists are the producers' and are not restated here.

**Phase close.** (F) content-writing closes through the `parallelizable` branch of `advance-phase` with this manifest. content-verify closes through the `repairs_with` branch with its gate handoff. Prep and finalize close from completion.

**#41.** Editorial pages are the slugs in the site's `weave-manifest.json`. The legacy per-site route writes the same manifest, so one rule serves both contracts. Error and operational pages the writer did not produce are never shingled.

**#47.** The phrase key is the first five non-numeric word tokens. The script takes a `PoolPaths` and the providers path and derives its file list from the `PoolPaths` fields, so the frozen network pools and the checked-in hvac data run through one function. It keys only copy fields (`topics`, `question`, `neighborhoods`, `scopes`, slug values, provider names), never source URLs.

**Dependencies:** blocked by plan-script (briefs read persona, sitemap, link plan and dilutors), gate-repairs (envelope and gate-bound repair) and (B) phase-advance (the real `advance-phase` close tests in criterion 7). batch-lane-module comes in through gate-repairs. The pool-path module and page contract come in through plan-script's own dependency on fixture-network.
