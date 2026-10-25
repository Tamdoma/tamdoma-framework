# Review A — homepage-design-route @ check.review

Base: `7c50c1216` (AKROGON_BASE after A's end-of-implement rebase). Reviewed head: `9e7725911`.
Verify receipt: `akrogon verify` green on `9e7725911` (receipt 73c47dff…, reused across the trailer-only commit — tree identical).
Blind review; `review-B.md` not read.

## Verdict: fix

## Fixes

### F1. Stale `homepage-design-handoffs/*.json` are redispatched on re-entry — paid redesign of unchanged sites

- Actual realistic source: an operator re-enters `network-homepage-design` through `entry_phases` (e.g., to run a new operator-named redesign, or the runbook's new defect row sends them there) on a network whose design phase already completed. Every `00-network/homepage-design-handoffs/<site>.json` from the completed run is still on disk.
- Defect: `design-prep.ts` never prunes `homepage-design-handoffs/`; its "idempotent re-runs" skip (`!existsSync(join(handoffsDir, siteId + '.json'))`, ~line 414) keeps stale files. `runBatchPhase` (and any real orchestrator lane following SKILL.md step 3c) dispatches every `.json` in that directory, not just `prep.design_handoffs`. Re-entry therefore launches paid design sessions for sites the prep classified as unchanged — overwriting the accepted design, bumping `revision`, and landing outcomes for units absent from the manifest close.
- Criterion hit: brief done-criterion 7 — "A resume or re-entry over an unchanged design launches nothing." Also burns paid model runs the ledger can't account for cleanly.
- Fix: prep deletes every `homepage-design-handoffs/*.json` not in this run's emit set (and mirrors it for `display-copy-handoffs/` if its driver ever scans the dir). A red-first test in `design-prep.test.ts`: seed a stale `site-2.json`, run prep, assert the file is gone.

### F2. `renderer-upgrade.json` is written by prep and consumed by nothing

- Actual realistic source: any in-flight satellite network whose sites carry a saved homepage design and a `variant-assignment.json` rendered below `DESIGN_MIN_RENDERER` (1.11.0). The design phase completes, then `network-build` halts `DESIGN_VERSION_UNSUPPORTED` on every designed site — the pin that was supposed to ride the build sits unconsumed in `00-network/`.
- Defect: plan D10 pins the contract — "prep writes `00-network/renderer-upgrade.json` … `network-build` and `photo-gate` consume it through the existing `renderer_upgrade_path`/`--upgrade` handoff input" — but the leaf wires only the write side. Nothing reads the file: `SKILL.md`'s Phase lane never passes it, `run-sites.ts`/`photo-gate.ts` take it only via an explicit `--upgrade` argument nothing supplies, the blueprint and runbook name no consumer, and the replay drivers ignore it.
- Criterion hit: plan D10 as written; consequence today is a guaranteed build halt for every pre-1.11.0 designed site reaching `network-build`.
- Fix: state the consumption in `SKILL.md`'s Phase lane — e.g., a lane step reading `00-network/renderer-upgrade.json` into the `network-build` invocation / `run-sites.ts --upgrade <pin>` (and the same for the `photo-gate` detour when it rerenders), matching the `renderer_upgrade_path` handoff input `phases/run.md` already declares. Also name the file in the runbook's design row.

### F3. The `needs_display_copy` deferral consumes the request file without emitting its unit — the design/repair never runs

- Actual realistic source: a site carrying a `05-design-system/homepage-design/binding-repair.json` naming `missing: "design"` (or a `design-review-request.json`, or an operator-named redesign) while `04-content/home-display.json` is absent — e.g., an older network that predates the sidecar, or a sidecar the display-copy phase lost.
- Defect: in `design-prep.ts` (~line 396) the `!hasDisplayCopy` branch runs `consume(requestPath, now)` and `continue`s after emitting only the display-copy handoff. On the next prep run the binding-repair/review-request reads as consumed, `repair` stays `not-repair`, a manifest exists → `continue` → the site's design/repair unit never emits. The request's work is dropped silently; a binding-defect site keeps its halting design forever.
- Criterion hit: brief criterion 4 (repair/detour ordering) and 7 (the named site should reach its repair, not vanish).
- Fix: do not consume `requestPath` inside the deferral branch; consume it only where the site's design handoff is emitted (the end-of-loop `consume` already does this). A red-first test: review-request + missing `home-display.json` → run 1 emits display-copy only and leaves the request unconsumed; run 2 (sidecar present) emits the repair handoff.

### F4. `check-homepage-directions.ts` denylist bans the industry itself when `client.name` shares the token

- Actual realistic source: a config `client.name` carrying the industry word — "Bright Smile Dental" (the test fixture's own client), "Joe's Plumbing LLC", "Acme Roofing Co". Every generated direction legitimately derived from the industry — "dental clinical warmth", "plumbing trade trust markers" — is refused by the blocking `homepage-directions-valid` gate because the shared token is on the denylist.
- Defect: the denylist's purpose is identity leakage (name/brand/domain), not industry vocabulary; criterion 3 requires directions name *only* industry-derived ideas, so "dental editorial restraint" is a compliant direction the gate rejects. Consequence today: the `network-plan` unit bounces off its own blocking gate for the most common client-name shape in this industry, stalling the phase until the model finds euphemisms that avoid naming the industry at all — the opposite of the criterion's intent.
- Fix: exclude tokens appearing in `client.industry` (and any `industry` field) from the denylist. The existing refusal case ("Sunset Family Dentistry homepage look") stays red because `family`/`dentistry`-style non-industry tokens still match.
- Bar check: this blocks a real config shape, not a hypothetical; naming the industry is exactly what the criterion mandates. Fix.

### F5. `check-design-instructions.ts` skips `site-design.md` in the steering-token scan

- Defect: `FORBIDDEN_TOKENS` scans `network-plan.md` and `site-design-repair.md` but not `units/site-design.md` — the file that shapes every design. A later edit adding steering prose ("layout:", "section_list", "style_hints") to `site-design.md` passes `--check-subroutines` green.
- Criterion hit: brief criterion 2 — the instructions contract that gives no layout/style/section list; the drift check is the named enforcement and it has a hole on the highest-risk file.
- Fix: include `units/site-design.md` in the scan (its current text contains none of the four tokens — verified).

## Nits

### N1. `fetch-font.ts` idempotent path hard-crashes when `.fontsource.json` is missing

`fonts/<family>/` with woff2 + LICENSE but no sidecar (only producers write the sidecar today; a hand-seeded or migrated fonts dir is the only path) hits `JSON.parse(readFileSync(sidecarPath))` → uncaught throw, rather than falling through to a re-fetch. Deferred because the in-tree writer always creates the sidecar; a one-line `existsSync` guard would close it.

### N2. `record-design-step.ts` records `total_cost_usd: 0` silently when `transcript_path` is absent

A handoff whose evidence lacks `transcript_path` logs a zero-cost row indistinguishable from a free run. Deferred — the row still lands and the cost is honestly unpriced rather than wrong; a stderr warning would match the unknown-model path.

## Doc/index check

- `satellite-network-v2.md`: Entry prose, Workflow arrow, Dispatch prose, PCC-SAT2-008 rename + PCC-SAT2-019 insert all name the phase correctly. No documented behavior wrong.
- `runbook.md` defect row added correctly — but line ~109's `entry_phases` enumeration still lists the old four entries and omits `network-homepage-design`. Rolled into F2's fix scope (operator doc names the new entry).
- No `AREA.md` files in the reviewed diff.
- `learnings/` untouched.

## Test-Change trailers

`Test-Change:` trailers in `7c50c1216..HEAD` cover the five edited test files plus the new fixture (verified against `git log --format='%(trailers)'`). The initial `4ce7f86b7` commit cited `design-step-log.test.ts` by basename only; `9e7725911` carries the correcting repo-relative citation.
