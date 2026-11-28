# Final-shape check, slot C: `emdash-launch-fleet`

Checked against `main` at `7197f08c06` (2026-11-28).

1. **ok**
2. **Defect (`#908` schema field-type check is unreachable on `seed/seed.json`)**:
   - **Evidence**:
     - `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts:7-8,46,229-245` (`[primary: code, 2026-11-28]`): `"Markdown flags drive Portable Text conversion in build-seed and are not stored in the schema."` `BlockMapField.type` is only `"text" | "string" | "image" | "repeater"`.
     - `.claude/skills/dev-build-emdash/scripts/build-seed.ts:195-200` (`[primary: code, 2026-11-28]`): `toSeedField` writes only `{ slug, label, type, required?, validation? }` — `seed/seed.json` never carries `type: "markdown"`, `type: "portableText"`, `type: "url"`, or `type: "enum"` (URL fields like `href` in `dev-build-astro/kit/emdash/block-map.json` are `type: "string"`, prose/heading fields are `type: "text"`).
     - `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts:197` & `test/first-boot.test.ts:19` (`[primary: code, 2026-11-28]`): `checkOne` looks up `[".emdash/seed.json", "seed/seed.json"]` and existing fixtures write `.emdash/seed.json` only.
   - **Consequence if built as written**: Gating markdown tokens on "when that field is markdown or portable text" in `seed/seed.json` is dead code that never triggers on any converted site (silently dropping table/list/link checks everywhere), and reading only `seed/seed.json` misses `.emdash/seed.json`.
   - **Fix**: Read `[".emdash/seed.json", "seed/seed.json"]`, prefer a `type: "text"` field from the block's seed schema (avoiding `type: "string"` URL/short fields unless no `text` field exists, and skipping `href`/`url`-shaped slugs/values on fallback), and assert all 6 tokens (`unicodeVal`, `multiFirst`, `multiSecond`, `Col1`, `Nested 1a`, `/about` — every one survives both plain-text and markdown HTML rendering) on `type: "text"`, OR read `markdown: true` from the merged block map (`loadMergedBlockMap`) if markdown-only gating is genuinely wanted.
3. **ok**
4. **ok**
5. **ok**
6. **ok** (standing dissent on 1-year lifetime for orphaned gate tokens accurately recorded as written).
7. **ok**
