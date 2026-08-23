Archived: imported into anonymizer-pipeline-integrity/anonymize-stylesheet-invariant on 2026-08-23
# Seeded Issue

## User Intent Snapshot

**Requested change:** Correct the DOM-anonymizer's post-anonymization stylesheet check so it verifies that every stylesheet a page actually references resolves, instead of hard-requiring that at least one *external* `<link rel="stylesheet">` exist — so a page whose CSS is legitimately delivered fully inline passes verification.

**Outcome sought:** A build that inlines all of its CSS into `<style>` (a first-class, framework-supported delivery mode) can be anonymized and pass post-verification, rather than being falsely reported as having lost its stylesheets.

**Why this matters now:** A real satellite-network run needed to inline CSS to resolve a downstream audit render-transport problem, but the anonymizer's post-verification refused every fully-inlined page with `no active stylesheet link`, foreclosing that route entirely and forcing a different, heavier fix. The check treats "has an external stylesheet link" as if it were "the page's CSS is intact," which are not the same thing.

## Observed Symptom

During `per-site-dom-anonymize`, post-anonymization verification failed with `VERIFY_FAILED` on the `stylesheets_resolvable` check, detail `no active stylesheet link`, for pages whose CSS had been fully inlined into a `<style>` element (no external `<link rel="stylesheet">` remaining). The anonymizer had not removed or corrupted anything — the page's CSS was present and would apply identically in a browser — yet the guard halted the whole network run because it found zero *external* stylesheet links to resolve.

## Expected Behavior

The post-anonymization stylesheet check should assert the true invariant it exists to protect: **every stylesheet the page references still resolves after anonymization** — no `<link rel="stylesheet">` left dangling to a path that no longer exists under dist. A page that references no external stylesheet because its CSS is inlined has nothing to dangle and should pass. The presence of an applied inline `<style>` (or an external link that resolves) both satisfy "the page's styling survived anonymization"; the check must not demand that the external form specifically exist.

## Violated Intent

- The check's purpose is to catch anonymization *breaking* stylesheet references (e.g. a rename that leaves a `<link href>` pointing nowhere). Its implementation instead enforces a stronger, unintended precondition: that at least one external, locally-resolvable stylesheet link must exist on every page.
- "Stylesheets are intact" is conflated with "an external stylesheet link is present." A fully-inlined page satisfies the first and fails the second, so a correct, styled deliverable is rejected as broken.
- A legitimate, framework-supported CSS delivery mode (full inlining) is made unusable by a downstream verification step that was never meant to constrain how CSS is delivered.

## Why This Is Systemic

The guard lives in the shared, reused DOM-anonymizer post-verification surface that every anonymized page on every satellite-network run passes through. It is not scoped to one site or one build. Any build configuration that yields a page with no external stylesheet link — full inlining by choice, or the build framework's own size-threshold inlining that can eliminate the last external link on a small page — reproduces the false failure by construction. Because a single failing page halts the whole network run, the blast radius is the entire network, not one page. The defect recurs from the check's shape, not from operator action.

## Broken Systemic Contract

Post-anonymization verification promises: "anonymization preserved the page — every reference the page makes still resolves." The `stylesheets_resolvable` guard breaks that promise by inverting it into an existence requirement: it fails when *no* external stylesheet link resolves, rather than failing only when *some* referenced stylesheet does *not* resolve. An absence of external references (all CSS inline) is not a broken reference, but the guard cannot distinguish the two.

## Scope Of The Problem

In scope (systemic): the `stylesheets_resolvable` post-verification check's contract — it must pass a page whose referenced stylesheets all resolve (including the vacuous case of zero external references with applied inline CSS), and fail only on a genuinely unresolvable stylesheet reference.

Out of scope: the downstream audit render-transport fix that the inlining attempt was trying to serve (tracked separately as the audit render-transport seam); any change to how the build phase decides to inline CSS; the other post-anonymization checks (generator fingerprints, source-asset references, class hashing, artifact schemas), which are unaffected.

## Recommended Direction

- Redefine the check as "no page has an unresolvable stylesheet reference": collect each page's `<link rel="stylesheet">` hrefs, and fail only if a **local** one does not resolve beneath dist. A page with zero external stylesheet links passes.
- Treat an applied inline `<style>` as a first-class satisfier of "this page is styled," so the check never requires the external form to exist. If the check should still assert that a page is *not styleless*, gate that on the union of (resolvable external links) OR (a non-empty inline `<style>`), not on external links alone.
- Keep the genuine failure mode intact: a `<link rel="stylesheet" href>` pointing at a local path that does not exist beneath dist must still fail (that is a real anonymization breakage), including when it is the only stylesheet reference on the page.
- Document the post-anonymization checks and their contracts in the anonymizer skill surface so consumers can learn which delivery modes are supported without reverse-engineering the verifier.

## Acceptance Criteria

- A fully-inlined page (all CSS in `<style>`, no external `<link rel="stylesheet">`) passes post-anonymization verification.
- A page whose only `<link rel="stylesheet">` resolves to a real file beneath dist still passes.
- A page with a `<link rel="stylesheet">` pointing at a non-existent local path still fails, with a detail that names the unresolvable reference — including when it is the sole stylesheet link.
- A page that is genuinely styleless (no resolvable external stylesheet and no applied inline `<style>`) is still reported, distinctly from the fully-inlined case.
- The check no longer emits `no active stylesheet link` for a page that carries applied inline CSS.

## Constraints And Exclusions

- Do not weaken detection of dangling external stylesheet references; the fix narrows the failure condition, it does not remove it.
- Do not change build-phase inlining behavior or any other anonymizer transform to accommodate this check.
- Do not couple this to the audit render-transport issue beyond noting the shared originating run; the two are independent contracts.

## Sanitized Evidence Summary

During DOM anonymization, the post-anonymization stylesheet-resolvability check rejected pages whose CSS was fully inlined, reporting them as having no active stylesheet link and halting the network run — even though the pages were correctly styled and referenced nothing unresolvable. The check requires at least one external, locally-resolvable stylesheet link per page, so it conflates "the page references only inline CSS" with "the page's stylesheets are broken," rejecting a correct deliverable and foreclosing a supported CSS delivery mode.

## Grounding Anchors

- .claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts
- .claude/skills/dev-anonymize-dom/SKILL.md
- issues/config.yaml

## Doc/Code Tensions

- The anonymizer's post-anonymization checks (including `stylesheets_resolvable`) are defined only in `verify-post-anonymization.ts`; `SKILL.md` does not enumerate them or their contracts. A consumer cannot learn from any doc that a fully-inlined build is unsupported by verification — the constraint exists only implicitly in code.
- The build layer supports inlining CSS (framework build config can inline stylesheets, including a size-threshold "auto" mode that can eliminate a small page's last external link), while the downstream anonymizer post-verification hard-requires an external stylesheet link — the two layers disagree on whether an inline-only page is a valid deliverable, and no doc reconciles them.
