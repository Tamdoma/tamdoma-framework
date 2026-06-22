# Position

The three facets (self-sufficient gate, occupied-zone preflight, atomic cutover) are one contract on one surface and should be implemented as ordered workstreams in a single issue, not parallel leaves — the operator's grill confirmed this and the code agrees: the gate and the cutover both live in `runGoLive`/`assertConfigSyncSmokeSettled` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`), so a series would collide on one file.

The dominant design principle for this issue is **reshape the existing go-live path, do not bolt a parallel one beside it**. Every facet has an existing primitive to extend:

- The gate already exists and only *reads* evidence (`assertConfigSyncSmokeSettled`, `deploy-core.ts` L210-228). The fix is a *producer*, not a new gate.
- The cutover already *reads* zone DNS (`dnsPreview` in `runGoLive`, `deploy-core.ts` L460-466) but only rejects unexpected record *types*. The preflight is a *reshape* of that read into classify → snapshot → plan → delete, not a second reader.
- Evidence artifacts already follow one convention (`workers-<phase>.json` via `writeJsonAtomic`, named in `scripts/libraries/paths.ts`). The snapshot is one more artifact in that registry, not a new storage mechanism.

On the one open fork (fork 5, `config_sync_smoke` producer), my independent position is **bring-up owns the producer**.

# Recommended Direction

**1. Gate producer → bring-up.** The gate is a precondition checked before any external mutation (`assertConfigSyncSmokeSettled(config, dryRun)` runs first in `runGoLive`, `deploy-core.ts` L455), so go-live cannot satisfy it from its own post-mutation liveness. Bring-up already performs genuine workers.dev liveness (`checkLiveness`, `deploy-core.ts` L241-278) and that observation yields exactly the `smoke_target` + `observed_at` facts the schema requires (`project-deploy.schema.json` L54-59, `config_sync_smoke` requires `durability_model`, `workers_dev_post_go_live`, `smoke_target`, `observed_at`). Have bring-up emit the `config_sync_smoke` block into the project deploy config (matching the project's settled `durability_model` and `worker.workers_dev_post_go_live`), so a later go-live reads it with no hand-authoring. This also fixes the setup↔deploy division of labor cleanly: setup keeps refusing `go_live` (`dev-cf-workers-setup/SKILL.md` L60, L81) and is never asked to produce go-live evidence.

**2. Preflight → reshape `dnsPreview` + `validation/dns-cutover-preview`.** Replace the type-only check with a zone classifier: greenfield (no conflicting apex web record) vs occupied. On occupied, write the snapshot first, compute the exact conflicting-apex-web set (apex `A`/`AAAA`/`CNAME` that resolve away from the worker target), and present the operator-confirmed plan that lists precisely what will be deleted and what is preserved (mail/verification/delegation/subdomain). Only on explicit confirmation does the framework delete those records via the CF REST client already constructed in `runGoLive` (`createCfRestClient`, `deploy-core.ts` L458).

**3. Snapshot → `workers-go-live-precutover-snapshot.json`.** Register the name in `scripts/libraries/paths.ts` (alongside `GO_LIVE_EVIDENCE_NAME` etc.), add a schema, and write it via the shared `writeJsonAtomic` into the deploy evidence dir (dirname of `handoff.outputs.log_path`, matching every other evidence write, `deploy-core.ts` L515-516) **before** any mutation. Capture full re-appliable record content (type, name, content, ttl, proxied) so rollback can restore. Retain durably as audit evidence per operator decision.

**4. Atomic cutover → clear-then-attach, rollback as safety net (both models).** For `config_declared`, the attach *is* the deploy (`wrangler deploy` after writing the go-live `wrangler.jsonc`, `deploy-core.ts` L477-485), so bindability cannot be cheaply probed in advance. The natural atomic shape is: preflight deletes the conflicting apex records (after confirm) → the existing config_declared deploy then attaches into a now-clean zone → on any `WRANGLER_DEPLOY_FAILED`, restore the preview hostname, redeploy the pre-cutover `wrangler.jsonc`, and surface the snapshot so the operator can restore the old records. For `api_preserved` (attaches via REST before config mutation, `deploy-core.ts` L473-476) add the same preflight + confirm + snapshot; its REST-first ordering already avoids stranding, so it inherits the safety net without behavior change.

# Risks

- **Misclassification deletes a needed record.** The single highest risk: the "conflicting apex web record" predicate must be exact. Mitigation: restrict deletion to apex `A`/`AAAA`/`CNAME` whose content is not the worker custom-domain target; never touch `MX`, `TXT`, `NS`, `SRV`, `CAA`, or any subdomain record; snapshot-first; explicit per-record confirmation in the plan.
- **Rollback incompleteness.** If the snapshot omits a field (ttl/proxied), restoration drifts from the original zone. Mitigation: snapshot the full record object and schema-validate it.
- **Propagation window after the swap.** Deleting old apex records then attaching introduces a resolver-convergence gap. Mitigation: reuse the existing readiness collector (`collectCustomDomainReadiness`, `deploy-core.ts` L488-494) which already handles DNS/resolver/TLS convergence; do not invent a parallel wait.
- **Secret hygiene of snapshot.** Zone records are public DNS data, but the snapshot writer must still route through the project's redaction/atomic path and never capture account ids or tokens, matching the seed's secret-free constraint.
- **Bring-up producing config the operator didn't expect.** Bring-up writing into the project deploy config expands bring-up's contract; document it in SKILL.md invariants so the write is a declared behavior, not a surprise.

# Simpler Alternative

A strictly smaller version (explicitly *not* chosen, recorded for the judge): keep the framework non-destructive — on an occupied zone, snapshot and then **halt** with a precise "remove these apex records, then re-run" message, leaving deletion to the operator. This avoids the new destructive CF-delete capability and its misclassification risk entirely. The operator's grill answer (framework deletes after confirm) overrides this, so it stands only as the fallback if the destructive path proves too risky to land safely.

# Checklist

- [ ] Bring-up emits a schema-valid `config_sync_smoke` block from `checkLiveness`; remove the human-authoring expectation; keep `assertConfigSyncSmokeSettled` as reader only.
- [ ] Greenfield go-live verified to complete with no hand-authored evidence.
- [ ] Reshape `dnsPreview`/`validation/dns-cutover-preview` into greenfield-vs-occupied classification.
- [ ] Add `workers-go-live-precutover-snapshot.json` to `paths.ts` + new schema; write via `writeJsonAtomic` pre-mutation; retain durably.
- [ ] Conflicting-apex-web predicate restricted to apex A/AAAA/CNAME off-target; preserve all other records; explicit confirmation lists exact deletions.
- [ ] Framework deletes confirmed records via the existing `createCfRestClient`; no silent deletion.
- [ ] `config_declared`: clear-then-attach; on deploy failure restore preview hostname + redeploy pre-cutover config; snapshot drives record restore.
- [ ] `api_preserved`: same preflight + confirm + snapshot; verify REST-first attach stays non-stranding.
- [ ] Occupied-zone attach-rejection verified to leave a serving hostname + snapshot rollback reference, both models, no manual revert.
- [ ] Update `dev-cf-workers-deploy/SKILL.md` invariants (occupied-zone path, atomic ordering, bring-up gate-producer) and `.claude/docs/reference-index.md` greenfield framing.

## Rebuttal Addendum

Pending rebuttal addendum — write after Codex's independent planning position exists, targeting only Codex's independent position.

## Addendum Log

- 2026-06-22 — First independent planning position written against the grill-sharpened `planning/plan.md`; took the open fork 5 in favor of bring-up owning the `config_sync_smoke` producer.
