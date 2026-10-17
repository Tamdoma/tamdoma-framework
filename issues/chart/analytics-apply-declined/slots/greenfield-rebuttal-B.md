# Slot B: Greenfield rebuttal

## D1 — Hold

Keep the explicit ga4-direct override in this chart. Rejecting an explicit override is already a behavior retirement even if branch deletion waits. The deciding case is an existing direct site's next build: its valid config would become unsupported. Evidence: **primary code**, `dev-build-astro/subroutines/analytics/apply-config.md:128–142` and `arch-create-analytics-config/subroutines/decisions/container-type.md:33–40`, inspected 2026-10-17. F7 overstates my inventory: the serializer consumes GA4 measurement IDs for GTM tags, which must survive direct-mode retirement. It is not thereby a ga4-direct branch reader (`scripts/serialize-gtm-import.js:114,151,439`, same date).

## D2 — Hold, with the proof boundary retained

Require a published, runnable bootstrap rather than treating container creation as completion. The deciding check is the existing build gate's loader request and container global, not the presence of an ID. Evidence: **primary code**, `dev-build-astro/scripts/verify-script-execution.js:39–46,417–431`, inspected 2026-10-17. F3 correctly keeps empty-container runtime proof pending. Also narrow F2's “only”: my notes excluded a live website URL, not OAuth/permissions for API creation or the web usage context. Evidence: **primary documentation**, Google `accounts.containers.create`, read 2026-10-17, and **primary code**, `arch-create-analytics-config/subroutines/api/resolve-target.md:155–160`, same date.

## D3 — Concede O5 for this chart, narrow its claimed effects

Given A's reported absence of an info-gathering reentry, choose O5 over adding that lifecycle solely for late GA4 creation. It was my stated alternative when the save path was unavailable. Evidence: **primary code**, `arch-create-analytics-config/subroutines/api/check-credentials.md:125–137` and `subroutines/output/write-deliverables.md:141–161`, inspected 2026-10-17, plus A's 2026-10-17 workflow inspection reported in merged F5. O5 adds a real human prerequisite: an intended website URL and access to create the property/stream before build. It moves URL selection earlier rather than eliminating it. Retiring automatic resource creation also removes that supported capability and must be an explicit consequence of choosing O5.

Correct F5's B attribution: today's GTM-only rerun halts for missing GA4 property under F4. Duplicate creation was my risk for a repaired create-missing flow without durable receipts, not current observed behavior. Correct O2's attribution too: I rejected it as the default because it adds an early elected mutation run and OAuth dependency. It need not change Google before an election. O5 avoids both mechanisms, but does not eliminate every rerun concern: the existing fully-configured guard remains (`api/resolve-target.md:127–130`, **primary code**, inspected 2026-10-17).

Paths above are relative to `.claude/skills/`; unqualified subroutine/script paths belong to arch-create-analytics-config.
