# Re-open cut rule rebuttal (slot C)

Rebuttal to `issues/chart/lean-tests/slots/reopen-cut-merged.md` (disagreements and position updates only; verified against `origin/main` `3b481fb0de`).

## Agreed facts / Agreed picks / Sources

none. *(Accepting F5's live 10–11 min verify wall and lane bottlenecks over my older `map-merged.md` 447s number; adjusting X6 accordingly.)*

## Disagreements (X1–X7)

- **X1 · How deep (two lines):**
  - **Example on `origin/main`:** `.claude/skills/arch-differentiate-satellite-anatomy/test/contact-fallback.test.ts` — `'contact-forms-take-a-message criterion 5: the fallback skips a no-message profile at the front of the catalog'` mutates an in-memory catalog array to test one narrow fallback edge case, so D's per-case rule keeps it (along with ~400 similar helper files, yielding only a 10–20% cut), whereas whole-file importance pruning deletes it outright.
  - **Accepted from D:** Inside multi-concern files that *do* survive on a critical-path/N3 keep reason (e.g., deploy or hook-guard files), cut redundant step checks in favor of one end-to-end journey case rather than keeping 50 low-value siblings beside 1 critical case.

- **X2 · Catchers:**
  - **What is wrong:** A and B keep all 35–44 `C`-flagged catchers protected as a blanket class.
  - **Evidence:** On `origin/main`, `.claude/hooks/tests/effort-guard-export.test.ts` (74L, `C`-flagged) only tests scratch-receipt export for a dev benchmark helper (`effort-guard-root`), not a production failure boundary; 22 of 35 `C`-flagged catchers are non-risk helpers that broke once during a refactor.
  - **Change wanted:** Move to D's scoped rule tightened to critical paths: protect only the 13 risk-flagged catchers (and specific critical-path regression cases), and audit the 22 non-risk catchers under Q1a.

- **X3 · Walk-control replays:** none. *(Conceding to A, B, D after inspecting `origin/main` `.claude/skills/design-satellite-homepage/test/replay-no-design.test.ts` [calls `run-satellite-live-replay.ts`] and `.claude/hooks/tests/satellite-replay-fetch-trap.test.ts` [guards network-hermeticity preload]: leave walk-control replays under lock `2a` until `lean-walk-control` replaces them.)*

- **X4 · Renderer sweep:** none. *(Note: `renderer-sweep-trigger` already keeps `record-expectations.test.ts` and `site-address-binding.test.ts` [2 files, 609L] out of normal merge verify, so auditing them saves zero normal-merge wall time.)*

- **X5 · Merged areas:**
  - **What is wrong:** D leaves the 4 merged audits untouched, and B runs only a ~22-file script list over them.
  - **Evidence:** Those 4 merged leaves still leave **272 files / 94.7k lines** on `origin/main` (**176 non-emdash files / 65k lines** in `satellite-plan`, `satellite-chain`, `satellite-render`), because they ran under the old 9%-yield rule (F1, F2). Skipping 176 non-emdash files caps the cut across the entire satellite surface.
  - **Change wanted:** Run **one fast `<=60m` Q1a whole-file keep-list leaf** over the 176 non-emdash survivors of the 3 merged satellite audits; leave `emdash`'s 96 files pending N1.

- **X6 · Suite goal:**
  - **What is wrong:** My earlier 90s median target ignored F5's slowest-lane wall (`test:emdash-conversion` 611s, `test:satellite-network` 383s), and D is right that a hard file-count deletion quota risks cutting protections.
  - **Change wanted:** Adopt **B's 6-minute verify target via splitting the two slowest lanes** plus the **60m implement time-box**, and keep file count (`<=400` after `lean-tests`, `<=200` after `lean-walk-control` + N1) as a reported check-in metric rather than a hard quota.

- **X7 · `hook-guard-test-audit`:** none. *(Note also `lean-check-classes` `classes` `4a` already asked to hold `hook-guard-test-audit` until its deleted-check skip list lands, reinforcing stop-and-re-brief once the operator approves.)*
