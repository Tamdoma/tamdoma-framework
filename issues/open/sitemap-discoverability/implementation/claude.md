# Position

The planning decision is settled (Forks A–D plus Delta 1/2 in `../planning/plan.md`),
so this is an execution position, not a re-litigation. My judgment after reading the
live surfaces: the four edit sites are mechanically small, but the work is **gated by
one empirical unknown** that the plan already names as a prerequisite — what
`@astrojs/sitemap` actually emits for a real below-limit build, and which pages it puts
in the sitemap. That unknown is unresolvable inside this checkout because the integration
is not installed here (only in scaffolded sites), confirmed by the unresolved seed anchor
in `../planning/plan.md` `## Doc/Code Tensions`. So the correct execution order front-loads
a throwaway scaffold build, then writes the rename hook, then the gate whose parity filter
is *calibrated to what that build proved*, not assumed.

The single highest-leverage execution truth I want on record before any code is written:
**the parity contract and the integration's real output set must be reconciled empirically
first.** Everything else is rote pattern-matching against existing gates.

# Recommended Direction

Execute in six ordered steps, each with a concrete surface. Steps 2–6 do not start until
step 1's facts are in hand.

**Step 1 — Prerequisite scaffold build (Delta 2 gate, do this first).**
Stand up a minimal throwaway Astro site outside this repo, `npm i @astrojs/sitemap`, give
it 3–4 real pages plus one `<meta name="robots" content="noindex">` page and a 404, build
it, and record three facts from `dist/`:
1. Below-limit emission shape — confirm exactly one standalone `sitemap-0.xml` (a complete
   `<urlset>`) plus a `sitemap-index.xml` pointer, which is the assumption the chunk-count
   rename depends on (`../planning/plan.md` Fork B, Delta 2).
2. Whether the noindex page appears in the sitemap.
3. Whether `404.html` appears in the sitemap.
Facts 2 and 3 set the gate's parity filter (see Risks #1). If fact 1 is false, stop and
revise the algorithm before writing it — do not ship a dormant XML-rewrite path
(`../planning/plan.md` Delta 2).

**Step 2 — Merge integration in the kit config template.**
In `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`, the integrations
array is `[svelte(), sitemap()]` at lines 46–52
(`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`). Append an inline
integration object after `sitemap()` so its `astro:build:done` hook runs after the sitemap
integration writes files (hook order follows array order, `../planning/plan.md` Finding 5).
The hook receives `{ dir }` (a `URL`); resolve it with `node:url` `fileURLToPath`, then with
`node:fs` sync calls: read the output dir, count files matching `sitemap-<N>.xml` (excluding
`sitemap-index.xml`). Exactly one ⇒ `renameSync` it to `sitemap.xml` and `rmSync`
`sitemap-index.xml`; two or more ⇒ return without touching anything. Keep it a pure
transform — no `try/catch` around the rename/delete, so a real I/O failure propagates
(`../planning/plan.md` Delta 1, and the global no-silent-error / no-broad-catch constraint).
Add only the two `node:` imports; leave `site`, `trailingSlash: 'never'`, and
`build.format: 'file'` untouched (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
lines 67, 78).

**Step 3 — robots.txt directives (two edits, one file).**
In `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`, change the static
template `Sitemap: https://acme.com/sitemap-index.xml` (line 258) and the dynamic template
`Sitemap: ${import.meta.env.SITE}/sitemap-index.xml` (line 274) to `/sitemap.xml`
(`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`). These are the only two
`/sitemap-index.xml` references in the scaffolding (`../planning/plan.md` Finding 6).

