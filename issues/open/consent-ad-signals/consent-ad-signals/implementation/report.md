---
phase: implement
slot: A
head: af5f643950117ae5c5e38a9727449a8d2090e5f3
verify: green
---

# implement report — consent-ad-signals

## Execution

Delegated mode (`implement: subagents`). Four units from `plan.md`, grouped as planned: wave 1 = U1+U2+U3 (3 workers), wave 2 = U4 (1 worker). Lane base refreshed to `AKROGON_BASE=e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e` at pass start.

## Units and commits

| Unit | Worker commit → lane pick | Check lines |
|---|---|---|
| U1 derivation/schema/mirror/template/docs | `5daff996bc` → `58185cd9f1` | `check u1-consent-jurisdiction: 0` |
| U2 contract owner + pointers + deletions | `094d6961af` → `fda7cac486` | `check u2-grep-dead: 0`, `check u2-grep-owner: 0` |
| U3 verify-consent-lifecycle rewrite | `55c872f6ec` → `f199e416a4` | `check u3-sb-consent: 0`, `check u3-deferred-gates: 0` |
| U4 script-execution consent cases + stub + script | `eb53037632` → `af5f643950` | `check u4-script-gate: 0`, `check u4-simple-banner: 0`, `check u4-consent-ad-signals: 0` (13/13) |

Lane commit `6aa89e64a3` (mine): fixture-defect repair, see R1.

## Proof-command correction (C5)

Recorded in `plan.md` → "Proof-command corrections". The C5 grep gained `--exclude-dir=fixtures`: `CONSENT_AD_SIGNAL_UNSUPPORTED` survives twice inside `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/child-transcript.jsonl`, a committed frozen transcript inside the criterion's own "outside fixtures and tests" carve-out. Corrected command green on the lane.

## R1 — planned-test defect repaired by A (mismatch, not worker scope)

`test/consent-ad-signals/reject-expand-fail/dist/index.html` was runtime-identical to `reject-expand-pass`: the intended fold violation was encoded as `banner(false)` vs `banner(true)`, but `#consent-banner` does not exist when the synchronous head script runs — dead code in both. sa-4 returned a mismatch with instrumented-browser evidence. Fix applied on the lane (`6aa89e64a3`): the stored-reject/differing-scope branch now calls `apply(signals(OFFERED))` — the plan's stated defect "stored reject promoted on scope expand". sa-4's worktree was rebased onto it; `reject-expand-fail` now exits 1 naming `reject_scope_expand` and the suite is 13/13.

## Criterion proof map

- C1 (`ad_signals` record → derived → emitted): `test:consent-jurisdiction` green, 17 cases + doc-marker + template-render checks (U1 log).
- C2 (consent contract owned by consent-lifecycle.md): U2 greps green; `ad_personalization` names only the owner file across subroutines/libraries/docs.
- C3 (verifier proves accept/reject/restore in real browser): `test:consent-ad-signals` 13/13 green under real `blepsis` + Chromium; `test:script-execution-gate` green on the stub.
- C4 (page-level wiring check + mode:none guard): `test:sb-consent-lifecycle` 18/18 green; `deferred-gates-enable` 16/16 green (breakConsent still pends `CONSENT_LIFECYCLE_OPEN`).
- C5 (dead halt + `$us_defaults` gone): corrected grep returns nothing outside fixtures.

## Final

`akrogon verify` → `verify leaf af5f643950117ae5c5e38a9727449a8d2090e5f3: green`. All four worker worktrees removed; lane holds the six commits listed above on top of `e092b7f3a5`.

## check.repair / check.fix round 1

B repaired F2 (accept must queue an `update` command, not just fold to granted) in `0cf4674925`/`975faf5186`, and handed F1 to A. A's check.fix:

- **F1 repaired in `42a855bc8`**: `accept_saved`/`reject_saved` now assert `banner: 'hidden'`; the 10 ads-on fixtures' restore moved onto `DOMContentLoaded` so it reaches `#consent-banner`; one new rewrite case (`accept-pass` page with `banner(true)` on same-scope restore) keeps a broken saved-visibility path failing `accept_saved`. Red before: B's observer `check-review-b-saved-banner-1795023114206` (verifier passed while saved-choice banner stayed visible). Green after: `check fix-f1-consent-ad-signals: 0` (16/16) `implementation/check-fix-f1-consent-ad-signals-1795023867829-1656682.log`.
- Consumer reruns: `check fix-f1-script-gate: 0` `implementation/check-fix-f1-script-gate-1795023891802-1692595.log`; `check fix-f1-simple-banner: 0` `implementation/check-fix-f1-simple-banner-1795023941989-1694088.log` (the earlier afterEach-timeout run was already judged inconsistent by B's green retry).
- plan.md Implementation notes gains the F1 dated line beside B's F2 line.

## Known limitations

- `SCRIPT_EXECUTION_CONSENT_EVAL_FAIL`/`CONSENT_CHOICE_PARSE_FAIL` fire by construction on adapter failure or non-JSON eval output; no dedicated fixture (unchanged from plan — the eval-fail fixture covers the adapter path).
- Post-reload DOM banner assertions are structurally weak on the shipped fixture pages (restore runs before `#consent-banner` parses); saved cases prove persistence via stored `choice` + folded restore.
