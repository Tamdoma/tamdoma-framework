# Outside Events Starting VPS Agents — Research (Slot C)

1. **GitHub Actions self-hosted runner (`issues: opened` / `repository_dispatch`)**
   - *Security:* Zero open ports (outbound poll), but `repository_dispatch` puts a GitHub PAT/App token in the portal Worker, and persistent self-hosted runners widen shell/prompt-injection blast radius on untrusted ticket text ([GitHub Secure Use](https://docs.github.com/en/actions/reference/security/secure-use); [AI Agent CI Injection, 2026](https://www.gramowski.dev/blog/ai-agent-github-actions-prompt-injection-7-fixes-2026)).
   - *Reliability:* GitHub queues and logs runs, though offline runners stall/timeout jobs and add GitHub as an extra hop.
   - *Moving parts:* Repo workflow + `actions/runner` daemon + portal dispatch + `hc run`.
   - *Cost:* $0 Actions minutes; GitHub postponed its 2026 $0.002/min self-hosted fee ([GitHub 2026 Pricing](https://github.com/resources/insights/2026-pricing-changes-for-github-actions)).

2. **Cloudflare Tunnel + `adnanh/webhook`, OR Workers + Cloudflare Queues Pull**
   - *Tunnel + `adnanh/webhook`* ([adnanh/webhook](https://github.com/adnanh/webhook); [CF Service Tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)): zero open ports via `cloudflared`, locked to the Worker with Access Service Auth + HMAC-SHA256. Pure push drops tickets during VPS/tunnel downtime unless buffered. Moving parts: `cloudflared`, `webhook`, Access policy. Cost: $0 (Zero Trust Free).
   - *Workers + Queues HTTP Pull* ([Pull Consumers](https://developers.cloudflare.com/queues/configuration/pull-consumers/); [Queues Pricing](https://developers.cloudflare.com/queues/platform/pricing/)): zero open ports, no public origin; Worker pushes via queue binding; VPS polls outbound with one `queues_read`/`queues_write` token. Durable retention (24 h Free / 14 d Paid), visibility leases, ack/retry, and DLQ prevent missed events (short-poll only; add backoff). Moving parts: queue binding + small VPS script. Cost: $0 Free (10k ops/day) or $5/mo Paid (1M ops/mo + $0.40/M).

3. **VPS pull loop / `systemd` timer (GitHub issues or queue)**
   - *Security:* Zero open ports; single outbound token, minimal surface.
   - *Reliability:* Survives reboots with zero missed events; GitHub polling needs manual cursor/label deduping, while a queue provides atomic leases.
   - *Moving parts:* One `systemd` timer/service + ~50-line script calling `hc run --bg`. Cost: $0.

4. **Purpose-built coding-agent triggers**
   - Claude Code Routines ([Routines API](https://platform.claude.com/docs/en/api/claude-code/routines-fire); [Routines Guide](https://claudefa.st/blog/guide/development/routines-guide)), [claude-code-action](https://github.com/marketplace/actions/claude-code-action-official), and [Codex Linear Agent](https://linear.app/changelog/2025-12-04-openai-codex-agent) provide managed sandboxes, retries, and bearer/OAuth auth, but run in vendor clouds—bypassing our VPS, local repos, and `herdr-core` (`hc`). Cost: vendor API/plan usage.

## Recommendation

Use **Cloudflare Worker portal → Cloudflare Queue (HTTP Pull) → VPS `systemd` poller (15–30 s) → `hc run --bg`**. It fits the existing Worker with zero open ports or extra daemons (`cloudflared`/GitHub runner), guarantees durable delivery via leases/DLQ across restarts, costs $0–$5/mo, and passes ticket IDs (never shell-interpolated client text) directly to `herdr-core`.
