# Chart: blepsis-repo

## Destination
`Tamdoma/blepsis` (private until v1 tests pass, then public) is an MIT repo with a fresh first commit holding the current framework browser code renamed to blepsis, its own tests passing without the framework, `blepsis install` linking it into Claude, Codex, Pi and `~/.agents` skills folders, and `blepsis migrate` moving the runtime to `~/.blepsis/runtime`.

## Forks taken
- Name, owner, history, license and builder: chart/browser-core-path/forks/standalone.md
- [install contract](forks/install-contract.md): `blepsis install`, printed removal lines, `blepsis migrate`, private until v1

## Open forks
- none

## Fog
- none. Install proof is install-command's tests. Harness discovery and the profile move have chart probes (forks/install-contract.md). Real logins surviving is an operator cutover check below.

## Spine
Blocking check `test` (`npm ci && npm test`) in blepsis.

| Stage | Owner | Consumed by |
| --- | --- | --- |
| Root `blepsis` entry, no-write `help`/`version`, runtime-dir resolver, `ensureRuntimeDir()` | core-port | install-command, runtime-migrate |
| `blepsis install` | install-command | none |
| `blepsis migrate` and the legacy guard | runtime-migrate | none |

## Cutover (operator, after merge)
1. `./blepsis install` in `/home/ivan/Work/infra/blepsis`, then run the printed `rm -r --` lines.
2. Close the old browser-core Chrome, then `blepsis migrate`.
3. Open a site the dedicated profile was logged into and confirm the login held.
4. Make `Tamdoma/blepsis` public (4a).

## Prerequisites (operator)
- Done 2026-10-01: `Tamdoma/blepsis` created private and empty, cloned at `/home/ivan/Work/infra/blepsis`.
- Done 2026-10-01: registered with akrogon as `blepsis`.
- Done 2026-10-01: blocking checks `test: npm ci && npm test`, `typecheck: npm run typecheck`.
- Done 2026-10-01: setup committed `81f5a97` on `main` and pushed. `akrogon preflight` exit 0.

## Off route
- New browser features. That is the operator's rebuild.

## Territory map
See chart/browser-core-path/slots/map-merged.md.

Handed off 2026-10-01
