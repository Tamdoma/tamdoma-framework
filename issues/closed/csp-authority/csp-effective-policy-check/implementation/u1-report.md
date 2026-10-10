# U1 report: csp/effective-policy check module + CLI

Commit: 40e630b7f (detached HEAD, single commit, only owned paths).

## Changed files and reasons

- `.claude/skills/_shared/libraries/csp/effective-policy.ts` — new. Exports `EvaluationKind`, `CollectedRequest`, `PolicyFinding`, `directiveChain` (CSP3 chains: elem/attr splits, form-action no fallback), `effectivePolicy`, `sourceMatchesUrl`, `reviewGrantFindings` (D6), `parseHtmlRequests`, `collectRequests` (html + css via node-html-parser, route = dist html path), `readHeaderPolicies` (`/*`, `/x/*`, exact; comma lists via `parsePolicyList`), `checkPoliciesForRequests` (intersection over all occurrences; review-grant scan included). Reuses parser + occurrence types from `integrations/lens/review-csp-contract.ts`; does not touch shared vocabulary.
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts` — new. CLI per D7/D8: `--built --dist-root --base-url`, `--served --capture [--dist-root --base-url]`. Prints `{"findings":[...]}`; exit 0 clean, 1 findings or ReviewCspSyntaxError (named), 2 usage/parse errors incl. missing/non-dir `--dist-root` (no fallback). Served mode: expected_csp whitespace-normalized equality -> blocked finding naming served+expected; body -> own requests + meta; no body -> `--dist-root` route lookup; else policy-only (grant scan still runs). Missing base-url defaults to synthetic origin `https://capture.invalid`.
- `.claude/hooks/tests/csp-effective-policy.test.ts` — new. 30 tests: chain table, restrictive-override (AC1), same-origin 'self', granting directive, two-header and header+meta intersection (AC2), form-action no-fallback, inline 'unsafe-inline', wildcard/scheme/port matching, review-grant naming origin+directive for script + api origins (AC3), collector shape incl. meta CSP + preconnect exclusion, CLI --built pass/fail/exit-2 cases, --served meta-block, expected_csp mismatch, review grant, dist-root fallback, clean exit, malformed capture.

## Tests run

- `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts` — 30 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/csp-spine.test.ts` — 14 pass, 2 todo (stages 7-8, U2), 0 fail.
- `AKROGON_BASE=0b9806... bun run hooks:parity` — 23 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings in test-audit-backlink-portfolio docs, untouched).
- `bun tsc --noEmit --strict --skipLibCheck --moduleResolution bundler` on both new files — clean. (`hooks:typecheck` passes but its tsconfig does not cover `skills/`.)

## Deliberate break

Changed `requestAllowedBySources` URL branch to `return true || ...` (everything allowed). Result: 9 tests red — restrictive-override, two-policy, meta-block, form-action, scheme-port, CLI --built grant-removed, CLI --built meta, CLI --served meta-block, CLI --served dist-root. Reverted; suite back to 30/30.

## Known limitations

- inline-script chain is `script-src-attr,script-src,default-src` per the brief table; CSP3 actually governs inline <script> blocks via `script-src-elem` (and <style> via `style-src-elem`). A policy granting inline only on the -elem directives reads as blocked. Documented in code.
- Inline allowance requires literal `'unsafe-inline'`; nonces/hashes are ignored (collector does not capture them). A hash-only policy reads as blocking inline.
- Bare `*` and bare scheme sources (`https:`) never trigger review_grant findings — they are a different problem class, not a shipped review grant.
- CSS-internal requests are attributed to the css file's own route; path-scoped _headers blocks would be applied as if the css were a page.
- Host-source path matching is prefix-of-pathname (brief approximation).
- Served mode without --base-url uses `https://capture.invalid` as page origin, so 'self' there never matches a real site origin.
- Runtime JS `fetch` calls are not collectible (static analysis, plan R1).

## Unverified criteria

None — AC1-5 all green in this worktree.
