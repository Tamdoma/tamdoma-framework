# Cleared: run 7db3f8c3-a45b-48bd-935e-76f3b2cb6065 (impl-satellite-network, first attempt)

The run was killed by the 300 s seat timeout mid-suite; it printed no `check <label>:` line. The abandoned capture pair shows a clean stop mid-file:

- `…-out.log`: `bun test v1.4.4 (38afee6c8)` only.
- `…-err.log`: 267 lines of `(pass)` rows; ends mid-file at `site-nav-routes.test.ts:` with no failure, error or halt.

Found, cleaned and read:

- Processes: `pgrep -fa "bun test.*satellite-network"` returns nothing — the killed run left no test or subprocess alive.
- Temp fixtures: the suite's roots are `fs.mkdtempSync(os.tmpdir(), …)`; `ls -d /tmp/binding-* /tmp/body-binding-* /tmp/fixture* /tmp/tamdoma*` and a `/tmp` name scan for `*binding*`/`*satellite*` find none — no temp fixture residue.
- The leaf grant is empty (`grants[]` empty, no live or paid resources named by this leaf), so no discovery, cleanup or authenticated absence read applies beyond the process/temp checks above.
- The rerun completed: `check impl-satellite-network: 0` (202 pass, 37 files, 272.87 s) at `check-impl-satellite-network-1794602979399-3659595.log`.
