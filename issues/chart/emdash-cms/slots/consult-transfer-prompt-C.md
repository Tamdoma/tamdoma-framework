# Consult: content transfer and component fields (slot C, blind)

Context: same EmDash chart. Read /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/emdash-map/intake.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/emdash-map/map-merged.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/emdash-map/fork-runtime-shape-merged.md. EmDash docs clone: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/emdash-map/../em/repo/docs/src/content/docs.

Operator correction, verbatim (2026-09-29):
"When transfering the content over, we need to make it as deterministically as possible, so the spend doesn't go out of control. There are also things inside of prose (like SEO conversion blueprint prose) that shouldn't go in. Make sure to count all that in. Also, as far as the custom pages go (most of them), they need to have component-like custom fields that match. Something like mapping Astro components and props to the EmDash fields. If it makes sense."

Facts A found (verify, do not trust):
- `emdash seed` writes only a local SQLite file (`--database`, reference/cli.mdx:82-99). No documented remote D1 seed. `` URLs must be public http(s), not localhost (cli.mdx:695-701).
- inject-context.ts:129-140: with no routeArg and no handoff.route, it looks the phase up in the blueprint file and fails "phase X not found in blueprint" for an inserted extension phase.

Answer independently, grounded in file:line and docs:
1. Deterministic transfer: which parts can be a pure script (src/data JSON, compositions, shared chrome, media) into EmDash, and which truly need a model? What is the smallest model-free path to put content into remote D1 (local seed then SQL import via wrangler d1, CLI content create with a token, wizard seed, other)? Name cost and failure points.
2. Excluded prose: find exactly what in the build output is internal and must not reach EmDash (e.g. write-content SEO blueprint-application notes, annotations, strategy text, journey notes). Name the files and fields, and whether the exclusion can be a fixed allowlist rather than judgment.
3. Component-to-field mapping: can each Astro section component plus its props become an EmDash block type or field group, one to one? Check against EmDash limits (block field types, no nested blocks, no references/json/slug inside blocks, 100 max, 17 field types). Where does one-to-one break, and what is the fallback? Should the mapping live as a declared schema per component in the kit, generated not guessed?
4. Which merged forks this reshapes (runtime-shape Q2, content-model, media, verification) and your recommendation.

Write /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/emdash-map/consult-transfer-C.md, under 900 words, no provider writes. Then print "consult-C done".
