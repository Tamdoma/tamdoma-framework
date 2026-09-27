# Fable review, C1 satellite-network-simplify (11 leaves)

HEAD e12399723. All file:line cites verified at HEAD unless marked "draft cite".

## Verdict

The 26 B gaps are mostly cross-leaf interfaces, and most of them exist because the split cuts two units in half: the build hub (build-record, satellite-renderer, design-tokens audit branch) and the review loop (rendered-review, blueprint-route, satellite-renderer). Merging those into two leaves removes about half the gaps without new contracts. Five added mechanisms guard fragile parts instead of removing them: the ledger lock, per-site deploy forks plus a handoff generator, the plan-script step cache, the golden dist per renderer version, and the rollout leaf re-proving C2 and C3. Below: split (S), unneeded parts (U), contradictions (C), guesses (G), sound (OK), and the proposed shape (D).

## S. Split

### S1. The build hub is cut in two
Problem. build-record has one producer, the renderer. The build-record block, the token API and the page/manifest contract are each copied "byte-identical" into three drafts, and the ledger header carries the hack "whichever of plan-script and build-record merges first adds these two functions". Every copy is an interface someone must keep equal.
Evidence. build-record/design.md and satellite-renderer/design.md share the record block and the token API; satellite-renderer/design.md and content-batch/design.md share the page/manifest contract; B gaps 3, 5, 8, 9, 10, 11 are all seams inside this hub. At HEAD the record consumers are one module each: `dev-cf-pages-deploy/scripts/libraries/ledger.ts:9-14` (forces "0.3.0", reads the `per-site-dom-anonymize` hash) and `subroutines/validation/preflight/index.ts:4,41-55` (`assertBuildFresh` over the anonymizer summary).
Smaller fix. One leaf `satellite-build`: renderer, build record, slot bootstrap call, the audit's contract branch (`readRecordedOutputHash`, `assertBuildFresh`, `requiredInputPaths` at `audit-core.ts:560-574`, `designSystemSlug` fallback at :647-652), and the token API as a file contract (`05-design-system/tokens.yaml`, already produced by `design-create-design-system` route `finalize/satellite-tokens`, SKILL.md:40,104,173). Nothing copies a TS interface across leaves.

