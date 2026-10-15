# Concurrent broken-link sweeps

## Case
browser-socket-runtime F1: framework worktrees share XDG_RUNTIME_DIR. Owner reapers remove real runtime directories and intentionally leave broken pm-* links. Two runtime mints can both observe the same missing target before either removes its link.

## Evidence
Review head 69af6896b used statSync followed by unlinkSync. A real-filesystem reproduction with 16 independent processes and 1,000 broken links failed 15 processes with ENOENT. The committed reproduction is browser-owner/runtime.test.ts (0fb06b373). Replacing the final unlink with rmSync(path, { force: true }) in 2797933ba made the same test pass. f34b8aa9c includes it in test:browser-owner and cheap checks. Logs are under issues/open/test-scratch/browser-socket-runtime/implementation/check-repair-f1-*.

## Learning
An existence check cannot reserve a shared directory entry. When another legitimate sweeper can remove the same entry, make the removal tolerate its already-absent state while preserving other errors and the selection rules. Identifying which paths have concurrent owners requires tracing callers, so this is a judgment lesson rather than a blanket ban on unlinkSync.
