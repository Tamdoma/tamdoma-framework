# Seat B map

Evidence read 2026-11-01. T1 = inspected source or direct runtime probe. T2 = consequence inferred from that source. Paths: P = `.claude/skills/arch-plan-satellite-network`; S = `.claude/skills/_shared/scripts/site-draws.ts`; G = `.claude/skills/arch-define-entity/scripts/generate-persona.ts`; T = `.claude/workspaces/seo/satellite-network/test`; F = `T/fixture-network`; R = `T/run-fixture-network.ts`.

## D1. Change the main fixture, preserve the independent chain

Pick: leave the main control config unchanged, exercise the new default, and refresh only affected recordings through real consumers. Cost: scoped paid content work plus deterministic rebuild/checks.

T1: `F/control/satellite-network-config.json:163,195,211,227` supplies four valid titles. All four chrome files contain old names (`F/sites/site-1/04-content/chrome.json:13`, site-2:14, site-3:12, site-4:16). `R:390` replays whole `04-content` trees; `R:675` replays `07-build` and `07-project`. Persona, home display title, schema and link anchors change through real planning (`P/scripts/network-plan.ts:887,938`). Thus investigate/re-record each site's name-dependent content stage, including chrome, pages and judgments, rather than replacing visible strings.

The recorded-output rule requires a fresh call when model input data changes and forbids hand-patching recordings (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15`). Persona/sitemap input changes qualify even where output contains no literal brand. Research observations, captures and domain-purchase recordings need no refresh solely for this naming change. Recheck topic-facts judgment inputs, since homepage titles change, before reusing them (`F/README.md:49`).

Dist is rebuildable through `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network <id>` in a prepared consumer with frozen time (`run-sites.ts:5`). Project scaffolds have no name-dependent change. Do not use `F/tools/record-model-artifacts.ts` as model evidence: it generates canned prose/judgments (:36,240), deletes content (:221), and never recreates chrome. It cannot reproduce today's complete recordings.

Rejected: blanket paid homepage-chain rerun. `R:708` copies a separate committed seed, including existing personas, instead of planning it. Keep its paid display-copy recording, handmade design/review fixtures and audit-evidence unchanged while their inputs remain unchanged (`F/README.md:77,95`). If that seed changes, display-copy needs a fresh granted call, then real rendering/evidence capture. G23 is consumed (`F/README.md:126`).

Pitfall: assuming the fixture runner updates committed recordings. It only copies/replays them. Refresh explicitly, then run `bun run framework:verify:cheap` (`package.json:179,208`).

## D2. Keeping today's fixture names

Pick: keep the chain frozen and leave bookstore untouched. Bookstore has research inputs and deterministic cell/identity expectations, not recorded personas or content (`T/fixture-network-bookstore.test.ts:65,151`). The new name default alone does not change those expectations.

Rejected: add overrides or replace main fixture working titles with today's names. Either preserves names but changes the config hash, hence every site's seed (`P/scripts/init.ts:129`; `S:682`), inviting changed cells, routes, placements and invalid recordings. It also removes fresh-default coverage. Restoring coverage with a focused plan test is possible, but does not repair those seed effects. Cost exceeds the apparent four-field edit. Never pin the old hash against edited config to hide this.

## D3. Recorded-name preservation is not implemented for every promised case

Pick: explicitly preserve an existing artifact persona's name before applying the default. Cost: one shared preview decision and a pre-cycle replan regression.

T1: current kept-name loading is inside update mode and requires a snapshot (`S:503,511,532`). Pre-cycle planning affects every site (`T/../lib/update-cycle.ts:92`) and calls the generator again (`P/scripts/network-plan.ts:585,670,897`). T2: merely adding the title default would rename an already-planned, never-deployed network on replan, contrary to the lock. Existing snapshot protection is insufficient.

Rejected: coalesce title into `business_name_override` globally. The kept-persona override check would then reject old names (`S:548`; `P/scripts/network-plan.ts:688`). Keep explicit override and default distinguishable. Reuse the persona name rule rather than copying its regex. Put fresh-title validation after existing-ledger handling, before fresh-init mutations (`P/scripts/init.ts:137,173`), so legacy invalid titles remain resumable.

## D4. Validation and sibling clashes need distinct fixes

Pick: replace invalid fresh-init test titles with valid, genuinely distinct names. T1: lowercase IDs feed titles in `P/test/init.test.ts:38`, `P/test/network-plan.test.ts:60`, and `P/test/one-client-link-e2e-runner.ts:137`; all invoke init (:208,375,269 respectively). They will fail the rule in `G:184`.

Rejected: uppercase-only repair. Direct invocation confirms “Site-1 Fixture” clashes with “Site-2 Fixture” under `G:586`. Reserve all eligible titles before drawing, including later sites, while excluding kept sites' unused titles (`S:630,744`). Otherwise ordering changes refusal behavior.

Preserve regression substance: `P/test/network-plan.test.ts:2155,2193,2211` currently proves automatic redraw/clash avoidance. Title defaults can make these fail or pass vacuously. Retain legacy-draw proof and separately prove title/override/peer conflict refusal, preview parity and recorded-name survival. Lowercase titles in gate/audit/render-only fixtures do not imply init failures.

## D5. Reject fixed-name collisions before freezing config

Pick: check conflicting fresh defaults/explicit overrides before init records the config hash, using the existing clash function. Cost: a name-only pre-init check. The preview already catches clashes, but only after init; at that point changing config hits `CONFIG_HASH_MISMATCH` (`P/scripts/init.ts:144`). Valid duplicate titles otherwise create another frozen-config dead end.

Rejected: plan-only refusal, which diagnoses but cannot unblock that state. Automatic redraw would abandon the selected title and restore the original mismatch. Snapshot/peer conflicts still belong in preview because their recorded inputs are available there.

## Q1. Recording prerequisite

Which existing capture path records the smallest affected content/facts stages with provenance and spend? Confirm it before requesting a bounded grant. The leaf must not build new proof machinery to compensate (`standing-design.md:10,15`).
