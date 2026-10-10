# Review A: csp-contribution-compiler

Base `286235e6e` → reviewed head `20eba1218`. Debate was off (`debate: no`), so no positions/rebuttals; judged the diff against plan.md D1-D12 + implementation notes, the design's owned/excluded surfaces, and the brief's 9 done-criteria.

## Evidence checked

- `compile.ts`/`directive-model.ts`/`write-policy.ts` read in full: pure compiler drops review applicability, deterministic ordering, baseline prepended in write-policy (not invented inside compileCsp), all input converters fail with file path on malformed input. `origin: 'baseline'` / `request_kind: 'none'` extension is documented and self-consistent.
- `pattern-build-origin.cjs`: additive `csp` block, reads only, null-safe for no-integrations sites; existing record fields untouched (sitemap-shape consumers unaffected).
- `pattern-emdash-worker.ts`: `withCsp` wraps redirect, 410 and fallthrough; `Response.redirect` immutability handled by rebuild.
- `deploy-core.ts`: `analytics_config_path` → `dist_root` rename is complete (schema, contracts.ts, SKILL.md, emit-deploy-config, resolve-deploy-target, preflight); `loadBuiltHeaders` parses only the `/*` block; the `!emdash &&` guard kept (emdash path is `src/worker.ts`) while the analytics condition is gone — criterion 2 met.
- `security-hints.md` rewritten end-to-end: provider coverage preserved (5 self, GTM 5 directives, GA4 connect+img, Clarity 3 origins × 3 directives), step 5 Lens block + step 7 header render + `security.headers` output all gone; `csp_posture` emitted.
- `.claude/` grep for `csp_hints`/`security.headers`/`analytics_config_path`: remaining matches are either legitimate non-deploy consumers (`dev-build-astro` `analytics_config_path` reads the config for apply-config, unchanged contract), fixture recordings, or `issues/` history. No live stale emitters.
- Stage-1 recording verified: `log.md` shows Result: DONE with 24 `csp_contributions`; `meta.json` has revision_hint `a66a1c36c`, claude 2.1.293; session.json + transcript present; replay asserts dispatch count, `checkChildTier`, and contribution shape.
- Stage-5/6 spine mechanics verified by reading + the green run: real `runPrep` dry-run, real `astro build` in fixture, real in-process emdash worker fetch.

## Checks run during review

- `bun run hooks:selftest` — 2310 pass / 0 fail (2 todo are the declared stages 7-8 stand-ins).
- `bun run hooks:parity`, `contracts:verify`, `hooks:typecheck`, `skills:typecheck`, `test:migrate-deploy-workers:typecheck`, `hooks:typecheck:state-fixtures`, `fingerprint:typecheck`, `lint` — all green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 265 pass.
- `Test-Change:` trailers: all commits carrying test-file changes have trailers; the U3 gap was closed by `20eba1218` trailer-only commit. Each trailer's cited source checks out (byte-equal kit copies, brief criteria).

## Findings

### Nits (deferred, non-blocking)

- **N1 — stage-5 first case byte-equality is partially structural.** `expectShippedHeaders` compares `public/_headers` (post-merge) to `dist/_headers` bytes. Because stage 4 already wrote `public/_headers` via write-policy with the same content, the merge over an identical file cannot prove `loadBuiltHeaders` copied bytes from dist. Realistic source/consequence: a multi-header or ordering drift in `loadBuiltHeaders`/`mergePublicHeaders` would slip this specific assertion — but the mutation red-case (`drifted` `_headers` fails the check) and the baseline-only second case do catch content loss. Promoted to Fix only if a real `_headers` shape (comments, other headers, extra blocks) is shown mishandled.
- **N2 — `readBuiltCspHeader` scans the whole `_headers`, not the `/*` block.** A hand-authored `_headers` whose first CSP line sits in a non-`/*` block before the `/*` block would record that other line as `csp.header`. Our pipeline always writes CSP under `/*` first, so today's consequence is nil; flag if a fixture ever ships a per-path CSP rule before the universal block.
- **N3 — `checkChildTier` transcript path check is vacuous for the committed recording.** `child_transcript_path` in session.json points at the consumer's capture-time absolute path, which doesn't exist in the repo; `checkChildTier`'s `unrelated-child` path comparison can therefore never fail on replay. The model/effort pinning still executes. A tamper-evidence gap, not a correctness one — a forged transcript that happens to contain matching model/effort entries would pass. Promote when a real mismatch case exists.
- **N4 — `csp-spine` stage 6 stubs `@emdash-cms/cloudflare` rather than importing the real package.** The unit under test (the kit worker's fetch wrapper) is real; the stub supplies `emdashFetch`/`PluginBridge`/`createScheduledHandler`. The redirect branch (the Worker-generated response the criterion names) is exercised against real `matchWorkerRedirect`. A stubbed-emdash bug would not be caught — accepted, since @emdash-cms internals are out of leaf scope.

### Fixes

None.

## Docs

Affected docs were updated in the diff (`security-hints.md`, `csp-security-guide.md`, `emit-deploy-config.md`, `setup.md`, `apply-config.md`, `SKILL.md`s, blueprint gate rows, kit contract docs). No `AREA.md` in the diff. No documented behavior left claiming analytics renders the final header.

## Verdict

`nits` — criteria 1-9 all carry green proof in `hooks:selftest`; the four nits lack a realistic defect source today.
