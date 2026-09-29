Proposed shape for operations 2a, after the operator asked: "2a - how will that happen. This needs to be done by an agent on demand or automatically?"

- Detection is automatic: the daily fleet script compares each site's pinned `emdash` version with the latest release and flags security advisories to the agency inbox.
- The upgrade is on demand: the operator asks an agent, which runs a new `dev-build-emdash` route `upgrade` in one client repo at a time, agency canary site first. Framework releases (pulled into consumer repos by `admin-factory-update`) carry the new kit pin. The client project's own package.json pin is bumped by the route.
- Route steps: pick a window with no scheduled publications (read from the API), take `d1 export` plus the Time Travel bookmark, start the edit freeze, bump `emdash` and `@emdash-cms/cloudflare` to the same exact version, push, wait for Builds, `emdash migrate --check` against the D1 database, smoke checks, end the freeze. Operator checkpoint before push and after smoke.
- The edit freeze is mechanical: a temporary Cloudflare Access app on `<domain>/_emdash/*` that allows only the agency admin and the service token (reusing editor-access 1a's Access create, read and delete calls). Public pages keep serving. It is deleted after acceptance, and a check confirms client login works again.
- Rollback: Worker previous version if compatible, else Time Travel to the bookmark while the freeze holds. After the freeze ends, fix forward only.
- Not automatic end to end: unattended forward-only migrations on client databases with no go/no-go.
