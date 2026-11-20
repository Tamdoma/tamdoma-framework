# Recorded Registrar replies

Anonymized copies of real Cloudflare Registrar and zones API replies, used by the
purchase-command and domain-ready tests as the only shapes that may yield success.

| file | shape | source | recorded |
|---|---|---|---|
| `domain-check-available.json` | `{"result":{"domains":[{name,registrable:true,tier:"standard",pricing:{currency:"USD",registration_cost:"11.17",renewal_cost:"11.17"}}]},"success":true}` | `MDConsultingNY/ankle-and-foot-surgery-llc@dde45289f9` `seo/satellite-network/ankle-foot-elk-grove-il-2026-11/site-1/08-domain/purchase_log.dry-run-availability.json` (`raw_result`), envelope form from `MDConsultingNY/cosmediclasermd` `.spec/workspaces/seo/logs/development/dev-cf-domain-purchase/2026-11-07-site-1.md` | 2026-11-07/2026-11-11 |
| `domain-check-taken.json` | `{"result":{"domains":[{name,registrable:false,tier:"standard",reason:"domain_unavailable"}]},"success":true}` | same commit, `site-4/08-domain/purchase_log.dry-run-availability.json` (`raw_result`) | 2026-11-11 |
| `registration-status-succeeded.json` | `{"errors":[],"messages":[],"result":{"completed":true,"context":{"domain_name":"<requested>"},"error":null,"links":{...},"state":"succeeded",...},"success":true}` | `MDConsultingNY/ankle-and-foot-surgery-llc@dde45289f9` site-1..10 `08-domain/purchase_log.json` `registration_response.attempts[]` `source:"registration-status"` | 2026-11-11 |
| `zones-active.json` | `{"result":[{id,name,status:"active",name_servers:[...],account:{id,name},...}],"result_info":{...},"success":true,"errors":[],"messages":[]}` (GET /zones?account.id&name) | proof P2 of `issues/chart/satellite-ops-fixes/forks/domain-ready.md`, read-only operator run with the hosting pool token; zone id, zone name, account id and account name are fake, every other field as returned | 2026-11-20 |

Negative replies (not found, waiting, failed, action_required, POST body,
absent or pending zone, nameserver mismatch,
premium/non-standard tier, unpriced, non-USD) are hand-written in the tests;
their shape follows the Cloudflare OpenAPI and they never lead to success
(design correction C6). Fake names and ids keep the recorded envelope form.
