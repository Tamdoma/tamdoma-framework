# Review A: candidate-binding-check

Base: a1805af10e1013460b5c0891f6a5ec7373049cc8
Reviewed head: a27b6b262
Verdict: fix

## Verification evidence

- `bun run hooks:selftest` — 2278 pass / 0 fail (includes composition-spine.test.ts, 28 tests).
- `bun run hooks:parity` — 23 pass / 0 fail. `bun run contracts:verify` — `contracts: ok`.
- `bun run test:section-required-fields`, `test:extract-template-family`, `test:n1-content-source`, `test:composition-rules`, `test:canonical-section-coherence`, `scan-section-shape-alignment.test.ts` — all pass.
- Gate-12 CLI invocation as documented (`check-candidate-bindings.js <composition> <content-root> <component-map> <ia>`) against the committed recording: exit 0, no findings.
- Live probe of `broken-relation`/`unbound-unit` on a synthetic gallery+price-table inventory: caption crossing and dropped price row both produce `broken-relation` findings — mechanism works, but see F1 (untested).
- Probe of `refValueResolves` on `tel:`, `mailto:`, `https:` links: all three emit `unresolved-ref` — see F2.
- `Test-Change` trailer audit: every M/D path under `test|tests|fixtures` segments or `*.test.*` in `a1805af10...HEAD` is cited in a trailer — clean.
- Recording `meta.json`: `captured_at` 2026-10-08, `claude_version` 2.1.293, `revision_hint` c3495daed, `launch` carries model/effort/skipPermissions/prompt; stage-5 stage-table row is `real`; `_composition-notes.md` shows Gate 12 ran inside the recorded session (exit 0).

## Findings

### Fix

- **F1 — Criterion-named check rules have no test.** Brief criterion 3 names "binds gallery captions to the wrong images" and dropping a price/service pair; criterion 4 names link-CTA label+target pairing. The stage-5 describe covers `unbound-unit`, `blank-shown`, `n1-unresolved`, `props-misfit`, `unresolved-ref`, and the form-CTA fake-href — but no `broken-relation` case exists anywhere, and the link-CTA label branch is dormant because fixture `componentProps` marks no prop `required`. Realistic source: the spine test itself — a refactor that removes or breaks the `caption-of` crossing branch or the `LABEL_PROP` pairing leaves every existing test green while the named criterion fails. Consequence today: a done-criterion outcome with no test that would catch its failure. Hits criteria 3 and 4. Evidence: `git grep broken-relation .claude/hooks/tests/` finds only the rule name in comments; my probe above proves the code path exists and works, so only the test is missing.

- **F2 — `refValueResolves` rejects `tel:`, `mailto:`, and external `https:` links as `unresolved-ref`.** `candidate-binding.js` `refValueResolves`: `EXTERNAL_SCHEME` → false and `//`-scheme → false for non-media values. Realistic source: real writer content — a plumbing business writer file whose CTA section links `[Call now](tel:+12025551234)` (this fixture family is a plumbing business; phone CTAs are the norm) or an outbound `https:` citation fails Gate 12 at composition finalize, HALTing a valid composition. Consequence today: the design-time check blocks designs for link kinds the brief does not name unresolvable at this stage — design stage 9 (action-function-checks, phone/email matching) and the canonical validator Gate 5 already own scheme/destination semantics; this stage's rule is "a link, asset or path does not resolve" (resolvable = resolvable target), and `tel:`/`mailto:`/external https have no resolvable target in the IA set but are valid link classes the writer may emit. Hits criterion 2 (a link that does resolve is failed). Smallest correct change: `refValueResolves` passes `tel:`/`mailto:`/`sms:` and external `https?://` URLs (defer semantic match to stage 9), keeping `javascript:`/`data:`/`..`/`//` rejections and the internal-route membership check. If B judges external links deliberately out-of-scope-unresolvable for this stage, downgrade — but the current behavior as written is a HALT on ordinary writer output.

### Nit

- **N1 — Undocumented finding rules.** `composition-validator.md` Gate 12 lists six rules; the CLI also emits `binding-missing` and `error` (authority-parse) lines. Deferred: behavior is correct (HALT on any finding); evidence to promote: a reviewer-or-repair agent needing rule semantics from docs alone.
- **N2 — Lane-scoped consumer name persists.** `capture.ts` `CONSUMER` is `consumer-u4`, tied to this worker's run; a future leaf re-running capture inherits the name. Deferred: functional; evidence to promote: a second lane colliding on the name.
- **N3 — `revision_hint` skew.** `meta.json` records HEAD at capture time (pre-my-fix commit) though the captured `.claude` reflected the final tree. Deferred: provenance hint, not a machine check; evidence: anyone bisecting recordings by `revision_hint` would land one commit early.
- **N4 — Bare-string `shared_with` mode cannot certify sibling coverage** (module's own limitation note): frag-referenced sources then skip `unbound-unit`. Deferred: CLI and spine test always supply sibling objects; promote when a consumer calls `checkBinding` with id strings only.
- **N5 — `pageArg` routes include the raw member slug** in addition to real routes, mildly over-permissive route membership in the test harness. Deferred: only widens the test-side route set; promote if a test needs `/<slug>/` to be unresolvable.

## Docs check

`design-create-compositions` docs name the changed surfaces (binding shape, Gate 12, required-means-shown, CTA rule) and match the module's actual interfaces — verified against committed code. `dev-build-astro` §G and coverage Step 4.1 correctly defer to `binding.shown`. No `AREA.md` in the diff. No human-facing doc beyond agent docs references the retired §G table (grep-verified).
