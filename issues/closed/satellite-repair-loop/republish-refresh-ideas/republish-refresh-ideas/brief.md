# Brief: republish-refresh-ideas

## What

`republish.ts <network_id> <site_id> --confirm` takes repeatable `--refresh <slug> --angle <text>` pairs and appends one pending `refresh` idea per pair to the site's update-cycle entry, the one it opens or the one already open. Each idea's `source_body_sha256` is `pageBodySha256` of the page's current body, the hash `prepare-briefs.ts` checks. A slug with no page or absent from `04-content/weave-manifest.json` (C), a blank angle, or a slug already holding a pending refresh in that entry halts before any ledger write. A runbook Rework row names the route: optional recorded-network citations and topic-facts refresh (existing steps), republish with refresh, then plain blueprint entry with no `--at`.

## Why

#923: an operator who wants named live pages rewritten has no producer for `refresh` ideas; the reporter wrote a one-off script into the ledger. The consumers (prepare-briefs, the content walk through content-prep) already exist.

## Done-criteria

1. `republish.ts ... --confirm --refresh <slug> --angle <text>` on a deployed site with no open entry opens one entry holding a pending refresh idea for that slug with the given angle and the current body hash; on a site with an open entry it appends the idea there. Proof: republish.test.ts, red before and green after.
2. A refresh idea written this way is accepted by `prepare-briefs.ts` (not rejected as `SOURCE_CHANGED`). Proof: a test feeding the written ledger to prepare-briefs' idea check.
3. A slug with no page or absent from `04-content/weave-manifest.json` (C), a blank angle, or a repeated slug with a pending refresh in the same entry halts with a named code and leaves the ledger bytes unchanged. Proof: republish.test.ts.
4. `republish.ts` with no `--refresh` behaves as today. Proof: the existing republish tests stay green.
5. The runbook Rework table holds the operator refresh row with the route above and says the angle adds no facts. Proof: the reviewing seat's read.
