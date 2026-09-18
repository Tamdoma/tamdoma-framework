# 2026-09-18: real-subprocess fixtures must capture Bun.spawn at module load

## Case

`go-live-public-resolution` added a `tlsFixture` helper to `dev-cf-workers-deploy/test/deploy-core.test.ts` that generates real CA/server certificates by spawning `openssl`. The same test file stubs `Bun.spawn` globally inside `installWranglerDeploySuccess`/`installLiveBringUpStubs` to fake wrangler, and `afterEach` restores it.

## Evidence

- `deploy-core.test.ts`: `const realSpawn = Bun.spawn` at module top; `runOpenssl` uses `realSpawn(["openssl", ...])`.
- Stub sites: `installWranglerDeploySuccess`/`installWranglerDeployFailure`/`installLiveBringUpStubs` replace `Bun.spawn` per test; `afterEach` restores `originalSpawn`.
- If `tlsFixture` ran while a wrangler stub was installed, openssl args would hit the stub's fake `{stdout, exited}` shape and produce garbage certs or silent success with no files.

## Learning

In suites that stub `Bun.spawn` per test, any fixture needing a real subprocess (openssl, git, compilers) must bind the real `Bun.spawn` at module load — before any stub installs — and use that binding, not `Bun.spawn`, at call time. Same class as the chmod-0755 shim lessons: fixture subprocess plumbing is the fragile seam, not the assertion.
