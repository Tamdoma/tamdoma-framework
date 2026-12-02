# Preserve the URL hostname when pinning an address

Case: emdash-conversion review Nit N1. The crawl resolve path replaces the URL hostname with an IP and adds the original hostname as HTTP Host. That changes the TLS connection hostname before the HTTP request is sent.

Evidence: dev-build-emdash/scripts/crawl-compare.ts resolve handling, reviewed in review-B.md. No actual pinned HTTPS launch was run in this leaf, so the runtime concern remains deferred rather than a demonstrated launch failure.

Learning: an HTTP Host header does not restore TLS server-name indication or hostname certificate verification. A hostname-to-address override must preserve the URL hostname at the connection layer. Verify a real hostname-pinned HTTPS origin before treating the resolve interface as proven.

Applied 2026-12-01 by commit ac98d5c139: the URL-host-to-IP plus Host header path was removed; crawl-compare pins through curl --resolve, which keeps the hostname for TLS
