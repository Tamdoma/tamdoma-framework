# Implementation report — sibling-name-distinct

## What landed

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts`
  - `HandoffInputs.business_name`: the written-name input. Validated like
    `business_name_override`; both present and differing halts
    `invalid_business_name` naming both values. Render precedence:
    `business_name ?? business_name_override ?? drawn`.
  - `businessNamesClash(left, right)`: the verbatim name-rule.md rule.
  - `businessNameDrawn`: candidate 0 without enumeration.
  - `businessNameCandidates`: drawn name first, then every renderable name in
    pick-order (`name-candidates|n`, swap-remove).
  - `personaDrawSeed`, `NAME_TEMPLATES` extracted so preview and generator can
    never drift.
- `.claude/skills/_shared/scripts/site-draws.ts`
  - `EffectiveSite.business_name_override`, `PeerDrawState.businessName`,
    `SiteDrawResult.business_name`.
  - Update mode scans kept personas (snapshot-cached or recorded) before any
    draw; `PLAN_KEPT_OVERRIDE_MISMATCH` mirrors network-plan parity and is a
    `run_failure` on the affected site.
  - Reserved list: unaffected peers' recorded names → snapshot-covered kept
    names → every configured override.
  - Allocation per drawn site: drawn name wins if clear (enumeration lazy,
    `businessNameDrawn`), else the first clearing candidate, which is pushed
    to `reservedNames` so later candidates see it. Clashing override yields
    `BUSINESS_NAME_CLASH` (need 1, have 0, names site ids); exhaustion yields
    `BUSINESS_NAME_EXHAUSTED` (0 of N + ≤10 sorted blockers with owners).
    Both are dependent failures riding drawReport → failedDraw →
    POOL_DRAWS_FAILED.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
  - `drawPersona` hands `draw.business_name` to the generator; mismatch
    `PLAN_DRAW_MISMATCH` extended to `business_name`.
- `.claude/skills/arch-define-entity/SKILL.md` documents the input.

## Red → green

Every committed test was red at its commit and is green at head 867c5b0f1.
Proof logs under `implementation/`: name-rule (12), name-10site, name-update-peer,
name-override (2), name-preview-parity, name-parity-check — all exit 0.
`verify cheap` log `check-cheap-…log`: 0.

## Test corrections made during implementation

- `business-name.test.ts`: the clash case table invented five non-binding
  examples; replaced with the eight verbatim binding examples from
  `name-rule.md` (`Test-Change:` trailer). Call sites now pass `pool_paths`.
- `plumbing-plan-baseline.json`: site-4 persona + schema hashes re-recorded —
  the baseline froze a clashing name (`Albuquerque Nm Drip Answers` vs site-3's
  `Albuquerque Nm Flush Journal`); the fix reallocates `Methodical Sewer Desk`.
- `site-draws.ts` failure messages now embed the site-id detail so the halt
  text itself names the sites (criterion 5b).

## Deviations

- Full enumeration is lazy: `businessNameDrawn` covers the drawn name;
  `businessNameCandidates` runs only when it clashes (perf fix, commits
  5a0039ead + 867c5b0f1 — a 30-site regression matrix timed out otherwise).
- `peerDrawState` keeps `businessName` as a distinct field (typed extension
  noted in the plan, D6-2).

## Remaining risk

- The 20-site one-topic allocation is proven for one type mix
  (16 partner_business, 2 review_or_comparison, 1 info_or_blog, 1 local_qa);
  other mixes are covered by the named-refusal exhaustion path, not silent
  collision.

## check.fix A — review-B F2 (head 771e4edf7)

Input: B's `Handed to A` — criterion 6 was proved by a test-owned allocation
loop; the cases needed the production allocator.

- `e57d59569` product: the preview's per-site name step extracted to exported
  `allocateBusinessName(siteId, inputs, NamePoolData, seed, reserved)` —
  drawn-name check, lazy enumeration, first clearing candidate or the
  `BUSINESS_NAME_EXHAUSTED` report. `site-draws.ts` delegates to it.
- `771e4edf7` proof: `business-name.test.ts` criterion 6 rewritten — 20-site
  one-topic allocation through `allocateBusinessName` driven by
  `assignPersonaCell`/`personaDrawSeed`/`loadNamePoolData` on the real pools;
  too-small parsed pool (3 renderable names, all reserved) asserts
  `BUSINESS_NAME_EXHAUSTED`, need 1/have 0, failing site, `0 clearing of 3`;
  skip case reserves the drawn name itself. All three shown red under a
  deliberate break (`return drawn` unchecked), reverted, then green.
- Deviation recorded in `plan.md` Implementation notes: the 20-site case
  cannot run through `previewSiteDraws` — the real contact-pair pool holds
  16 pairs (`CONTACT_PAIRS_EXHAUSTED`), so the production allocator is the
  smallest real boundary that can exercise it.

Green at head: `check name-rule: 0`, `name-10site: 0`, `name-update-peer: 0`,
`name-override: 0`, `name-preview-parity: 0`, `name-parity-check: 0` (logs
under `implementation/`, run 179259066*), `verify cheap: 0`
`check-cheap-1792590707916-242450.log` — `verify leaf 771e4edf7: green`.

## check.fix A — merge verification F3/F4/F5 (head 13a485b0e)

Input: B's merge verification red on rebased head `da9a8ae88`.

- **F4** (`c58081304` product): `previewSiteDraws` runs inside `execDilutorFit`
  before `planSites`' `assertPoolPathsExist`, so a missing name pool escaped
  as raw `ENOENT` and regressed `nonexistent-pool-path-in-handoff`.
  `loadNamePoolData` now checks the pool and topics paths and raises
  `POOL_PATH_MISSING` with the path — same typed failure, earlier boundary.
  Negative suite all-PASS after the fix.
- **F3** (`13a485b0e` fixture): site-4's `persona.json` is the verified
  combination of main's rewritten editorial identity (`ed-06`) and the leaf's
  allocated `Methodical Sewer Desk`; re-recorded hash `b047da77...`, matching
  B's observed value exactly. Only that one file hash changed.
- **F5** (triage): `bun run test:remote-image` passes standalone; the merge
  run's `CONNECT cdn.shopify.com:443` was a transient external-connectivity
  flake, no leaf cause.

Green at head: six criterion proofs (logs 179259289*), `verify cheap: 0`
`check-cheap-1792592928228-2089146.log` — `verify leaf 13a485b0e: green`.
`test:satellite-network-plan` 188 pass, `test:satellite-fixture-network` all
phases pass, `test:remote-image` pass.

## Refresh 2026-10-21 — rebase onto origin/main

- Prior base `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864`, prior head
  `13a485b0edcff240573e36d2ced2d2f530cd70d9` (the rejected rebased head
  `da9a8ae88ce1a67faed71d59977aff9d938d43d0` plus the F3/F4 repair commits).
- Fetched `origin/main` = `c8b5a3808e50c7ee6ab3723c83e1e035a4fcae19`, rebased
  all 15 commits cleanly; no file overlap between the 6 new main commits
  (hooks/blueprint docs) and the leaf diff. New head
  `08238ae6bec96c11c87e55fce3409938e1e9203a`, `AKROGON_BASE` = `c8b5a3808`.
- Prior reviewed base `70541b90a287e78ab4197943eab49f2ab910e5d6`, prior
  reviewed head `771e4edf738518be455143ca18f9f3295e5bcd26`; handed-off base
  `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864`, handed-off head `da9a8ae88`.

## check.fix A — F6: kept reproducing-command results (head 08238ae6b)

Input: B's `Handed to A` F6 — the rejected-merge repair lacked kept runs of
the rejected units.

Rejected run (re-used as red evidence): attempt
`15575ad0-79c6-4933-bfac-0f618461082f`, run `ed8a37a6`, base
`4c9edc7a62ebd45b2b392cd6e04cee5fd659d864`, head `da9a8ae88`. Command
`akrogon run-check --name 'verify' -- sh -c '… bun run framework:verify'` →
`verify verify: 1
implementation/check-verify-1792592425470-1571794.log`. Failing output:
`test:satellite-network-plan` criterion-1 expected hash `84abe540…`, received
`b047da77…`; `test:satellite-fixture-network` `PHASE_FAIL
nonexistent-pool-path-in-handoff` raw `ENOENT` on `name-topics.json`;
`test:remote-image` `[FAIL] no network attempts during build: CONNECT
cdn.shopify.com:443`. The log covers each same package-script invocation, so
it supplies the F3/F4 product repairs' red evidence on the rejected head.

Kept green reruns on head `08238ae6b`, base `c8b5a3808` (setup
`bun install --frozen-lockfile --backend=copyfile` under the install lock
first):

- `bun run test:satellite-network-plan` — 188 pass / 0 fail; F3's failing
  criterion-1 baseline case passes, wall ~27s.
  `check merge-repair-network-plan: 0
  implementation/check-merge-repair-network-plan-1792593278876-2269892.log`
- `bun run test:satellite-fixture-network` — all phases PASS, including
  F4's `nonexistent-pool-path-in-handoff=network-plan`, wall ~8s.
  `check merge-repair-fixture-network: 0
  implementation/check-merge-repair-fixture-network-1792593286829-2283787.log`
- `bun run test:remote-image` — exit 0, wall ~3s. The nested
  `proxy-control.js` run records the deliberate rejection `remote-image
  proxy control: attempted fetch rejected`; the real run shows
  `[PASS] no network attempts during build` and `remote-image: all
  assertions passed`. The merge run's `CONNECT cdn.shopify.com:443` was a
  transient external-connectivity flake, confirmed by this rerun.
  `check merge-repair-remote-image: 0
  implementation/check-merge-repair-remote-image-1792593291184-2285641.log`

Criterion proofs rerun on `08238ae6b` — `check name-rule: 0`
`check-name-rule-1792593351437-2290965.log`, `name-10site: 0`
`check-name-10site-1792593352686-2291028.log`, `name-update-peer: 0`
`check-name-update-peer-1792593353119-2291116.log`, `name-override: 0`
`check-name-override-1792593353589-2291319.log`, `name-preview-parity: 0`
`check-name-preview-parity-1792593359232-2291680.log`, `name-parity-check: 0`
`check-name-parity-check-1792593359556-2291762.log`.
`verify cheap: 0` `check-cheap-1792593391363-2292417.log` — `verify leaf
08238ae6b: green`.

## check.fix A — F7: combined sourced-title/name baseline (head b799a0289)

Input: B's second merge rejection — `criterion 1: plumbing fixture outputs
stay byte-identical to the recorded baseline`, `site-4/02-schema/schema.json`
expected `70ce5651…`, received `78d9f255…`.

Rejected run: attempt `821eff2d-473f-4840-8867-2e93e1d1d213`, run
`77a06ccc`, base `563cd2f5205fc7b4403d7abf740089e85ed4ff0b`, head
`25f7aa94b4d95b819d2ff4354c8fd57cb3d61fca`. Command
`akrogon run-check --name 'verify' -- sh -c '… bun run framework:verify'` →
`verify verify: 1
implementation/check-verify-1792593798975-2306464.log`. The log records the
same package invocation's red case, supplying the F7 product repair's red
evidence on the rejected head.

Reproduction on `25f7aa94b` (`bun run test:satellite-network-plan`, ~20s):
191 pass / 1 fail at `site-draws-preview.test.ts:120`, same expected/
received pair.
`check merge-repair-network-plan: 1
implementation/check-merge-repair-network-plan-1792593892743-2477378.log`

Repair `b799a0289` (fixture only): after re-recording the schema hash the
same test failed on the next sorted key, `site-4/03-ia/sitemap.json`
(`eea7d688…` → `d087c36b…`). Dumped the generated artifacts: the schema
carries `Methodical Sewer Desk` as publisher across site-4 pages under
main's sourced-title shape; the sitemap's home `display_title` is
`Methodical Sewer Desk` (the leaf's allocated name becomes the fresh home
title). Both combined outputs validated; normalized hashes equal the
rejected run's exactly. Sites 1–3 hashes unchanged — their recorded names
are clear under the rule.

Rerun on `b799a0289`, base `563cd2f52` — `bun run
test:satellite-network-plan`: 192 pass / 0 fail, wall ~20s.
`check merge-repair-network-plan: 0
implementation/check-merge-repair-network-plan-1792594029860-2486031.log`

Criterion proofs rerun on `b799a0289` — `check name-rule: 0`
`check-name-rule-1792594039508-2489094.log`, `name-10site: 0`
`check-name-10site-1792594040853-2489158.log`, `name-update-peer: 0`
`check-name-update-peer-1792594041225-2489288.log`, `name-override: 0`
`check-name-override-1792594041725-2489368.log`, `name-preview-parity: 0`
`check-name-preview-parity-1792594045018-2489471.log`, `name-parity-check: 0`
`check-name-parity-check-1792594045379-2489549.log`.
`verify cheap: 0` `check-cheap-1792594076871-2489648.log` — `verify leaf
b799a0289: green`.

Refresh record: B's second solo rebase left prior head `08238ae6b` resolved
as `25f7aa94b` onto base `563cd2f52` (two baseline conflicts resolved by B);
this pass added `b799a0289` on top. Fetched `origin/main` after the repair —
unchanged `563cd2f52`, so the branch is already on the current tip. Prior
reviewed base/head: `c8b5a3808`/`08238ae6b`; handed-off base/head:
`563cd2f52`/`b799a0289`.
