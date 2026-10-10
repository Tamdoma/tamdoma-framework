# Form identity, Slot B

Date: 2026-10-08. Blind notes for Q1. Repository paths are relative to `/home/ivan/Work/infra/tamdoma/framework`.

## Q1. What makes one Formspark form?

### 1. Pick, reason and cost

**Pick: one provider form per declared purpose within a site or offer scope.** Repeated placements and route variants of the same scoped purpose reuse its provider ID. Different offers never share an entry. Different purposes get distinct entries when the build actually declares them, not because a blueprint could potentially contain them.

Use explicit persisted logical keys such as `site/contact`, `site/quote`, and `offer/spring-sale/lead`. These are proposed examples, not an existing taxonomy. Choose the key once in preparation, save it in the client `formspark.yaml`, and pass the exact selection to each consuming page. A human-facing form name, route, variant, component name, field-label change, or provider workspace change must not derive a new key. A contact form on `/contact` and a repeated contact modal can reuse `site/contact`; an offer's main page and its A/B variants reuse that offer's lead key.

This preserves today's one-ID-per-offer rule while allowing a website to distinguish genuinely different submission purposes. Cost: preparation must identify actual Formspark uses and bind each to an explicit scope/purpose before provisioning. It cannot infer this reliably from slugified labels or create a default form for every blueprint. No-form builds have no keys and make no calls. Each new key consumes one provider slot and one protected-form dashboard paste under Taken.

On rerun, reuse the recorded ID/workspace, including a pending entry after the paste pause. A renamed page changes its rendered-source binding, not the logical key. Keep the old key when its display name changes. An offer slug currently defines routes and reservations; an offer-slug rename needs explicit reuse/rebinding rather than guessed equivalence. Do not add automatic rename detection or a second identity registry.

The operator's correction supersedes my earlier shared-agency proposal. Tokens, selected workspace ID and public key are per-client env inputs. No framework-held credential or agency record is part of this recommendation.

### 2. Rejected options

- **O1 One provider form for the whole client:** saves pastes but collapses the taken offer isolation. It also forces unrelated website purposes onto one resource.
- **O2 One provider form per page, variant or rendered placement:** spends slots and repeats dashboard pastes for presentation changes. Today's offer contract explicitly reuses the same ID across variants.
- **O3 One purpose key shared across all offers:** two offers with a lead form would select the same entry, contrary to exact per-offer binding.
- **O4 Derive identity from `form_name`, action URL, route or `(action, source)`:** the name is mutable and slugification can collide. The action requires an already-created ID. The merge tuple identifies a declaration at a route, not the resource that must exist before wiring.
- **O5 Allocate all possible purposes in advance:** the blueprints do not prescribe a complete form inventory. Speculative allocation violates the no-form control and adds unused protected-form pastes.

### 3. Evidence, tier, source and date

**Operator, read 2026-10-08:** intake plus the permitted Question/Carries and Taken sections require new-build coverage, exact ready-entry selection, isolated offers, no duplicate reruns and one paste per protected form. Provenance Taken and the supplied correction require manually filled per-client env values, with no token saved in the framework.

**Better-than-training, repository code/contracts inspected 2026-10-08:** these are blueprint instructions, not measurements of deployed client HTML. They do not establish a fixed number of rendered `<form>` elements.

| Finding | Blueprint | What today's contract establishes |
|---|---|---|
| F1 | Advertising landing | One configured provider ID per bound offer, shared by its form-bearing pages/variants. Unbound wiring uses the shared intake example. Up to three variant routes do not mean three provider forms. Number of repeated form placements is content-dependent. |
| F2 | Local-business website | Build-specific IA and compositions determine pages/forms. No fixed Formspark form count or purpose inventory is declared. |
| F3 | National-brand website | Same dynamic assembly path. Its solution/industry structure does not establish one provider form per page or industry. |
| F4 | Ecommerce website | Same form-declaration path. Cart/checkout/account pages are commerce pages, not evidence of additional Formspark resources. |
| F5 | Global template | A dispatch template for page assembly and forms declaration, with no concrete rendered form inventory. |