### S2. The review loop is cut in three
Problem. rendered-review owns the records, blueprint-route owns the worker `test-rendered-satellite-batch`, the gate `verify-rendered-review.ts`, the repair script `apply-review-repair.ts` (which lives in `dev-render-satellite/`, the renderer's skill) and the inventories, and satellite-renderer owns variant-assignment that both read. B gaps 14, 15, 16, 22 are this seam.
Evidence. blueprint-route/design.md "review worker" and "apply-review-repair.ts owned by blueprint-route"; rendered-review/design.md `08-review/verdict.json` + `repairs.json`; satellite-renderer/design.md variant-assignment copied into rendered-review and blueprint-route.
Smaller fix. One leaf `satellite-review`: the `rendered-satellites` route on test-audit-design-impeccable, the batch worker, the C3 repairs envelope as its only record format, the `repairs_with` gate, the repair script, and the pre-gate status render. blueprint-route wires phases only.

### S3. Ledger header has no owner
Smaller fix. plan-script (init) is the only creator of a new-route ledger, so it stamps the header and owns `newLedgerHeader`. Every other leaf reads. Delete the merge-order clause.

### S4. design-tokens carries a hero build fixture (#59)
Problem. Q9 is "token script guarantees non-text contrast". The #59 hero fixture builds a page, which is a build-hub concern, so design-tokens becomes a hidden dependency of the renderer (B gap 5).
Evidence. design-tokens/brief.md criterion on the hero fixture; `design-create-design-system/scripts/verify-token-contrast.ts` and `verify-satellite-tokens.mjs` already exist, so the leaf is one script change inside an existing skill.
Smaller fix. design-tokens = the token script and its pair table only. #59 as a rendered check moves to satellite-build's fixture (it renders real pages anyway).

## U. Parts that guard a fragile part instead of removing it

### U1. Ledger `wx` lock around every writer
Problem. The lock exists because per-site workers write the network ledger in parallel.
Evidence. `satellite-network/scripts/satellite-ledger.ts:125-204` all writers `readNetworkLedger` then `writeJson`; `test-audit-satellite-network/scripts/audit-io.ts:43-51` `appendPhaseLogEvent` is read-modify-write and runs inside the per-site audit (`audit-core.ts:391-400`), so today a batch of audits races. blueprint-route/design.md adds `hook-state-core.ts:~239-250`-style `acquireLock` to every writer.
Smaller fix. Remove parallel writers. Per-site evidence lives in per-site files (the build record, the audit payload). Only the network-phase script, one process, appends ledger entries after it has collected per-site files. No lock, no lock file cleanup, no stale-lock rule.

### U2. Per-site deploy as N forks, `site-phase-handoffs.ts`, deploy inventory manifest
Problem. Q1 step 8 is "deploy script: deploy, liveness, status". The draft keeps `per-site-deploy` as a `parallelizable` phase, so it needs a handoff generator, an inventory manifest, and (C2 brief criterion 9) `advance-phase --from per-site-deploy --manifest`. Three parts for a loop.
Evidence. `satellite-network.md:79` `per-site-deploy parallelizable: true`; `dev-cf-pages-deploy/scripts/deploy-core.ts`, `run-per-site.ts` already exist; `dev-cf-pages-deploy/SKILL.md` `inputs.variants when deploy_mode: satellite`.
Smaller fix. One network route `deploy` in dev-cf-pages-deploy that calls `deploy-core.ts` per site sequentially, runs liveness, regenerates STATUS, appends one ledger entry per site from the single process (see U1). The phase closes on completion. Delete `site-phase-handoffs.ts` and the deploy inventory. Cloudflare deploys of ten static sites are seconds each. Parallelism buys nothing here.

### U3. plan-script per-step cache (`input_hash` over code+reads, `output_hash` over writes, temp-rename, resume)
Problem. A cache over a pure, fast function, with code hashing to invalidate it.
Evidence. Both producers are seeded pure functions: `arch-define-entity/scripts/generate-persona.ts:315-318` (`persona_id` sha256 of inputs), `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:210-212` (`seedDigest`). Byte-identical regeneration is already a done-criterion. The legacy `PhaseLogEntry` (`satellite-ledger.ts:10-21`) holds one `input_hash`/`output_hash` per phase.
Smaller fix. Plan reruns every site every time and writes one `network-plan` entry with one input hash (config + pools) and one output hash. Resume is "run it again". No per-step entries, no code hashing.

### U4. `slot_variant` repair kind
Problem. A P1 in a shared template module means the module is broken for every site that uses it. Reassigning that one site to another variant hides a renderer defect.
Smaller fix. Kinds are `assignment` (site-level re-roll) and `page_content` (blocking). A P1 attributed to a module halts the review phase naming the module, and satellite-build reopens.

### U5. Golden dist per renderer version
Smaller fix. One recorded tree hash per fixture site. A renderer version bump re-records. `RENDERER_VERSION_MISMATCH` stays (Q16).

### U6. Contrast matrix scheme × 360/1440 × rest/hover/focus via browser-core `--state`
Problem. The flag does not exist and the proof already exists twice.
Evidence. `browser-core.mjs:242` `extract_text_style_evidence` signature has `--color-scheme` and `--width`, no `--state`. `contrast-core.ts:348-378` `validateStaticSemanticCarrier` already requires exactly one `bg-surface-*` and one `text-role-*` class on every text element (`_shared/schemas/semantic-carrier-contract.ts:1-15`). `audit-core.ts:812-822,912-920` runs live evidence per page × scheme.
Smaller fix. Q9: the token script proves every foreground/surface pair including the hover and focus token values. The renderer emits only semantic carrier classes. The audit's existing static check plus page × scheme evidence closes it. No new browser-core flag, no hover/focus capture.

### U7. Per-paragraph judgment hashing (`paragraph_sha256`)
Smaller fix. The C3 unit is the page. Bind anchor judgments to the page body hash and re-judge the page on repair. One hash, one rule.

### U8. legacy-scoped-style computed-style read through browser-core
Evidence. Criterion 5 already runs the real per-site audit, which measures text style in a browser (`audit-core.ts:812-822`). Criterion 4b (every selector class appears in the document) is the direct proof of the bug class.
Smaller fix. Drop criterion 4c.

### U9. rollout-acceptance re-proves C2 and C3
Problem. The leaf starts a second session, replays a stale completion, kills and resumes at a barrier, asserts five overlapping slots and ten batches, and checks distinct scratch paths. Each of those is the named proof of another leaf.
Evidence. C2 phase-advance brief criterion 14 (replays R1-R4, races, lease); leaf-shape Q30 Taken "no live verification scripts, proof by hook replays"; C3 batch-lane-trace owns overlap and round assignment; process-shape Agreed asks for "one labelled live replay before switching".
Smaller fix. Rename to `live-replay`. One labelled run of the fixture network on the subscription, from init to the pending gate, with the C1 checker only: phases equal the manifest prefix, no purchase or deploy, no Astro marker, build-record hash equals audited bytes, one verdict per site, pinned tiers, no API hit. Keep one minimal Playwright spec because the standing design requires it for user-visible flows (home, one depth-2 page, missing path, STATUS.html), trace on, no video. Drop the fault injection, second session, barrier, 10-site config and 5-slot assertions.

### U10. Two-class two-run comparison and `now_iso` audit input (build-record)
Smaller fix. Records carry `built_at` once. Determinism is proven on the dist hash and the record minus timestamps. No second class of "volatile" fields.

### U11. Small ones
- `build_contract` duplicates ledger `_schema_version` (`schemas/ledger.schema.json` const "0.3.0"). Bump the version instead.
- fixture-network sha256 manifest over recorded files: git already tracks them, and the byte-compare of regenerated output is the proof.
- 15 phases in the v2 manifest against the chart's ~11. Fold the pre-gate STATUS render into the review gate and the final STATUS into the deploy route. Note: no admin script imports the status generator at HEAD (only `cast-satellite-status-report/scripts/run-per-network.ts`, `assemble-html.ts`), so this is a script import, not a skill dispatch.

## C. Contradictions

- C1. U2 against Q1 step 8 (deploy is a script phase).
- C2. U9 against Q30 and against the C2 leaf shape as rewritten (Q27 takeover is a release command, Q28 scratch keyed by session_id + tool_use_id). The rollout design still lists session-lease and dispatch-scratch as dependencies it re-tests.
- C3. blueprint-route's #50.1 deltas edit plan-script's JSON-LD module and `audit-core.ts`. Ownership belongs to plan-script (emitter) and satellite-build (audit branch). blueprint-route should own no producer code.
- C4. Q16 wording. The drafts halt on `RENDERER_VERSION_MISMATCH`, which is right. State it as "halt until the operator re-runs build on the new version". Nowhere may an old renderer be executed.
- C5. rendered-review writes `08-review/verdict.json` and `repairs.json` in its own shape. C3 Q18 and the C2 phase-advance brief (criterion 9, `repairs_with` branch) require the gate to write the batch-lane repairs envelope `{blueprint, output_dir, units_per_batch, gate_handoff_id, repairs:[...]}` bound to the gate handoff, `repairs: []` on acceptance. That envelope is the verdict. Drop `verdict.json`.

## G. What an implementer would still guess

- G1. Domain before purchase. The build embeds `site_url: https://${site.domain.name}` from the ledger (`satellite-network/scripts/orchestrator-wrapper.ts:125-138`, `dev-build-astro/.../whole-skill-default.md:18,259` writes `SITE=`), the gate is at `satellite-network.md:72` and purchase at :76, and `dev-cf-domain-purchase` generates candidates for operator approval, so the bought name can differ from the planned one. Then `staleBuildInputs` flags `site_url` after the human gate and nothing says what happens. Rule to state in plan-script and blueprint-route: the plan fixes the domain name, purchase buys exactly that name or halts, canonicals and sitemap use it, no rebuild after the gate.
- G2. `persona_id` versus `id` is a live defect: `generate-persona.ts:315` writes `persona_id`, `generate-sitemap.ts:256,211,478` reads `persona.id`. plan-script owns the fix. Say so.
- G3. `advance-phase` CLI is now known: `advance-phase --from <phase> [--manifest <path> | --gate-handoff <path>]` (C2 phase-advance brief criterion 9). Every C1 draft that closes a phase should name which branch it uses. With U2 only content and review use it.
- G4. Batch worker inputs. `inject-context.ts:132-157` maps `unit_type` to `batch.units` and `repair.kind` to `batch.repairs`, and `design-variant-batch/SKILL.md:43-49` reads `path` only for repair units. The review worker's create unit needs the site's rendered dir and manifest as `reads`, and the parent `test-audit-design-impeccable` requires `phase_handoff_path` (SKILL.md, `rendered-variant-review.md:12-14`), which a batch create handoff does not carry. The route must be self-contained on the injected unit.
- G5. CommonMark to HTML library is unnamed. Name it and record it in package.json.
- G6. The HTTP server exists: `review-variants.mjs:29,302,329` (`node:http` on 127.0.0.1:0, isolated runtime dir). Reuse it, do not write another.
- G7. Lighthouse in `framework:verify:core`. `run-fixtures.ts:39-45` runs real Lighthouse only under `--integration` (package.json:57). Renderer criteria 10 and 14 ask for real Lighthouse in core while fixture-network names tool checks "not run". Decide once: core uses recorded audit output, `test:audit-satellite-network:integration` runs real.
- G8. `.claude/hooks/infrastructure/handoff-resolver.ts` and `.claude/workflow/skill-shape-contract.md` are the real paths. Drafts cite them under `_shared/`. Fix the cites.
- G9. `site_url`-free routes: `write-satellite-content/SKILL.md:17-58` has every input required per site. content-batch's `inputs.variants mode` must list which of those become optional under `mode: prep|finalize|verify`, following the `dev-cf-pages-deploy` variants shape.

## OK. Sound, keep as is

- Q2 renderer with the final-byte audit over loopback HTTP, no anonymizer for new networks.
- Build record binding audit, approval and deploy to one dist tree hash, readers discriminated by ledger version, no fake anonymizer summary.
- PoolPaths as one module with `skillPoolPaths`/`networkPoolPaths`, used by research, plan, content and #47.
- Content through the batch lane with `inputs.variants mode`, delete `scripts/llm/` and `per-site-dispatch.ts` (its manifest writer at `per-site-dispatch.ts:115-175` is what the finalize script replaces), #41 shingle over manifest pages, #47 smell script.
- Self-styled STATUS report, advisory near-similarity (Q11), one review session per ≤10 sites (Q10), ≤8 pages one site per batch (Q7).
- v2 manifest as a new file so resumable legacy networks keep the 19-phase contract (`test-satellite-network-blueprint.ts:468-522` walks it with stubs and must stay green).
- legacy-scoped-style's class strategy, the `data-astro` residual check in `verify-post-anonymization.ts`, real Astro fixture, real audit plus preflight hash, runbook rebuild note.
- fixture-network with real producers, every site type, non-hvac geography, depth-2 pages, recorded outputs.

## D. Proposed shape, 9 leaves

1. fixture-network (drop the sha manifest, U11).
2. research-pools (unchanged).
3. plan-script (init + plan, sole ledger creator and header owner S3, JSON-LD emitter incl. #50.1, persona id fix G2, fixed domain rule G1, no step cache U3).
4. design-tokens (token script and pair table only, S4, U6).
5. content-batch (page-body hash U7, variants list G9).
6. satellite-build (= build-record + satellite-renderer + audit contract branch + slot bootstrap, S1, U5, U6, U10, single-process ledger writes U1).
7. satellite-review (= rendered-review + review worker + C3 envelope C5 + gate + repair script + pre-gate STATUS, S2, U4, G4).
8. blueprint-route (v2 manifest, deploy route in dev-cf-pages-deploy U2, final STATUS, runbook; owns no producer code C3).
9. legacy-scoped-style (drop computed-style read U8).
10. live-replay (rollout-acceptance shrunk to one labelled run plus one minimal Playwright spec, U9).

That is 10 with live-replay. Fold it into fixture-network's `--live` mode if the operator wants 9. Dependency order: 1 → 2,3,4 → 5,6 → 7 → 8 → 9 (independent) → 10.

Interfaces that remain after the merge: PoolPaths (module), tokens.yaml (file), page manifest (file, content → build), build record (file, build → review/deploy), repairs envelope (C3 format, review → batch lane), ledger header (plan). Five files and one module, each with one producer.
