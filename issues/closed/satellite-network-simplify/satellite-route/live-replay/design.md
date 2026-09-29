# Design: live-replay

## Binding decisions, verbatim

### Chart (satellite-network-simplify CHART.md)
- Destination: "A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations."
- Order: "Full-network rollout needs one combined C1/C2/C3 same-HEAD acceptance (B D3)."

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Agreed with Q1 (process-shape.md): "fixture network with real producers, every site type, non-hvac geography, depth-2 pages, recorded outputs, plus one labelled live replay before switching (B); build complete before any transform; step-by-step migration, existing networks finish on their recorded contract."

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### Q7 (forks/content-batch.md Taken)
Q7 (2026-09-25, operator "7a"): at most 8 pages per batch, all from one site. Paired 8 vs 12 comparison on real satellite prose by usage, repairs, voice consistency and wall time before changing the cap. Reason: recommended option (B, A); a smaller retry unit, and 8 is a starting bound.

### C3 Q18 (batch-and-bash-lane forks/completion-authority.md)
Operator 2026-09-26: "18a". Taken: three signals; every repairs_with gate writes the existing repairs envelope at its terminal verdict, bound to its run, empty only on acceptance; orchestrator and finalize instructions rewritten.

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
- 2026-09-29, speed override: "fix it and make it run faster, so we can finish on time", "yes, do it". Small cross-leaf defects the run finds are fixed in this branch with a test, recorded in implementation/report.md, and reviewed with this leaf. While debugging, the run resumes from the failed stage instead of restarting. Content batches run in parallel, cap 4. The final proof is one full labelled run from scratch at HEAD. Only defects needing a design change stop the run. This amends the exclusion "Fixing any defect the run finds" below.
- 2026-09-29, proof override: "yes, skip, only test what needs to be tested to pass and build upon the previous run." No full run from scratch. The proof is run 18's tree resumed through to the pending human gate, with each stage rerun only when a fix affects it. Checker invariants that assume one uninterrupted run at one revision (receipt revision equals HEAD, no source edit after the run's commit) are checked against the final HEAD the resumed stages ran at, and each waived or adapted invariant is listed in implementation/report.md. This amends "The final proof is one full labelled run from scratch at HEAD" above and "Same revision" below.
- 2026-09-29, check calibration (watcher under the operator's replacement authority): a gate check that the generator cannot satisfy at this network's scale, or whose verdict depends on an arbitrary measurement point, is calibrated in this branch to its intent with a test and recorded in implementation/report.md. It does not wait for an owner decision. Applied: #20 P2-chrome fails a site pair only when it shares every chrome slot, matching #16. #19 the fixed-offset scrolled-state anchor check is removed, and the fragment-navigation anchor check stays.
- 2026-09-29, operator approval: "just approve it, and move the issue. live-replay must be finished." The leaf merges on the proof reached (run 18 and rehearsals R1 to R11, no receipt at the pending gate). C2, C4 and C8 unmet and C9 partial are accepted as recorded in implementation/report.md and review-A.md and review-B.md. #21 moves to leaf chrome-peer-dedupe (issues/open/chrome-copy-collisions), and the labelled run to the gate is owed by the next leaf that runs the route end to end.

## Excluded here
- (F) A second orchestrating session, a stale-completion replay, an orchestrator kill at a barrier, a distinct-scratch assertion, a 10-site config and a five-slot overlap assertion. Their proofs are session-lease, phase-advance, dispatch-scratch and batch-lane-trace, and criterion 8 reuses them.
- Domain purchase, deploy and checkpoint approval. They are cost-bearing or operator-owned. blueprint-route tests them with fixtures.
- The Q7 8 vs 12 comparison and the Q11 calibration. Neither is a switching prerequisite.
- Fixing any defect the run finds. The run fails, and the owning leaf reopens.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No secrets. The subscription login is the only credential, and the consumer env holds no API key.
- No mocked gate, review or session. (B) The fault is a real byte mutation judged by the real content gate.
- (F) The user-visible flows are the rendered sites and STATUS.html. rendered review captures them through browser-core with isolated Chrome (review-variants.mjs:18-22), which leaves no Playwright trace. So this leaf owns one minimal Playwright spec: headless Chromium, trace on, no video. The browser policy allows it only through a `test:e2e*` package script and `npx playwright install` (.claude/hooks/infrastructure/browser-policy.ts:84-85), with engine code under `.claude/browser-core/` (:716-719). `@playwright/test` 1.63.0 is already a framework dev dependency (package.json:124).
- The negative cases are criterion 6.
- Evidence is the receipt, the traces and the checker output under `.temp/satellite-live-replay/<revision>/`, outside tracked source.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- `run-satellite-live-replay.ts`, `check-satellite-live-replay.ts` and the checker's negative fixtures under `.claude/workflow/scripts/`.
- The spec `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs`.
- The runbook's live-replay command and evidence-location lines.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`, which `run-satellite-live-replay.ts` uses and update-replay (satellite-update-loop) imports instead of copying:

```ts
// .claude/workflow/scripts/lib/satellite-replay-consumer.ts
export interface ReplayConsumer {
  root: string;                  // the disposable consumer checkout
  revision: string;              // the committed HEAD it was created from
  env: Record<string, string>;   // session env: no ANTHROPIC_API_KEY, BUN_OPTIONS carries the trap preload
  trap_log_path: string;
}
export async function createReplayConsumer(evidenceDir: string): Promise<ReplayConsumer>;
// refuses a dirty tree, creates the consumer from HEAD, installs with bun install --frozen-lockfile, loads the fetch trap
export async function seedFixtureNetwork(consumer: ReplayConsumer, config: SatelliteNetworkConfig): Promise<{ network_id: string; config_path: string }>;
// writes the given config (fixture-network's by default) and the fixture inputs into the consumer
export async function readTrapHits(consumer: ReplayConsumer): Promise<{ url: string; at: string }[]>;
// every request to api.anthropic.com recorded by the preload
```

**Reuse:**
- (B) batch-lane-trace's `.claude/workflow/scripts/lib/session-trace.ts` (batch-lane-trace design.md, "Session trace module"): `launchSkillSession` for every session, `checkChildTier` for model and effort, and `TraceReceipt<E>` as the receipt. The checker reads transcript and identity fields only through that module and infers none itself.
- The C1 receipt is `TraceReceipt<SatelliteReplayExtension>`:

```ts
// .claude/workflow/scripts/run-satellite-live-replay.ts
interface PhaseEvent { phase: string; event: 'dispatched' | 'completed' | 'failed'; at: string; tool_use_id: string }
interface SatelliteReplayExtension {
  phase_events: PhaseEvent[];                       // every event, repeats included
  fault: { page_id: string; before_sha256: string; after_sha256: string };
  tracked_bytes: { path: 'package.json' | 'bun.lock'; sha256: string }[];  // consumer bytes after install
}
```
- The fixture network config and site set (fixture-network). The run reads them and never writes the recorded outputs.
- `serveStatic(root, null)` (satellite-build design.md, "Static HTTP server"). The spec gets final bytes with no injected probe.
- The review envelope fields (satellite-review design.md, "Site review and envelope"). The checker reads `review_results` from `<network_root>/08-review/repairs.json`.

**Fault.** (B) After `content-finalize` closes, the script replaces one documented sentence in one depth-2 page with a string the content gate rejects, and records the page id and both hashes. The expected path is: the `content-verify` envelope names only that page, `batch-lane.ts repair` dispatches one batch holding only that page, finalize reruns, and verify accepts with `repairs: []`. The run then continues. A gate that accepts the faulted page fails the run.

**Checker invariants (C1 only):**
- (both) (B) The sequence of `completed` phase events equals the v2 manifest's prefix through the pending `network-human-gate`. No purchase or deploy event.
- (B) Separately, under the `content-verify` phase the dispatches run in order: failed gate, one repair batch holding only the faulted page, finalize, accepted gate. Every event stays in the receipt.
- Zero trap hits and no API key in any session env.
- Content batches are one site and at most 8 pages.
- Every fixture site type and the non-hvac geography appear in the run.
- No Astro marker and no anonymizer summary in new-route output.
- Each site's build-record dist hash equals the audited dist hash.
- (B) Each site has exactly one `review_results` entry, and its build record, dist and capture hashes match the current ones.
- (B) The repair membership equals the faulted page, and the verify rerun accepted.
- Every worker transcript shows its pinned model and effort.
- The receipt revision equals the recorded HEAD.
- (B) The consumer's `package.json` and `bun.lock` bytes equal those files at HEAD.
- The E2E exited 0 and every trace file exists.

**E2E.** (B) The package script `test:e2e:satellite-live-replay` and the pinned `@playwright/test` (already in package.json:124) are committed before the replay HEAD is chosen. The run installs the consumer from the committed lockfile with `bun install --frozen-lockfile` and never rewrites the manifest. Browser binary install (`npx playwright install chromium`) and evidence output are runtime setup. The run then calls the consumer script `test:e2e:satellite-live-replay`. Per site the spec opens home, one depth-2 page and a missing path, and asserts status codes, the site's 404 page, followed internal links, no console error and no Astro marker. It opens STATUS.html and asserts one review row per site with a resolving evidence link. Trace output goes to the evidence directory.

**Same revision.** The runbook lines naming the command and the evidence location, (B) and the E2E package script, land in a commit before the run. The run reads its revision from that commit, and no source edit follows. Criterion 8 compares the component receipts' revisions with it.

**Dependencies:** blocked by blueprint-route, batch-lane-trace and session-lease. The satellite leaves come in through blueprint-route. dispatch-scratch is merged.
