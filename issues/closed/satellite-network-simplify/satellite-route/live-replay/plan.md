# Plan: live-replay (synthesis, debate off)

Direct synthesis from brief.md + design.md (state.yaml: `debate: "no"`). No brief/design conflict found; nothing to escalate. This leaf owns the one labelled live run: consumer lib, run script, checker + negatives, Playwright spec, runbook lines.

## Read-first

- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`, `TraceReceipt`, capture layout)
- `.claude/workflow/scripts/run-batch-lane-trace.ts` + `check-batch-lane-trace.ts` (live-run precedent: dirty check, consumer build, gate runs, receipt, kebab-case failures)
- `.claude/workflow/scripts/run-slot-scratch.ts` (minimal launcher precedent)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (14-phase list; prefix ends at `network-human-gate`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` + `test/run-fixture-network.ts` (config, site set, recorded outputs that must not be overwritten)
- `.claude/skills/_shared/libraries/static-http.mjs` (`serveStatic(root, null)`)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (`parseReviewEnvelope`, `review_results`, `<network_root>/08-review/repairs.json`)
- `.claude/skills/_shared/libraries/build-record.ts` (`parseBuildRecord`, `buildRecordPath`) + `tree-hash.ts` (`treeHashSync`)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` + `_shared/scripts/gate-repairs.ts emit` (repairs envelope) + `_shared/scripts/batch-lane.ts repair`
- `.claude/hooks/infrastructure/browser-policy.ts` (:84-85 `test:e2e*` script rule, :716-719 engine-under-browser-core rule)
- `.claude/workspaces/seo/satellite-network/runbook.md` ("Satellite Network v2 Route" section), `package.json` (:124 `@playwright/test` 1.63.0), `.gitignore` (:4-5 `.temp/`)
- `.claude/browser-core/tests/README.md` (lane doc; gains one e2e paragraph)
- `learnings/LESSONS.md`: 2026-09-26 claude-p-serial-skill-fanout (one launcher process per slot), 2026-09-13 leaf-artifacts-authoritative-checkout (artifacts here, code in worktree), 2026-09-13 bun-test-path-needs-dot-slash, 2026-09-27 grep-absence-check-self-match (Astro-marker grep must not self-match), 2026-09-23 leaf-path-hardcoded-in-script (derive evidence paths, grep for slug), 2026-09-19 handoff-log-path-date-prefix, 2026-09-26 bun-test-shared-process-ordering (`--isolate` authoritative)

## Decisions

- D1: `createReplayConsumer(evidenceDir)` refuses a dirty tree (`git status --porcelain` non-empty exits 2), snapshots HEAD (`git rev-parse HEAD`), materializes the consumer from that HEAD's bytes (`git archive HEAD | tar -x` into `<evidence>/consumer`), then runs `bun install --frozen-lockfile` with no manifest rewrite. It records `tracked_bytes` (sha256 of consumer `package.json`, `bun.lock` after install), deletes `ANTHROPIC_API_KEY` plus launcher-affecting `CLAUDE_*`/`TAMDOMA_TEST_*` vars from the session env, and sets `BUN_OPTIONS` to preload the fetch trap. `run-satellite-live-replay.ts` calls the lib functions; it contains no second copy of this logic.
- D2: The fetch trap is `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts`, copied into the consumer and loaded via `BUN_OPTIONS=--preload`. It wraps global `fetch`, appends `{url, at}` to `trap_log_path` when the host is `api.anthropic.com`, then throws so no paid call leaves the machine. `readTrapHits` reads that log. Zero hits is the pass state.
- D3: `seedFixtureNetwork(consumer, config)` writes the given config (fixture-network's by default; exact source file resolved at implement time from the fixture-network leaf) plus fixture inputs into the consumer's `.spec/` and network input paths. The run never writes under the framework's fixture-network recorded-output dir; the checker asserts those bytes are untouched by comparing pre/post hashes taken by the run script.
- D4: Every `claude -p` invocation goes through `launchSkillSession`. Deterministic phases (init, plan, prep, finalize, build, review-prep, gates) run in-process via the same script entry points the skills call; judgment phases (research, content units, rendered review) run as real sessions. `parallelizable` phases fan out one `launchSkillSession` per slot concurrently, never parallel Skill calls in one session. Each phase appends `PhaseEvent`s; the run halts before `per-site-domain-purchase` with `network-human-gate` pending and no approval call.
- D5: Fault is one documented sentence in one depth-2 page, replaced after `content-finalize` closes with a string the content gate rejects (exact sentence + page id chosen at implement time from the seeded fixture content and recorded in the run output). The run records `fault: {page_id, before_sha256, after_sha256}`. Expected order under `content-verify`: failed gate, one repair batch holding only the faulted page (`batch-lane.ts repair` + one worker session), finalize rerun, accepted gate with `repairs: []`. A gate that accepts the faulted page fails the run (non-zero, no `live` receipt).
- D6: Receipt is `TraceReceipt<SatelliteReplayExtension>` with `PhaseEvent`, `fault`, `tracked_bytes` exactly as design's interface block. `sessions[]` comes from the `launchSkillSession` returns, `gates[]` from the gate-script runs (content-verify failed + accepted, network-review-verify accepted). `label: 'live'`, `source_revision` = HEAD. No second receipt format.
- D7: Checker `check-satellite-live-replay.ts --receipt <path>` (paths inside the receipt resolve relative to the evidence dir) reads identity/tier only via `checkChildTier`, review state only via `parseReviewEnvelope`/`parseSiteReview`, build state only via `parseBuildRecord`/`treeHashSync`. First failure wins with a stable kebab-case name; stdout is `{"pass":bool,"failure":name|null}`; exit 0 only when every C1 invariant holds. One negative fixture per criterion-6 bullet lives under `.claude/workflow/scripts/fixtures/satellite-live-replay/*.json`, each asserting its expected failure name.
- D8: E2E is `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs` (new dir) run only as `npm run test:e2e:satellite-live-replay` in the consumer: headless Chromium, trace on, no video. It serves each site dist and STATUS.html via `serveStatic(root, null)`, opens home + one depth-2 page + a missing path per site (status codes, site 404 page, followed internal links, no console error, no Astro marker), then STATUS.html (one review row per site, each evidence link resolves). Traces land in the evidence dir. Root `package.json` gains the `test:e2e:satellite-live-replay` script before the replay HEAD; `@playwright/test` stays at the pinned 1.63.0.
- D9: Evidence layout is `.temp/satellite-live-replay/<revision>/` (`receipt.json`, `checker-output.json`, `trap.log`, `e2e/` traces, `consumer/`). Runbook's v2-route section gains the run command + evidence location lines in a commit before the run; the run reads its revision from that commit and no source edit follows.
- D10: C2/C3 behavior is not re-proven here. The implementation report lists the batch-lane-trace, phase-advance, session-lease and dispatch-scratch receipts or test runs at the same HEAD; a component receipt from another revision fails acceptance.

## Needed interfaces

Owned new: `ReplayConsumer`, `createReplayConsumer`, `seedFixtureNetwork`, `readTrapHits` (exact design signatures); `PhaseEvent`, `SatelliteReplayExtension`; trap preload module; run CLI (`--evidence-dir`, default `.temp/satellite-live-replay/<revision>`); checker CLI (`--receipt`), `CheckResult`, kebab-case failure names; Playwright spec cases; runbook command + evidence lines; `test:e2e:satellite-live-replay` package script.

Consumed (no changes): `launchSkillSession`, `checkChildTier`, `TraceReceipt`, `SessionRecord`, `GateRecord`, `TranscriptEntry` (session-trace.ts); `serveStatic` (static-http.mjs); `parseReviewEnvelope`, `parseSiteReview`, `siteReviewPath` (satellite-review-records.ts); `parseBuildRecord`, `buildRecordPath`, `treeHashSync`; `batch-lane.ts repair`; `verify-network.ts` + `gate-repairs.ts emit`; v2 manifest phase list; fixture-network config + site set; `advance-phase` close branches.

## Acceptance criteria (brief 1-10, compressed)

C1 run lib refuses dirty tree, builds consumer from HEAD, seeds fixture config, every session via shared launcher, no `ANTHROPIC_API_KEY`, fetch trap armed; exported functions in `satellite-replay-consumer.ts`. C2 run stops at pending `network-human-gate`; `completed` events equal v2 prefix; no purchase/deploy event. C3 one documented byte mutation, envelope names only that page, one one-page repair batch, rerun accepts `repairs: []`, ordered failed-gate/repair/finalize/accepted dispatches under `content-verify`. C4 receipt is `TraceReceipt<SatelliteReplayExtension>`, binds session/tool-use/agent identities, transcripts, handoffs, logs, gate artifacts, source revision; checker uses session-trace checks. C5 checker exits 0 only when every design invariant holds. C6 each negative exits non-zero: trap hit / API key in env; batch with two sites or 9+ pages; executed phase past gate / purchase / deploy event; missing site type / hvac-only geo; Astro marker / anonymizer summary in new-route output; dist hash mismatch; missing or duplicate `review_results` entry; repair naming second page / rerun not accepted; worker off pinned model/effort; revision mismatch; consumer `package.json`/`bun.lock` bytes differ from HEAD; phase events out of manifest order / repair round missing failed gate, finalize or accepted gate; E2E failed spec or missing trace. C7 E2E script runs headless, trace on, no video, per-site home + depth-2 + missing, STATUS.html, exit 0, traces kept. C8 report lists the four component receipts/runs at same HEAD. C9 runbook lines + package script + pin committed before run, frozen lockfile, no manifest rewrite, single run at that revision, `live` label, fixture outputs untouched. C10 `bun run hooks:typecheck`, `bun run hooks:verify` pass.

Credentials: design names `ANTHROPIC_API_KEY` only as forbidden, never required. Presence check `bun --env-file=.env -e ...` prints `ANTHROPIC_API_KEY: absent`. No `.env` values needed. The subscription login is operator-owned, not an env value.

## Ordered checklist (file -> criterion)

1. `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (new: `ReplayConsumer`, `createReplayConsumer`, `seedFixtureNetwork`, `readTrapHits`) -> C1 C9
2. `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts` (new preload: log + throw on `api.anthropic.com`) -> C1 C6
3. `.claude/workflow/scripts/run-satellite-live-replay.ts` (new: phase loop to pending gate, fault plant, E2E invoke, receipt write) -> C1 C2 C3 C4 C9
4. `.claude/workflow/scripts/check-satellite-live-replay.ts` (new: C1 invariants, kebab-case failures, stdout contract) -> C4 C5 C6
5. `.claude/workflow/scripts/fixtures/satellite-live-replay/*.json` (new: one fixture per C6 bullet, each with expected failure) + negative runner assertions -> C6
6. `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs` (new: per-site + STATUS cases, `serveStatic`, trace on) -> C7
7. `package.json` (`test:e2e:satellite-live-replay` script; `@playwright/test` stays 1.63.0) -> C7 C9
8. `.claude/workspaces/seo/satellite-network/runbook.md` (v2-route section: run command + evidence location + E2E script lines) -> C9
9. `.claude/browser-core/tests/README.md` (one e2e-lane paragraph; grep for lane-count claims per doc-gate lesson) -> C7 docs
10. Labelled run once at the committed revision + implementation report listing the four same-HEAD component receipts/runs -> C2 C8 C9
11. `bun run hooks:typecheck`, `bun run hooks:verify` -> C10

## Docs affected

- Agent: `.claude/browser-core/tests/README.md` — documents the new e2e lane.
- Human: `.claude/workspaces/seo/satellite-network/runbook.md` — live-replay run command and evidence location in the v2-route section.
- No other agent or human doc is affected.

## Verification

- `bun run hooks:typecheck`, `bun run hooks:verify` (C10).
- Checker positive: `bun .claude/workflow/scripts/check-satellite-live-replay.ts --receipt .temp/satellite-live-replay/<rev>/receipt.json` exits 0 and prints `{"pass":true,...}` (C5).
- Checker negatives: each fixture under `fixtures/satellite-live-replay/` exits non-zero with its expected kebab-case failure; runner uses `./`-prefixed paths (C6).
- Concrete scenario: fault page is a depth-2 page of one fixture site; pre/post sha256 in `extension.fault` match the bytes; the failed-gate envelope's `repairs[].unit_id` equals that page only; the repair handoff holds one unit; the rerun envelope has `repairs: []`; receipt order under `content-verify` is failed gate, repair, finalize, accepted gate (C3).
- `completed` phase events equal the v2 manifest prefix through pending `network-human-gate`; no purchase/deploy event; receipt `label` is `live` and `source_revision` equals `git rev-parse HEAD` (C2 C4 C9).
- Consumer `package.json`/`bun.lock` sha256 equal the same files at HEAD; `git status --porcelain` after the run shows no change under the fixture-network recorded-output dir (C9).
- E2E: `npm run test:e2e:satellite-live-replay` in the consumer exits 0; one trace per site plus STATUS trace exists under the evidence dir (C7).
- Report lists batch-lane-trace, phase-advance, session-lease, dispatch-scratch receipts/runs with revisions equal to the run HEAD (C8).
- Absence greps (Astro marker, anonymizer summary) exclude their own test scope or build literals without the literal (grep-self-match lesson).

## Open limitation

One fault of one kind in one page proves the fault-to-accept loop once. It does not cover the content gate's full rejection taxonomy or multi-page repair.

## Ordering dependency

Code (steps 1-9, 11) implements standalone against live `session-trace`, v2 manifest, fixture-network, `static-http` and review/build readers. The labelled run (step 10) waits until blueprint-route, batch-lane-trace and session-lease are merged at the chosen HEAD, since C8 requires same-HEAD component receipts.

## Implementation notes (2026-09-28, implement pass)

- N1: workers never run the live replay. B runs the labelled replay once after the code commit at that revision, then the checker, then writes the report. Refines D9/step 10; no subscription spend or `.temp` evidence in workers beyond tmp self-checks.
- N2: worker tier expectations resolve at runtime from the consumer `SKILL.md` frontmatter pins (`readPinnedTier` precedent in `run-batch-lane-trace.ts`), never hardcoded. Refines D6/D7.
- N3: blocked-by verified merged 2026-09-28 (batch-lane-trace, session-lease, dispatch-scratch, phase-advance closed; blueprint-route phase merged). Step-10 ordering stands: run at the final HEAD.
- N4 (2026-09-28, B repair between briefs): exactly one `completed` event per manifest phase; per-slot and repair-substep detail lives in `sessions[].dispatches` plus `dispatched`/`failed` events, so the completed sequence equals the manifest prefix verbatim. Also fixed `BUN_OPTIONS` to `--preload=<path>` form (space form breaks `bun install`). Refines D1/D6.
- N5 (2026-09-28, B run-driven fix): `createReplayConsumer` pre-accepts claude workspace trust for the fresh consumer dir in the trust store (default `~/.claude.json`), the resolution the claude trust error prescribes; no CLI bypass exists. Test-seamed via `claudeJsonPath`. Refines D1.
- N6 (2026-09-28, B run-driven fix): `BUN_OPTIONS` is not part of the session env. The claude CLI is a bun-compiled binary, so inheriting the trap preload traps the CLI's own subscription API calls and every session fails (`API Error: Unable to connect to API`, proven by run 2). The flag travels on `ReplayConsumer.trap_preload_flag` and `scriptEnv()` applies it only to driver-spawned bun script subprocesses. Refines D1/D2; the `no ANTHROPIC_API_KEY` half of C1 still holds for sessions.
- N7 (2026-09-28, B run-driven fix): the research handoff carries an `objective` (hook validator requires it in blueprint mode); session launches go through `launchChecked`, which points at the transcript when a PreToolUse block aborts a dispatch.
- N8 (2026-09-28, B run-driven fix): the seed leaves consumer `00-network` empty (research owns it: fresh WebSearch plus build scripts) and seeds only `operator-ranking.json` next to the config. Seeding recorded outputs there halts the skill preflight as half-frozen (proven by run 3). `--print-plan` builds its scratch frozen set from the recorded fixture observations (read-only). Refines D2/D3.
- N9 (2026-09-28, B run-driven fix, supersedes N8's empty-dir half): the seed replays the recorded search outputs (`provider-observations.json`, `pool-observations.json`) into consumer `00-network`, and the live research session runs the finalize subroutines over them. Fully live WebSearch cannot rank the fixture's fictional client (recorded override matches only recorded providers; organic ranking needs a real client rating; proven by run 4's `CLIENT_NOT_RANKABLE`). Frozen outputs (`providers.json`, `pools/`, `citations.json`) are still built live in the session. Refines D2/D3.
- N10 (2026-09-28, B run-driven fix): the driver bootstraps consumer `.spec/config.md` (blueprint mode) before any session; without it the first hook copies the whole `.spec` template and wipes `workspace: seo`, blocking all worker log writes (proven by run 5). The research handoff pins `min_providers: 8`, the recorded fixture size (script default 12 rejects the recorded 8).
- N11 (2026-09-28, B run-driven fix, supersedes D4's "concurrently"): slot launchers run sequentially with `release-session-lease.ts` between them. The session lease admits one orchestrating session per checkout, so concurrent launchers refuse each other at PreToolUse (proven by run 7). Overlap is not a live-replay criterion (C8 reuses batch-lane-trace's proof).
- N12 (2026-09-28, B fix): `runBatchPhase` runs every batch handoff, cycling slot-1..N. Capping launches at pool size left batches unexecuted and failed manifest coverage at advance (proven by run 8: 13 handoffs, 5 launched). N12b: the dispatch-verification loop cycles slots identically to the launch loop (run 10 looked for a nonexistent slot-6).
- N13 (2026-09-28, B fix): gate-handoff `report_dir` is absolute. verify-network uses it verbatim (only the log_path fallback is repo-resolved); a repo-relative value crashed `mkdir /seo` (proven by run 11). advance-phase resolves it either way.
- N14 (2026-09-28, B fix): two-pass network-build with audit evidence. The audit needs lighthouse/contrast/exiftool inputs: scores recorded-shape (calibration excluded by design), exiftool `[]`, CONTRAST measured live via browser-core over loopback-served dist (canned records cannot resolve). Pass 1 renders `--dev-source` for sampling; pass 2 renders for real with `--audit-evidence-dir`; tool versions pinned via env (fixture values) around the call only.
- N15 (2026-09-28, B fix): Skill-dispatch handoff args are repo-relative WITHOUT a leading slash — the one form both the pretool hook and inject-context resolve (leading-slash breaks inject for /seo handoffs; absolute breaks the hook; proven by rehearsal R3, both modes observed).
- N16 (2026-09-29, B fix): absorbed the new `network-photo-gate` manifest phase (driver PHASES + `--reply skip` scriptPhase between content-verify and build; checker EXECUTED_PREFIX + test sequence now 12 phases). Deterministic skip: fixture ships no operator photos; validated end-to-end against run-14's consumer state (exit 0, empty photos.json × 4).
- N17 (2026-09-29, B fix): evidence contrast schemes mirror the audit's schemePasses exactly (`both` → light+dark, else the single mode). The first version hardcoded light and drifted on dark-mode sites (proven by rehearsal R5).
- N18 (2026-09-29, B fix): content-prep is a real Skill session, not script-only. The prep route is script PLUS agent work (per-site chrome.json from persona + sitemap); verify halts VERIFY_CHROME_MISSING without it (proven by rehearsal R6). Handoff carries full prep inputs with all path inputs verified. N18b: prep log path uses the `writing` agent lane (`content` is not a known agent; proven by run 17).
- N19 (2026-09-29, B fix): slot pool size follows the grouped pool by tier (sonnet-slot-group changed `{size}` to grouped members). The driver cycles the member slots of slot-1's group (opus 1–5 today). Slot claims are hook-internal (per-session cap 5, one slot per launcher), so chunked cap-4 launches comply with no protocol change.