Sources for F1: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:813-815,1420-1435`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:92-104`; `.claude/skills/_shared/subroutines/forms/formspark.md:120-125`. These distinguish resource reuse from variant/placement count.

Sources for F2–F4: `.claude/workspaces/website/blueprints/local-business-website.md:169-194,643-655`; `national-brand-website.md:163-188,630-649`; `ecommerce-website.md:163-188,649-661` in that same directory. F5: `.claude/workspaces/global/blueprints/_template.md:93-110`. Shared page assembly invokes wiring when a section actually renders a provider-backed form (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:200`); preparation enumerates build-specific compositions/content (`subroutines/prep/compute-batch-assignments.md:49-62` in the same skill).

`forms/formspark.md:26-34,68-75` in the shared subroutines directory makes `form_name` a human-readable input and slugifies it for thank-you tracking; `variant` affects the redirect. Neither defines provisioning identity. `.claude/skills/dev-build-astro/scripts/reserve-offer.ts:72-84` reserves routes and a `<slug>-lead` placeholder. Its env-name function at `:53-55` names a declaration, not a provider resource. Finalize merges by `(action, source)` and replaces the offer's redirect-key list (`.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md:62-77`).

The two-offer fixture has two intake IDs despite multiple variant routes (`.claude/skills/dev-build-astro/test/offer-forms/two-offer-actions/fixture.json:3-21`). Its runner explicitly models wiring (`run-fixtures.ts:9-23` in that directory). It supports the intended reuse contract, not actual blueprint execution proof. No current-client migration or live submission was run.

### 4. Pitfalls and what removes each

- **R1 Label/route edit creates another provider form:** persisted explicit key selected before provisioning. Done-criteria rerun after a form-name and page-route change must keep the same provider ID/workspace and create nothing.
- **R2 Variant or another offer selects the wrong entry:** exact scoped selection carried to every consumer. Prove one offer's variants reuse one ID, two offers use distinct IDs, and replay creates no duplicates through actual blueprint dispatch.
- **R3 Shared action fails provenance validation:** schema and validator currently demand exactly one declaration per action (`.claude/skills/_shared/schemas/forms-config.md:68-71`; `.claude/skills/_shared/subroutines/validation/form-integration.md:70-76`), while finalize preserves separate `(action, source)` entries. Align matching to the rendered route and action, then verify its selected receipt entry. Existing strict declaration fields require an explicit schema decision for any logical-key reference. File existence alone cannot prove which entry was used.
- **R4 Renamed route leaves a stale declaration:** provider reuse and declaration maintenance are separate. Current merge appends a new source and preserves the old one. Name the superseded source explicitly and reconcile only that binding in the changed run, preserving unrelated pages/offers. If this needs a new retirement contract, settle it before handoff rather than assume merge handles renames.
- **R5 Preparation misses forms or overallocates:** census actual provider-backed uses from the consumed compositions/components before page batches. Verify every rendered use has its declared selection, and the no-form control performs zero calls. Do not classify ecommerce checkout as Formspark from its name.
- **R6 Name-derived redirect key mistaken for resource key:** keep thank-you/tracking behavior distinct. Finalize also slugifies names for status-lead keys (`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:230-234`). A persisted provisioning key does not automatically fix tracking collisions or require changing analytics in this fork.

### 5. Questions this fork does not ask

- Does each website need separate contact and quote resources, or are these intentionally the same submission purpose? Determine this from its declared conversion requirements before allocation, not a guessed universal purpose list.
- Where is the exact logical-key selection carried through page inputs and declaration provenance, given today's strict schema? The receipt path alone is insufficient once it holds multiple entries.
- What explicitly retires an old route binding after a page rename, and what is the boundary for renaming an offer slug while retaining its resource? Preserve provider identity without assuming lifecycle cleanup already exists.
