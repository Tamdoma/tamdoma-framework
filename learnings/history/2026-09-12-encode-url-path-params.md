# 2026-09-12: Encode caller-supplied values interpolated into URL paths

## Case

`portal-pull-and-catalog` commands interpolate `requestId` and `credentialId` into request paths (`/info-requests/${requestId}`, `/vault/${credentialId}/reveal`) without `encodeURIComponent`.

## Evidence

Review A nit N3: a caller-supplied id containing `/`, `?`, or `#` silently retargets the request to a different route, surfacing as a portal 404 (`PortalApiError`) rather than a client-side error. Server-issued opaque ids are safe today, so it stayed a nit — but the failure mode is a wrong request, not a validation error.

## Learning

When a caller-supplied string lands in a URL path segment, `encodeURIComponent` is the same-size, edge-case-correct option. Prefer it at write time; retrofitting means auditing every interpolation site.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/986
