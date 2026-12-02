# Encoding wildcard refusal review

Date: 2026-10-29. Leaf: `website-page-weight/lighthouse-floor-delivery`. Review: `review-B.md`, N1. Reviewed head: `5283601f1019d3df9557a49883bdbfd45a6e779b`.

## Case

The static server's encoding matcher accepts a named token or wildcard independently using `.some()`. A later positive wildcard therefore admits Brotli even when the same header explicitly says `br;q=0`.

## Evidence

`check b-encoding-and-floor-boundary: 0 issues/open/website-page-weight/lighthouse-floor-delivery/implementation/check-b-encoding-and-floor-boundary-1793276945322-1826552.log`, read with `akrogon log`: the real loopback server returned `content-encoding: br` for both `br;q=0, *;q=1` and `br;q=0, gzip;q=0, *;q=1`. The probe closed the server and removed its temporary directory. Current consumer tracing found no real caller supplying either combination. The planned non-wildcard refusal cases pass.

## Learning

When reviewing negotiation, inspect how explicit refusals interact with wildcards. Independently matching positive tokens can defeat exclusions. Keep a crafted edge case as a Nit until a real caller or an explicitly required outcome supplies the source for a blocking finding. This requires protocol and caller judgment rather than banning a fixed source pattern. N1 is deferred without a new test or issue.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "A Fix is wrong behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: establishing a real caller before blocking on a crafted case is check-issue's realistic-source rule; the precedence check stays
