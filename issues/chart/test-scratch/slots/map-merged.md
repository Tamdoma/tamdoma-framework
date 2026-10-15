# Test scratch map, merged (A, B, C, D: map-{A,B,C,D}.md)

## Agreed
- M1 (A,B,C,D) page-measure's socket budget overflows under a run root (113 > 107, page-measure.mjs:365-368), so every run-check launch puts its Chrome profile in /tmp/page-measure-*. Only closeBrowser (:392-396) removes it. browser-dies-with-run (criterion 4) owns removal on exit but not the location.
- M2 (A,B,C,D) bunx wrangler installs a copy with workerd into TMPDIR on every run (live-worker-proof.ts:42,235). wrangler isn't a dependency. Fix: a pinned local install, keeping the version pin in one place (B, D: deploy-core.test.ts:1368,1385 assert versions). astro, emdash and playwright are already local, so those calls aren't producers (D).
- M3 (B,D, refuting C) Scratch-repo cleanup is missing at few sites, not most. The leaks are csp-spine roots, about 215 MB each, never cleaned or skipped when setup throws (csp-spine.test.ts:300-345, 565-584); cfm teardown ordering, where an assertion before rmSync aborts cleanup (capture-failure-mode.test.ts:275-276); the spec-sandbox preload root, one per process and never removed (spec-sandbox-preload.ts:6, 354 live dirs); spec setter roots kept on purpose, with a canary that demands the leak (scratch-writer-isolation.test.ts:168-173, B); and 6 files with no rm at all (D).
- M4 (B,C,D) Fixed /tmp paths exist only because of the 107-byte socket limit: /tmp/swi, /tmp/bl., /tmp/bc-sb-, /tmp/mpa-br-. They live in RAM and no run-root cleanup covers them.
- M5 (B,C,D) Build reuse isn't a leaf now. deploy-test-setup already owns deploy fixture reuse. csp-spine mutates shared inputs, so reuse adds order dependence (B R4). Reflink copies only where measurement justifies them.
- M6 (B,C,D) No framework-side collector. SIGKILL skips afterAll, and only run-root ownership catches that, for producers that honour TMPDIR.

## Split
- S1 Socket fork. Three options:
  - B: shorten page-measure's own runtime dir name so it fits under TMPDIR (prove the full path).
  - C: put the runtime dir at leaf-temp level, which needs akrogon to pass the leaf root.
  - D: put only the socket under XDG_RUNTIME_DIR (15 bytes) and keep the profile under TMPDIR. B says this needs blepsis API support.
- S2 Scratch discipline. Three options:
  - B: the existing helper plus explicit lifetimes, with no new registry.
  - C: a registering harness plus a guard test against bare tmpdir mkdtemp.
  - D: fix the named sites only, since a helper means a 453-site migration.

## Proposed leaves (A)
- L1 short-socket-runtime: the S1 answer. Profiles and sockets stay inside the run root, and the fixed /tmp anchors (M4) go away once short sockets exist. Blocked by browser-dies-with-run, which edits the same launch code.
- L2 scratch-lifetime: the M3 sites, including the canary change. Independent.
- L3 local-wrangler: M2. Independent and smallest.