**Step 4 — Gate script `scripts/verify-sitemap.js`.**
Mirror the canonical gate shape of `.claude/skills/dev-build-astro/scripts/verify-404.js`:
CommonJS, `verifyDist(projectPath)` returning 0/1, a `selfTest()` that walks a fixed
fixture-case array, a `--self-test` flag, `process.exit`, `module.exports`
(`.claude/skills/dev-build-astro/scripts/verify-404.js`). Reuse the dist-walk primitive and
the fail-closed idiom from the H1 gate: `require('../../_shared/libraries/meta-slice')`,
call `extractMetaSlice(distPath)` inside a `try/catch` that returns 1 only on
`MetaSliceDistError` and rethrows anything else
(`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` lines 12–20). Checks:
presence/non-empty `dist/sitemap.xml`; single-artifact (no `dist/sitemap-index.xml` or stray
`dist/sitemap-*.xml` when `sitemap.xml` exists); parseable non-empty `<urlset>`; parity
against the calibrated dist route set (Risks #1); duplicate `<loc>`; relative `<loc>`
(no scheme); host-inconsistent `<loc>`. Emit one specific uppercase failure code per finding,
matching the `CODE:detail` convention the existing gates use
(`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` lines 25–30). Route-key
normalization: `extractMetaSlice` keeps `.html` (`routeFromFile`,
`.claude/skills/_shared/libraries/meta-slice/index.js` lines 43–48), so strip the trailing
`.html` (keeping `index.html`→`/`) and compare on pathname against each `<loc>`'s pathname.

**Step 5 — Fixtures + self-test cases.**
Author hand-built `dist` trees under `scripts/fixtures/sitemap/`, each carrying real
`*.html` files (so `extractMetaSlice` walks them) plus the relevant sitemap artifacts:
`pass`, `missing`, `empty`, `unnecessarily-split`, `malformed`, `missing-route`,
`duplicate-loc`, `relative-loc` (or `wrong-host-loc`), `over-limit-multifile-pass`
(index + two stub `sitemap-N.xml`, no flat file ⇒ passes), and a noindex fixture whose
polarity is set by step 1 fact 2 (`noindex-excluded` only if the integration truly omits
noindex; otherwise `noindex-included`).

**Step 6 — Registration + docs + verification wiring.**
Add a `sitemap-shape` gate object to
`.claude/skills/dev-build-astro/verification-gates.json` with
`"phases": ["development"]`, `"blocking": true`, `"script": "scripts/verify-sitemap.js"`,
`"args": ["${project_path}"]`, a description, and `"timeout_ms": 15000`, matching the nine
existing gate entries (`.claude/skills/dev-build-astro/verification-gates.json`). Document it
as Gate 3 post-build with a report template and a failure-recovery row in
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`. Add
`"test:sitemap-shape": "node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test"`
to root `package.json`, and append it to the `framework:verify` chain alongside the other
gate self-tests (`test:analytics-id-gate`, `test:schema-conformance` are already in that
chain, `package.json` lines 35–36, 52). Add a `reference-index.md` row for the new script
and fixtures.

# Risks

Severity-ordered, each with the smallest safe fix and its verification.

1. **Parity-filter calibration is the real risk, not the rename (highest).** The gate's
   expected route set must equal what `@astrojs/sitemap` actually emits. The integration's
   `filter` callback sees only the URL string, not page meta, so neither the config nor a
   Delta-2-respecting merge step can drop `noindex` pages by meta — dropping them would
   require post-processing the XML, which Delta 2 forbids (`../planning/plan.md` Delta 2). If
   the integration includes noindex pages but the gate filters them out (copying the H1
   gate's `noindex` skip at
   `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` line 24), every
   scaffolded build fails parity with a false "extra sitemap route." **Fix:** treat the H1
   gate's noindex skip as a *hypothesis*, not a given; pin the gate's filter (noindex in/out,
   404 excluded, redirects excluded) to step 1's observed emission set, and encode that
   polarity in the fixtures. **Verify:** the `pass` fixture must reproduce the real build's
   exact route↔loc set; the noindex fixture's polarity matches fact 2.
2. **`extractMetaSlice` walks `404.html` and every status page; the sitemap likely omits
   them.** `extractMetaSlice` applies no filtering and returns all `dist/**/*.html`
   (`.claude/skills/_shared/libraries/meta-slice/index.js` lines 50–70), so a naive parity
   compare flags 404 as a missing sitemap route. **Fix:** exclude the known non-indexable
   stubs (`/404`, and whatever step 1 shows the integration omits) from the gate's expected
   set, the same way the H1 gate scopes its checks. **Verify:** `pass` fixture includes a
   `404.html` that is correctly absent from both the sitemap and the expected set.
3. **XML well-formedness has no in-repo parser.** Dependencies are `node-html-parser` and
   `parse5` (both HTML, `package.json` lines 82–83); there is no XML validator. **Fix:** keep
   it shallow and dependency-free — extract `<loc>` with a scoped regex and assert a single
   non-empty `<urlset>` wrapper, matching the regex idiom the existing gates use
   (`.claude/skills/dev-build-astro/scripts/verify-404.js` lines 6–10). Do not add an XML
   dependency for deep schema validation (YAGNI; the artifact is machine-generated).
   **Verify:** the `malformed` fixture (broken/truncated `<urlset>`) returns nonzero.
4. **The prerequisite build cannot run in CI here.** `@astrojs/sitemap` is absent from this
   repo (`../planning/plan.md` `## Doc/Code Tensions`), so step 1 is a manual, out-of-repo
   confirmation whose result is captured in the implementation synthesis, not reproducible by
   `framework:verify`. **Fix:** record the three observed facts in `implementation/plan.md`
   so the gate's calibration is traceable to evidence. **Verify:** the recorded facts and the
   fixture polarities agree.
5. **`framework:verify` membership is easy to miss.** Wiring only `test:sitemap-shape` into
   `package.json` without adding it to the `framework:verify` chain leaves the gate unrun by
   the framework's own verification (`package.json` line 52). **Fix:** add it to that chain.
   **Verify:** `bun run framework:verify` exercises the new self-test.

# Simpler Alternative

The genuinely simpler execution path — within the settled decision — is to **fold step 1's
findings directly into the fixtures and skip any speculative gate branches**. Concretely:
build the gate against exactly the route set the prerequisite scaffold proves, with no
configurable filter, no host-canonicalization input, and no XML-schema validation — just
single-artifact presence, regex `<loc>` extraction, set-equality parity on pathnames,
duplicate detection, and absolute-URL/host-consistency checks. This avoids inventing a
canonical-host parameter the gate never receives (it only gets `${project_path}`,
`.claude/skills/dev-build-astro/verification-gates.json`) and keeps the new code at the same
complexity tier as `verify-404.js`. The merge integration stays a ~15-line pure transform.
I recommend this as the default; the only thing that can force more complexity is step 1
revealing a messier emission shape.

# Checklist

- [ ] **Step 1:** Scaffold throwaway Astro site + `@astrojs/sitemap`, build below-limit,
      record: (a) one standalone `sitemap-0.xml` + `sitemap-index.xml`; (b) noindex page in
      sitemap? (c) 404 in sitemap? Abort-and-revise if (a) is false.
- [ ] **Step 2:** Append inline `astro:build:done` integration after `sitemap()` in
      `pattern-astro-config-template.mjs`; chunk-count rename via `node:fs` sync; pure
      transform, no swallowing catch; add only `node:fs` + `node:url` imports; leave other
      config untouched.
- [ ] **Step 3:** Repoint static (line 258) and dynamic (line 274) robots.txt `Sitemap:`
      directives in `seo-structured-data.md` to `/sitemap.xml`; confirm no other
      `/sitemap-index.xml` reference remains.
- [ ] **Step 4:** Write `scripts/verify-sitemap.js` mirroring `verify-404.js`; reuse
      `extractMetaSlice` + `MetaSliceDistError` fail-closed idiom; checks = presence,
      single-artifact, well-formed `<urlset>`, calibrated parity, duplicate/relative/
      host-inconsistent `<loc>`; specific `CODE:detail` failures; `.html`-strip route
      normalization.
- [ ] **Step 5:** Author `scripts/fixtures/sitemap/` corpus (`pass`, `missing`, `empty`,
      `unnecessarily-split`, `malformed`, `missing-route`, `duplicate-loc`,
      `relative-loc`/`wrong-host-loc`, `over-limit-multifile-pass`, noindex fixture with
      step-1 polarity); wire `selfTest()` case array.
- [ ] **Step 6:** Register `sitemap-shape` in `verification-gates.json`; document Gate 3 +
      recovery row in `verification-gates.md`; add `test:sitemap-shape` to `package.json` and
      to the `framework:verify` chain; add `reference-index.md` row.
- [ ] **Verify:** `bun run framework:verify`, the new `--self-test`, and the existing gate
      self-tests pass; the prerequisite-build facts are recorded in `implementation/plan.md`
      and match the fixture polarities.
- [ ] **Preserve:** integration's page collection stays the completeness source; multi-file
      output still passes; nine existing gates and fixtures unchanged; `package.json` `type`
      unchanged (line 6).

## Rebuttal Addendum

Codex's independent position and mine sit inside a large shared envelope: synthesize
`implementation/plan.md` before executing, front-load the scaffold-build confirmation
as step 1, inline the `astro:build:done` integration after `sitemap()`, keep the hook a
chunk-count rename with no hardcoded limit and no swallowed I/O, repoint both robots.txt
templates, reuse `extractMetaSlice()` plus a gate-level `noindex` filter with `.html`
route normalization, and register the gate last. I am not relitigating any of that. The
rebuttal targets exactly three execution-design deltas where Codex's independent position
adds machinery I think the host reality argues against.

**R1 — The canonical-origin input is the right diagnosis but the wrong remedy.** Codex is
factually correct that the gate as scoped receives only `${project_path}` and therefore
cannot reject a sitemap whose `<loc>` entries are all absolute but all on the wrong host
(`.claude/skills/dev-build-astro/verification-gates.json`). And the contract genuinely has
no origin field: the gate input table declares only `project_path`, `mockup_path`, and
`gate_type` (`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
lines 16–20). Where I split from Codex is the proposed `--site-url ${site_url}` fix. First,
it is a cross-surface contract expansion: `resolveTemplateValue` only substitutes keys the
handoff actually carries in `inputs` plus a fixed special-case set, so a `${site_url}` arg
forces a new `site_url` input onto the handoff contract *and* a producer that populates it
at build time (`.claude/hooks/posttool/posttool-skill.ts` lines 46–64) — none of which the
planning decision authorized. Second, and more decisively, it is largely tautological for
the scaffold default: `@astrojs/sitemap` derives every `<loc>` host from the Astro `site`
value, and `site` resolves from `SITE`/`CF_PAGES_URL`
(`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` line 40), so a gate
that re-reads that same origin and compares it to the sitemap host is comparing `site` to
itself — it has no independent oracle for "the correct host." A uniformly-wrong-host
sitemap can only come from a wrong `site` config, which is a different defect from the
chunked-vs-flat discoverability defect this issue fixes, and it is already caught
downstream: `verifyDeployedSitemap` HALTs on host mismatch at go-live (`../planning/plan.md`
Finding 3). My recommendation stands: compare parity on pathnames (strip the origin from
each `<loc>`, compare path-to-path), keep relative-`<loc>` rejection (no scheme) and
mixed-host rejection (more than one distinct host in the set) — both decidable from the
`<loc>` set alone — and treat uniformly-wrong-host as out of scope. This does refine Fork
C's "normalize … to an absolute origin URL" wording (`../planning/plan.md` Fork C) into
pathname comparison; the synthesizer should reconcile that wording rather than carry an
origin input the gate never legitimately receives.

**R2 — The XML-parser concern is real; defaulting to a new dependency is not the answer.**
Codex is right that `node-html-parser` and `parse5` are both permissive HTML parsers, so a
gate that claims "well-formed XML" coverage through one of them would overclaim
(`package.json` lines 82–83) — my own Risk #3 conceded there is no in-repo XML validator.
We also agree on the empirical discipline: the `malformed` fixture must prove whatever check
ships. Where I split is Codex's "add a small XML parser dependency to project manifests and
lockfiles as part of this issue." That is scope expansion the planning decision did not
authorize, and YAGNI for a machine-generated artifact — `@astrojs/sitemap` output is not
adversarial input, so deep schema validation buys little. The honest move is to narrow the
gate's claim, not widen its dependencies: assert a single non-empty `<urlset>` root and
extract `<loc>` with a scoped regex, the same dependency-free idiom the existing gates use
(`.claude/skills/dev-build-astro/scripts/verify-404.js` lines 6–10), and let the `malformed`
fixture (a truncated/broken `<urlset>`) pin exactly what that catches. One cross-point: this
strict-parser demand is in tension with Codex's own R3 — richer multi-file parsing increases
the XML-structure handling Codex elsewhere wants to keep shallow.

**R3 — Full combined-chunk parity in multi-file mode is machinery for a path the scaffold
never walks.** Codex's two-mode model — multi-file mode reads `sitemap-index.xml`, follows
the chunk references, and applies combined-set parity — has a legitimate kernel I share: the
gate must not false-fail legitimate over-limit output (`../planning/plan.md` non-goal; my
`over-limit-multifile-pass` fixture already covers this). But building index-parse +
chunk-resolution + combined parity is real complexity for a branch that only fires above the
`@astrojs/sitemap` entry limit, and the entire premise of this issue is that scaffolded
marketing sites sit *below* that limit and should be flattened to one file
(`../planning/plan.md` Finding 1). Worse, the step-1 scaffold build that calibrates the
parity set will be single-chunk (`../planning/plan.md` Delta 2), so combined-multi-chunk
parity would ship entirely uncalibrated against any observed emission. My leaner contract:
multi-file mode recognizes the legitimate shape (an index plus ≥2 non-empty `<urlset>`
chunk files) and passes it; it does not replicate full combined-route parity. That honors
the non-goal at the complexity tier of `verify-404.js` instead of inventing a second,
untested validation path.

Net: I adopt Codex's three diagnoses and reject all three of its remedies, because each
remedy expands a contract, a dependency set, or a code path beyond what the settled planning
decision and the host's existing gate idiom support.

## Addendum Log

- Initial independent implementation position written against the approved planning brief
  (`../planning/plan.md`, all forks + deltas resolved). Grounded in the live config template,
  the `verify-404`/`verify-h1-meta-content` gate scripts, the `meta-slice` dist-walk, the
  robots.txt templates, `verification-gates.json`, and root `package.json`.
- Rebuttal addendum written against Codex's independent implementation position. Targets
  three execution deltas (canonical-origin input, strict-XML dependency, combined-chunk
  parity); grounded this pass in the gate input contract
  (`subroutines/phases/verification-gates.md`), the substitution resolver
  (`posttool/posttool-skill.ts`), and the scaffold `site:` source
  (`kit/pattern-astro-config-template.mjs`).
