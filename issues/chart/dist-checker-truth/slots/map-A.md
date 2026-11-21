# Map, slot A: dist-checker-truth

Framework main 1102819a59, read 2026-11-21. Probe: scratch `scanHtml` calls on the walker at `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (scratchpad probe.js, deleted after the map).

## System view

Three built-output checkers each report a correct site as defective. Each false finding becomes residue the operator accepts at every finalize (#755, #764 block `development-page-assembly-finalize`; #756 is a review line). The builder cannot repair any of them inside its ownership: #755 statutory wording is fixed, #756's wiring is already correct, #764's comment comes from the kit. The inflow is the checker, not the producer, in two of three cases, and in the third (#764) the checker's own contract says it should not have fired.

## F1 #755 italic-leak on `(*)` markers

- Evidence (better-than-training, walker `LEAK_PATTERNS` italic-leak, probe 2026-11-21): `<li>Datum narudžbe (*)/primitka (*)</li>` gives two `italic-leak`. CommonMark 0.31.2 flanking rules (spec.commonmark.org, emphasis section) make a `*` between `(` and `)` both left- and right-flanking, so a markdown renderer would emphasize `)/primitka (`. Flanking cannot separate the cases.
- Pick: a `*` whose neighbours are a matching bracket pair (`(*)`, `[*]`) is a literal marker, never an emphasis delimiter. One right answer: no writer means to emphasize the text between a `)` and a `(`. Cost: none known.
- Rejected: require a letter or digit after the opener and before the closer (misses `*"Quote."*`, a common real leak); a per-site allowlist (new acceptance path, 4a); producer-side entity encoding of escaped `\*` (`decodeEntities` erases it, and it would need a rehype step on every site).
- Pitfall: the same rule must hold for both callers (dev-build-astro and dev-create-pitch import the one walker; the fix sits in the walker only). Removed by placing it in `LEAK_PATTERNS` and proving through `verify-markdown-leak.js --self-test` fixtures with one real-leak case still failing.

## F2 #756 `hasDataConsentReject`

- Evidence (better-than-training): `verify-script-execution.js` `hasDataConsentReject` accepts only a `StringLiteral` equal to `data-consent-reject` and prints a review-only `CONSENT_LIFECYCLE_OPEN`. It was added in `issues/closed/consent-ad-signals/consent-ad-signals/implementation/brief-4.md` item 1. The leaf's own design (`issues/closed/consent-ad-signals/consent-ad-signals/design.md`, "Proof is behaviour, not source patterns") rejected "literal prescribed snippet with static checks (E F4: behavioural proof needs no literal pin)" and says with `ad_signals` absent or false "nothing more is required, so installed sites without a reject marker or restore call still pass (lock 5a)". With `ad_signals: true` (`adsOnConsent`), `CONSENT_REJECT_EXPRESSION` clicks the control and `assertConsentCase('reject')` proves all-denied and a hidden banner.
- Pick: delete `hasDataConsentReject` and its print. What already catches an unwired reject: the behavioural reject case where it matters (ads on); where ads are off a missing reject leaves the deny-first default, which the design accepted. Removal over adding (4a).
- Rejected: accept the bracketed selector too (keeps a source-pattern pin the design rejected; the next valid form, `dataset.consentReject` or a shared helper, re-opens the same false line); move the marker check into `verify-consent-lifecycle.js` (new check).
- Pitfall: a test or doc that expects the line. None found (`grep` for the function name and message outside the script, 2026-11-21). The leaf's proof is a fixture with the selector form that no longer prints the line, plus the existing consent-ad-signals reject cases still red on a broken reject.

## F3 #764 kit OptimizedImage comment

- Evidence (better-than-training): `markdown-leak-walker.md` Contract says "Raw `<!-- -->` comments in dist source are skipped by the tag splitter, so only visible or entity-escaped comment text is flagged." `scanTextSegments` splits on `/<[^>]*>/`, which ends a raw comment at its first inner `>`. The USAGE NOTES hold `<OptimizedImage ... />`, so the tail and `-->` are scanned as text. Probe: a raw comment with an inner `>` gives `html-comment-leak`; one without gives nothing. The finding contradicts the walker's own contract.
- Two producers of the false finding: the walker's tag splitter (checker) and the template's shipped notes (kit). Pick both, as two outcomes:
  - Walker: treat a raw `<!-- ... -->` as markup and skip it whole before text scanning, as the contract states. This also makes every older site's copy pass without a re-copy, so signpost 6a's re-copy line has nothing to name (no failing finding remains).
  - Kit (lead-agent decision 1, kept): USAGE NOTES become `{/* ... */}`. Checked: the notes hold braces but no `*/`. Done when proven by `test:remote-image`, which already builds a fixture page importing the real kit template with `astro build` (`dev-build-astro/test/remote-image/run.js`, in `framework:verify:rest-d`).
- Recorded only (seed Not in scope): `pattern-layout-template.astro` holds 19 template-body HTML comments and `pattern-page-template.astro` 8. After the walker fix none is a gate finding.
- Pitfall: skipping raw comments must not hide escaped comment text (`&lt;!--` in visible text). The probe shows that case is a text segment and stays flagged; a fixture keeps it red.

## F4 Recording families

No recording under `.claude/hooks/tests/fixtures/` holds the template's USAGE NOTES text, `hasDataConsentReject` or the italic pattern. `gate-route-binding` recordings name `verify-markdown-leak.js` as a gate command only; the commands do not change. No re-record is owed.

## F5 Overlap

No open leaf brief or design names markdown-leak, verify-script-execution, consent reject or OptimizedImage (grep of issues/open, 2026-11-21).

## F6 Split

Three seeds, four independently checkable outcomes: walker bracket marker (#755), walker raw-comment skip (#764), kit notes (#764), reject pin removal (#756). One issue per seed keeps one completion owner per GitHub identity; #764's two outcomes can be two parallel leaves of one issue. No blocked-by.

## Open questions

- Q1 Is the walker raw-comment skip inside #764's scope, given its Done when names the leak gate? A's view: yes, it is the false check itself (4a), and the Not in scope line excludes only a no-comment check on kit templates.
