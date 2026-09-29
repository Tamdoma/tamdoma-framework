# Transfer consultation B

Read 2026-09-29. `ASTRO` below means `.claude/skills/dev-build-astro`; `DOCS` means the supplied EmDash clone's `docs/src/content/docs`. No provider writes or operation proofs performed.

## F1. Deterministic transfer

Use a pure compiler from approved JSON/compositions plus declared component mappings to schema, content payloads, media references, and a transfer manifest. Deterministic work includes route/section enumeration, field projection, ordering, stable keys, media hashing/deduplication, shared-chrome extraction, and Markdown-AST conversion for explicitly supported syntax. Upload/import is a separate effectful step. Reject unsupported shapes instead of asking a model to rewrite every page.

Model judgment belongs only in defining an unfamiliar component's editorial schema or resolving ambiguous ownership. Review that mapping once per component version, then reuse it across pages. TypeScript `string` alone cannot distinguish URL, plain text, or rich text.

Confirmed: `emdash seed` targets local SQLite (`DOCS/reference/cli.mdx:84`). It is not a remote-D1 command. `$media` requires reachable HTTP(S), rejects localhost, and cannot take local-file references (`:695`; `themes/seed-files.mdx:467`).

- **O1, smallest direct path:** Bundle schema in the deployment seed; first boot applies structure, then a token-authenticated script uploads local files, creates entries with returned media IDs, links references, and explicitly publishes. CLI supports `media upload`, `content create --file`, and `content publish` (`reference/cli.mdx:277`, `:340`, `:465`; `deployment/cloudflare.mdx:107`). Cost: API calls/media bytes, not per-page model tokens. Risks: interrupted multi-step writes, duplicates, authentication, dependency ordering, and accidental overwrite. Persist source hashes/remote IDs and reconcile before retrying mutations.
- **O2, recommended when locally seeded verification is retained:** Populate the local EmDash instance deterministically, then use `site export` and remote `site import --analyze`, followed by the reviewed plan digest and `--confirm`. [Site transfer](https://docs.emdashcms.com/guides/site-transfer/) supports SQLite-to-D1, media bytes, resumable steps and verification receipts (`guides/site-transfer.mdx:8`, `:123`, `:201`). It requires a content-empty target, administrator/token, storage, matching locales and upload limits. Users/secrets do not transfer. Cost: one local population plus package transfer/storage; failures include target contamination and interrupted imports retaining a write lock. This avoids implementing the full local-to-remote copy ourselves.
- **O3:** Local seed plus raw SQL import is not the preferred content-transfer contract: it couples internal tables, migration versions, identities and separate media storage. Wizard-only seeding is smaller for public-media samples, but does not solve our local-image inputs or repeatable post-setup updates.

## F2. Exclude internal material by contract

Use a positive file-and-field allowlist, not “upload all JSON” or model classification of prose.

- **E1:** Writer Markdown: `write-content/kit/contracts.md:286` puts `SEO Principles Applied` and `Handoff Notes` after `<!-- METADATA -->`. Existing extraction truncates there (`ASTRO/subroutines/phases/content-extraction.md:171`); `_shared/constants/metadata-boundary.json` also declares legacy headings `SEO Principles`, `Handoff Notes`, `Writing Notes`. Frontmatter is control metadata, with route/type explicitly projected. Keep the actual persuasive copy, exclude commentary explaining its principles.
- **E2:** Composition fields `sections[].rationale`, `image.suggestion`, source filesystem paths and layout controls are not editorial copy (`design-create-compositions/kit/contracts.md:27`). `component`, `sectionId`, `parseStatus`, `shape`, and source bindings remain conversion/render metadata, not editable prose. Import only declared content props and media values.
- **E3:** Do not ingest `.spec/shared/business/strategy/`, journey audit folders or `SOURCE.md` (`extensions/journey-strategy-buildout/extension.md:24`), Lens `annotations[].comment/targetType/target`, or applied-annotation evidence (`ASTRO/subroutines/targeted/apply-site-annotations.md:37`). Approved edits already reflected in page data remain content.
- **E4:** `src/data/shared/site-chrome.json` has public `header/footer/logo/contact`; navigation labels/links are content. `meta-lookup.json` is intermediate, but its resolved title/description remain public SEO fields (`ASTRO/subroutines/prep/shared-data-prepass.md:184`, `:195`). Derived route projections should remain derived, not duplicate editable datasets.

These contracts identify exclusions, not proof that every consumer build is clean. Internal text already mixed into an allowed prose value cannot be reliably removed by field allowlisting. Halt for source correction when detected; do not silently regex-delete ordinary copy or buy a model pass for every record.

## F3. Component fields

One component can map to one block only when its content fits. EmDash has 17 types but no generic field-group type; blocks prohibit references/JSON/slugs/nested blocks and cap arrays at 100. Repeaters prohibit nested repeaters, Portable Text and references (`DOCS/reference/field-types.mdx:8`, `:530`, `:574`). Nested navigation and relation-backed listings therefore break universal one-to-one mapping.

Declare versioned component-to-field mappings alongside kit contracts, with project-local mappings for custom components. Generate schemas, payload projection and typed render adapters from those declarations. For incompatible structures, explicitly model separate section/entity collections with page-level references or fixed section bindings. Keep layouts code-owned. Never silently flatten, truncate or substitute raw JSON editing.

## F4. Fork changes

Keep runtime-shape Q2's conversion recommendation, but replace “model designs starting content” with deterministic compilation after mapping approval. Content-model must settle mapping exceptions; media must choose direct upload versus site package; verification must prove exclusions, field/media/reference completeness, rich-text fidelity, rendered parity and rerun preservation.

Also confirmed: `inject-context.ts:129` bypasses blueprint lookup when `handoff.route` exists; otherwise inserted phases fail at `:137`. Explicit route propagation is sufficient for that specific failure. A universal injector rewrite is not established.
