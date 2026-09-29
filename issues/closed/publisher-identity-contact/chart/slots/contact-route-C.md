# contact-route: C

Read 2026-09-28, framework main. Paths under `.claude/skills/` unless stated.

## 1. Options

O1. Renderer-owned static Formspark form, one form id per site. Good: readers get a working form with no backend, and the framework already holds the provider rules (`_shared/libraries/formspark/INDEX.md`, verified 2026-07-02). Bad: the operator must create one dashboard form per site before launch, and every form posts to `submit-form.com`, a shared host visible in page source.

O2. Static contact page with a mailto link, no form. Good: no third party, no dashboard work. Bad: an email address per site is still a supplied fact, mailto links harvest spam, and `page-kind-contact.md:20` already forbids inventing a form path, so the writer would say "email us" on ten sites in similar words.

O3. Renderer contact module that takes either a Formspark form id or a mailto address per site from config. Good: the operator picks per site, and a site with no form still ships a route. Bad: two code paths in the renderer and two audit branches for one page.

Recommend O1. It is the reported request and the operator's workaround, and the library already exists. O3 is O1 plus a second path nobody asked for.

## 2. Recipient

Per site. The form id lives on the site entry in `satellite-network-config.json`, under `$defs.site` (`.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:924-935`, `additionalProperties: false`, so a new `contact: { provider: formspark, form_id }` field and a schema bump). A null form id fails config load, the way `_schema_version` mismatch does (`:38-39`). The operator supplies the form id per site from the Formspark dashboard. The notification recipient is set in the dashboard, not in the page, so one inbox behind ten forms is invisible to a reader. What is visible: every form id is a Formspark id and every action URL is `https://submit-form.com/<id>` (INDEX.md `endpoint-shape`). That is a provider footprint shared by every Formspark customer, not a network one. A shared Botpoison public key across sites would be a network footprint, since it is emitted into markup (`botpoison` rule), so the key is per site or absent for all.

## 3. Variation

Route. `arch-differentiate-satellite-anatomy/data/page-mix-tables.json:33` gives `contact` only to `partner_business`, and `generate-sitemap.ts:171` lists page kinds per site type. Add `contact` to the three other types with a count of 1 and a slug drawn from the contact slug pool (the intake names `slug-pools/aesthetic-medicine/contact/default.json`, the repo holds `hvac/contact/default.json`). The pool build already keeps slugs unique per network under QP-O1, so the route differs per site.

Field set and layout. The renderer picks module variants per site by `sha256(site_id|seed|slot|version)` (`dev-render-satellite/scripts/variant-assignment.ts:134-147`) from `modules.json`. Add a `contact_form` slot with three or more field sets (name and message, email and topic select, name and phone and message) and two layouts. The pick is seeded like the other slots, so a rerun is byte-identical, and the audit's `dom_structural_similarity` pair metric (`test-audit-satellite-network/scripts/audit-core.ts:1495-1499`) already scores shared structure across sites. Uniqueness across peers is not guaranteed by a seeded pick with three field sets on ten sites. Two sites can draw the same set. That is fine, the operator asked that not all be identical, and the route and copy still differ.

Copy. The writer gets the editorial identity in every brief (QQ-O1), so the invitation text is phrased from it. `page-kind-contact.md:11` demands `nap-block`, `hours` and `map-placeholder`, which an editorial site lacks. Those sections become required only when `entity_intake` exists (`satellite-network-config.schema.json:1001-1004`), otherwise the anatomy is `invitation`, `form`, `response-note`.

Form markup. `render-page.ts:69-80` halts on raw HTML in content, so the form is a renderer module, never writer output. The writer emits a `[[CONTACT_FORM]]` marker once, and the renderer replaces it, the same way `[[BODY_LINK_HOST]]` is replaced today.

## 4. Human prerequisites

Formspark account with one form per site. The operator creates each form in the dashboard and copies its form id into the site's config entry. For spam protection, the operator enables Botpoison per form in the dashboard and supplies each form's public key, or answers "disabled" (formspark.md Step 2 halts when the dashboard state is unknown). The Botpoison secret stays in the dashboard and never enters the repo (INDEX.md `botpoison`). Cloudflare credentials are already covered by deploy.

## 5. Pitfalls

P1. Formspark documents six spam options and none is on by default apart from its automatic OOPSpam filter (documentation.formspark.io/setup/spam-protection.html, accessed 2026-09-28). Honeypot alone is bypassed by JavaScript bots per the same page. Botpoison is the library's sanctioned method. Ten unprotected forms on new domains will fill one inbox with bot posts.
P2. A static form must set `action` to the endpoint, `method` POST, a `name` on every field and a submit button (INDEX.md `named-inputs`, `static-post`). Unnamed fields deliver nothing while returning HTTP 200.
P3. `_redirect` and `_error` must be absolute URLs (`control-fields`), so the renderer needs the site's final domain at render time and a thank-you route per site. Both add to the sitemap.
P4. The audit's dilutor and client-link checks scan every `<a href>`. A form has no anchor, but a `_redirect` hidden input carries the site's own URL and must not count as an outbound link.
P5. The existing `forms/formspark` subroutine writes `forms.yaml` for legacy builds. Satellites need only the rendered markup and a per-site record in the ledger, not that file.
