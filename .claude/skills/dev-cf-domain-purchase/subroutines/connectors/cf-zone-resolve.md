---
parent_skill: dev-cf-domain-purchase
---

# Cloudflare Zone Resolve

Read `data/empirical-verification-decisions.json` at startup.

- `auto_zone_branch.status == "enabled"`: consume the captured registration response's zone object and record `zone.branch: "auto"`.
- `blocked_pending_smoke_test` or `disabled`: `scripts/domain-ready.ts` looks up the zone on the assigned account (`GET /zones?account.id&name`), with no zone creation, and records `zone.branch: "explicit"`. A missing zone halts the site `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`.

Limitation: `scripts/domain-ready.ts` implements only the lookup. If `auto_zone_branch` is ever enabled, `auto` has no implementation yet.
