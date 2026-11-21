# Map B: operator-network-spread (#730, #732)

Slot B, 2026-11-19, main at 34b0efd19. Paths are relative to the framework repo root. Evidence tiers: `[code]` inspected on main by B, `[agent]` returned by a Haiku lookup and not re-read by B, `[op]` operator or reporter material from INTAKE.md, `[model]` B's reasoning with no stronger source.

## Summary

1. Neither seed needs a cross-network store. The team hosting ledger holds no client name or domain, so it cannot answer either seed today.
2. #730 is one deterministic leaf (an operator exclusion file read by `build-providers.ts`) plus one model-facing leaf (the search step skips listed businesses).
3. #732's patch applies cleanly on main but does not reach the seed's goal, and its config field cannot be added to an already initialized network. B's pick is per-network About titles written at research time, with the id draw untouched.
4. N5 (hosting-ledger query) is not needed by B's picks and is not strictly read-only.

## 1. Leaves

| Code | Outcome | Files on main | Kind | Blocked by |
|---|---|---|---|---|
| L1 | A business listed in the network's exclusion file never appears in `providers.json`, on build, rebuild or preflight | `.claude/skills/arch-discover-providers/scripts/build-providers.ts`, new `schemas/provider-exclusions.schema.json`, `test/build-providers.test.ts`, `test/fixtures/` | deterministic | none |
| L2 | The provider search never records a listed business and does not count it toward `min_providers` | `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, `SKILL.md` step 3 and Validation Checklist | model-facing | L1 (reads L1's file contract) |
| L3 | A fresh plan takes each site's About title from text written for this network, never from the shipped catalog | producer: new `arch-discover-providers/subroutines/discovery/identity-text.md`, `scripts/build-pools.ts` (freeze and check), `SKILL.md`. Consumer: `arch-define-entity/scripts/generate-persona.ts`, `arch-plan-satellite-network/scripts/network-plan.ts`, `_shared/scripts/site-draws.ts`, tests and re-recorded baselines | producer model-facing, consumer deterministic | none |
| L4 | About and home pages express `site_reason` in the page's own words and never copy the field sentence | `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md`, `page-kind-home.md` | model-facing | none |

Split notes:

- L1 and L2 are split under signpost 4a. L1 needs no grant. L2 changes a recorded model stage.
- L3's producer and consumer land in one leaf. Signpost 6a makes the consumer fail loud when the file is absent, so shipping the consumer alone would stop every new plan.
- L3 and L4 both need the fixture About page re-recorded. A may merge them into one grant. They stay separate leaves because each outcome is checkable alone.
- No leaf adopts `excluded_identity_ids` or the 40-record pool (fork K4).

## 2. Forks

### K1. Where cross-network knowledge lives

- O1 hand-kept list per network. Cost: 35 copies, and a forgotten list repeats the incident.
- O2 shared store in the hosting-ledger D1. Cost: new table, a write at init, a credentialed read at research, and a backfill of about 35 existing networks that only the operator can run. The ledger holds only `accounts` and `assignments` today (`.claude/skills/_shared/libraries/hosting-ledger/index.ts:140-159`) `[code]`. Proof is limited to `memoryHostingLedger` because live D1 writes are barred.
- O3 no cross-network knowledge. Make the output network-specific by construction.

Pick: O1 for #730 and O3 for #732.

- #730: the seed's Expected asks for "named businesses or domains", which is a named list in every option. O2 would only fill that list automatically.
- #732: at 35 networks of 10 sites, any catalog needs 350 records. A record of past draws only moves the exhaustion halt earlier. The catalog also ships to every operator, so a per-operator store never covers other operators' networks.
- Precedent: cross-network-design (#575) rejected a team D1 ledger as new shared state and accepted chance collisions (`issues/chart/cross-network-design/forks/diversity-source.md`, section Taken, 1a) `[code]`.
- What O1 invites later: the forgotten-list incident. Only O2 removes it. Record O2 as fog with one operator question (Q1).

### K2. #730: where the exclusion list is stored

- O1 a network config field. Cost: the ledger locks the whole-config hash at init. A later edit halts `CONFIG_HASH_MISMATCH` on any network with no update cycle (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:207`, `scripts/network-plan.ts:624`; `configHash` covers the full config at `scripts/dilutor-contract.ts:169-171`) `[code]`. Init runs before research (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:13-21`) `[code]`. The reporter found the business at content-verify, after init, so a config field could not have taken the fix.
- O2 an operator file in `00-network/`, read by default path. Precedent: `operator-ranking.json` (`build-providers.ts:482-484`; `subroutines/finalize/build-providers-file.md`, Procedure step 2) `[code]`. Not hash-locked. A change reaches the plan because `providers` is in the plan input hash (`network-plan.ts:646-650`) `[code]`.
- O3 a handoff input. This is the current workaround and is lost per dispatch `[op]`.

Pick: O2. It is the only option that works both before init and on late discovery. Cost: less visible than a config field. A sentence in SKILL.md Input Rules removes that, and it belongs to L2 because it is model-facing text.

### K3. #730: what is matched and where it bites

Match key options:

- O1 website host. `website.value` is required on every observation (`schemas/provider-observations.schema.json:143-165`) `[code]`. Host equality has one right answer.
- O2 business name, case-insensitive. Names are already compared this way (`build-providers.ts:233-240`) `[code]`. The name is model-recorded, so variants slip through.
- O3 place id. Only the `/maps/search/` URL form carries `query_place_id`. The `/maps/place/` form does not (`build-providers.ts:129-141`) `[code]`. Not a dependable key.

Pick: each entry carries `domain`, `name` or both. An observation is dropped when its website host equals or is a subdomain of `domain`, or its name equals `name` case-insensitively. The domain is the dependable key. The name covers a business whose website is a shared platform page.

Bite point options:

- O1 `buildProviders` filters observations before the count and the ranking, and prints each dropped provider on stdout. `validateProviders` refuses a listed provider in any `providers.json`.
- O2 the build halts and the search step repairs the observation.
- O3 search text only.

Pick: O1.

- `build-providers.ts` is the only writer of `providers.json` (`build-providers.ts:573-579`) `[code]`, and every consumer reads that file.
- The preflight rebuilds from observations and compares (`build-providers.ts:510-555`) `[code]`. An exclusion added after freeze returns exit 4 `STALE` and routes to the file build (SKILL.md, Process step 2) `[code]`. No hand edit of observations is needed.
- O2 dead-ends on late discovery because preflight exit 1 halts (SKILL.md, Process step 2).
- O3 gives no guarantee.
- What O1 could break: a city falls under `min_providers` after the filter. The count check must run after the filter (`build-providers.ts:418-425` today counts raw observations) `[code]`. The halt must name the excluded count. L2 removes the cause.

### K4. #732: how identities stop repeating

- O1 the patch: `excluded_identity_ids` plus 40 records.
  - Deterministic, no grant.
  - 40 records cover 4 networks `[op]`.
  - The list is hand-kept.
  - The field is blocked on initialized networks by the hash lock in K2. That includes the reporter's own network at the human gate. The patch tests never add the field to an initialized network.
  - Growing the pool moves every draw, because the pick is `hash % eligible.length` (`.claude/skills/arch-define-entity/scripts/generate-persona.ts:532-545`) `[code]` `[agent]` for 540-545.
  - Records ed-21 to ed-40 use care-service wording (aftercare, downtime, consent forms, appointment, before-and-after). The closed neutral-identities leaf requires niche-neutral records (`issues/closed/satellite-plan-fit/neutral-identities/neutral-identities/brief.md:4`) `[code]`.
- O2 a cross-network draw record in D1. Automatic exclusion, same exhaustion, new shared state, live writes.
- O3 per-network text.
  - The catalog keeps ids and the steering fields.
  - The research session writes one `about_title` per catalog id for this network's industry and place.
  - A script freezes it under `00-network/pools/`.
  - The plan draws ids exactly as today and binds the network's title.
- O4 identities generated whole per network, angles included. Removes concept-level likeness too. Rewrites the draw, blacklist and reserve machinery.

Pick: O3 for `about_title`.

- It removes the class. No shipped literal is published, and supply is unbounded.
- The id draw is unchanged, so the id pins stay (`.claude/skills/arch-define-entity/test/select-identity.test.ts:168-177`, `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts:163-187`) `[code]`.
- `00-network/pools` is in the plan input hash (`network-plan.ts:646-649`) `[code]`. Deployed sites keep their recorded personas (`network-plan.ts:1104-1107`, `:1371`) `[code]`.
- Precedent for a research judgment frozen by a function-only script: `subroutines/discovery/topic-ownership.md`, Purpose `[code]`.
- Cost: one new model stage and its recording. Baselines that carry the About title are re-recorded: `arch-discover-providers/test/topic-ownership-absent.test.ts:20`, `arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`. The fixture About page and chrome units are re-recorded under a grant.
- What it invites: chance near-repeats between same-industry networks. Stated as a limit, as in #575.
- Not picked, O1: it fails the seed's second Expected line, and it adds a guard instead of removing the cause.
- Not picked, O4: disproportionate. The seed's homepage-concept likeness ("earliest sign") is angle reuse and goes to fog.

Earlier decision this fork revisits: about-titles (#537) first chose researched titles. The proof failed because real About pages read "About Us" (`issues/chart/about-titles/forks/title-source.md`, section Proof 2026-11-03) `[code]`. It then rejected "a static framework list" in round one and took the 20 hand-written titles in the reopened round. O3 differs from the failed proof: the titles are written by the model for the network, not searched.

### K5. #732: `site_reason`

- O1 a per-network `site_reason` from the same O3 stage. Every page brief carries `site_reason` (`.claude/skills/write-satellite-content/scripts/page-brief.ts:107-117`) `[code]`, so every recorded fixture page write goes stale.
- O2 change the writer rule. Today it says identity statements "state only their `editorial_identity` field" (`page-kind-about.md:19`, the same sentence at `page-kind-home.md:19` `[agent]`). No script inserts the sentence. The verbatim copies are the writer's choice under that wording.
- O3 a script check that a body sentence never equals the brief's `site_reason`.

Pick: O2 (leaf L4).

- It fixes the instruction that creates the copy (signpost 3a).
- It re-records only About and home pages.
- The choice of wording is the writer's. Nothing proves it across networks, and the leaf says so.
- O3 is a new gate with no decision naming it.
- Cost of O2: a writer may still quote. If the operator wants a guarantee, O1 is the fallback at the price of a full fixture content re-record.

### K6. #732: catalog fields after O3

- O1 remove `about_title` from `editorial-identities.json`. The catalog check `assertAboutTitleCatalog` (`generate-persona.ts:507-520`) `[code]` then runs on the network file.
- O2 keep it as an example for the research model.

Pick: O1. A title left in the catalog can leak back through a fallback or be echoed by the model. `about-title-catalog.test.ts` moves to the network file. Recorded personas keep their field (`persona.schema.json:184`, optional) `[agent]`.

## 3. Practitioner questions and pitfalls

| Code | Question or pitfall | What removes it |
|---|---|---|
| P1 | The exclusion file lists the client itself | L1 done-criterion: halt naming the entry (one right answer) |
| P2 | A city falls under `min_providers` after the filter and the search does not know to top up | L2. Until L2 lands, L1's halt names the excluded count |
| P3 | A deployed network already publishes the sibling on a review page | Signpost 6a: not migrated. Operator step through an update cycle |
| P4 | The operator forgets the file on a new network | Only fork K1 O2. Q1 to the operator, fog |
| P5 | A sibling's domain enters as a citation or dilutor link. `build-pools.ts`, `dilutor-fit.ts` and `topic-facts.ts` have no client or domain filter (grep for `primary_site`, `client.name`: no match) `[code]` | Not reported. Charting probe on one recorded `citations.json`. Otherwise recorded only |
| P6 | A planned, never-deployed network (the reporter's) after L3 | Fresh replan needs the identity-text file. Done-criterion: the plan halt names the file and the research route that writes it |
| P7 | An update cycle adds a site to a deployed network that has no identity-text file | Done-criterion: the file is required only when a site draws fresh. The recorded-network research path must be able to write it. Today it collects only citations (`subroutines/discovery/search-pools-citations.md`, section Recorded network) `[code]`. A decides whether that path is in L3 |
| P8 | The research model echoes the catalog title | K6 O1: the model never sees one |
| P9 | Two sites in one network get the same generated title | Reuse `assertAboutTitleCatalog` on the network file (distinct after normalization, banned formulas). A script may check this because it is an existing one-right-answer rule |
| P10 | Preview and plan disagree on the title | Both read the same file. `PLAN_DRAW_MISMATCH` already guards parity (`network-plan.ts:1388-1393`) `[code]` |
| P11 | Recorded judgments keyed on the pages hash go stale when About titles move (`dilutor-eligibility.json`, `topic-facts.json`; INTAKE.md patch note for `plumbing-plan-baseline.json`) `[op]` | Charting probe: diff regenerated fixture inputs against the recorded ones, as about-identity-title criterion 5 did (`issues/closed/about-titles/about-identity-title/brief.md`, Done-criteria 5) `[code]` |
| P12 | `aboutTitle` in `network-plan.ts:1444` is written and never read `[agent]` | Check inside L3. Not a separate leaf |

Questions for the operator, recorded not blocking:

- Q1: Do you want a team-wide client registry so every network excludes every other client automatically? It needs a live D1 schema change and a backfill you run.
- Q2: Is a quoted `site_reason` acceptable if it is unique per network (K5 O1), or must the writer always rephrase (K5 O2)?

## 4. Suspected causes and "Not inspected" items

### #730

| Code | Claim | Verdict on main |
|---|---|---|
| F1 | No structured exclusion input | Holds. Inputs are `network_config_path`, `output_path`, `min_providers`, `operator_ranking` (SKILL.md frontmatter lines 17-27, section Input Rules) `[code]` |
| F2 | Acceptance needs only `min_providers` and one client record | Holds. SKILL.md Validation Checklist line 158. `build-providers.ts:418-436` `[code]` |
| F3 | Config has no exclusion field | Holds. The schema's top-level keys carry none, and `additionalProperties` is false (`.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`, top-level `properties`; client block at line 85) `[code]` |
| F4 | The framework already knows sibling clients through the hosting ledger | Does not hold. Init's siblings are other network directories under the same repo's spec root (`init.ts:116-130`) `[code]`. The D1 rule matches the same `<owner>/<repo>/` prefix (`hosting-ledger/index.ts:330-338`) `[code]`. Both mean the same client. No client name or domain is stored anywhere shared |
| F5 | Not inspected: `search-providers` body and `build-providers.ts` for a hidden hook | Inspected, no hook. `search-providers.md` (whole file, 32 lines) and `build-providers.ts` (whole file, 599 lines) `[code]` |

### #732

| Code | Claim | Verdict on main |
|---|---|---|
| F6 | The draw is unique within one network only | Holds. `network-plan.ts:1074-1079`, `:1328-1334`, `:1371-1387`. Preview mirror at `site-draws.ts:834-837` `[code]` |
| F7 | Fixed 20-record pool with literal `about_title` and `site_reason` | Holds: 20 records with both fields (`.claude/skills/arch-define-entity/data/editorial-identities.json`) `[code]`. `about_title` renders by script: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:745-746`, then `dev-render-satellite/scripts/site-package-render.ts:140-141` and `:436` `[code]`. `site_reason` is not script-rendered. It reaches the writer through the brief (`page-brief.ts:107-117`) `[code]` |
| F8 | No cross-network check of published sentences | Holds. Every repeat check is scoped to one network `[agent]`. Plan-owned titles are never flagged (`.claude/skills/_shared/libraries/network-text/index.ts:1117-1118`) `[code]` |
| F9 | Not inspected: is `about_title` repetition checked within a network | Guaranteed by construction, not by a text check. Catalog titles are distinct (`generate-persona.ts:507-520`) and ids are distinct per network (F6) `[code]` |
| F10 | The pool file is in no hash, so deployed networks see no `PLAN_DRIFT` | Holds. `network-plan.ts:646-655` `[code]`. Kept personas at `:1104-1107` `[code]` |
| F11 | Location line numbers | Match. `network-plan.ts:1074`, `:1095`, `:1328`. `site-draws.ts:645`, `:837` `[code]` |

### #732 patch against main

- F12: The reporter's base 4ff28447a and main have identical bytes on every path the patch touches. `git diff --quiet 4ff28447a HEAD` over `arch-define-entity`, `arch-plan-satellite-network`, `arch-discover-providers`, `_shared/scripts/site-draws.ts` and `workspaces/seo/satellite-network` exits 0. All 17 files' hunks apply and the re-recorded pins were computed on the same inputs `[code]`.
- F13: Spot-checked anchors match.
  - `assertIdentityPoolFits` at `generate-persona.ts:526`.
  - Test pins `ed-16`, `ed-14`, `ed-13` at `select-identity.test.ts:172-177`.
  - `BASE_PREVIEW_SHA256` `be02707b…` at `topic-ownership-absent.test.ts:20`.
  - Bookstore ids at `fixture-network-bookstore.test.ts:163-187`.
  - The 21-site test at `network-plan.test.ts:2494-2500`.
  - `satellite-ledger.ts:166`, `:335`, `:376`, `:387`.
  - Schema insertion point before `infrastructure` at line 441.
- F14: Per mechanism under signpost 2a.
  - Exclusion field: works as written, is blocked by the hash lock on initialized networks, and is not needed after K4 O3. Drop.
  - Pool growth: misses the neutrality contract (K4 O1) and moves every pin. Drop.
  - Fit-check counts: follow the field. Drop.
- F15: B did not run the patch's 305 tests. Read-only brief.

### Related work

- F16: No open leaf owns any of these files for this purpose. `open/proposal-binding-scope` touches `readRecordedDilutorFits` call sites in `network-plan.ts` and `site-draws.ts`. L3 edits the same two files, so expect a rebase and no dependency `[agent]`.
- F17: Closed owners of the surfaces `[agent]`.
  - `closed/same-client-hosting/same-client-accounts` (#525).
  - `closed/sameness-contracts/earned-rank` (#529).
  - `closed/ranked-provider-lists/*` (#544).
  - `closed/about-titles/about-identity-title` (#537).
  - `closed/satellite-identity-spread/{identity-topic-rewrite,deployed-persona-keep,sibling-name-distinct}` (#325).
  - `closed/satellite-plan-fit/neutral-identities` (#284).
  - `closed/satellite-copy-variety/editorial-direction` (#397).
  - `closed/network-distinct-values/network-text-inventory`.
  - `closed/fork-tool-boundary` (the Maps read in `search-providers.md`, #568).
- F18: Charts `satellite-visual-design`, `network-spread` and `cross-network-design` are handed off and hold none of this work `[agent]`. B read the last two CHART.md files.

## 5. Proofs and external operations

| Leaf | Proof | Paid or outside call |
|---|---|---|
| L1 | Synthetic observations on the existing fixtures (`arch-discover-providers/test/fixtures/observations-two-cities.json`). Cases: listed business absent from providers and ranking order. Client listed halts. Under-min halt names the excluded count. `--check` returns exit 4 after an exclusion is added to a frozen dossier. Fail-first on the first case | none |
| L2 | The fixture's `provider-observations.json` is a recorded research run (`.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`, section Recorded inputs) `[code]`. Changing `search-providers.md` changes that stage's input, so one fresh search run under a grant re-records it. The run needs headed blepsis and WebSearch, and the operator cookie step that fork-tool-boundary recorded as H1 | grant. Parks alone if refused |
| L3 | Deterministic: synthetic network in `network-plan.test.ts` and `site-draws-preview.test.ts` with a hand-written identity-text file. Cases: title bound from the file. Missing file halts on a fresh draw. A kept persona is untouched. Duplicate or formula title refused. Baselines re-recorded by their capture steps. Model: one recording of the new stage on the fixture network, plus the About page and chrome units whose inputs change | grant for the model part |
| L4 | Re-record the fixture About and home pages. The reviewing seat reads the wording. No expected-value test | grant, shared with L3 |

External operations:

- B's picks name none. No D1, Cloudflare or DataForSEO call.
- If A takes K1 O2 instead, every call is `POST /accounts/{account}/d1/database/{db}/query` through `requestCf` (`hosting-ledger/index.ts:500-516`) `[agent]`.
  - Credentials: env names `TAMDOMA_LEDGER_CF_ACCOUNT_ID` and `TAMDOMA_LEDGER_D1_TOKEN` (`index.ts:74-75`) `[agent]`.
  - Callers today: `init.ts:260-287` and `admin-satellite-network-decommission/scripts/run-delete-worker.ts:79-80` `[agent]`.
  - Tests use `memoryHostingLedger` (`index.ts:555`). `live.test.ts` creates and drops disposable databases, which the hard limits bar.
  - No committed recording of a real D1 response exists `[agent]`.
- N5: every ledger method first runs `CREATE TABLE IF NOT EXISTS` through `ensure()` (`index.ts:138-163`) `[code]`, including the `list` CLI (`hosting-ledger/cli.ts:50-86`) `[agent]`. A "read-only query" still sends DDL. The rows could show only network keys, never client names or domains, so N5 can be withdrawn.

## Inputs read and not read

- Read by B:
  - INTAKE.md (whole), signposts, standing-design.
  - `search-providers.md`, `build-providers-file.md`, `build-providers.ts`, `provider-observations.schema.json` (whole).
  - SKILL.md Process and Input Rules of arch-discover-providers.
  - `network-plan.ts:606-656`, `:1060-1139`, `:1318-1397`.
  - `generate-persona.ts:405-539`.
  - `site-draws.ts:636-652`, `:830-842`.
  - `init.ts:114-131`, `:200-208`, `:258-262`.
  - `hosting-ledger/index.ts:1-5`, `:138-163`, `:328-338`.
  - Blueprint phases.
  - CHART.md of cross-network-design, network-spread, about-titles, fork-tool-boundary, and the two fork notes cited.
- Through Haiku lookups, spot-checked where a pick depends on them: hosting-ledger exports and callers, identity field flow, repeat checks, related leaves.
- Not read:
  - Consumer repos.
  - `.env`.
  - `build-pools.ts` beyond greps.
  - Renderer bundles.
  - `audit-core.ts` overlap logic.
  - The body of `init.test.ts:984`, which may narrow F4's "same repo" wording.
