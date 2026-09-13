# 2026-09-13: fixture shim needs chmod for PATH spawn

## Case

`hash-and-baseline` (dev-cf-pages-deploy): `test/_helpers/site-fixture.ts` writes a `wrangler` shell wrapper into a fixture `bin/` dir that tests prepend to `PATH` so `Bun.spawn({ cmd: ["wrangler", ...] })` resolves the shim.

## Evidence

The fixture wrote the wrapper with `writeFile` only — mode 0o644, non-executable. A PATH-resolved `execve` on POSIX refuses a non-executable file, so any spawn that actually reaches the shim fails `EACCES`. The leaf added `chmod(shimWrapperPath, 0o755)` after `writeFile`; the deploy suite (50 tests) went green with the shim invoked through `assertWranglerVersion` and the wrangler runner.

## Learning

A test fixture that writes a script meant to be executed via PATH lookup must `chmod` it executable — `writeFile` alone produces a file the OS will not exec. Windows `.cmd` shims don't need it; POSIX wrappers do.
