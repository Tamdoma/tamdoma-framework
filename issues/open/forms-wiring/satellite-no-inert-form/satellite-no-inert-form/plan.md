# Plan: satellite-no-inert-form

Debate: off (`debate: no`). Synthesized directly from brief + design + live surfaces.

## Decisions

- **D1 — New renderer version is 1.8.0.** Removing the form is a visible behavioral change; repo history bumps minor for feature changes (1.7.0 favicon link, 1.5.0 contact-page). Set `RENDERER_VERSION` in `scripts/render-sites.ts:72`, `renderer_version` in `modules.json`, then run `scripts/freeze-renderer.ts` once, which bundles `renderers/1.8.0/render.js`, copies `modules.json` + `assets/`, writes `closure.json`/`runtimes.json`, and records `test/fixtures/renderer-expectations/1.8.0.json` via `record-expectations.ts --record`. `renderers/1.8.0/` is generated output committed as such.
- **D2 — Renderer drops the whole form path.** `render-page.ts`: delete `contactForm()` (D5 block ~:403-432), the `contactForm` field on `PageSource` (:53), the `CONTACT_PAIR_MISSING` halt + call site (:479-485), the `formHtml` variable, and the now-dead `CONTACT_FIELD_PROFILES`/`CONTACT_LAYOUTS`/`ContactPair`/`ContactFieldDef` imports (:9-10). `site-dist.ts`: delete `briefContactPair` (:370-390) and the `contactForm:` source assignment (:432-434). The `contactEntry` gate and `contactUrlPath` stay: they pin the thank-you route and footer link, not the form. `templates/styles.ts`: remove the `button.text-role-body` rules (:63-67) since no markup emits a styled button anymore; keep `button:focus-visible`. Sibling-owned `contact_pair` draws upstream (planner, briefs, `site-draws.ts`, `satellite-vocabulary.ts`) stay; the renderer only stops consuming them.
- **D3 — Contact template rewrite.** `write-satellite-content/subroutines/targeted/page-kind-contact.md`: `required_sections` becomes `invitation`, `reach-note` (replaces `form-instruction` + `response-note`). `reach-note` states the page carries no way to send a message and directs the reader to the business's own details (the `nap-block`) or the site's other coverage; it promises no reply, names no email/phone/address. `nap-block`, `hours`, `map-placeholder`, `service-area-note`, dilutors and validation rules stay.
- **D4 — Thank-you template rewrite.** `page-kind-thank_you.md`: `confirmation` is redefined to acknowledge the page as the end of the contact path with nothing sent or stored (never "your submission went through"); `next-steps` stays; `privacy-note` is deleted from `optional_sections` since nothing describes a submission anymore. Validation gains no new machinery.
- **D5 — Anatomy fixture + body fixtures follow the subroutines.** `test/fixtures/page-kind-anatomies.example.json` updates `contact.required_sections` to `["invitation","reach-note"]` and `thank_you.optional_sections` to `[]`; `test/fixtures/bodies/contact.body.md` headings become `## invitation` / `## reach-note`. No production script consumes these names; they are contract fixtures only.
- **D6 — No deterministic receipt-claim gate in the writer pipeline.** A word blacklist cannot express "no claim of receipt" without banning the honest disclosure the design asks for. Structural contract is enforced by D5's anatomy check; content truth is proven by the live replay (criterion 4). Recorded for review.
- **D7 — Criterion-4 proof is one full live replay on the plumbing fixture.** `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir .temp/satellite-live-replay/<HEAD>` at leaf head; inspect the consumer's rendered dist and written bodies; record revision, date, command and the no-form/no-claim observations in `implementation/`. Sonnet 5.5 high launch proven in `proofs[]`; no env vars (`env_names: []`, `akrogon status` shows no `Missing:`). It is a long run; the evidence dir and receipt survive an interrupted shell (restart boundary: rerun the same command; evidence dirs are idempotent per HEAD).

## Read-first

- `issues/open/forms-wiring/satellite-no-inert-form/satellite-no-inert-form/design.md` — locked decisions
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — form emission to remove
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `briefContactPair`, thank-you gate (:313-330), `collectSources`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` (:72), pin resolution (:148-165)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze + expectation recording
- `.claude/skills/dev-render-satellite/templates/styles.ts` — button rules (:63-68)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`, `page-kind-thank_you.md`
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json`, `test/fixtures/bodies/contact.body.md`
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` — flipped assertions (committed)
- `learnings/LESSONS.md` — bun-install-before-checks; leaf artifacts belong in the registered checkout's issues/ tree (already followed)

## Needed interfaces

