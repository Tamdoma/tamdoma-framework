# Map B: client-review-integrations

## 1. Seed verification

### Report 1 — lens-closure-verification (substance check)

| Claim | Live tree | Verdict |
|---|---|---|
| Resolve authorizes on manifest self-report alone; no source check | Stale. `closure-proof.ts` `authorizeClosure` requires `edit_evidence` and runs `verifyEditEvidence` against observed deliverable bytes before authorizing (`closure-proof.ts:341-398`); `resolve.ts:56-66` loads observed content and calls it before the PATCH. | Fixed |
| Integrity field never recomputed or compared | Stale. `resolve.ts:82-90` recomputes `annotationFingerprint(snapshotAnnotation)` and refuses on mismatch (`LENS_CLOSURE_PROOF_MISMATCH`). | Fixed |
| Audit only checks a matching applied entry exists | Stale. `verify-closures.ts` partitions resolved annotations into substantiated / unsubstantiated / unverifiable / without-proof (`:50-80`), re-running `verifyEditEvidence` per entry. | Fixed |
| Served-surface check is coarse, root-page-only | Partially stale. `served-surface.ts` `reportServedSurface` checks the entry's own `present`/`absent` literals against the fetched served body per annotation (`resolve.ts:92-93`, `verify-closures.ts:36-47`) — report-only, never moves a partition. | Fixed as designed (report-only by contract) |
| Producer subroutines don't emit evidence | Stale. `apply-site-annotations.md:55-75` mandates `edit_evidence` per applied entry; `LENS_CLOSURE_EVIDENCE_MISSING` names the producing subroutines in its refusal. | Fixed |

Merged as `lens-closure-verification` (merge 4b8724dbd, folder removed deebd604d, gate holes closed 5d099d593). Every acceptance criterion in the seed is met by live code. **Nothing survives.**

### Report 2 — portal-app-integration (new `integrations/portal/`)

| Claim | Live tree | Verdict |
|---|---|---|
| No integration reaches the portal | Confirmed. `integrations/` holds `lens`, `seo-spider`, `hyperframes`, `_internal`, `_runner.ts`, `verify.ts`, `tests/`; no `portal/` and no `portal` reference anywhere in integrations or skills. | Real — greenfield |
| Contract pair exists for the framework side to fulfill | Confirmed. `app-api-contract.md` assigns mapping to `integrations/<slug>/`; `integration-contract.md` defines profiles/auth/commands/settings blocks; `add-integration.md` is a one-folder checklist; `verify.ts` enforces declared commands → `commands/<name>.ts`, env-name shape, README, import boundary. | Real |
| Lens is the reference shape | Confirmed. `lens/config.yaml` = profiles + auth (`base_path: /v1`, `exchange_path: /auth/token`, `token_field: token` — the documented divergence) + commands + settings; `doctor.ts` is the credential-tolerant config→env→schema→session pattern. | Real |
| Write-guard flag | Seed says `--confirmed-by-user true`; the runner enforces `--agent-acknowledged-write true` (`_runner.ts:54-59`) against module `writeCommands`. Seed flag name is wrong; contract name wins. | Correction needed |
| `base_urls` placement | Contract puts per-profile base URLs in `auth.base_urls` with bidirectional profile cross-check (`integration-contract.md` auth block); lens follows it. Seed already resolves this correctly. | Confirmed |

## 2. Material forks

- **F1 — Lens report: drop.** The substance gate, fingerprint recomputation, audit partitions, and producer-side evidence contract all shipped; remaining residue is zero.
- **F2 — Portal scope: build exactly the seeded command set, no more.** `doctor`, `push-report`, `push-update`, `push-resource`, `create-info-request`, `pull-request-responses`, `pull-client-credentials`, `list-modules`. Reason: the contract makes adding commands cheap later; speculative extra commands (delete, update, bulk) violate one-item write safety and YAGNI.
- **F3 — `status: planned` vs `active` at land.** Recommend `planned` until a live portal round-trips doctor. Reason: `active` integrations feed the secret-env index and signal readiness; flipping without a live endpoint asserts a round-trip nobody ran.
- **F4 — Write-guard flag name: `--agent-acknowledged-write true`.** Reason: `_runner.ts:57-59` reads that exact flag; the seed's `--confirmed-by-user` would leave writes unguarded.
- **F5 — app-api-contract `/agent` example vs live `/v1`:** leave the doc alone. Reason: the contract explicitly treats base path as app-chosen and `auth.base_path` absorbs it; editing the doc is scope creep, though a one-line note is defensible if the leaf touches it anyway — it doesn't.
- **F6 — Per-client key model: one profile per client key, `api_key_env` per profile.** Reason: the contract's profile mechanism already models exactly this; commands never take a client-id flag because profile selection (`--profile`/`TAMDOMA_PROFILE`/sole-profile) routes the key.
- **F7 — One issue or two: one issue.** Reason: the portal report is a single new-folder feature with one acceptance surface (`integrations:verify` + doctor round-trip); the lens report drops, so there is nothing to group it against.

## 3. Practitioner questions and pitfalls

- **Q1** Is a live portal `/v1` endpoint reachable for the doctor round-trip, or does this land `planned` with fixtures only? Determines whether `status: active` is claimable.
- **Q2** Does the portal honor the generic exchange defaults (`/session/exchange`, `agentToken`) or diverge like Lens (`/auth/token`, `token`)? `config.yaml` absorbs either — but the leaf needs the real answer, not a guess.
- **Q3** Which scopes does `required_scopes` declare? The seed implies reports.write, updates.write, resources.write, requests.write, responses.read, credentials.read, catalog.read — the portal's actual scope names must be confirmed.
- **P1** Pitfall: hardcoding product names. Framework rename to `kadmeon-factory` is pending and the portal must stay framework-unaware; slug stays `portal`, no `tamdoma`/`kadmeon` strings in payloads or docs.
- **P2** Pitfall: forgetting `buildExchangePayload` in `index.ts` — required exactly when `auth` is declared, and the registry enforces module shape at load.
- **P3** Pitfall: `credentialTolerantCommands` over-admission — only `doctor` (and any key-bootstrap command, which portal doesn't need since keys are per-client and pre-issued) qualifies.
- **P4** Pitfall: `list-modules` hard-failing on unmatched `external_ref` — seed requires WARN-only findings with successful exit.
- **P5** Pitfall: secrets in config — env names only; the secret-env index row goes in root `.env.example` via `validators:verify-secret-env-index`.
- **P6** Pitfall: tests live in `integrations/tests/` (`bun test ./integrations/tests/`), not hook tests — hook-test-consolidation doesn't own them; add `portal.test.ts` fixtures there.

## 4. Proposed destination and split

- **Lens report: drop, no issue.** Record in CHART.md Out of Scope so provenance dedupe blocks re-import.
- **Portal report: one issue, `portal-integration-bridge`.** Two leaves:
  - **L1 — integration skeleton:** `integrations/portal/config.yaml` (profiles + auth + commands + settings), `README.md`, `index.ts` (module contract, `writeCommands`, `buildExchangePayload`), `commands/doctor.ts`, `.env.example` row, `integrations:verify` green. `status: planned`.
  - **L2 — command set:** the six remaining commands plus `integrations/tests/portal.test.ts` fixtures (exchange payload, write-guard refusal, error-envelope surfacing, list-modules WARN-not-fail). Depends on L1 for config/module shape.
- **Prerequisite:** Q2/Q3 need portal-side answers before L1 lands; if the portal isn't live yet, L1 still lands `planned` and L2 lands against fixtures, with `status: active` deferred to a later flip.
