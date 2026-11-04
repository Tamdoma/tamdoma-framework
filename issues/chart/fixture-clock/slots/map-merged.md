# Merged opening map — seeds #521–#532 (A merge of A, B, C, D blind maps, 2026-11-02)

Tags name the seats that hold a line: (A), (B), (C), (D). A tag on a peer cites a line in that peer's map file (map-B.md, map-C.md, map-D.md in this folder).

## Corrections found while merging

- X1 Hosting ledger is a remote Cloudflare D1 reached through `requestCf` with env `TAMDOMA_LEDGER_D1_TOKEN`, plus the offline double `memoryHostingLedger()` on bun:sqlite (`.claude/skills/_shared/libraries/hosting-ledger/index.ts` header and `ENV_API_TOKEN`, read 2026-11-02). D's "local SQLite file per consumer repo" pitfall does not hold. (A,B,C)
- X2 #114 is CLOSED (not planned, operator 2026-10-03). `issues/chart/headless-shopify-search/forks/delivery-owner.md` Answer: headless Shopify blueprints are consumer-local; "No framework leaf. A future Shopify integration extension gets its own full chart". D's "park on #114" points at a closed issue; the lock is the operator answer itself. (A)
- X3 #521 workaround already exists: `admin-satellite-discard/test/body-binding-gate.test.ts` `refreshReadiness` rewrites the readiness timestamp to real now. (D, confirmed A)
- X4 #526 "editorial direction written without seeing siblings" is not current main: `prep.md` Editorial direction reads siblings and `check-editorial-direction.ts` compares section_intents. "general education" is in no source file; it is a writer-chosen required_fact. (B,C; D adds: required_facts not compared)
- X5 #523 "outbound reachability audit" is not found in this checkout's satellite scripts under that name (Explore A, low confidence); the halt `NETWORK_BUILD_FAILED` is raised in `dev-render-satellite/scripts/render-sites.ts`. Chart must locate the dead-link check before designing the drop.

## Proposed charts (handed list order)

Only real dependency: chart 1 first in time because #521 makes the merge gate red for every leaf (A,B,C,D). No code dependency between charts.

1. `fixture-clock` — #521. One leaf. (A,B,C,D)
2. `lost-completion-replay` — #522. One or two leaves. (A,B,C,D)
3. `recorded-plan-fit` — #523, #524 (and the repair path #510 asks for; #510's identity stays in satellite-walk-unblock's intake and is closed when this chart delivers). (A,B,C,D)
4. `sameness-contracts` — #526, #527, #530. Leaves by surface: page-kind skeletons and client-link host; footer client-link text; heading floor probe. (A,C; B splits #527 alone; D pairs #527 with #531)
5. `ranking-contract` — #528, #529. (A,B; C,D inside one content chart)
6. `nav-hierarchy` — #531. (A,B,C; D pairs with #527)
7. `same-client-hosting` — #525. (A,B,C,D)
8. `shopify-launch-steps` — #532. (A,B,C; D wants framework analytics/cutover leaves)

## Per-chart forks and picks

### 1 fixture-clock (#521)
- Fork: how the fixture stops expiring. Pick: `createFixture` writes the audit readiness timestamp relative to creation time; historical timestamps keep FIXTURE_NOW; delete `refreshReadiness` and its calls. (A,B,D; C adds explicit nowIso where tests call the function directly)
- Rejected: bump the date (re-bombs) (A,B,C,D); a production `--now` flag or env on resolve-gate (clock-override surface on an approval gate) (A,B,D).
- Sweep: only fixtures whose seeded timestamp meets a real-clock comparison (A,B,C). Other `network_audit_completed_at` literals (`hooks/tests/resolve-gate.test.ts`, `manual-gate-entry.test.ts`) pass nowIso or assert staleness; leaf checks, does not rewrite. (A)

### 2 lost-completion-replay (#522)
- Fork Q1: repair point. Pick: replay. recheck-completion completes an admitted, unclaimed record through the existing completer when terminal evidence proves the attempt finished; drop the "prior claim required" refusal only for that proven case. (A,B,C,D)
- Fork Q2: also reduce lock acquisitions. D: collapse the 4 pre-completion strict mutations in posttool-skill `main` into one (fewer contention points). B, C: no lock or timeout work without a measured trace (satellite-walk-unblock Off route). A: open question for the chart, leaning replay-only.
- Must hold: `candidatesForStep` must not pick an already passed sibling (D: `--step` selected b1 and refused "completion already passed"); the full chain (recheck, advance-phase) must close (C); live child never completed (B,C,D: reuse stillWaiting/terminal proof); recover agent identity from the parent transcript when the bind never happened (B Q2, D).

