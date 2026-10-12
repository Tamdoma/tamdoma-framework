# Disavow scope notes, Slot A

Read 2026-10-12 at main c4d58d025. Pick formed before reading B's notes. S = `.claude/skills/test-audit-backlink-portfolio/`.

## Q1. Corroboration
Pick: keep "two independent detector families" and add surge detection as a third family. A target-scope real surge finding (severity high or critical) contributes its `evidence.backlink_rows` referring domains as `detector_id: "patent-surge-detection"`. Reason: #228's 13 `.shop` domains had Ahrefs `is_spam` ([15] high/critical) and a critical surge, but [16] put them in Tier 0 because no seed phrase matched (`S/kit/spam-signals/generic-anchors.md:15`), and the consensus gate only counts [16], [15], [08] (`S/subroutines/analysis/disavow-tail-build.md:178-185`). Surge is time evidence, independent of the vendor flag; the justification stance already names `coordinated-negative-seo-surge` as justified (`S/kit/disavow-rules/disavow-justification-stance.md:41`). Cost: surge findings stop being in-memory only for this gate; the gate reads them; fixtures add a surge+is_spam case and a surge-only case.
Rejected: grow the seed list (chases wording, the next spam batch uses other words); let [15] critical render alone (vendor-only, against the two-family rule). Seed-list sourcing can still grow separately.
Pitfall: a surge window holds every link first seen in those 14 days, including good ones (`patent-surge-detection.md` procedure 5, 11). Surge alone never renders, and a good link with only surge stays out. Severity floor high keeps weak bumps out.

## Q2. Scope and protected domains
Pick: registrable domain from the Public Suffix List including its private section, through the `tldts` package recorded in package.json (skill scripts already import npm packages, e.g. `dev-build-redirects/scripts/redirect-contract.ts`). `foo.pages.dev` stays `foo.pages.dev` because `pages.dev` is a private-section suffix; the six hard-coded suffixes (`disavow-tail-build.md:124`) go away. Protected list: setup records a structured `never_disavow` host list in the manifest beside `disavow_justification` (operator-supplied, plus the target's own hosts from `target_site_tokens`); the single formatter refuses any line that equals or falls under a protected host, and records the refusal in `disavow_summary`. Owner: justification-gate writes it, formatter enforces it.
Rejected: hand-kept host list (goes stale, misses new platforms); operator exact-host allowlist only (every new platform hits an operator).
Pitfall: package PSL age. Record the tldts version in `disavow_summary`; upgrade is a normal dependency bump.

## Q3. Prior-run discovery
Pick: one fixed pattern `^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z(-[0-9a-f]{8})?$` parsed by its prefix, matching old names (`2026-06-08T12-30-20Z`, real client folders) and new ones (`resolve-run-identity.ts:109-112`). Sort by prefix, then suffix. A prior folder name that does not match HALTs naming it, instead of being ignored (`disavow-tail-build.md:213-217`), because skipping it can silently drop old disavow lines from the cumulative file. Same-second ties: both runs are real; HALT `prior-run-ambiguous` stays. The resolver's free-form `runIdOverride` (`resolve-run-identity.ts:125`) is checked against the same pattern, so every name it allows also parses.
Rejected: order by a manifest time (old runs lack the field; pull-handoff's new completion time only exists going forward).

## Q4. Toxic tail domain set
Pick: the toxic tail is what toxicity-tiering produces, Tier 1–3 rows (`toxicity-tiering.md:43`). Findings-consolidate writes their root domains (Q2 function) into `findings.json` as a sorted list; the diff compares prior and current lists. Keeps pull-handoff 5a's four prior reads. Prose pin to `raw/toxic-links-summary.json` (`diff-vs-prior-run.md:58,74`) and the fixture's topicality-only set (`scripts/verify-diff-fixture.py:80-85`) both change to this. Cost: findings schema change through the shared schema check (systemic 2a).
Rejected: counts from the summary (no domain churn possible); topicality flagged domains (narrower than the name says); disavow candidates (disavow stays out of the pack).

## Evidence
better-than-training: files above, read 2026-10-12. Outside: Google Search Console disavow help (most sites do not need it; `domain:` entries) and publicsuffix.org private section; B was asked to cite with dates. No live calls.

## Questions not in the fork
- Should Q1's surge family also need the surge's anchors to be off-topic, to keep a PR spike from pairing with an Ahrefs false positive?
