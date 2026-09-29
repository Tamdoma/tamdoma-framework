# Review A: blueprint-route

Base: `4755f583eae9b5b2b8d74a17a23faad9a16b79ab`
Reviewed head: `056970acdd6886da2246c7b8431b938ffa9c5f13`
Slot: A, phase check.review (initial review; `debate: "no"`, no positions/rebuttal artifacts expected or present)

## Verification evidence (rerun this session)

- `bun run test:satellite-network-blueprint` (AKROGON_BASE=4755f583): all PASS incl. `blueprint-v2-frontmatter` (14 phases, absent-token list empty, Workflow chain matches, post-gate = gate/purchase/deploy), `legacy-manifest-unchanged` diff-bytes=0, `v2-skill-pins` drifted=.
- `bun run contracts:verify` -> `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run hooks:typecheck` -> clean. `bun run hooks:parity` -> 17/17. `bun run hooks:verify` -> exit 0.
- `bun test` on every leaf-owned test file: v2-resume 3, v2-close-order 2, v2-parallel 2, v2-bindings 3, purchase-approval 14, network-deploy+redeploy-reconcile+offline self-test 26, ledger-schema+resolve-gate 21. All pass.
- `framework:verify:core` -> exit 2 at `skills:typecheck`: 22 errors in `.claude/skills/dev-render-satellite/scripts/render-page.ts`, all `markdown-it`-related. `markdown-it` is declared in package.json at base but absent from `node_modules`; the file is untouched by this diff and belongs to unmerged sibling leaf satellite-build. Base verification in a detached worktree was inconclusive (no runnable toolchain without installed deps), but the failure is an install/environment condition that cannot originate from this diff, which modifies no satellite-build file and no dependency manifest.

## Findings

### F1 (Fix) — all-existing-mode networks deadlock: gate never writes `purchase_approval`, purchase always requires it

`resolve-gate.ts` writes the approval only when `pendingNewSites.length > 0` — affected `new`-mode sites lacking a ready domain. `runRendererPurchase` (`purchase-approval.ts`) instead calls `checkPurchaseApproval` whenever the purchase surface is non-empty, including surfaces of `existing`-mode sites only.

Concrete scenario: a 0.4.0 network whose affected sites are all `domain.mode: 'existing'` (adoption surface, documented in the per-network renderer branch). At the gate, `pendingNewSites` is empty, so `purchase_approval` is never written, with or without caps. `per-site-domain-purchase` then halts `PURCHASE_APPROVAL_MISSING` before `adoptExistingZone` can run; the sites never reach `domain_ready`; the phase can never complete. Same deadlock for a mixed network whose only pending sites at gate time are existing-mode.

The surrounding evidence says the intent was approval bound to any pending planned domain, caps only for `new` sites: `PurchaseApprovalSite.mode` enumerates `'existing'`, `purchaseApprovalFor`/`checkPurchaseApproval` record and validate existing sites, and design's G7 frees the no-POST run from reading the record. The defect is the gate write being keyed on `pendingNewSites` rather than on pending planned-domain sites. Violates plan D4/C9 ("an existing site adopts only its planned name" — adoption is unreachable on this surface).

### F2 (Fix) — runbook claims the pre-gate STATUS shows spend caps; nothing computes caps before the gate

`runbook.md` new section: "the pre-gate STATUS ... shows each site's planned domain name, its assigned account, and the spend caps the purchase will run under." Caps exist only as operator arguments to `resolve-gate.ts` at approval time (SKILL.md: caps flags passed with `/satellite-approve`); no config field supplies them and `runPerNetwork` emits nothing about caps. Wrong claim in a doc this leaf authored.

## Nits

### N1 — renderer registrar POST skips the documented idempotency key

`registerDomainRequest` POSTs `/registrar/registrations` directly; `subroutines/connectors/cf-registrar-register.md` requires a persisted idempotency key written before the POST (`persistIdempotencyKey` exists in domain-purchase-core). `registrationRequestWithLookupRetry` covers only the network-error-in-flight window; a process crash after POST dispatch but before response can double-charge on rerun. Tests stub the registrar so this is untested either way.

## Checks against acceptance criteria

- C1-C8, C10-C18: verified green via the reruns above plus diff inspection (manifest frontmatter/table, ledger schema gating `purchase_approval` to 0.4.0, `live -> deploying` edge, pending record + reconcile branches, offline seam, bindings/resume/close-order tests run the real validators/CLIs, not mocks of the unit under test).
- C9: broken in the all-existing surface (F1); rest of the branch (planned-name-only candidates, pre-POST recheck, stale/missing approval halts, 0.3.0 matrix preserved) implemented and tested.
- C13: runbook section exists but carries the false caps claim (F2).
- No AREA.md files in the diff; no `.env` surface touched. Docs-affected list in plan.md matches the edited files.

## Verdict: fix

---

## check.fix r1 re-check (slot A)

Reviewed head: `d72d70c2f` (repair diff `056970acd..d72d70c2f` only).

### Earlier findings

- F1 (existing-only deadlock): fixed. `resolve-gate` now writes `purchase_approval` whenever `sitesNeedingPurchase` has a pending site (new or existing); caps are required and validated only when a pending site is `new`-mode; the schema makes both caps optional-with-`exclusiveMinimum: 0`, and purchase halts `PURCHASE_CAPS_MISSING` if a `new`-mode site meets a caps-free record. New resolve-gate tests cover existing-only, mixed-with-ready, caps-free, malformed caps (NaN/negative/zero/partial/lone flags).
- F2 (runbook caps claim): fixed. The sentence now attributes caps to the approval flags, not the pre-gate STATUS.
- N1 (idempotency key): addressed by code comment in `registerDomainRequest` documenting that the v4 endpoint takes no idempotency key and `registrationRequestWithLookupRetry` is the replay guard. Accepted as reasoned.

### Repair-diff inspection

- Reconcile halts are now captured per-site (run continues, `NETWORK_INCOMPLETE` names each) instead of propagating and killing the run. Captured sites are excluded from the deploy loop via `failedIds`. Consistent with the terminal rule and now covered by two new tests (in-affected and outside-affected holders).
- `dry_run` now skips the reconcile loop and the republish path, mutating nothing; covered by a dedicated test asserting ledger/pending/worker state and zero offline calls.
- `captureSiteHalt` records `failureReason` = message + JSON context so `DEPLOY_RECONCILE_*` outcomes still name their ids.
- STATUS render failure now writes `STATUS_RENDER_FAILED: <message>` to the run log instead of silently swallowing; covered by test.

### Verification this pass

- `bun run hooks:typecheck` clean.
- `bun test`: resolve-gate + purchase-approval + ledger-schema 47 pass; network-deploy + redeploy-reconcile 25 pass.

### New defects introduced by the repair

None found.

### Verdict: ready

---

## merge pass (slot A)

- Rebase: no-op; reviewed head `d72d70c2f` already on top of `origin/main` (`4755f583e`). `AKROGON_BASE` unchanged.
- Checks (post-rebase, worktree): `bun run hooks:parity` 17/17; `bun run contracts:verify` ok (pre-existing backlink-portfolio warnings only); `test`/`test_changed` chains green; `bun run hooks:selftest` 1895 pass / 0 fail.
- Push: `4755f583e..d72d70c2f HEAD -> main` fast-forward; `git merge-base --is-ancestor HEAD origin/main` confirmed.
