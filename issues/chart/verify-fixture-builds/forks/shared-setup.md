# Shared setup in the emdash tests

## Question

1. What does V2 share, decided on what evidence, and where does the code live?

### Carries

- Signposts 1a-5a. Plan slots/plan-final-shape.md `## After the final check` items 5-6. Map slots/map-merged.md and rebuttals.

## Findings

- No emdash test builds an untouched fixture twice. The build bakes a per-port origin (B, C, D).
- Measured cost (B): about 36 heavy tests in 11 files hold 71% of emdash test seconds (crawl-compare, static-parity, import, fill-local, spine...). C: 13 files run the copy, `write-profile` (`bun install`), `build-seed` and `fill-local` chain, and `fill-local` boots `astro dev` to seed state. `write-profile.test.ts` alone (0.8 s a test) does not measure that chain (C, D). emdash-kit: 264 of 269 s are in three files testing the boot code itself; the install share is unmeasured (B).
- Sharing already works inside a file (`add-offer.test.ts` `beforeAll`) (B).

## Charting proofs

Budget: none (no paid launch; local commands only). Identity: local user ivan, logged-in user systemd manager. Date 2026-12-05.

- `systemd-run --user --scope --slice=akrogon.slice --quiet -- sh -c 'bun -e "let x=0;for(let i=0;i<2e8;i++)x+=i"; cat /sys/fs/cgroup$(sed -n "s/^0:://p" /proc/self/cgroup)/cpu.stat | head -1'` (from /tmp): exit 0, printed `usage_usec 154427` and scope `/user.slice/user-1000.slice/user@1000.service/akrogon.slice/run-p1066625-i59741461.scope`. Version: systemd user manager on this host, bun 1.4.5. Cleanup: the transient scope ends with the command. Limits: proves a command reads its own scope CPU before exit inside akrogon.slice; does not prove numbers under load or inside an akrogon run. C (forks-final-check-C.md) observed that the scope's CPUUsageNSec is gone a few seconds after exit, so the read must happen inside.
- `bun -e 'const p=Bun.spawn(["sh","-c","bun -e \"let x=0;for(let i=0;i<2e8;i++)x+=i\""]); await p.exited; console.log(p.resourceUsage().cpuTime)'`: printed user 149882, system 1989, total 151871 microseconds, so waited grandchildren count. Limits: detached children that are not waited (startLocalEmDash `detached: true` + `unref`) are not counted (C).
- Status-preserving form (D, leaf-review-D.md F5): `systemd-run --user --scope --slice=akrogon.slice --quiet -- sh -c 'bun -e "process.exit(3)"; rc=$?; cat /sys/fs/cgroup$(sed -n "s/^0:://p" /proc/self/cgroup)/cpu.stat | head -1 || exit 99; exit $rc'`: printed `usage_usec 5882`, exit 3. Limits: as above.

## Taken

A's pick under Full autopilot, 2026-12-05: one leaf, `emdash-shared-setup`, that measures first and changes only what the measurement shows.
- Measure on surviving tests after the trims. Per heavy file in the emdash lanes and emdash-kit: time per phase (copy, install, convert, fill, build, server, crawl), and which setups have identical immutable inputs across tests and files.
- Share a setup only when two or more consumers read the same immutable result. Two ways: inside a file (`beforeAll`), or across files in one lane through a per-run snapshot in `$TMPDIR`, built once under a lock and copied privately to each consumer (C). Mutable state, servers, ports, `.wrangler/state` and per-origin `dist` are never shared (B, C, D).
- Whether a measured saving is worth the change is the implementer's recorded choice. Reasons go in the report and B reads them (standing-design model-choice line). The door sets no number. If nothing qualifies, the leaf reports that and changes no product or test code.
- Code lives in test helpers and test files only, never in shipped kit code (signpost 4a).
- Rejected: a cross-lane build cache (separate processes, per-port builds, no measured saving); two leaves (C first proposed two, then agreed to one).
- Blocked by: emdash-trim-area (owns the files), site-build-trim-area (owns dev-build-astro tests incl. emdash-kit), verify-lane-split, verify-collapse (rewire the lanes), verify-lane-ledger (per-lane CPU and run frequency under signpost 5a).

Correction 2026-12-05 (A, after the focused check: slots/forks-final-check-B.md, -C.md, -D.md):
- Owner: `dev-build-astro/test/emdash-kit/` belongs to `emdash-trim-area` (its design lists the 18 files). `site-build-trim-area` is dropped (B, C, D).
- Blocked by: `emdash-trim-area` and `verify-lane-ledger` only. The ledger already waits for verify-lane-split and verify-collapse (D). File overlap with `hook-lane-trim-area` (`_shared/libraries/fixture-install`) is not a dependency.
- Data: the measure step reads ledger rows when present, otherwise the 398-land would-skip estimate (emdash 51-68%) (B, D).
- Pass line: after the phase measurement and before any code change or paired proof run, the implementer writes the minimum median CPU-seconds saving in plan.md. Without a duplicate worth it, the leaf stops with no change. The check confirms that order (B, C, D).
- Cache dir: a cross-file snapshot is written only into a per-run directory with a cleanup owner: akrogon's `$TMPDIR` when `AKROGON_RUN` is set, or a directory the proof wrapper creates and removes. Without an owner, cross-file sharing is off. `process.on('exit')` does not run under `bun test` (C). The proof wrapper gives each measured run a fresh `TMPDIR` (B).
