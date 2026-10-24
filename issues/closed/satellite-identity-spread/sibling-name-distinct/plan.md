# Plan: sibling-name-distinct

Debate is off (`debate: "no"`); direct synthesis from brief + locked design.

## Decisions

- **D1 — Name rule = fork 1a, verbatim.** Exported `businessNamesClash(a, b)` in `generate-persona.ts`: normalize each name to a word list (lowercase, `&`→`and`, non-alphanumeric→space, split); equal lists → clash; else strip the longest common prefix and suffix, clash when stripped shared words ≥ 2 **and** each remainder ≤ 2 words. The 8 binding examples in `design.md`/`name-rule.md` are the acceptance table. "Shared words" = stripped prefix+suffix length.
- **D2 — One exported pure candidate list.** `businessNameCandidates(inputs: HandoffInputs, cell: ArchetypeCell, deterministicSeed: string): string[]` in `generate-persona.ts`. It loads the same name pool and topics as `renderBusinessName` (name_pool_dir file + `name_topics` kind), renders every `{…}` substitution of the site's `site_type` template set through the existing `compactBusinessName`, filters by `BUSINESS_NAME_PATTERN`, dedupes, and returns traversal order: index 0 = today's rendered name (the `pick`-drawn candidate, byte-identical to `renderBusinessName`'s output), then the canonical list consumed in `pick`-order via repeated `hashIndex(rest.length, deterministicSeed, 'name-candidates|' + n)` with swap-remove — the same seeded-draw machinery as every other pick, and the "name-only attempt label" the fork requires. `renderBusinessName` is refactored to return `businessNameCandidates(...)[0]` plus the existing override early-return so candidate 0 can never drift. Templates move to a module constant. Cost note: candidate set is ≤ ~300k strings for a 60-entry pool; enumeration is per site, fine for plan/check/test.
- **D3 — Generator input carries the allocated name.** `HandoffInputs.business_name?: string` (+ `PartialHandoffInputs`, pattern-validated like `business_name_override`). `generatePersona` uses it when present; when both `business_name` and `business_name_override` are present they must be equal, else `invalid_business_name` halt naming both values. `business_name_override` stays the operator field, `business_name` the preview-allocated value — the preview owns all clash halts, the generator only enforces consistency. Answers the design's "Open for the plan."
- **D4 — Preview owns reservation + allocation.** In `site-draws.ts`: `peerDrawState` also reads recorded `business_name`; `effectivePreviewSite` gains `business_name_override` (site-property only — `per_site_overrides` schema cannot carry it); `SiteDrawResult.business_name?: string`. In `updateMode`, before the per-site loop, mirror network-plan's kept-persona scan: `currentSnapshot` per affected site (cached in a `Map` shared with the emit block so each snapshot is read once), recorded `persona.business_name` + cell captured; the same `PLAN_KEPT_OVERRIDE_MISMATCH` condition becomes a `run_failure` for parity. Reserved list built before the loop in this order: (1) each unaffected peer's recorded `business_name`, (2) each kept site's recorded `business_name` + cell, (3) every config site's `business_name_override`. Owners are site ids; a site's check skips its own entry (kept and override cases). In the loop, after `assignPersonaCell` and before the sitemap draw:
  - kept site → `business_name` = recorded name (never redrawn, never re-checked; frozen recorded clashes stay recorded),
  - override site → the override is its name; clash with a reserved entry owned by another site → `failed`, dependent, code `BUSINESS_NAME_CLASH`, need 1 / have 0, detail naming both site ids,
  - otherwise → `businessNameCandidates(inputs, cell, deterministicSeed)` where `deterministicSeed` recomputes the generator's formula over the pre-site blacklist state; first candidate clearing every other-owner reserved entry via `businessNamesClash` becomes `business_name` and is appended to reserved; none clears → `failed`, dependent, `BUSINESS_NAME_EXHAUSTED`, need 1, have 0, detail naming the site, `0 clearing of N candidates`, ≤10 sorted clashing reserved names with owners.
  `business_name` lands on the site result for drawn/kept/peer cases. All name failures ride the existing `failure`/`blocked`/`drawReport` machinery → network-plan's `failedDraw` halt and `build-pools --check`'s `POOL_DRAWS_FAILED` get parity for free.
- **D5 — network-plan consumes the preview name.** `drawPersona` adds `business_name: draw.business_name` beside the override spread (kept sites skip `drawPersona`; their preview name is the recorded one). `PLAN_DRAW_MISMATCH` gains `personaDoc.business_name !== draw.business_name` in the same halt — this also covers `PLAN_KEPT_OVERRIDE_MISMATCH`-style drift because the preview's kept name is the recorded one. `peerState` does **not** need `business_name`: the preview reads peer persona files itself.
- **D6 — No second allocator, no pool-path seam, no model/live run.** `build-pools.ts` untouched (its `drawReport` already prints `failure` need/have). Proof is bun tests only.

## Read-first paths

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — `renderBusinessName` (:548), `templateByType` (:556), `validateHandoff`, `pick`/`hashIndex`, `BUSINESS_NAME_PATTERN` (:182), `assignPersonaCell` (:379), `canonicalBlacklist` (:456).
- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws` (:410), `effectivePreviewSite` (:133), `peerDrawState` (:164), the config-order loop (:617).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `drawPersona` (:833), `PLAN_DRAW_MISMATCH` (:865), kept-persona scan (:700-728).
- `issues/chart/satellite-identity-spread/forks/name-rule.md`, `name-allocation.md` — binding rule, 8 examples, traversal correction.
- Test harnesses: `network-plan.test.ts` (`setupNetwork` :350, `writeGenericPools` :93, `probePersonas` :110, `writeSizedPools` :129, `testSite` :47, `testConfig` :76, `pushCycle`, `publishAll`, `planError`, `lastPlanEntry`), `site-draws-preview.test.ts` (`stage`, `preview`), `pool-parity.test.ts` (`stage`, `checkPools`, `planError`).
- `learnings/LESSONS.md` — draw under the state the original draw saw (blacklist growth already mirrored).

## Interfaces needed

- `generate-persona.ts` exports: `businessNamesClash(a, b): boolean`; `businessNameCandidates(inputs, cell, deterministicSeed): string[]`; `NamePool` type export.
- `site-draws.ts`: `SiteDrawResult.business_name?`; `PeerDrawState.business_name`; `EffectiveSite.business_name_override?`; internal `reserved: Array<{name, site_id}>`, `keptBySiteId: Map`, `snapshotCache: Map`.
- `network-plan.ts`: `drawPersona` inputs += `business_name`; `PLAN_DRAW_MISMATCH` += name compare.

## Wave checklist

`debate: no` → synthesis only; one wave, one unit (serial-solo: every path touches the same draw pipeline).

**U1 (slot A implements directly):**
- `generate-persona.ts`: `businessNamesClash`, `businessNameCandidates` (+ module `NAME_TEMPLATES` constant), `renderBusinessName` refactor onto it, `business_name` handoff input + equality halt.
- `site-draws.ts`: peer `business_name`, kept-scan + snapshot cache, reserved list, per-site name step, `business_name` on results.
- `network-plan.ts`: `business_name` into `drawPersona`, `PLAN_DRAW_MISMATCH` name compare.
- `build-pools.ts`: verify drawReport surfaces the failures (no code change expected).
- New test file: `.claude/skills/arch-define-entity/test/business-name.test.ts` (criteria 2, 6).
- Test edits (`Test-Change` trailer on each commit touching them):
  - `network-plan.test.ts`: criterion 1 (10-site), criterion 4 (update), criterion 5 (overrides).
  - `site-draws-preview.test.ts`: extend parity assertion with `business_name` (criterion 3's same-name clause).
  - `pool-parity.test.ts`: criterion 7 (override clash at real entries).
- Docs: `.claude/skills/arch-define-entity/SKILL.md` — one line for the `business_name` handoff input.

## Done-criterion → proof map

1. **10-site #322-shape plans clash-free.** New test in `network-plan.test.ts`: `testConfig` + `config.client.industry = 'aesthetics-1-d2840'`, 10 `testSite`s all `target_city:'Austin'`, types `[pb, qa, review, qa, blog, qa, pb, blog, blog, review]`, site-6 `domain.preferred_name:'site-6-v2840.example'`, `site_type_distribution` recomputed (the schema counts it); topics file rewritten to `{topics:['Lip Enhancement']}` after `writeGenericPools`, before `writeSizedPools` (probe still sizes under the six-topic file). Sim-verified under the real labeled-config hash + pick-order traversal: sites 2/4/6 all `patient_teacher` (the #322 shape), equal qa-topics counts (fixture constraint satisfied), and the base draw reproduces the bug — sites 2/6 both render `'Direct Lip Enhancement Desk'` (exact pair) plus clashes site-2↔site-4 `'Plain Lip Enhancement Desk'` and site-3↔site-10 `'…Lip Enhancement Ratings'`. Assert `runPlan` completes, sites 2/4/6 are `patient_teacher`, and all 10 written `persona.business_name` are pairwise-clear under `businessNamesClash` (dynamic import — file stays green elsewhere on base). Red on base: writes `'Direct Lip Enhancement Desk'` twice (confirmed on the real fixture run). ~2s actual; `timeout: 180000` guard.
2. **Rule examples bind.** `business-name.test.ts` table, 8 verbatim examples both directions. Red: export absent.
3. **Clear-name sites keep base names; cell/persona_id/voice_seed unchanged.** Existing criterion-1 byte-identity test stays green (fixture names verified pairwise-clear under the rule — `/tmp` check on the 4-site pilot-trials fixture); extend `site-draws-preview.test.ts` parity test to assert `entry.business_name === written persona.business_name` (red: field absent).
4. **Update: affected site avoids a peer's recorded name; snapshot-covered site keeps its recorded name.** New `network-plan.test.ts`: plan sites 1-2, rewrite site-2's `persona.json` `business_name` to site-1's written name (exact-equal → clash, deterministic), `pushCycle` site-1 open, `runPlan`; assert site-1's new name ≠ its previous name and `!businessNamesClash(new, rewritten)` (red: same name redrawn). Kept-name clause: existing T1 snapshot-keep test + new mismatch compare (D5).
5. **Drawn names never take an override's name; clashing overrides halt naming both sites.** New `network-plan.test.ts`: (a) 2-site config, site-1 `local_qa`, site-2 `partner_business` with `business_name_override: 'Austin Illinois Lip Enhancement Answers'` — sim-verified site-1's base candidate-0 **is** that literal name (exact-equal clash, the strongest red); assert written site-1 name clears the override (red on base confirmed: writes the override's name verbatim). (b) same shape with both overrides `'Metric Anchor Journal'` / `'Metric Anchor Notes'` (share `metric anchor`, remainders 1 word → clash) → `planError` names both site ids (red: plans clean — overrides only collide inside one persona).
6. **Too-small pool reports site+need/have; real pools allocate 20 sites.** `business-name.test.ts`: (a) refusal — `businessNameCandidates` with a `patient_teacher` `local_qa` input returns the finite list (157 under one topic), and greedy-clearing against a reserved set holding all of them finds none (need/have is asserted at real entries by criterion 7's `BUSINESS_NAME_CLASH` — same failure shape). (b) 20-site — `assignPersonaCell` + `businessNameCandidates` for 20 sites (`16 pb + 2 review + 1 blog + 1 qa`, seeds `seed-site-N`, geo `Austin, Illinois`, topics `['Lip Enhancement']`): all 20 allocate, pairwise-clear, no duplicates (sim-verified). `timeout: 180000`.
7. **Name failure halts network-plan before artifacts, keeps failed phase-log, `build-pools --check` refuses.** New `pool-parity.test.ts` case: fixture config patched with the two clashing overrides on real sites; `runInit` + `writeAllEligible`; assert `planError` names `BUSINESS_NAME_CLASH` + both site ids, `lastPlanEntry` failed, no `01-persona`/`03-ia` under site roots, `checkPools()` exit 1 with `BUSINESS_NAME_CLASH`, both site ids, `need 1`/`have 0` in stderr (red: `planError` returns 'plan completed', `checkPools` exits 0).

All commands run via `akrogon run-check` → `bun test` on the listed files; no new proof machinery.

## Committed-test order

Tests landed before product code on the leaf branch, each red-recorded:

- `name-rule`: `bun test ./.claude/skills/arch-define-entity/test/business-name.test.ts` — red: missing exports (`businessNamesClash`, `businessNameCandidates`). `check name-rule: 1 implementation/check-name-rule-1792588614032-2172988.log` (16339dc10)
- `name-10site`: `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'criterion 1'` — red: writes `'Direct Lip Enhancement Desk'` twice, `no business_name may repeat` 9/10. `check name-10site: 1 implementation/check-name-10site-1792588619832-2173965.log` (81b5392bd)
- `name-update-peer`: same file `-t 'criterion 4'` — red: `businessNamesClash is not a function`. `check name-update-peer: 1 implementation/check-name-update-peer-1792588622131-2174562.log` (81b5392bd)
- `name-override`: same file `-t 'criterion 5'` — red (2 fails): site-1 written name IS the literal override `'Austin Illinois Lip Enhancement Answers'`; clashing-override plan `plan completed`. `check name-override: 1 implementation/check-name-override-1792588622679-2174847.log` (81b5392bd)
- `name-preview-parity`: `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts -t 'criterion 2'` — red: `entry.business_name` undefined vs `'Secure Standard Metric Anchor Hub'`. `check name-preview-parity: 1 implementation/check-name-preview-parity-1792588629193-2176872.log` (b842b3130)
- `name-parity-check`: `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'criterion 7'` — red: `planError` returns null (plan completed). `check name-parity-check: 1 implementation/check-name-parity-check-1792588632199-2177443.log` (ab4ea0272)

Base-state verification: every pre-existing test in the three touched files still passes on base (`site-draws-preview` 5/6 — only the new assertion fails; `pool-parity` 6/7 same); the criterion-1 run itself observed sites 2/4/6 as `patient_teacher` under the real harness.

## Open limitation

20-site one-topic allocation holds only for some seed/type mixes (verified mix in criterion 6; a denser same-archetype draw can exhaust the 121-157-name space). The traversal reports a named refusal instead of colliding — the failure mode the design wants.

## Implementation notes

2026-10-21 check.repair B: F1 moves pool loading to callers and passes parsed pool/topics into the pure name functions, as required by design Name allocation correction 3 and Leaf architecture; this supplies the step missing from D2 without changing the locked design.

2026-10-21 check.fix A (F2): criterion 6's cases move to the production allocator. The preview's per-site name step is extracted as `allocateBusinessName` (parsed `NamePoolData` + reserved list in, allocated name or `BUSINESS_NAME_EXHAUSTED` report out) per review-B F2; the 20-site one-topic case drives it with `assignPersonaCell`/`personaDrawSeed`/`loadNamePoolData` on the real pools, and the too-small case feeds a parsed pool. The 20-site case cannot run through `previewSiteDraws`: the real contact-pair pool holds 16 pairs, so the preview can never certify a 20-site network (`CONTACT_PAIRS_EXHAUSTED`). Required by brief criterion 6 and design Name allocation correction 3.

2026-10-21 check.fix A (merge verification F3/F4/F5 on rebased head da9a8ae88): F4 — `loadNamePoolData` checks the pool and topics paths before reading and raises `POOL_PATH_MISSING` with the path, because `previewSiteDraws` (via `execDilutorFit`) reads name data before `planSites`' `assertPoolPathsExist`; restores the named pool-path failure at the first read. F3 — site-4 persona baseline hash re-recorded as the verified combined output (main's `ed-06` identity + leaf's `Methodical Sewer Desk`, hash `b047da77`, matching B's observed value). F5 — `remote-image` re-run green standalone; recorded as transient external-connectivity flake, no leaf cause.
