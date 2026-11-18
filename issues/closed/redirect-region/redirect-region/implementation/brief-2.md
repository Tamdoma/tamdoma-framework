# Brief 2 — redirect-region U2: verifier region scoping

## 1. Goal

`verify-redirect-continuity.ts` scopes its judgments to the marked region of `public/_redirects` (`# tamdoma:redirects:begin` / `# tamdoma:redirects:end`): map parity and 301-only on region lines, Cloudflare first-match chain/loop detection on paths containing a region line, whole-file rule budget, foreign lines otherwise unjudged. Plan decisions D1, D3, D4, D5, D7. Leaf issue #675.

## 2. Acceptance criteria

1. A foreign line identical to a region rule passes; a foreign 3-field line sharing a region rule's exact source with different content reports a `Duplicate redirect rule source` error.
2. A file whose foreign lines hold a `302`, a `200` rewrite, a non-3-field line, a non-canonical source, a foreign-only chain and a foreign-only duplicate reports zero errors and passes.
3. Chains/loops are reported when the path's hops include a region rule — both directions, region target matched by foreign splat (`*` last segment) or `:`-placeholder (one segment). A foreign `200` rewrite of a region target is not a hop (negative case asserted).
4. Whole-file budget: >2000 static rules or >100 dynamic rules fails even when the region alone is within bounds; 2000 static passes. Static = region rules + foreign 3-field rules + foreign non-3-field non-blank non-comment non-marker lines; dynamic = foreign 3-field rules whose source contains `*` or `:`.
5. Unclosed `begin`, repeated `begin`, stray `end`: verifier errors name `line <N>` (1-based, the violating marker line). A file with no markers has an empty region: map parity reports `Missing emitted rule` per expected form, no marker error.
6. `verify-redirect-continuity.ts` exports `REGION_BEGIN` and `REGION_END` as its own kept copy (it must not import from `dev-build-redirects`).

## 3. Read-first list

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (the file you change)
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — committed tests, section "redirect-region criterion tests" + the `regionBlock` rescoping
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` — `readRedirectRules` shows `#`-skip and `*`/`:`-skip behavior for comparison only
- ponytail style: minimum diff, reuse `normalizePath` and `parseRules` pieces already in the file

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`, `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`. No shared test resource. Depends on: none. Worker worktree created at commit `cfe6d34e18` (tests already committed; do not touch them).

Mechanics to implement:

- Marker scan: lines whose trimmed text equals a marker. Violations → errors naming `line <N>`: a second region (repeated), `end` with no open region, `begin` never closed. Between a valid pair: region lines; all others foreign.
- `parseRules` strict checks (3-field + canonical source) apply to region lines only; foreign 3-field lines parse leniently into rules {source: literal field, target, status} with no canonical/status check; foreign other-field-count lines are foreign text.
- `staticBySource`: all 3-field rules, first occurrence wins (file order). `dynamicRules`: foreign 3-field rules with `*` or `:` in source, file order. Lookup: static exact hit first, else first matching dynamic (`*` = suffix wildcard, `:name` = one non-empty segment). Hop statuses: `301 302 303 307 308`; `200` and others end the path. `normalizePath` the target; `http(s):` targets end the path. Walk from every static source; dynamic sources start no walk. Report `Redirect chain detected: <n0> -> ... -> <nk>` for a region-involving path with ≥2 hops, `Redirect loop detected: <n0> -> ... -> <n0>` on revisit. Region membership is per-rule, not per-source. Splat/placeholder substitution is NOT performed (opaque terminal) — a stated limit.
- Scope `not 301`, `Duplicate redirect rule source`, `Unexpected emitted rule source`, `shadows a built page`, `Missing emitted rule`/`Emitted target mismatch`/`not terminal` to region rules; `Duplicate` also fires when a foreign 3-field rule shares a region rule's exact source with different trimmed content.
- `emitted_rule_count` = region rule count.
- `redirect-continuity.md`: state the region-scoped checks and foreign-line treatment.

## 5. Do-not, reasons and exceptions

- Write or edit no test file; a planned test that stays red once your code is correct is a mismatch you return. Exception: none.
- Do not import anything from `dev-build-redirects` in the verifier (independence contract). Exception: none.
- Do not touch `emit-map.ts` or `emit-map.md` (U1 owns them); tests exercising the emit CLI stay red in your worktree — expected, not your failure. Exception: none.
- Do not change inventory/live-route/Wrangler/origin/byte-equality behavior. Do not read or write `.env*`. No `git stash` — commit WIP then `git reset --soft cfe6d34e18` and make your one returned commit. No pattern-kill of processes.
- Restated: only verifier code and its doc; tests are read-only inputs.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Read the verifier and the new test section.
3. Implement marker scan, scoped rules, first-match chain graph, whole-file budget.
4. Update `redirect-continuity.md`.
5. Run the suite (section 7): verifier-side asserts must hold; emit-side asserts in shared tests and the marker-agreement export assert may stay red (U1 hasn't landed in your tree).
6. One commit on `cfe6d34e18`.

Advisory size: about 2 files and under 15 turns.

## 7. Commands

- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region --name u2-fixtures -- bun run test:redirect-continuity:fixtures`

Cite the `check` line. No `akrogon verify` or other checks — A's.

## 8. Done-when, evidence and report

Done when: `foreign lines join no checks` passes, `chains and loops through a region line are reported` holds all its verifier asserts, `the budget counts the whole file` holds, verifier-side marker-error asserts hold, `a foreign line identical…`/`a same-source foreign rule…` verify halves hold, `continuityModule` exports markers, all previously-green fixture tests stay green (`createFixture` cases, chains/loops, non-301, orphan, noncanonical, emit-agreement verify halves, inventory chain), `redirect-continuity.md` updated, one commit. Report: commit id, cited `check` lines, pasted suite summary, red asserts remaining pending U1 merge, plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
