# Cleared run 8ecc62f6-8ddc-4283-aa35-113e188d8ccc (final2-serial-1)

## What the pair shows

The run's shell received SIGTERM (exit 143) minutes into the suite, with the capture ending mid-file at the start of `add-offer-publish.test.ts`. Nothing about the tests themselves failed; the kill was external to the run.

## Discovery

- Processes: `ps` shows no `astro dev`, `wrangler dev`, miniflare or bun-test processes surviving from that window.
- Scratch: hub scratch roots live under the per-run `/tmp/akr-run/run-*` tree; no run dir from the abandoned run remains in `/tmp/akr-run` (only the current run's), and no `/tmp/fixture-*` dir dates from the abandoned window (the few present predate it by hours and hold chrome-profile fixtures of other suites).
- Ports: no hub-port listeners from the run; the listening 24xxx/44xxx ports belong to unrelated long-lived desktop/session processes.

## Cleanup

Nothing leaked, so nothing was removed.

## Authenticated absence read

This leaf's grant touches no external or authenticated resources: every hub is a local throwaway project on loopback with its own sqlite state, and no Cloudflare account, API token or paid session exists in these tests. There is nothing remote whose absence could be read; the local absence is established by the discovery above.

The rerun (`final2-serial-1b`, 117 pass 0 fail) and all later validation runs are unaffected by this abandonment.
