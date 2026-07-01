# Seeded Issue

## User Intent Snapshot

While QAing GA4/GTM through GTM Preview on a framework-generated site, the
operator hit a Content Security Policy console error that blocked GTM's own
debug badge stylesheet. They want the framework — not just the one exposed site
— fixed so every generated GTM build ships a CSP that permits GTM's tooling.

## Observed Symptom

On a framework-built site with a GTM container, opening GTM Preview / Tag
Assistant raises a CSP violation: the GTM debug badge stylesheet
(`https://www.googletagmanager.com/debug/badge.css`) is refused because
`style-src` (used as the fallback for `style-src-elem`) does not list the GTM
origin. The console reports the stylesheet load as blocked by the `style-src`
directive.

## Expected Behavior

A GTM-enabled build should produce a CSP whose `style-src` permits the
stylesheet resources GTM's own tooling loads — specifically the preview/debug
badge served from the GTM origin — so analytics QA through GTM Preview is clean
and free of CSP violations.

## Violated Intent

The analytics CSP-hint generator's stated job is to tell build skills which
domains to whitelist for the configured providers, across the directives those
providers actually need. It enumerates source domains for `script_src`,
`connect_src`, and `img_src`, but it has no `style_src` class at all. GTM loads
an external stylesheet, so its stylesheet origin is structurally
unrepresentable in the sanctioned hint output, and every consumer inherits a
CSP that omits it.

## Why This Is Systemic

The gap lives in the shared analytics CSP-hint subroutine consumed by all
GTM/GA4/Clarity builds, not in one site's header file. Any site the framework
builds with a GTM container and a restrictive `style-src` will block GTM's
preview badge stylesheet. The single site that surfaced the error is incidental
evidence, not the scope.

## Broken Systemic Contract

The CSP-hint contract promises complete provider-domain coverage but models
only three directive classes (`script_src`, `connect_src`, `img_src`).
Third-party stylesheet sources governed by `style-src` / `style-src-elem` are
outside the model, so a provider that loads an external stylesheet cannot be
whitelisted through the sanctioned hint path — the coverage promise and the
delivered coverage diverge.

## Scope Of The Problem

The analytics CSP-hint generation subroutine and any build-skill guidance or
templates that consume its hints to assemble the final CSP header. Directly
affects GTM container builds; the fix should also audit whether GA4 and Clarity
inject external stylesheets that need the same directive.

## Recommended Direction

- Extend the CSP-hint generator to model a `style_src` directive class
  alongside `script_src`, `connect_src`, and `img_src`.
- For GTM containers, include the GTM origin (`https://www.googletagmanager.com`)
  under `style_src`, since GTM's preview/debug badge loads a stylesheet from it.
- Confirm the build-skill CSP assembly step consumes the new class and merges it
  with the origins build skills already manage (`'unsafe-inline'`, font hosts).
- Audit GA4 and Clarity for any external stylesheet needs; add them under the
  same class only if they genuinely load external styles.
- Update the subroutine's domain-reference table to document the new
  `style_src` entries and their purpose.

## Acceptance Criteria

- The CSP-hint generator emits a `style_src` hint class in its output contract.
- For GTM containers, generated hints include the GTM origin under `style_src`.
- A GTM-enabled build's resulting CSP allows the GTM preview badge stylesheet,
  with no `style-src` violation observed in GTM Preview.
- The domain-reference documentation lists the GTM `style_src` entry and its
  purpose.

## Constraints And Exclusions

- Out of scope: the one-off local header edit already applied to the site that
  exposed this. That is local remediation, not the systemic contract fix, and it
  must not be treated as the deliverable.
- Do not broaden `style-src` beyond origins providers actually require; no
  wildcard style sources.
- Do not modify unrelated directives (`script-src`, `img-src`, `connect-src`,
  `frame-src`) or the existing inline-script handling.

## Sanitized Evidence Summary

While QAing analytics through GTM Preview on a framework-generated GTM site, the
browser blocked GTM's own debug badge stylesheet because the analytics
CSP-hint generator models script, connect, and image source directives but has
no style-source class — so the GTM stylesheet origin can never be whitelisted
through the sanctioned hint path.

## Grounding Anchors

- `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `website/public/_headers` (exposing surface, not systemic scope)

## Doc/Code Tensions

- `security-hints.md` states its purpose as generating CSP hints so build skills
  know which domains to whitelist for the configured providers, and its
  validation checklist claims per-provider domain coverage. Its process steps and
  domain-reference table cover only `script_src`, `connect_src`, and `img_src`.
  GTM's preview badge loads an external stylesheet governed by `style-src`, which
  the subroutine never models. The doc promises complete provider coverage; the
  code delivers three-directive coverage. (diverged)
