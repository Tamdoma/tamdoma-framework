---
parent_skill: dev-cf-domain-purchase
---

# Verify Activation

Poll configured DNS resolvers for `NS <domain>` until all return the purchased zone nameservers or timeout. Record every attempt with resolver, nameservers, and `ttl_seconds`. Surface min and max TTL across passing resolvers.
