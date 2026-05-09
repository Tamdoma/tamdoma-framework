---
parent_skill: dev-cf-domain-purchase
---

# Verify Activation

Before DNS polling, check registrar status for clientHold or serverHold. Wait up to `domain.domain_clienthold_max_wait_seconds`, then halt `DOMAIN_REGISTRAR_HOLD_PERSISTS` if holds remain.

Poll configured DNS resolvers for `NS <domain>` until all return the purchased zone nameservers or timeout. Record every attempt with resolver, nameservers, and `ttl_seconds`. Surface min and max TTL across passing resolvers.
