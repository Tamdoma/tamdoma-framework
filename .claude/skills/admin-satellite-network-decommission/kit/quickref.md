---
version: "1.0.0"
skill: admin-satellite-network-decommission
---

# Network Tear-Down Quick Reference

## Output Target

Archives are written to `.spec/workspaces/seo/archives/satellite-network/<network_id>__<timestamp>/`. The `snapshot/` subtree is immutable after stage 1. Reports, logs, and `manifest.snapshot.sha256` are mutable siblings.

## 80/20 Checklist

- Run stage 1 only with `confirm: true`.
- Confirm the snapshot manifest exists before link removal deploys are considered complete.
- Run stage 2 only after `stage_2_ready_at`.
- Treat `let_expire` as read-only against auto-renew settings.
- Use `/satellite-decommission-abort` only during cooldown; use `restore_link` only when the operator explicitly asks.

## Two-Stage Flow Diagram

```text
none -> stage_1_running -> cooldown -> stage_2_running -> archived
                         \-> aborted
cooldown + early stage2 -> refusal
stage_2_failed + retry  -> stage_2_running
pending + no deploy log -> cancel-pending -> archived
```

## State Transitions

`stage_1_running` starts before deploy work. `cooldown` is written only after snapshot, deploy-log validation, and live-verify pass. `stage_2_failed` is retryable. `archived` requires terminal retirement and archive outcomes.

## Common Halt Codes

- `MISSING_INPUT`: no handoff path.
- `INVALID_HANDOFF`: handoff JSON or required fields are malformed.
- `MISSING_CONFIRM`: stage 1 or stage 2 lacks explicit confirmation.
- `MISSING_FIXTURE_ENV`: fixture clock was supplied outside fixture mode.
- `LINK_PLAN_SCHEMA_UNSUPPORTED`: a per-site link plan uses an unrecognized schema version.
- `LINK_TARGET_UNRESOLVED`: a link plan slug has no sitemap entry or its resolved dist file is missing.
- `LIVE_VERIFY_FAILED`: blepsis verification still finds a client link anchor.
- `NETWORK_ALREADY_ARCHIVED`: stage 1 was requested after archive completion.
- `INVALID_STATE`: the requested action does not match the ledger state.
- `COOLDOWN_NOT_ELAPSED`: stage 2 was requested before the cooldown ready time.
- `STAGE_2_FAILED`: one or more archive operations failed and the stage is retryable.
- `SNAPSHOT_HASH_MISMATCH`: the immutable snapshot changed after stage 1.
- `ABORT_REFUSED_STAGE_2_STARTED`: abort was requested after stage 2 began.
- `CONNECTOR_FAILED`: a peer connector entrypoint is missing, failed to start, or exited nonzero.

## When to Load Full Libraries

Load `_shared/subroutines/connectors/browser-automation.md` before editing live-verify behavior. Load peer skill quickrefs before changing handoff shapes for deployment or domain purchase connectors.

## Fixture Connector Overrides

The smoke harness uses `TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT`, `TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT`, `TAMDOMA_TEARDOWN_CF_WORKERS_DELETE_ENTRYPOINT`, and `TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE` to route connector handoffs and the live-verify browser surface to fixture mocks; no deployer mock exists. Deploy connector handoffs run the real `dev-cf-pages-deploy/scripts/run-per-site.ts` entry with `dry_run: true` and `CF_TEST_ACCOUNT_ID` plus `CF_TEST_API_TOKEN` placeholder credential env names. Stage 2 requires the domain-purchaser and CF Pages archive entrypoint env vars until those peer leaves land real runtime entrypoints.

## Ranking Impact Default

`expected_ranking_impact_window_days.value` defaults to `45` with `source: research_default`. This is an operator-facing estimate, not a guarantee for a specific network. The default is calibrated from published link-penalty/link-removal recovery examples with broad variance: Greenlane reported a manual penalty lifted within 2 weeks after disavow and re-inclusion work (https://www.greenlanemarketing.com/case-studies/boost-in-traffic-after-manual-penalty-lifted), E2M documented a link-penalty recovery taking about 4 months (https://www.e2msolutions.com/blog/google-penalty-recovery-case-study/), and Search Engine Journal's SEMrush 800+ case summary reports that some link-penalty removals can take up to 6 months and multiple reconsideration requests (https://www.searchenginejournal.com/link-penalty-insights/369330/). Screaming Frog's Namecheap case is additional qualitative support that link audit plus manual-action removal can produce full recovery but without a fixed timeline (https://www.screamingfrog.co.uk/our-work/namecheap/).

## Related Skills

- `dev-cf-pages-deploy`: surgical link-removal deploy handoff target.
- `dev-cf-domain-purchase`: purchase log and registrar evidence source.
- `blepsis`: local invocation-shape surface for live verification.

## Operator Pre-Rollout

After `D-merge`, run one sacrificial network against a real Cloudflare account under operator supervision. This is not a CI gate.
