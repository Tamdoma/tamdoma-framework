# Brief: headers-cache-region

## What

`_shared/libraries/csp/scripts/write-policy.ts` writes its `_headers` rules inside `# tamdoma:headers:begin` / `# tamdoma:headers:end`, adds `/_assets/*` `Cache-Control: public, max-age=31536000, immutable`, keeps every foreign line byte-exact, adopts old unmarked files by complete legacy signature, and refuses colliding or ambiguous lines through one exported check that `dev-build-astro/scripts/verify-csp-freshness.ts` also runs. Freshness compares the region only.

## Why

The writer owns the whole `_headers` file, so a hand-added cache rule is erased or flagged `HEADERS_STALE` at the next build, and hashed assets get `max-age=0` revalidation on every visit (Tamdoma/tamdoma-framework#681). It is the third whole-file-writer report (#254, #329).

## Done-criteria

1. A fresh write produces the region with the `/*` security block, the workers.dev noindex rule and the `/_assets/*` immutable rule, and a second write is byte-identical. Proof: own test.
2. An unmarked file shaped like the seed (old `/*` block with drifted CSP values, workers.dev rule, hand `/_assets/*` and `/images/*` rules, comments) is adopted: the legacy blocks become the region and `/images/*` and comments stay byte-exact; a file with only foreign rules gets the region inserted at its head with its bytes kept (E); a CSP-only `/*` block is refused as ambiguous (B). Proof: own test.
3. The writer exits before writing either output, naming the line or file and the fix, for: a foreign rule setting or detaching Cache-Control on a path not provably disjoint from `/_assets/`; a foreign `/*` rule setting or detaching a region header; a file under `public/_assets/`; a partial legacy signature; `Cache-Control` in `security.headers` (C). `verify-csp-freshness.ts` shares the collision, `public/_assets/` and `security.headers` refusals and fails a built `dist/_headers` with no region or malformed markers as stale; it never adopts (C,D). Proof: one good and one broken case each.
4. A changed line inside the region fails freshness, and a noncolliding change to a kept foreign rule (an `/images/*` value) passes (B). Proof: own test plus the rewritten `csp-headers-freshness.test.ts` drift cases.
5. The csp-spine stage-5 prep runs past the sitemap finalizer check (fixture finalizer refreshed from the kit), and the csp tests assert the region property instead of whole-file text. Proof: `bun test ./.claude/hooks/tests/csp-spine.test.ts ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-headers-freshness.test.ts`.
