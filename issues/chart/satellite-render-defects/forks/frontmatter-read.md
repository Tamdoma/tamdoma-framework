# frontmatter-read (#383)

## Question

Q1. How should the renderer read page front matter so a YAML-quoted value (`'A reader''s checklist: license.'`, double-quoted escapes) renders exactly once, and what happens to a value that YAML types as non-string (number-like title, date, null, list)?
- (a) `js-yaml` `load` in `site-dist.ts` `parseFrontmatter`, required keys (slug, kind, url_path, title, meta_description) must be non-empty strings, anything else halts `CONTENT_FRONTMATTER`;
- (b) keep the line splitter and add YAML unescaping;
- (c) another reader.

Q2. Which other front-matter readers in the renderer or the satellite pipeline share the bug, and are they in scope?

### Carries

- Reader: `.claude/skills/dev-render-satellite/scripts/site-dist.ts` `parseFrontmatter` (imports only `dump as dumpYaml` from js-yaml). Bundled into every frozen `render.js`.
- Writer: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `serializeMarkdownDocument` (`yaml.dump`), called from `assemble-page.ts`; the same file reads with `yaml.load`.
- Opening map (A,B,C): pick (a); B: do not import the writer's whole contract module into the bundle; pitfalls: typed values halt not coerce (A,C); round-trip test through the real `serializeMarkdownDocument` (B,C).
- Shared opening map section "#383 YAML front matter".

## Findings

Full notes: ../slots/forks-B.md, ../slots/forks-C.md, merged ../slots/forks-merged.md section "frontmatter-read (#383)". No rebuttal on this fork.

- better-than-training, `scripts/site-dist.ts` `parseFrontmatter`, read 2026-10-24: line splitter strips one quote pair, never unescapes; callers `collectSources` and `loadPhotos`; imports only `dump as dumpYaml` from js-yaml. (A,B,C)
- better-than-training, `content-weaver-contract.ts` `serializeMarkdownDocument` (`yaml.dump`, `noRefs`, `lineWidth:-1`) and `parseMarkdownDocument` (`yaml.load`). (B,C) A ran `yaml.dump` at the opening map: emits `'A reader''s checklist: license.'`.
- better-than-training, `photo-targets.ts` `listPhotoTargets`, `photo-gate.ts` `pageBodiesBySlug`, `homepage-design-render.ts` `homePageBody`: slug and body only via `SLUG_RE`. (B,C)

## Taken

A's pick (autopilot), 2026-10-24.

Q1: (a). `parseFrontmatter` reads the block with js-yaml `load` (added to the existing import); the five required keys must be non-empty strings; a number, date, null, list or blank in a required key, a block that is not a mapping, and malformed YAML each halt `CONTENT_FRONTMATTER` naming file and key or the parser message; extra keys are ignored as today. Body bytes from `FM_RE` stay untouched so `loadPhotos` hashes do not move. Only the parser's own error type is caught at the boundary. Rejected: (b) hand unescaping, which reimplements YAML; importing the writer's `parseMarkdownDocument`, which pulls writer contract into the frozen bundle. (A,B,C)

Q2: only `site-dist.ts` changes. The three slug-only readers stay; the single-quoted-slug residual is recorded in the leaf design. Writer-side readers already use `yaml.load`. (A,B,C)

Standing dissent: none.

Clarification 2026-10-24 (A, from leaf review C D5): "non-empty strings" means non-empty after trimming whitespace, so a whitespace-only required value halts.
