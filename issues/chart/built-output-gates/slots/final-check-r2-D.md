# Final check r2 D: built-output-gates

Slot D. Code re-read at head `def6a2465a` on 2026-11-18. Evidence is practitioner tier.

## F1

F1: none

## F2

I verified the injector order (`_shared/scripts/inject-schema-facts.ts:104-106`: globals, route facts, `binding.tokens`). My round-1 "build record wins" was wrong, and the withdrawal is right.

**[r2]** "build defaults stand in for the injector's globals and route facts" leaves one pitfall with no removal. The defaults are not the injector's values for `current-url`.

- Route facts carry `current-url` in the trailing-slash form: `"/contact/": { "current-url": "https://spine.example.com/contact/" }` (`.claude/hooks/tests/fixtures/schema-spine/family/facts.json`, and the same in `recordings/producer-local/output/facts.json`).
- When the plan binding does not set `current-url`, the injector uses that route-facts value, and the worker emits `https://<site>/contact/#webpage`.
- The verifier's default is the page URL under the Q1 policy. With the kit policy (`file`, `never`) that is `https://<site>/contact#webpage`.
- WHATWG parsing does not make `/contact/` equal `/contact`. So a correct build reports `SCHEMA_MISSING_ID` on every such route. That is #655 again through the default path.

Removal, either one:
- The verifier reads the facts file when it exists and applies the same merge (one exported function shared with the injector). It uses the build defaults only when no facts file exists, which is the standalone `build-verify` case that sank B's O3.
- Or the defaults apply only to `site-url` and `home-url`, and `current-url`/`page-url` stay plan-or-unresolved as today.

Proof case to add either way: route facts with a slash-form `current-url`, no plan binding for it, kit policy. It must pass.

Second pitfall, smaller: "compared as parsed URLs" needs a stated fallback. An id pattern with an unresolved `[token]` or a `*` wildcard (`verify-schema-conformance.js` `idMatcher`) does not parse as a URL. Removal: when either side fails to parse, compare the strings as today.

**[r2 D]** on `[Location_URL]` and `[Service_URL]`: holds, given the injector order.

## F3

F3: none

## F5

**[r2 B,C]** two byte-equal drift checks in `test/mpa-navigation/run.js`: consistent with the existing `KIT_CONFIG_DRIFT` check (`run.js:184-188`). They compare against the live kit file, not a hand-copied list, so they do not conflict with the standing rule on copies. One note: the cast removal makes the fixture block equal to the kit block, so that edit must land in the same leaf as the check or the suite goes red.

F5: no block.

## F7

F7: none. One limit to state in the leaf: a page with an unclosed fence gets empty frontmatter, so `frontmatterPrerendered` returns the default. Astro treats such a file as having no frontmatter too, so the reader matches the build.

## Verdict

F1: ok
F2: block: default `current-url` (policy form) differs from the injector's route-facts value (slash form), so correct builds fail when the plan does not bind it
F3: ok
F4: ok
F5: ok
F6: ok
F7: ok
