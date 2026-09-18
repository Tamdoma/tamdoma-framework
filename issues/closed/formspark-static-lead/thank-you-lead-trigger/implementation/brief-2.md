# Brief 2: dev-build-astro subroutines + kit seed script

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/thank-you-lead-trigger

## 1. Goal

Delete the `form_submit` submit listener and its config entries from dev-build-astro analytics subroutines and the analytics kit docs, and add the thank-you lead seed script (plan D3/D4, notes N1).

## 2. Acceptance criteria

1. `dev-build-astro/subroutines/analytics/gtm.md`: the `// Form Submit Tracking` block inside the Custom Event Tracking script is deleted (CTA click tracking stays); the "GTM Container Setup Required" doc drops `CE - form_submit`, keeps `dlv - form_name`, adds `dlv - form_location`, and gains a line: the `generate_lead` tag fires on a Page View trigger (thank-you path + `form=` query) with `oncePerEvent`.
2. `dev-build-astro/subroutines/analytics/ga4-direct.md`: the `// Form Submit Tracking` listener block is deleted; surrounding doc notes `generate_lead` is emitted by the thank-you page seed.
3. `dev-build-astro/subroutines/analytics/apply-config.md`: the `form_submit` entry in the `custom_events` example is deleted.
4. `arch-create-analytics-config/kit/config-schema.yaml`: the `form_submit` entry under `tracking.custom_events` is deleted (`cta_click` stays).
5. `arch-create-analytics-config/kit/quickref.md`: the `form_submit` custom_events example is deleted.
6. `arch-create-analytics-config/libraries/spa-tracking.md`: the `### Form Submission Tracking` section is deleted.
7. New file `dev-build-astro/kit/thank-you-lead-seed.js` exists with the exact logic in section 4.
8. `grep -rn "form_submit" .claude/skills/` returns only gtm-import fixture hits (brief 4 owns those) — i.e. zero hits in the files this brief touches.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` (listener ~:225-265, setup doc ~:360-385)
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` (listener ~:230-250)
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (:288-296)
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` (:236-243)
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` (:76-95)
- `.claude/skills/arch-create-analytics-config/libraries/spa-tracking.md` (:120-140)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`dev-build-astro/kit/thank-you-lead-seed.js` — verbatim logic (plain script, no imports; the sibling page template inlines it `is:inline` in `<head>` immediately after the GTM snippet):

```javascript
// Thank-you lead seed. Runs in <head> after the GTM snippet, before gtm.js executes.
// First load with ?form=<key>: mark session, push lead params. Repeat load: strip
// the params from the URL so the GTM Page View trigger cannot refire.
(function () {
  var params = new URLSearchParams(window.location.search);
  var formKey = params.get('form');
  if (!formKey) return;
  var flag = 'lead:' + formKey;
  if (sessionStorage.getItem(flag)) {
    params.delete('form');
    params.delete('form_name');
    params.delete('form_location');
    var qs = params.toString();
    history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
    return;
  }
  sessionStorage.setItem(flag, '1');
  var lead = {
    form_name: params.get('form_name') || formKey,
    form_location: params.get('form_location') || ''
  };
  window.dataLayer = window.dataLayer || [];
  if (document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) {
    window.dataLayer.push(lead); // GTM: Page View trigger fires the generate_lead tag reading dlv vars
  } else {
    function gtag(){ window.dataLayer.push(arguments); }
    gtag('event', 'generate_lead', lead); // ga4-direct
  }
})();
```

Note: `sessionStorage`/`URLSearchParams`/`history.replaceState` are all synchronous and safe in head position; a `sessionStorage` throw (disabled storage) is acceptable to propagate — do not wrap in try/catch.

## 5. Do-not, reasons and exceptions

- Do not touch `cta_click` tracking anywhere: it stays.
- Do not edit `goal-event-mapping.md`, `goal-to-gtm.md`, `analyze-requirements.md`, `generate-desired-state.md`, `goals-schema.yaml`, `contracts.md`: brief 1 owns them.
- Do not edit gtm-import fixtures, `mpa-navigation`, or create the lead-trigger fixture: briefs 3/4 own them.
- Do not add `event:` keys to the GTM-mode push: a dataLayer `event` would create a second triggerable message; the Page View trigger owns firing.
- Do not wrap the seed in try/catch or add fallbacks: repo error-handling rules.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. `gtm.md` listener deletion + setup doc update (criterion 1).
2. `ga4-direct.md` listener deletion + note (criterion 2).
3. `apply-config.md` entry deletion (criterion 3).
4. `config-schema.yaml` entry deletion (criterion 4).
5. `quickref.md` example deletion (criterion 5).
6. `spa-tracking.md` section deletion (criterion 6).
7. Write `kit/thank-you-lead-seed.js` (criterion 7).
8. Greps + commands below.

Advisory size: ~7 files, under 30 turns.

## 7. Commands

```
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All eight criteria verified; grep output pasted; commands pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
