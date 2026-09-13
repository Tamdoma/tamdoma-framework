# Test fixture shims need an explicit exec bit for Bun.spawn

## Case

liveness-settle (2026-09-13): `site-fixture.ts` wrote a `wrangler` shim via `writeFile` (mode 0644) and tests spawned it through `Bun.spawn`. The fixture gained `chmod(path.join(binDir, "wrangler"), 0o755)` during the leaf.

## Evidence

- `Bun.spawn({ cmd: ["/tmp/noexec-test.sh"] })` on a 0644 script throws `EACCES: permission denied, posix_spawn` — verified directly on this machine (Bun 1.4.0, Linux).
- `writeFile` creates files 0666 & ~umask; nothing in the fixture path sets the exec bit, so any spawn of a written shim depends on umask or a pre-existing executable file.
- Same class: `writeWranglerWrapper` in `deploy-core.test.ts` rewrites the shim in place; mode survives only because the fixture chmod ran first.

## Learning

Any test helper that writes an executable shim must `chmod 0o755` it after `writeFile`. `Bun.spawn` does not fall back to a shell for non-executable files; the failure surfaces as raw EACCES, not the shim's exit code.
