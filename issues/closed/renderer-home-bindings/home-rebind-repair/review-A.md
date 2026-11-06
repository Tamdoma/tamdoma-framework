# Review A: home-rebind-repair

Base `4da0823d9c`, reviewed head `183c37ff9b` (4 leaf commits). Blind initial review; artifacts read: `plan.md` + Implementation notes, `design.md`, `implementation/report.md`, `brief.md`, `review-B.md` absent at review time.

## Verification evidence

- `check home-rebind-prep-head: 0 implementation/check-home-rebind-prep-head-1793810223583-3241625.log` — 47 pass on head.
- `check home-rebind-instructions-head: 0 implementation/check-home-rebind-instructions-head-1793810224752-3246062.log` — 19 pass on head.
- `akrogon verify` on `183c37ff9b`: `verify leaf 183c37ff9b5d27491597935857638ec1280dd096: green`.
- Worker reports complete (changed files/reasons, tests, limitations, unverified criteria); both worker worktrees removed; no paid launches in this leaf, `check-*` logs consistent with the count (zero).
- Trace checks: `inputs.repair.kind` stays `'design'` (context-build `REPAIR_OWNERS` untouched); `spec.repair.kind` emitted only for rebinds; fenced `SITE_PACKAGE_RULES` blocks byte-identical; `parseHomeDisplay` rejects blank headlines so the literal arm cannot fire on whitespace nodes; `loadSitemap` absence → `ArtifactLoadStop` → tolerated as no `/` route per D7.

## Plan conformance

D1–D5, D7, D8 implemented as written. D6 implemented as state-union-emitted (package or emitted unit + build record + `versionLt`), matching the dated Implementation note: the chrome-migration tests prove the emitted-unit arm covers a redesign on a built package-less site, a case the package-only wording missed. The deviation is recorded in plan.md and bounded to what the old emitted selection already covered.

## Findings

### Nits

- **N1 — Stale membership description in two docs.** `.claude/skills/design-satellite-homepage/SKILL.md` step 6 ("`site_ids` over the designed sites whose build record pins a renderer below the floor; the file keeps every listed member still pending a build at the target") and `.claude/workspaces/seo/satellite-network/runbook.md` line 67 ("over designed sites pinned below the floor; members stay listed until their build record reaches the target") predate state admission: membership is now re-derived per run (package or emitted unit + below-target record), so a member is re-derived rather than "kept", and a never-designed built package site also lists. Consequence today: doc ambiguity only — "designed sites" reads loosely true (a package is a design) and artifact names/shapes are unchanged; no command, runbook step, or consumer is wrong. Deferred as Nit: promoting evidence would be an operator or peer misreading `site_ids` as a keep-list or emitting-only set in a real debugging path.
- **N2 — Same-id collision window can swallow a review request.** If a rebind handoff is outstanding and the site's template later becomes compliant, a pending review request then emits a unit at the same `c<cycle>-r<rev>` id; D5's keep-outstanding rule keeps the rebind file but `consume(requestPath, …)` still stamps the review request consumed at that revision. Reproduction needs an out-of-band template edit between the rebind's emission and save (normal prep runs never write `templates/`); consequence bounded to one refiling of the review request. Deferred: plan R2 accepted a bounded desync window in this family, no realistic in-pipeline source found.
- **N3 — Dead assignment `reasons = rebindReasons`.** Set for the rebind before routing; the only consumer (`blockedRows`) is unreachable on a rebind since the allowance block skips `kind === 'rebind'`. Cosmetic, no behavior.

### Doc check

Changed-behavior docs were inspected (SKILL.md step 6, runbook row, `chrome-copy-instruction.md` renderer-1.12 note — the last stays accurate under membership-by-name); N1 records the ambiguity found. No `AREA.md` files in the diff.

### Report audit

Report runs the planned test commands through `akrogon run-check` as `plan.md` names them; green runs are on the committed head after the last change (`183c37ff9b`); no planned test skipped or filtered; the recorded proof deviation (emitted-unit arm) is in `plan.md` Implementation notes with the red-run citation (`check-home-rebind-prep-final`).

## Verdict

**nits** — all four done-criteria proven on head; three deferred Nits above.
