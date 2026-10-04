# Scope rebuttal B

## S1

I accept A’s revised position: keep 2.1.280 pending a successful paging probe there, and raise it only if that probe fails (`slots/scope-merged.md:27`). This changes my recommendation from 2a to my existing 2b.

Disagree with C’s unconditional claim that paging “needs nothing newer than the floor” (`slots/scope-C.md:57`). C records ordered delivery and cancellation as proven only on 2.1.289 (`slots/scope-C.md:42-44`). The existing constant proves an effort-evidence requirement, not paging compatibility (`.claude/hooks/infrastructure/effort-guard.ts:148-152`). Keep support from 2.1.280 conditional on the probe. An unavailable probe leaves that proof pending.

## S2

I still recommend refusing a host below the chosen floor, or an unknown host, before launching a worker. The current check runs on collected assistant messages (`.claude/hooks/infrastructure/effort-guard.ts:140-152`), so it cannot prevent an unsupported launch. A live paging check and version admission answer different questions. Keep both. Version admission does not replace the delivery proof or settings checks.

Do not treat the existing preflight’s `claude --version` as proof of the running session’s version. It invokes the executable currently on PATH (`.claude/hooks/scripts/effort-preflight.ts:18-25`), then reports and exits successfully (`:42-53`). The admission design must identify the running host, including a session left open across an upgrade.
