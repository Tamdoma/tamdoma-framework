# Shared schema does not establish equivalent validation

Date: 2026-11-12
Kind: judgment lesson
Case: status-facts, check.review B, finding F1
Reviewed head: 1575e01caac83d5f40dd1e120b289a2759d8a04f

## Case

STATUS imports the deploy step's deploy-log.schema.json but compiles it with validateFormats:false. The deploy step's own validator installs ajv-formats. The consumer therefore accepts records the owner rejects, despite sharing the schema file. Criterion 5 requires rejected logs to produce a warning and use the ledger URL.

## Evidence

The valid STATUS fixture deployLog('site-1',1) passes the owner validator. With live_url='not a uri' and deploy_at_actual='not a timestamp', the owner validator returns false. STATUS retains the malformed URL and deploy summary and emits no warnings or partials.

Kept proof: /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-b-deploy-format-1794488239044-1990230.log (exit 1, read with akrogon log).

Locations: cast-satellite-status-report/scripts/gather-network-state.ts:130 and dev-cf-pages-deploy/scripts/libraries/json-schema.ts:1-7, both beneath .claude/skills/.

## Learning

When a contract requires equivalent validation, compare validator options and registered formats as well as the schema asset. Sharing a schema path alone does not prove the same accepted records. This is a judgment about the consumer's contract, not a blanket ban on differing validator settings.
