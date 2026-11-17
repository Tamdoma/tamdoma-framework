# `return` inside `finally` swallows an exception from the function under test

Case: checksum-registry-io review. The test helper `countRegistryReads` in `.claude/hooks/tests/checksum-utils.test.ts` wraps `verifyAll()` in `try { fn() } finally { ...; return count; }`; a `return` in `finally` overrides a pending exception, so a throwing `verifyAll` would report a read count instead of failing on the error.

Evidence: review-A.md N1 and review-B.md Nit on the same helper; harmless there because `verifyAll` does not throw and a sibling test asserts the full result shape.

Learning: in a test helper that wraps the unit under test, compute the observed value in `finally` but `return` it after the `try/finally` block, never inside `finally` — a `return` (or `throw`) there replaces any in-flight exception and turns a crash into a plausible-looking result.

Applied 2026-11-17 by biome.json recommended rules (lint/correctness/noUnsafeFinally) with `bun run lint` in framework:verify:cheap: return or throw in finally is refused
