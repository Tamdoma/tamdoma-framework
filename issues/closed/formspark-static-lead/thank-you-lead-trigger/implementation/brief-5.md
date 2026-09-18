# Brief 5 (repair): inline the seed into kit/thank-you.astro

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/thank-you-lead-trigger

Repair of review-B F1 + N1–N3. The branch was rebased onto `origin/main` (head `b87557d99`), so the sibling's `kit/thank-you.astro` now exists in this worktree.

## 1. Goal

Make the thank-you lead seed live in production builds: `kit/thank-you.astro` becomes the single source of the seed, inlined via `slot="head"` so it runs after the GTM snippet and before `gtm.js`. The standalone `kit/thank-you-lead-seed.js` is deleted; the fixture extracts the seed from the template.

## 2. Acceptance criteria

1. `kit/thank-you.astro` contains the seed as `<script is:inline slot="head">…</script>` inside `<BaseLayout>` (the layout's `<slot name="head" />` is the last element in `<head>`, so the script lands after the Analytics/GTM snippet). `kit/thank-you-lead-seed.js` no longer exists; no file under `.claude/skills/` references it.
2. Seed logic change (N1): `form_location` is added to the pushed object only when the `form_location` query param is present — no empty-string param.
3. `test/lead-trigger/run.js` reads the seed by extracting the `<script is:inline slot="head">` block from `kit/thank-you.astro` (regex on that exact tag) and inlines the extracted content into the fixture page; it fails loudly when the block is absent. No copy of `thank-you-lead-seed.js` remains.
4. `site/thank-you/index.html` mirrors production: `<main id="main-content">` with NO static `data-form-key`; a body script sets `dataset.formKey` from `?form=` exactly like the template's `BAKED_FORM_KEY` block (N3).
5. `e2e/lead.spec.ts` asserts `data-form-key` equals the submitted form key (`contact`, then `quote`) and asserts the attribute is absent after the bare `/thank-you/` load. `site/quote.html`'s `_redirect` gains `&form_location=hero` and the spec asserts `leads[0].form_location === 'hero'` for the quote lead while the contact lead's is `''`.
6. `gtm.md` (N2): the `generate_lead` Page View sentence leaves the "Custom Event Triggers" item and becomes its own numbered item `5. Goal Trigger (form_submission goals):` describing `Pageview - Thank You - {goal_name}` (Page Path equals `thank_you_path` default `/thank-you/` AND Page URL contains `form=`); the old `5. Naming Convention` becomes `6.`
7. `bun run test:lead-trigger` exits 0; `bun run hooks:parity && bun run contracts:verify` exit 0.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/thank-you.astro` — sibling template; note the existing `BAKED_FORM_KEY` body script and `main-content` id contract
- `.claude/skills/dev-build-astro/kit/thank-you-lead-seed.js` — current seed source to move into the template
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — `<slot name="head" />` at end of `<head>` (~line 141)
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js` — kitPath copy + inline-replace logic to rework
- `.claude/skills/dev-build-astro/test/lead-trigger/site/thank-you/index.html`, `site/quote.html`, `e2e/lead.spec.ts`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — numbered list around line 340–370
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Template addition, placed immediately after `<BaseLayout …>` opening tag:

```astro
  <script is:inline slot="head">
    // Thank-you lead seed. Runs in <head> after the GTM snippet, before gtm.js executes.
    // …existing seed body, with the N1 change…
  </script>
```

N1 change inside the seed:

```js
  var lead = { form_name: params.get('form_name') || formKey };
  var loc = params.get('form_location');
  if (loc) lead.form_location = loc;
```

Fixture extraction in `run.js` (replaces the `kitPath` copy + `.replace('<script src=…')` block):

```js
const templatePath = path.join(here, '..', '..', 'kit', 'thank-you.astro');
const template = fs.readFileSync(templatePath, 'utf-8');
const m = template.match(/<script is:inline slot="head">([\s\S]*?)<\/script>/);
if (!m) { console.error('lead-trigger: seed block not found in kit/thank-you.astro'); process.exit(1); }
// inline m[1] into dist/thank-you/index.html at the same marker
```

Keep the fixture HTML marker approach: replace `<script src="/thank-you-lead-seed.js"></script>` in `site/thank-you/index.html` with a plain marker comment or keep the same placeholder line and substitute `<script>` + extracted content + `</script>` — either is fine, but the fixture page must end up with the seed inline in `<head>` after the GTM snippet, as today.

`site/thank-you/index.html` body becomes:

```html
<main id="main-content"><h1>Thank you</h1></main>
<script>
  const BAKED_FORM_KEY = '';
  const key = new URLSearchParams(location.search).get('form') || BAKED_FORM_KEY;
  if (key) document.getElementById('main-content').dataset.formKey = key;
</script>
```

Spec updates: `toHaveAttribute('data-form-key', 'contact')` then `'quote'`; after the bare `/thank-you/` goto, `expect(page.locator('main')).not.toHaveAttribute('data-form-key', /.*/)`. Add `form_location` assertions: contact lead `''`, quote lead `'hero'` (requires `&form_location=hero` appended to `site/quote.html`'s `_redirect` value).

## 5. Do-not, reasons and exceptions

- Do not keep `kit/thank-you-lead-seed.js` alongside the template copy: one source of truth, and byte-identical template copies cannot import it.
- Do not use a plain `<script slot="head">` without `is:inline`: Astro would bundle it as a deferred module and it would lose the race against `gtm.js`.
- Do not touch `page-assembly-finalize.md`: its byte-identical copy step already carries the seed inside the template.
- Do not change the GTM trigger shape, `form=` filter, or any mapping surface: F1 is wiring only.
- Do not weaken spec assertions to pass; a red spec is a mismatch return.
- Return a mismatch with evidence instead of changing scope or an interface.

## 6. Ordered steps

1. Edit `kit/thank-you.astro`: insert the seed block (with N1 change) after the `<BaseLayout>` opening tag; delete `kit/thank-you-lead-seed.js`.
2. Rework `run.js` extraction (criterion 3); update `site/thank-you/index.html` (criterion 4); update `site/quote.html` redirect and `lead.spec.ts` (criterion 5).
3. Edit `gtm.md` numbering (criterion 6).
4. Grep `thank-you-lead-seed` under `.claude/skills/` → zero hits outside this brief's leaf docs; run commands below.

Advisory size: ~6 files, under 25 turns.

## 7. Commands

```
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
bun run test:lead-trigger
```

## 8. Done-when, evidence and report

Seed lives only in `kit/thank-you.astro`; fixture extracts and passes all assertions including `data-form-key` equality and `form_location` presence/absence; checks green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
