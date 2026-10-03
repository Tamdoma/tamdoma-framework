# Brief-1: pins, schemas, halt codes, contracts, static baselines

## 1. Goal

Land the data contracts every later unit builds on. Plan D1, D2 schema side, D4, D7 pin part, D11 schema side, D12 code part.

## 2. Numbered acceptance criteria

1. `data/wrangler-emdash-version.txt` contains exactly `4.143.1` plus newline, and `data/wrangler-version.txt` contains exactly `4.143.1` plus newline.
2. `project-deploy.schema.json` accepts runtime-absent, `runtime: static` and full `runtime: emdash` configs, and rejects `runtime: emdash` without `worker.emdash`, placement with zero or two keys, and unknown emdash keys. `_schema_version` stays `4.0.0`.
3. `deploy-accounts.schema.json` accepts accounts with and without the emdash block, requires `email_sender_domain_env` inside the block, and stays `1.0.0`. Example yaml shows a commented emdash block.
4. `deploy-handoff.schema.json` prep variant accepts optional `runtime`, `emdash_placement` and `emdash_alert_inbox` and still rejects unknown prep keys.
5. `deploy-log.schema.json` accepts prep evidence without `wrangler_config_path`, bring_up evidence without `preview_trigger_uuid` plus all seven emdash keys, and go-live evidence with `emdash_site_url`. Version consts unchanged.
6. `deploy-error.schema.json` enum and `halt-codes.ts` HALT_CODES both contain the nine codes: EMDASH_ENTRY_PROOF_FAILED, EMDASH_PLAN_MISSING, EMDASH_TOKEN_PERMISSION_MISSING, EMDASH_SENDER_DOMAIN_INVALID, EMDASH_SECRET_ENV_MISSING, EMDASH_RESOURCE_CREATE_FAILED, EMDASH_BUILD_FAILED, EMDASH_SITE_URL_MISMATCH, WRANGLER_NOT_INSTALLED. Error schema version stays 1.2.0.
7. `contracts.ts` types mirror the schemas plus `EmdashEntryProof`, `EmdashPreflightEvidence`, `ResolvedEmdashAccount`, extended `PrepHandoff` inputs and the `emdash_resources` owned region.
8. `test/fixtures/static-baseline/` holds `wrangler.jsonc` plus `deploy.yaml` recorded from current pre-edit code for a fixed prep handoff, byte-stable across reruns.

## 3. Read-first list

- Plan D1, D2, D4, D11, D12 in the leaf plan.md (ask A for path if unsure, else find under issues/open)
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` (if/then plus unevaluatedProperties pattern to copy)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: both pin files, five schema/data files, `halt-codes.ts`, `contracts.ts`, `test/fixtures/static-baseline/`. No prerequisites, lands first.

- Placement shape in both project schema and handoff schema: object, properties `region`, `host`, `hostname` as strings, `additionalProperties: false`, `anyOf` requiring one of them, `maxProperties: 1`.
- Project worker conditional: `allOf: [{if: {properties: {runtime: {const: emdash}}, required: [runtime]}, then: {required: [existing list plus emdash]}}]`. Emdash required keys: d1_database_name, media_bucket_name, session_kv_title, placement, site_url, bun_version, alert_inbox. Resources optional with optional d1_database_id, session_kv_id, worker_tag.
- Registry emdash block: `email_sender_domain_env` required, `admin_email_env`, `footer_label_env`, `backup_bucket_env`, `worker_secret_envs` (array of non-empty strings) optional.
- `EmdashEntryProof = {config_path: string, main: string, bindings: string[]}`.
- `EmdashPreflightEvidence = {workers_paid: true, images_paid: true, sender_domain: string, secret_envs: string[], wrangler_version: string, d1_count: number, trigger_count: number}`.
- `ResolvedEmdashAccount = {senderDomain: string, workerSecretEnvs: string[]}`.
- Bring_up evidence type gains optional `emdash_resources: {d1_database_id?: string, session_kv_id?: string}`, `emdash_secret_names?: string[]`, `emdash_bun_version?: string`, `preview_trigger_removed?: boolean`, `first_response_seconds?: number`, `emdash_entry_proof?: EmdashEntryProof`, `emdash_preflight?: EmdashPreflightEvidence`, and `preview_trigger_uuid` becomes optional. Prep evidence `wrangler_config_path` becomes optional. Go-live gains `emdash_site_url?: string`.
- Owned region `emdash_resources`: path `["worker","emdash","resources"]`, presence optional, owner and writer `bring_up`.
- Baselines: fixed prep inputs (worker `fixture-site`, branch main, compat date 2026-06-11, build `bun run build`, output `./dist`, workers_dev_url `https://fixture-site.tamdoma.workers.dev/`, zone `zone-1`, domains `www.example.test` plus `example.test`, canonical `www.example.test`). Minimal fixture project needs only the sitemap finalizer pair plus a package.json whose build script invokes `astro build`. No dist dir, so the pair check applies.

## 5. Do-not, reasons and exceptions

- Do not edit deploy-core, runner, cf-rest, tests, SKILL.md or package.json. Later units own them and parallel edits to shared files break cherry-picks. Exception: none, return a mismatch with evidence instead.
- Do not bump any `_schema_version`. All changes are additive and old files must stay valid. Exception: a validator that proves otherwise, reported as mismatch first.
- Do not change the meaning of existing required fields. Static configs must validate exactly as before. Exception: none.
- Do not record baselines after editing schemas. Baselines must reflect pre-change code. Exception: none, record first.
- Restated: scope stays inside owned files because parallel units share the tree, versions stay put because additive change keeps old files valid, baselines come first because they certify the old behavior, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Record baselines (AC8): write a /tmp script that builds the minimal fixture, runs `runPrep` from deploy-core with the fixed handoff, and copies `wrangler.jsonc` plus `deploy.yaml` into `test/fixtures/static-baseline/`. Rerun and diff for byte-stability. Delete the script.
2. Pin files (AC1): write both files.
3. Project schema (AC2): add runtime, emdash, conditional, placement, resources.
4. Accounts schema plus example (AC3).
5. Handoff schema prep keys (AC4).
6. Log schema optionals (AC5).
7. Error schema enum plus halt-codes (AC6).
8. Contracts types (AC7).
9. Spot-check each schema by validating a passing and a failing sample through the repo `validateForHalt` helper in a /tmp script, then delete it.
10. Run changed tests, commit only this chunk.

Advisory size: about 10 files and under 24 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold, changed tests pass, and exactly the owned files are committed. Paste command results. No end-to-end artifact. Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
