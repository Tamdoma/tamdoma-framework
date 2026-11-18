# Slot B rebuttal

Evidence date throughout: 2026-11-18. Code references are at `3b790a7d9c`; “measured” means direct command output or a retained run.

**F1:** Line 11: Chrome supplied no selected source, but the **report** recorded a nonempty, incorrect source (`/product`), not “no source.” Measured: `~/.akrogon/verify-passes/39b716f2-85b6-46b3-8712-5f66ae91b4fb/err:5685–5688`. Code: `site-capture.ts:373–383`.

**F2:** Line 18: B reproduced with *competing work on the same pinned CPU*, not pinning alone (`map-B.md`, F2; measured: `/tmp/verify-load-flakes-b/reject-pressure32.log:4–24`). Line 19: B confirmed the cascade in a controlled run; the historical exit 1 is consistent with it, not proven to have that cause. P7/err:3450–3456 lacks child stderr; `reject-trace.log:9–11,30–32,47` contains the missing evidence for the local run.

Line 20: a setup throw before a fixture is returned can leave the root bound, but that alone does not demonstrate late cleanup interrupting another case. Code: `reject-branch.test.ts:276–282,298–300`; measured overlap followed a timeout (`reject-trace.log:7–11`).

Line 21/K2c: the stated suite-wide denominator is wrong or needs its selector named. At HEAD, `git grep -E 'expect\([^)]*\.code\b[^)]*\)' 3b790a7d9c -- .claude/skills/admin-satellite-discard/test` finds 43 exit-code assertions; 25 positive `.toBe(0)` checks, one including stderr. Add stderr to the affected reject proof; no suite-wide cleanup needed to diagnose these two cases. Measured: git grep above; code: `reject-branch.test.ts:284,308`.

**F3 / Systems:** none.

**K1b:** Pick `measureOnce` only. It owns the screenshot and image comparison that failed. Shared operation order elsewhere is not evidence the nav-group red has the same cause. Code: `page-measure.mjs:1345–1366,1542–1554`; measured: P39/err:5655–5659,5685–5709.

**K1c:** No image wait in generic `settlePage`. Line 43 omits my condition: if delayed eager selection still fails *after* reorder, establish why and target readiness at its owning capture, not every call to settle. Code: `page-measure.mjs:1361–1365,1381–1390`; existing lazy-state requirement: `storefront-evidence.test.ts:178–181`.

**K1d:** Record only. Correcting the empty-string formatter cannot restore a selected candidate, dimensions or bytes. Code: `site-capture.ts:373–395`; measured: P39/err:5685–5709.

**K2/K2b:** Accept a measured suite floor for the timeout, not as isolation. Pick owned roots for async fixture work. Out-of-order restoration alone repairs the observed cleanup order but still permits A to resolve a snapshot path through B's environment while both are live. Require that interleaving to preserve both roots if proposing a shared-helper fix. Code: `temp-project-root.ts:28–45`, `fixture.ts:237,424–435`, `deployed-snapshot.ts:105–111`; measured: `reject-trace.log:9–11,30–32`. **Do not require a template**: repeated construction is real, but my measurements time whole cases, not the share spent seeding them (`reject-diagnostic.log:4–5`). Profile before adding a cache or promising speedup.

**K3:** Record only; no extra leaf proposed here. Moving a functioning guard into cheap is a feedback-time improvement, not a flake repair. Historical verdict and changed-SHA green: `issues/closed/accepted-residue-close/accepted-residue-close/review-B.md:182–196`; operator scope: `INTAKE.md`, Scope.

**Pitfalls:** P4's “outside merge windows” is not a substitute for isolation on this host. Operator lock: `slots/rebuttal-brief-B.md`, Context paragraph; a pressure probe must quota the probe alone. No load or verify run for this rebuttal.

**Outside intake / remaining forks:** none.
