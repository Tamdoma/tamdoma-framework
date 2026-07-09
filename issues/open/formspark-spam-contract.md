# Seeded Issue

## User Intent Snapshot

The operator expects framework-built Formspark forms to deliver submissions, and expects the framework's form-validation surface to detect when they do not. A production form silently dropped every submission because the provider's Botpoison spam protection was enabled in the dashboard while the framework's Formspark contract has no concept of Botpoison and no way to observe spam rejection.

## Observed Symptom

A live production site wired to a Formspark form delivered zero submissions. Direct probes against the live endpoint reproduced the failure deterministically: every submission — including a browser-realistic URL-encoded POST with the site's own referer — completed with the `formspark-status: spam` response header and was discarded (JSON-transport probes returned HTTP 500; static-transport probes returned a 302 to the provider's generic error page). The cause was Botpoison spam protection enabled on the provider dashboard with no Botpoison token in the framework-emitted form wiring.

## Expected Behavior

- The Formspark provider library documents Botpoison as a wirable spam-protection option with a sanctioned emission pattern for both static and AJAX modes.
- The `forms/formspark` wiring subroutine treats Botpoison as its spam-protection option: optional, but the operator is explicitly asked whether the dashboard form has Botpoison enabled and reminded to add it, so the wiring and the dashboard state never silently diverge.
- The `status-header` delivery-evidence rule covers the `spam` value, so `validation/form-integration` classifies a spam-rejected probe as a hard delivery failure instead of leaving it uninterpretable.

## Violated Intent

`.claude/skills/_shared/libraries/formspark/INDEX.md` declares itself the "sole normative home of Formspark provider facts," and downstream wiring/validation surfaces are forbidden from restating provider facts — they cite rule IDs only. That architecture means a provider fact missing from the index is missing from the entire framework: no skill may know it, no validator may check it. Botpoison and the `spam` status value are exactly such missing facts, and their absence produced a total, silent delivery failure that the validation contract could not detect even in principle.

## Why This Is Systemic

- The gap lives in the shared provider library and shared subroutines consumed by every framework build that wires a Formspark form, not in any one site.
- The rule-ID-only citation discipline (correct in itself) guarantees the blind spot propagates: `forms/formspark` cannot emit Botpoison wiring and `validation/form-integration` cannot detect spam rejection until the index gains the rules.
- The index's own `honeypot` rule names Botpoison as the provider-recommended stronger option, acknowledging the mechanism exists while providing no rule for it.
- Dashboard-side spam protection is operator-controlled state invisible to the build: any operator can enable Botpoison at any time (or have it enabled by provider default) and silently zero out a shipped form.

## Broken Systemic Contract

Three coupled surfaces:

1. **`_shared/libraries/formspark/INDEX.md`** — no Botpoison rule (spam-protection category has only `honeypot`), and the `status-header` rule documents only `ok` and `empty`. The observed `spam` value is outside the pinned vocabulary, so no downstream surface may interpret it.
2. **`_shared/subroutines/forms/formspark.md`** — no Botpoison input in the subroutine contract and no emission pattern to cite, so framework builds cannot produce Botpoison-protected wiring even when the operator's form requires it. The `forms-config-v1` entry likewise carries no spam-protection declaration.
3. **`_shared/subroutines/validation/form-integration.md`** — the Step 5 consent-gated probe interprets responses strictly through the `status-header` rule's two values; a completed `spam` response fits neither the recorded-delivery nor dropped-empty branch. Additionally, the probe transport is a direct JSON POST that can never solve a Botpoison challenge, so on a correctly Botpoison-wired form the probe itself would be spam-rejected — the probe contract needs a defined posture for Botpoison-enabled forms.

## Scope Of The Problem

Every framework-built site with a Formspark form is exposed. When the provider dashboard has Botpoison (or equivalent challenge-based protection) enabled, 100% of submissions are silently dropped, the site shows no error (static mode redirects to the provider error page; the operator sees no submissions and no signal), and the framework's pre-deploy validation passes or WARNs — it cannot FAIL on this failure mode.

## Recommended Direction

Extend the Formspark provider contract end to end, keeping the rule-ID-only discipline:

