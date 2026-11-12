# Issue: public-liveness

- [pages-public-liveness](pages-public-liveness/brief.md): pages deploy liveness and URL smoke decide from public DoH and an address-pinned, certificate-verified fetch, so a stale local DNS cache cannot stall or fail them (#608)
- [shared-dns-query](shared-dns-query/brief.md): Workers readiness and the EmDash go-live verifier use the same shared DoH query, leaving one DoH implementation and no untyped answer parser (#608)
