# Chart: emdash-live-adoption

## Destination
An already-live static site gains EmDash without downtime: a separate candidate Worker is built and accepted, then cut over to the custom domain, with the old Worker kept for a bounded rollback.

Route: pending handoff review

## Forks taken
None.

## Open forks
- [Adoption path](forks/adoption-path.md): Does a live site adopt EmDash through a separate candidate Worker and explicit cutover, and how does it attach the extension after go-live?

## Fog
- Cloudflare custom-domain cutover and rollback, and whether a candidate Worker is reachable outside Access, are unproven (B).

## Off route
None.

## Pending steps
None.
