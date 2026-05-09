---
parent_skill: dev-cf-domain-purchase
---

# Cloudflare Zone List

List zones for one account using `GET /zones?account.id=<id>&per_page=50`. Traverse pagination and return zone id, name, status, nameservers, created timestamp, and modified timestamp.

Use the shared Cloudflare HTTP wrapper. Do not inline auth headers, retry behavior, or error classification.