- `renderers/<v>/` freeze contract: `render.js`, `modules.json`, `assets/`, `closure.json`, `runtimes.json`, `renderer-expectations/<v>.json`
- `resolveRendererVersion` pin semantics: upgrade JSON `to_version` > build-record version > `RENDERER_VERSION` (untouched)
- `page-kind-anatomies` contract: `required_sections`/`optional_sections` names matched verbatim against subroutine text by `content-weaver-contract.test.ts`

## Units

### Wave 1 (independent, disjoint paths)

- **U-A — Content contracts (write-satellite-content).**
  Owns: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`, `page-kind-thank_you.md`, `test/fixtures/page-kind-anatomies.example.json`, `test/fixtures/bodies/contact.body.md`, `test/fixtures/bodies/thank_you.body.md` (if headings change).
  Changes: D3, D4, D5.
  Verify: `bun test ./.claude/skills/write-satellite-content/test/` (the committed anatomy test flips green; `page-kind-brief-fields`, `assemble-page`, `content-weaver-contract` stay green).

- **U-B — Renderer 1.8.0 (dev-render-satellite).**
  Owns: `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `scripts/site-dist.ts`, `scripts/render-sites.ts`, `templates/styles.ts`, `modules.json`, `renderers/1.8.0/**` (generated), `test/fixtures/renderer-expectations/1.8.0.json` (generated).
  Changes: D1, D2. Freeze runs last, after source edits.
  Verify: `bun test ./.claude/skills/dev-render-satellite/test/` and `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (every frozen version reproduces + source matches 1.8.0 expectations + old-pin scenario). Committed no-form tests flip green.

### Wave 2 (needs wave 1 landed)

- **U-C — Live replay proof (criterion 4).**
  Owns: `implementation/` proof record only (evidence dir is `.temp/`, gitignored).
  Action: `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir .temp/satellite-live-replay/<HEAD>` then `bun .claude/workflow/scripts/check-satellite-live-replay.ts --receipt .temp/satellite-live-replay/<HEAD>/receipt.json`; inspect every `07-build/dist/**/*.html` for `<form` (expect zero) and contact/thank-you bodies+pages for send/receipt/read claims. Record revision, UTC date, command, observed counts in `implementation/`.

## Criterion proofs

| # | Boundary | Before/after | Failure it catches | Proof command | Size | Rerun trigger |
|---|----------|--------------|--------------------|---------------|------|---------------|
| 1 | emitted page HTML per page kind, `renderPage` + frozen-bundle dist | 1.7.0 emits `<form method="get">` + submit on contact; 1.8.0 emits none on any page | a reintroduced form path, or a second emitter | `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts` (new, red-run in `check-render-page-red` log: `contactForm` throws on contact source); dist-level: `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` | seconds / ~4 min | any change to render-page.ts, site-dist.ts, or a new renderer version |
| 2 | `resolveRendererVersion` + frozen-version reproduction | build-record/upgrade pins resolve before `RENDERER_VERSION`; frozen 1.0.0-1.7.0 dists reproduce byte-identically | a bump that breaks pins or drifts old bundles | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (existing suite incl. `old-pin` scenario); `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | minutes | version bump, freeze output, upgrade-path change |
| 3 | anatomy contract → subroutine text → body headings | fixture still names `form-instruction`/`response-note`/`privacy-note`; templates claim submission receipt | a required section that instructs a form or reply claim reappearing | `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (new, red-run in `check-anatomy-contract-red` log) | seconds | template or anatomy edits |
| 4 | real network build at leaf head | replay consumer writes contact/thank-you bodies via real sessions and renders through 1.8.0 | prompts that instruct claims despite the contract; a form emitted outside the tested paths | `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir .temp/satellite-live-replay/<HEAD>` + `check-satellite-live-replay.ts --receipt <path>` + `grep -r "<form" <evidence>/consumer/**/07-build/dist` (expect none) + body inspection | hours | any wave-1 change; rerun the same command (restart-safe evidence dir) |

## Acceptance criteria (from brief)

1. New-version render carries no `<form>` on any page — proofs 1, 4.
2. Earlier pins render unchanged until explicit upgrade — proof 2.
3. Fresh contact/thank-you bodies claim no send/receipt/read — proofs 3, 4.
4. Fresh copy reaches rendered pages in a real network build at leaf head, recorded with revision/date/command — proof 4.

## Open limitation

Existing live networks keep their pinned renderers and old bodies; refreshing them needs a renderer upgrade plus a copy refresh path that does not exist — operator seed per design.

## Docs touched (one line each)

- `write-satellite-content/SKILL.md` table row :84 — keep "without a body-link host"; no text change needed unless sections named.
- No agent or human doc otherwise affected: `dev-render-satellite/SKILL.md` and `kit/quickref.md` name no form; audit rules already keep thank-you `noindex`.