### 3 recorded-plan-fit (#523, #524)
- Fork Q1: what fit judges for a planned network. Pick: fit reads recorded `03-ia/sitemap.json` when sitemaps exist; draw preview only before planning; no pool-size preflight on that path. Same source of truth as `dilutor-opener.ts` `loadSwapContext`. (A,B,C,D)
- Fork Q2: dead dilutor on a never-deployed network. C, D: drop without replacement when each citing page keeps its anatomy minimum; the body link must be unlinked and evidence/page hashes refreshed in lockstep (D pitfall). B: no automatic dead-link deletion that breaks citation coverage; probe whether per-page replacements or reserving only selected candidates removes the scarcity first. A: open for the chart.
- Fork Q3: pre-#462 shared QA stock (#510 fingerprint). B, C: leave stock, state it plainly (lesson drift-locked plan values). D: add a scoped local_qa redraw for undeployed networks. A: leave stock (finite, redraw rewrites frozen content).
- Rejected: grandfather the pool check (C); relax the 3-site cap (A,C; dilutor-overlap lock).

### 4 sameness-contracts (#526, #527, #530)
- Fork Q1: page-kind fixed parts. Pick: delete fixed required part lists for home, about, topic_hub (`page-kind-*.md` and `page-kind-parts.ts` PART_LABELS as requirements); direction.section_intents is the only outline authority. (A,B,C,D) D: keep part labels only as a strip list of banned headings in assembly.
- Fork Q2: client link in copy. Pick: no fixed body_link_host; a universal rule that the client link never sits in a paragraph where the publisher describes itself. (A,B,C,D)
- Fork Q3: footer client link (#527). C: the binding is the only content of its element, checked at save. D: bind content's audited `footer_line` from `chrome.json` and forbid designer text around the slot. B: anchor only, check legit legal footer content survives.
- Fork Q4: heading floor (#530). Probe first why exact repeats did not fire (C: copy gate only when `sites.length > 0`; B: needs consumer trace). Keep the exact floor; no paraphrase detector (A,B,C). D wants stronger pre-write overlap checks incl. required_facts (C agrees for required_facts reuse).
- External: writer prompt changes may need paid re-recordings under a grant (B,C,D).

### 5 ranking-contract (#528, #529)
- Fork Q1 (#528): delete the raw-key label fallback; custom criterion needs an explicit label at the dossier boundary. (A,B,C,D) Rejected: humanize the key (B,C); D proposes auto-humanize OR halt.
- Fork Q2 (#529): delete client-first (`order[0]` client, strictly best) in build-providers and the consumer repeat; keep evidence order. (A,B,C) D: vary client position #1-#3 and per-site subsets via seed. C, B: no shuffles that print unsupported ranks; per-site subset from the brief. Business question: is a client below #1 acceptable (B Q8, C Q5, D Q2) — autopilot pick needs operator values.
- Fork Q3: "ranked list" heading suffix as locator. Delete if the list is locatable by structure (C,D); coordinate with satellite-page-structure shared predicate (B). Client-link item must be found by client name, not item 1 (D pitfall).

### 6 nav-hierarchy (#531)
- Pick: one renderer-owned grouped nav from sitemap hierarchy, native `<details>` groups, no designer-authored routes, no form quota. (A,B,C,D) Renderer version bump; existing networks change on next pin.

### 7 same-client-hosting (#525)
- Fork Q1: client identity. C: repo-origin prefix already in network_key. B, D: normalized `client.primary_site` host stored on rows. A: open.
- Fork Q2: exhaustion. Halt naming the collision. (A,B,C,D)
- Fork Q3: invisible pre-ledger siblings. Backfill rows (B,C). D: importSheet counts non-satellite rows instead of disabling.
- Fork Q4: released key reuse. Guard counts only unreleased rows. (C,D) B: keep tombstones unless reassignment is designed.
- External: D1 proofs need `TAMDOMA_LEDGER_D1_TOKEN` identity; writes need a grant. (A,B,C)

### 8 shopify-launch-steps (#532)
- Blueprint is consumer-local; operator lock 2026-10-03 says no framework leaf for headless Shopify. Pick: no framework leaf; #532 is input to the future Shopify extension chart. (A; B,C: resolve owner first)
- D: add general GA4/GTM client-access and sender-auth leaves to framework. A rejects: invents automation the report did not ask for, and B notes `ecommerce-website.md` Phase 1 already asks for client-owned analytics resources.

## Cross-cutting

- R1 Existing stock: every chart states whether it repairs new output, frozen output or both (B,C; lesson 2026-10-29 drift-locked plan values).
- R2 Recovery legality: every recovery path must be legal in the state that needs it (B,C; lesson 2026-10-29 veto recovery).
- R3 Remove the mandate, keep the judges: no new similarity detectors while a fixed contract forces sameness (A,B,C,D).
