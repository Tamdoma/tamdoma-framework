# Review A: capture-settle-signal

Base `287a6d5c228e65218c84907efec5166bf1762a59`, reviewed head `635efdf58` (+ test commit `f1f2107fe`). Diff: `unchanged-output.ts` (+102/−5), `deploy-core.test.ts` (+189). Blind initial review.

## Verification evidence

- `check c1234-green: 0` — five criterion tests plus the join-prep emdash test green on head.
- `check c5-deploy-suite: 0` — 573 pass / 0 fail on head.
- `check c4-no-quiet-wait: 0` — no `networkidle` remains in unchanged-output.ts.
- `akrogon verify` green at `635efdf58`.
- Base reds recorded in `plan.md` (T1 deterministic `networkidle` TimeoutError; T3a/b/c unnamed TimeoutError; T2 green on base, red under the `load`-alone deliberate break).
- Implementation note in `plan.md` records the D3 mechanism correction (commit-boundary prune replacing the seq cutoff) with the live repro evidence; reviewed and confirmed against the code and the recorded race.

## Docs

No doc outside `unchanged-output.ts` names the wait mechanism; the file's header comment is updated in the diff. No AREA.md in the diff. No documented behavior changed beyond the file's own comment.

## Findings

### F1 — Fix: `loaded` is not scoped to the current document's epoch

`loaded` is set by `page.on("load")` and reset in `navigate()` before `page.goto`. A previous document's `load` event can fire between that reset and the new document's commit: the nav-away path makes this reachable — width-1's page navigates away mid-settle (the existing "capture resolves past a request the server never answers" shape, `location.href` to a still-loading `/second`), width-2's `loaded=false` then `goto` races `/second`'s late `load`, which sets `loaded` for the wrong document. `settleFor` then skips the `load` wait the locked design requires ("the settle bound covers the whole wait after `goto` commits, the `load` wait and settlement together") and, when the new document's own resources drain before its `load` task dispatches, the two-check sequence can return before that task runs — missing requests the current document's `load` handlers start (the T3b shape).

- Realistic source: the leaf's own nav-away capture path — a page that `location.href`s away mid-capture is already exercised by the existing suite fixture; the away document's `load` landing inside the reset→commit window is the same class of race the srcset fix just demonstrated (~1/50 observed rate).
- Consequence today: the load wait can be silently skipped for a width, so a `load`-listener-started request is never observed and the capture under-records — the unchanged-output gate can miss output the criterion-2/3 contract promises to wait for.
- Hits criterion 3's bound scope (the `load` wait is part of the bounded wait) and the contract "after `load`, the capture settles".
- Repair: epoch-reset `loaded` at commit — `loaded = false` inside `onFramenav` when the main-frame document commit runs the prune (any `load` before a commit belongs to a dead document). The pre-goto reset becomes redundant but is harmless.

### N1 — Nit: commit `635efdf58` message describes the superseded cutoff

The message says abandoned requests "leave the count when the new document's navigation request finishes"; the merged code prunes at the `framenavigated` commit. `plan.md`'s Implementation note records the correct mechanism and evidence. Deferred: permanent history text, no runtime consequence; the durable record (plan note + code comments) is correct. Promotion: none realistic — would require history rewrite for cosmetic gain.

### N2 — Nit: T1 fixture couples to the 390 width constant

`innerWidth <= 400 ? 80 : 2` bakes the WIDTHS constant into page script. A future `WIDTHS` change silently degrades the fixture's base-red property (both widths would ping twice). Deferred: WIDTHS is a design exclusion and unchanged; the test comment documents the coupling. Promotion: a change to `WIDTHS` plus this test going quiet.

### N3 — Nit: `NAVIGATED_AWAY` extends message-substring matching

"Execution context was destroyed" joins "interrupted by another navigation" as a regex over Playwright error text; a wording change in a Playwright release turns a width skip into a hard capture failure. Deferred: the pre-existing code used the same `includes` pattern, the nav-away suite test would fail loudly on a regression, and no event API distinguishes the skip. Promotion: a Playwright upgrade failing the nav-away test.

## Verdict

`fix` — F1 is a reachable correctness defect against the locked settle contract; N1–N3 deferred.
