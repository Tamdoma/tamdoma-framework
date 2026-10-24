# Cause and proof: disagreement-only rebuttal B

## D-b. Disabling workers.dev does not establish scheduled-only invocation

Keep the requirement to establish real scheduled-event provenance. `workers_dev: false` disables that hostname, while Service bindings can still invoke a Worker's default entrypoint. Also, `renderWatchConfig` is generated configuration, not an authenticated inventory of every invocation path. An exclusive fixture and a prohibition on manual invocation help, but those two config observations alone do not make the unfiltered GraphQL count scheduled-only. Capture an actual scheduled event, or present evidence that establishes equivalent scheduler attribution rather than assuming it from the config.

Evidence: `better-than-training`, read 2026-10-19. `run-watch-install.ts:118` filters only script name and time. Its installation readbacks cover settings, subdomain and schedules. Cloudflare's [Service bindings documentation](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/rpc/) describes binding to Worker entrypoints, independently of public hostname routing. The merged file supplies no additional proof excluding that path.

## D-a. Keep one confirmed inbox receipt

I still require receipt of the single scoped alert in the approved operator inbox. The shared carry already calls for an alert to that inbox. A sent record with a provider message ID proves the send operation was accepted, which leaves actual receipt unobserved. The existing alert-test's success condition does not establish that the broader completion criterion has been met. Cost remains one recipient confirmation or an approved inbox read, without changing the send implementation.

Evidence: `operator`, supplied Question/Carries read 2026-10-19, specifies one scoped test alert to the operator's inbox. `better-than-training`, `run-alert-test.ts:54,74`, read 2026-10-19, returns success solely from the sent record's `ok:true` and nonempty message ID. It never reads the inbox.

## M1. Deployment-version metadata is not mandatory in the event log

The merge overstates my requirement as scheduled event type **and deployment version from invocation logs**. My F8 explicitly permits the deployment record plus an exclusive, unchanged deployment window when event metadata lacks a version. Keep deployment attribution mandatory, but preserve that evidence route so a missing log field does not block an otherwise valid proof.

Evidence: `better-than-training`, my independently inspected deployment/poll code and [Workers Logs invocation documentation](https://developers.cloudflare.com/workers/observability/logs/workers-logs/#invocation-logs), read 2026-10-19, distinguish the event record from the deployment record. My returned F8 stated this alternative explicitly. This correction changes the evidence source, not the required attribution.
