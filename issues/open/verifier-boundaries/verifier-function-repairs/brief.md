# Brief: verifier-function-repairs

## What
Four verifier repairs, plus form verdicts that stop blocking:
- #166.2: one shared file-to-route projection, built from the build format and the deployment URL policy, feeds both the sitemap verifier and meta-slice.
- #170.1: consent and loader detection finds real loader and consent operations, not strings.
- #170.2: script bodies, style bodies and HTML comments are not copy.
- #174.2: poster, video `src` and `source[src]` are covered with their own media kind and binding.

These verdicts stop blocking and go to the rendered review as findings:
- Check 5 strict failure.
- `SITEMAP_UNNECESSARILY_SPLIT` and flat-file exclusivity.
- Consent regex presence.
- Media filename heuristics.

Check 6 stays warning-only. Content survival, sitemap coverage and URL consistency keep blocking.

Every repaired verifier reads built output only through dist-root-binding's `inputs.dist_root`.

## Why
#166, #170 and #174 come from consumer builds where correct sites failed on form or string matches, while some real gaps went unseen:
- A selector containing `gtm.js` counted as a loader.
- Script bodies counted as copy.
- A split sitemap failed.
- Video posters were ignored.

## Done-criteria
1. One projection maps every built HTML file to its URL for both a directory-format and a file-format build. The sitemap verifier and meta-slice both use it, and their URLs agree with the deployment URL policy.
2. On a built page, a mere mention of `gtm.js` or `gtag('consent'` (the `thank-you.astro:31` case) is not detected as a loader or consent operation. The dynamic kit loader is detected.
3. Text inside `<script>`, `<style>` and HTML comments neither counts as copy nor causes a missing-copy failure. Visible copy still does.
4. A built `<video>` with `poster`, `src` and `<source src>` is covered with its own video media kind and binding, never as an image, and a missing poster binding is reported.
5. A build that only breaks Check 5 strict form, splits its sitemap without need, lacks the consent regex while having a real `[data-consent-accept]` binding, or uses non-matching media filenames passes these verifiers with review findings. A build that loses content, misses a sitemap route or has inconsistent URLs still fails.