1. Add a `botpoison` rule to the library index (spam-protection category) pinning the sanctioned wiring: static mode loads the `@botpoison/browser` script and sets `data-botpoison-public-key` on the form element; AJAX mode solves the challenge client-side and sends the `_botpoison` token in the JSON payload. Record that the public key is a non-secret client identifier.
2. Extend the `status-header` rule with the `spam` value as pinned `observed-behavior` (reproduced production evidence: completed responses carrying `formspark-status: spam`, HTTP 500 on JSON transport, 302-to-error-page on static transport), meaning the submission was rejected by spam protection and not recorded.
3. Make Botpoison the subroutine's spam-protection option in `forms/formspark`, replacing the current `honeypot` mandate: an optional Botpoison public-key input, plus a blocking operator prompt that asks whether the dashboard form has Botpoison enabled and reminds the operator to add it when it does not. When the key is provided, emit the `botpoison` rule's pattern; carry the spam-protection declaration in the `forms-config-v1` entry (schema addition in `_shared/schemas/forms-config.md`).
4. Update `validation/form-integration`: a completed probe response with the spam value on a form *without* declared Botpoison wiring is a **FAIL**; define the probe posture for declared-Botpoison forms (the direct-POST probe cannot pass the challenge, so either solve the challenge in the probe, or record a defined `delivery-unverified`-style marker instead of a false FAIL).

## Acceptance Criteria

- The library index contains a citable `botpoison` rule and a `status-header` rule whose value vocabulary includes `spam`.
- `forms/formspark` no longer mandates the `honeypot` rule; Botpoison is its sole spam-protection option, optional via a public-key input, and the subroutine asks the operator whether dashboard Botpoison is enabled and reminds them to add it before wiring without a key.
- `forms/formspark` can emit Botpoison wiring for both static and AJAX modes from a declared public-key input, and the emitted `forms-config-v1` entry declares the form's spam-protection mode.
- `validation/form-integration` classifies a completed spam-rejected probe on a non-Botpoison-declared form as FAIL, and has a defined, documented outcome for Botpoison-declared forms.
- A form wired per the new `botpoison` rule against a Botpoison-enabled dashboard form completes submission with the recorded-delivery status value and honors `_redirect` (this exact pattern is already production-proven).
- No downstream surface restates provider facts; all new behavior cites the index by rule ID.

## Constraints And Exclusions

- The already-applied local fix on the exposing site (Botpoison script + public-key attribute on one form component) is out of scope; it is evidence, not remediation work.
- Provider-dashboard configuration (enabling/disabling Botpoison, redirect allowlisting) remains operator-owned and out of framework scope.
- No change to the rule-ID-only citation architecture; the fix goes through the index, not around it.
- Turnstile or other challenge providers are out of scope unless trivially covered by the same rule shape.

## Sanitized Evidence Summary

- A production Formspark form built by the framework delivered zero submissions while appearing fully functional; the provider dashboard had Botpoison enabled and the wiring carried no token.
- Two direct probes against the live endpoint (JSON transport and browser-realistic URL-encoded transport) both completed with `formspark-status: spam` — a status value outside the framework's pinned `status-header` vocabulary.
- After wiring the provider-documented static Botpoison pattern (async `@botpoison/browser` script + `data-botpoison-public-key` form attribute), a real browser-driven submission completed with `formspark-status: ok` and a 302 honoring `_redirect` — confirming both the diagnosis and the sanctioned wiring shape for the new library rule.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/_shared/libraries/formspark/INDEX.md`
- `.claude/skills/_shared/subroutines/forms/formspark.md`
- `.claude/skills/_shared/subroutines/validation/form-integration.md`

## Doc/Code Tensions

- `INDEX.md` `status-header` rule claims the delivery-evidence vocabulary is `ok`/`empty`; reproduced production behavior returned `spam` on completed responses. The rule's own `observed-behavior` category is the sanctioned pinning path for the missing value.
- `INDEX.md` front matter claims to be the sole normative home of Formspark provider facts, yet the `honeypot` rule names Botpoison as the provider-recommended stronger option without any rule making it wirable — a provider fact acknowledged but not pinned.
- `forms/formspark.md` Step 2 mandates applying library rule `honeypot` in both modes, but the shipped production form carried no honeypot field and `validation/form-integration` has no check for it — the mandate is unenforced and silently skippable.
- `validation/form-integration.md` Step 5 requires the probe transport from `ajax-json-headers`/`ajax-json-body`; on a Botpoison-protected form that transport can never pass the challenge, so the probe contract and the (missing) Botpoison rule are mutually incompatible as written.
