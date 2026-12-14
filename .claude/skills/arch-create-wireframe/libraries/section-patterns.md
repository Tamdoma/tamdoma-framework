# Section Name Reference — Local Business Websites

Common section names for physical location businesses (PLB) and service area businesses (SAB). Use these as the canonical section IDs in wireframes.

## Hero Sections

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `hero` | Homepage, Location pages | Immediately communicate what the business does and where |
| `hero-centered` | Service pages, About page | Focus attention on single message |
| `hero-minimal` | Contact page, secondary pages | Quick orientation without distraction |

## Services Sections

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `services-grid` | Homepage, Services hub | Overview of all service categories |
| `service-intro` | Individual service page | Detail specific service offerings |
| `service-benefits` | Service page | Highlight key benefits |
| `process-steps` | Service page | Step-by-step process explanation |

On a local landing or home page, `services-grid` lists every service, copied from the spec's `section: services-grid` rows in order: a plain row is `[name](href)` and a featured row is `[name](href): one short line`. Grouped rows sit under an H3 carrying the row's `group`; ungrouped rows beside grouped ones sit last under a "More services" heading. A page with no groups carries one flat list.

## Trust & Social Proof

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `testimonials` | Homepage, Service pages | Build trust through customer voice |
| `trust-signals` | Homepage, About page | Quick credibility indicators (badges, ratings, certs) |

## Location Information

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `location-details` | Location page, Contact page | Address, contact info, hours |
| `hours-table` | Location page sidebar | Clear operating hours |
| `service-area-map` | Service area pages | Coverage area visualization |
| `local-area` | City service pages, Location pages | Nearby towns, neighbourhoods, landmarks and local market content |

## Call-to-Action Sections

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `cta-banner` | Mid-page break, before footer | Drive primary conversion action |
| `cta-contact-form` | Contact page, service page | Capture leads |

## About & Team

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `about-story` | About page | Build connection through narrative |
| `team-grid` | About page, Team page | Humanize the business |
| `credentials` | About page, Service pages | Certifications, licenses, awards |

## FAQ & Content

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `faq` | Service pages, dedicated FAQ page | Address common questions, SEO benefit |

## Child Pages

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `child-links` | Parent pages in the IA tree, enabled per stem by the operator | Link every child page of this page in the IA tree, or its parent page when it has no children. Rows: one row per `inputs.internal_links` entry tagged `section: child-links`, in that order, and no other link. Form: a two-column table with a header row, each row the page name linked to its href, then one line on what that page covers. The heading names what the children are: "Bed bug treatment in the towns around Buffalo" for areas, "Pests we treat" or "Industries we serve" for other lists. When `inputs.office_type` is `plb` the heading may name the office as the base, but never says customers come to the office: in field service the technician goes to the customer. When it is `sab` nothing implies a place to visit, e.g. "We also serve customers in these areas". When it is absent the heading names the children only. A row tagged `rel: parent` links the parent page under a different heading that names that page. pool-stems never adds this section on its own: it comes only from an operator `required_sections` entry. |

## Footer

| Section ID | Best For | Purpose |
|------------|----------|---------|
| `footer` | All pages | Secondary navigation, contact info, legal |

## Fixed homepage list

A `home` stem with no read with a `sections` call takes these sections in this order, tier `default`:

1. `hero`
2. `services-grid`
3. `trust-signals`
4. `service-area-map`

## Blocks

The closed `blocks` vocabulary. A stem lists a block when one of its sections must resolve its subject in that form. Blocks are stem level and carry no counts. The signal is the digest flags (`E/digests.yaml`) of the pages whose headings the section's hosted topics cite.

- `table`: the section compares options, prices or specifications side by side. Choose it when those pages carry the `table` or `price` flag.
- `steps`: the section explains an ordered process. Choose it when those pages carry the `steps` flag.
- `faq`: the section answers several separate questions. Choose it when those pages carry the `question` flag.
