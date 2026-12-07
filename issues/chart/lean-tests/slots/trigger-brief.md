# Research brief for C: outside events that start agents on a VPS (web research, 15 minutes)

Goal: the operator wants to step out of the loop. A client submits a ticket in our portal (a Cloudflare Worker app), and an agent run starts on our VPS with no human in a terminal. The VPS runs herdr-core. Any process there can start an agent with `hc run --bg <agent> "<task>"`, because the `hc` CLI talks to the core over its local socket. `hc connect` speaks the same API over stdin and stdout through ssh. herdr-core has no HTTP listener of its own.

Research current practice from the last 3-4 months, with source URLs, for turning an outside event into a command on a server:
1. A GitHub Actions self-hosted runner on the VPS, `on: issues: opened` or `repository_dispatch`. It polls GitHub outbound, so no port is open.
2. A small webhook receiver (for example adnanh/webhook) behind Cloudflare Tunnel, or Cloudflare Workers plus Queues with the VPS pulling.
3. A pull loop or systemd timer on the VPS reading GitHub issues or a queue.
4. Anything purpose-built for starting coding agents (Claude Code, Codex and others) from tickets or webhooks, such as headless agent triggers or GitHub app integrations.

For each: security (open ports, secrets, who can trigger), reliability (missed events, retries), moving parts, and cost. End with one recommendation.

Write `issues/chart/lean-tests/slots/trigger-C.md`, at most 400 words, with URLs. Then reply to t4vv "trigger-C written".
