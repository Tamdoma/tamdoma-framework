# Brief: probe-html-accept

## What

1. One exported request-header constant in `.claude/workspaces/seo/satellite-network/lib/` holds `Accept: text/html,application/xhtml+xml,*/*;q=0.8` and no User-Agent.
2. `fetchDilutorOnce` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` sends it on every redirect hop. `.claude/skills/arch-discover-providers/scripts/probe-source.ts` sends it on its probe.
3. The probe-identity test keeps its assertions. The wording that the probes use the runtime default identity is corrected there and in the `audit-core.ts` comment that says the same.

## Why

#695: a working citation answered the liveness check with 500 because both probes fetch with no headers, and Bun then sends `Accept: */*`. Some HTML routers reject that. The check retried, marked the source dead and halted the build. The same URL answered 200 to an HTML Accept. The two probes are hand-written copies held equal only by a test, so the header has no single home.

## Done-criteria

1. Against a server that answers 500 unless the request Accept contains `text/html`, the dilutor liveness check reads live (before the change: dead, status 500, after 2 attempts), and the sourcing probe reports `http_status: 200` (before the change: 500, one request).
2. A server that always answers 500 still reads dead after 2 attempts through the liveness check.
3. Both probes still send equal header sets with no browser User-Agent.
