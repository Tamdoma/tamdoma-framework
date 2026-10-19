# Review A: frozen-assignment

Base: `99543924c`. Reviewed head: `1482b08fc`. Debate was off (`debate: "no"`); no positions/rebuttals exist, which is expected.

## Scope reviewed

`git diff 99543924c..1482b08fc` — `init.ts` (freeze + diagnostic), `init.test.ts` (planned T1-T7), `network-plan.test.ts` and `one-client-link-e2e-runner.ts` (probe re-seeding), `satellite-network-config.example.json` (pool 2→6) and `page-records/control/satellite-network-config.json` (pool added), `SKILL.md`, `runbook.md`.

## Verification

Evidence reused from implement (no code changed since; no rerun needed): `check init.test.ts: 0 .../check-init.test.ts-1792285081122-3848222.log` (24 pass), `check satellite-plan-suite: 0 .../check-satellite-plan-suite-1792285237491-3898649.log` (151 pass), `check test:cf-pages-deploy: 0 .../check-test%3Acf-pages-deploy-1792285257762-3907393.log` (108 pass), `check test:cf-domain-purchase: 0 .../check-test%3Acf-domain-purchase-1792285259241-3912460.log`, `akrogon verify` green on `1482b08fc`.

Criterion mapping: C1/C2 → T1-T3; C3 → T4-T6 (byte-identical + no-ledger assertions present); C4 → T7 plus `pick-hosting-account.test.ts` ten-site test in the deploy suite; C5 → the three suite runs; C6 → planned reds recorded in plan.md.

## Behavior checks against plan/design

- Resolution order (D2): explicit labels resolved and reserved first over `config.sites` only; unlabeled sites take first pool entry with unreserved `account_id` in pool order; label merges into the existing override object preserving sibling fields; overrides for undeclared `site_id`s are ignored — verified in code.
- Halts (D4): all three throw before `writeJsonAtomic`, so no write path is reached; `INIT_HOSTING_POOL_EXHAUSTED` covers both the under-sized pool and the left-unlabeled site; collision names sites, labels and the shared account.
- Hash (D5): `configHash` is `let`, reassigned to `sha256(stableJsonForHash(labeledConfig))` after publish; `input_hash`, `config_hash`, `seed` all consume the labeled hash; the existing-ledger branch still hashes the parsed input bytes.
- Diagnostic (D6): after the hash check, before `NO_UPDATE_TARGET`, so it prints on both the no-op return and the terminal halt; label→pool resolution with `cf_account_id` fallback, singletons and unresolvable sites skipped; stderr only.
- Docs: `SKILL.md:68` and `runbook.md:13` describe the landed behavior accurately, including the halt names and the minimum-pool requirement. No AREA.md in the diff. No documented behavior left stale.

## Test quality

Planned tests run at the real boundary (`runInit` + file bytes, plus one CLI spawn for stdout/stderr separation); T3 exercises the real `pickHostingAccount` and `assignedHostingAccounts` against the emitted pair — no mocks of the unit under test. Existing assertions updated only where the brief's new hash boundary requires (config now contains labels before hashing). The fixture repairs hash the post-init bytes rather than weakening any expectation.

## Nits

- N1: `PLANNED_DOMAIN_UNBUILDABLE` fires after the atomic config publish, so a deferred-domain run leaves the labels frozen in the config file (no ledger/seeds; rerun idempotent). Realistic source: operator runs init on a config with a deferred site. Consequence today: a halting run mutates the input file, but with exactly the labels the next successful run would write. Deferred because the design's sequence (validate → publish → hash → site building) requires this ordering and plan.md records it under Implementation notes. Promotion evidence: an operator report of confusion or a consumer that treats a halt-touched config as corrupt.
- N2: `writeJsonAtomic` publishes the config in `stableJsonForHash` byte form; a hand-formatted config gets normalized on first init. Consequence: one-time diff noise in the consumer repo, with the labels it was going to gain anyway. Nit for the same spec-ordering reason.
- N3: the `network-init` phase_log `deliverables` does not name the rewritten config path (it predates this leaf; seeds + ledger listed). Informational only.

## Verdict

`nits` — no Fix-level defect: every done-criterion has green proof, the halts write nothing, the consumers resolve the frozen accounts through the existing override precedence, and no documented behavior changed without a matching doc line.
