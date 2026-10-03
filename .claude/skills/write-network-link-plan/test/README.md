# Test Harness

Run fixture mode from the repository root:

```bash
bun .claude/skills/write-network-link-plan/test/fixture.ts
```

Fixture mode is wired into `framework:verify` as `test:network-link-plan`.

Fixture mode does not use live WebSearch or Chrome. It validates the deterministic count, position, anchor allocation, schema, example, direct-mode, and production-mode error contracts.

Run live mode only when Chrome is available with remote debugging and browser-core is installed:

```bash
WRITE_NETWORK_LINK_PLAN_LIVE=1 bun .claude/skills/write-network-link-plan/test/live.ts
```

Live mode is an operator-run browser-core smoke test. It is intentionally narrower than fixture mode because Bun tests cannot call the framework's `WebSearch` tool. The full live WebSearch candidate pass happens during an operator-run skill invocation; keep it out of the default harness to avoid hidden quota use.
