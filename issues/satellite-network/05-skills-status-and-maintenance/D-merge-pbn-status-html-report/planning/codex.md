# Position

The planning brief is directionally right: Leaf 13 should create one operator-facing, read-only status report skill at `.claude/skills/cast-pbn-status-report/`, generated through `meta-create-skill`, with a direct renderer that emits one self-contained `STATUS.html` per network. The core shape fits the series contract: the status report consumes the per-network workspace state, reads the operator-tooling design system from `.claude/shared/design-systems/_operator/`, advances no ledger state, and gives the operator one browser-openable observability surface.

I would tighten the plan before synthesis in five places.

First, the output root needs to be explicit. The series distinguishes the per-network instance state root `.spec/workspaces/seo/satellite-network/<network_id>/` from the project-root artifact path `seo/satellite-network/<network_id>/<site_id>/`. The status report is described as both an operator artifact and a reader of `.spec/workspaces/...` state. Planning should lock the emitted file to `.spec/workspaces/seo/satellite-network/<network_id>/STATUS.html` unless synthesis deliberately wants a second copy under the project-root artifact tree. A single canonical output path prevents the renderer, teardown archiver, and orchestrator from disagreeing about where "latest STATUS.html" lives.

Second, the brief should remove the optional table-search JavaScript for v1. The user intent says no external network requests and no runtime data fetching; the scope also says complex client-side interactivity is out of scope. Native `<details>` gives the only interaction this report truly needs. Adding inline JS introduces a sanitizer and test burden for a report whose main value is deterministic visibility. A long 50-site table is still readable with stable sorting, section anchors, and browser find.

Third, risk-register ownership should be made less fallback-shaped. A status report cannot silently choose between several possible risk sources. For v1, make the local `data/risk-register-defaults.json` a versioned rules contract that computes deterministic risk entries from the parsed network state. If a canonical upstream risk artifact appears later, that is a coordinated replacement of the input contract, not a silent runtime fallback. This keeps error behavior crisp and implementation debuggable.

Fourth, the network-state schema should bind to the actual foundation schemas rather than inventing parallel vocabulary. The current ledger schema already has `current_state`, `sites[].current_state`, `sites[].domain`, `phase_log`, `drip_history`, `teardown`, `indexing`, and `operator_intents`; the network config schema already has `package.size/tier`, `client.industry`, `geography`, `strategy`, `infrastructure`, `deployment`, and site definitions. Leaf 13's `data/network-state.schema.json` should be a normalized render-view model derived from those contracts, not a second source of truth with new state names such as `handoff` when the ledger uses `handed_off`.

Fifth, the Creation Path has a small counting bug: it says "12 entries" but lists 13 subroutines. The implementation contract should lock the ordered 13-entry array so `meta-create-skill` generates exactly the intended partition tree.

# Recommended Direction

Proceed with the sibling skill, but synthesize the planning brief around a smaller and stricter v1:

- Generate `.claude/skills/cast-pbn-status-report/` through `meta-create-skill`; direct-author only the post-generation enrichment files allowed by the series standard.
- Emit one canonical file at `.spec/workspaces/seo/satellite-network/<network_id>/STATUS.html`.
- Keep the renderer dependency-light: TypeScript string composition, shared HTML escaping, `parse5` or `node-html-parser` for post-render verification, no framework build step.
- Use native HTML only for interactivity: `<details>` cards, anchors, semantic tables, and browser find. No inline JavaScript in v1.
- Treat the local risk-register rules file as the v1 canonical rules input for Leaf 13, with explicit coordination notes for any future upstream risk artifact.
- Normalize all gathered data into `data/network-state.schema.json` after reading and validating foundation artifacts, then make every renderer consume only that normalized state.
- Preserve graceful absence for per-site artifacts that represent incomplete phases, but keep network-level inputs strict: malformed or missing `network-config.json`, `ledger.json`, DS tokens after bootstrap, or invalid normalized state should halt with specific structured errors.
- Add coordination asks from sibling leaves into the actual visible report contract: audit readiness summaries from Leaf 9, domain-purchase readiness from Leaf 12, teardown status/risk entries from Leaf 16, and command discoverability from Leaf 17 if synthesis accepts that ask.

# Risks

1. **Path ambiguity can break downstream archiving and orchestration.** If Leaf 13 writes `seo/satellite-network/<network_id>/STATUS.html` while Leaf 16 archives `.spec/workspaces/seo/satellite-network/<network_id>/STATUS.html`, the operator may see a stale or missing report. Locking the canonical output path is the smallest fix.

2. **Inline JavaScript expands the security and verification surface without solving the core problem.** A static status report is easier to reason about, easier to test for "no network requests," and less likely to conflict with the self-contained-report promise.

3. **A vague risk-register "fallback" makes failures success-shaped.** The operator needs to know whether the report used the intended risk contract. A versioned local rules file is acceptable; silent substitution between local defaults, derived signals, and future upstream artifacts is not.

4. **Parallel state vocabulary creates drift.** The ledger currently uses states such as `handed_off`, `domain_ready`, `tearing_down`, `cooldown`, and `archived`. Render logic should map those states explicitly instead of introducing near-synonyms.

5. **Byte-identical output is easy to overpromise.** The plan should define the exact normalization boundary for timestamps, random temp names, sorted collections, and DS-token ordering. The acceptance harness should compare normalized output with `_generated_at` and `_renderer_skill_version` stripped or pinned by a test-only frozen-time input.

6. **Meta-skill scaffolding can be undermined by direct edits if the implementation plan is loose.** The series standard is strict: generated structure comes from `meta-create-skill`; direct authoring is post-generation enrichment only. The implementation checklist should keep that boundary visible.

# Simpler Alternative

The simplest acceptable v1 is a static, no-JS, single-file renderer with five sections, a normalized state schema, and a local risk-rule contract. It skips table filtering, relative "3 minutes ago" display, dark-mode branching unless the DS tokens make it trivial, and any watcher or automatic refresh behavior. This still satisfies the operator need: open one file and see what is live, halted, pending, due for maintenance, or exposed to risk.

I would not cut the `meta-create-skill` route, the DS bootstrap delegation, atomic write, HTML escaping, fixture harness, or dry-run mode. Those are structural safety rails, not polish.

# Checklist

- [ ] Lock the canonical output path to `.spec/workspaces/seo/satellite-network/<network_id>/STATUS.html`, or explicitly document why a project-root artifact copy is also required.
- [ ] Correct the Creation Path count and lock the 13-entry subroutine list.
- [ ] Remove optional inline JS search/filter from v1 unless synthesis deliberately expands the security and verification contract.
- [ ] Make `data/risk-register-defaults.json` a versioned local risk-rules contract for v1, not a silent fallback path.
- [ ] Define the normalized `data/network-state.schema.json` from the foundation ledger/config schemas and list every upstream artifact mapped into it.
- [ ] Require exact state-name mapping from ledger states to UI labels, including `handed_off`, `halted`, `tearing_down`, `cooldown`, `archived`, and `aborted`.
- [ ] Add a shared HTML-escape helper and require every renderer to use it for operator-controlled strings.
- [ ] Keep missing per-site artifacts non-fatal only when the ledger state makes absence valid; record the displayed placeholder text in acceptance tests.
- [ ] Keep network-level artifact failures fatal with specific structured errors and context.
- [ ] Validate DS presence after bootstrap by checking both `design-system.md` and `tokens.yaml`.
- [ ] Verify the final HTML with a parser and stable section ids, not only string presence checks.
- [ ] Verify no external resources by parsing the document for `link`, `script`, `img`, inline style URLs, and HTTP(S) attributes.
- [ ] Add fixture tests for all visible state classes: live/handed-off, building, domain-ready, halted, pending/planned, tearing-down/cooldown, archived.
- [ ] Add fixture tests for sibling coordination inputs: audit readiness summaries, purchase readiness, deploy readiness, drip suggestions, teardown risk entries.
- [ ] Add deterministic-output tests with frozen time or normalized timestamp stripping.
- [ ] Add a concurrency test that runs two writes and parses the resulting `STATUS.html`.
- [ ] Keep `kit/quickref.md` operator-facing: invocation, refresh, opening the file, section meanings, dry-run, common halt codes, and security posture.

## Rebuttal Addendum

Claude's independent position confirms the main plan: generated sibling skill, direct string renderer, self-contained HTML, DS tokens inlined, atomic write, operator-callable invocation, 13 generated subroutines, and post-generation enrichment only. I agree with those as synthesis defaults.

I also agree with several of Claude's tightening moves:

- The handoff boundary should be binding: `meta-create-skill` owns `SKILL.md`, the partition tree, `scripts/.gitkeep`, and the quickref stub; implementation only enriches generated bodies, schemas, data, tests, and quickref content.
- No-JS should be the default. This matches Codex's initial position and the brief's "static report" posture.
- A frozen-time test input belongs in v1. It is cleaner than timestamp-stripping in every fixture assertion.
- `_state_model_version` is a good addition to `data/network-state.schema.json`.
- Escape-helper coverage should be fixture-proven with hostile strings, not left to review discipline.
- Post-render security should forbid inline event handlers, `javascript:` URLs, external resources, and unused embed surfaces.
- Risk-register evidence should link back to same-document anchors so the report is actionable, not just a warning list.
- DS token version drift should halt with a specific error instead of rendering a misleading or partially styled report.

Where I disagree is on three additions that overcomplicate or weaken the issue's contract.

First, do not add `network_config.status_report.enable_filter_js`. The brief explicitly says "NO additions to network config" and the status report is meant to be a read-only consumer of upstream state. If synthesis decides no-JS for v1, that is enough. A config flag creates a new schema field, a new validation branch, a new security exception, and a new acceptance matrix for a feature we are choosing not to ship. If inline search is wanted later, it should be a separate issue that updates the config schema deliberately.

Second, reject partial-render fallback cards for malformed per-site data in v1. Missing phase artifacts are normal and should render as "not yet deployed" or "audit pending." Malformed artifacts are different: they mean an upstream producer violated its contract. Rendering a success-shaped partial report risks burying the real failure in a single card while the operator treats the whole report as trustworthy. The safer v1 contract is: valid absence is represented; invalid required JSON halts with a structured error listing the site, artifact path, parser/schema error, and expected shape. If synthesis wants partial output later, make it an explicit degraded-mode feature with strong banner semantics and tests, not an implicit renderer fallback.

Third, content-hash no-op write skipping should be deferred unless synthesis clarifies the meaning of "refresh." The user intent says the skill emits/refreshes `STATUS.html`, includes `_generated_at`, and is byte-identical modulo timestamps. If a no-op run skips writing, `_generated_at` and file mtime no longer reflect the operator's latest refresh attempt. That may be desirable for Git cleanliness, but it changes operator semantics. A better v1 is deterministic render plus frozen-time acceptance tests; content-hash write suppression can be a future optimization if the operator decides "unchanged content" matters more than "last refreshed at."

Two of Claude's ideas should be adopted with narrower wording. Dark/light support is fine only if Leaf 14's token contract already exposes both palettes; Leaf 13 should not create a dual-palette compatibility layer beyond reading the published DS schema. URL-hash navigation is useful, but native HTML cannot force a closed `<details>` element open purely through reliable cross-browser CSS. The synthesis should instead require stable anchors on each row/card and may choose `open` defaults for attention states. Any persistent expand-state behavior should wait until JavaScript is intentionally allowed.

For synthesis, I would merge the positions this way: keep the strict static renderer; lock the generated-skill route and 13 subroutines; add frozen-time, state-model versioning, parser-backed security checks, hostile-input tests, DS token version checks, and risk evidence anchors; remove inline JS and do not add a config flag; keep malformed-data failures explicit rather than partial-rendered; defer content-hash write skipping.

### Rebuttal Of Claude's Rebuttal

Claude's rebuttal usefully narrows the real synthesis forks. I accept the concessions it makes on the canonical output-path fork, the 13-subroutine count bug, the state-vocabulary mismatch, the risk-register-as-versioned-contract framing, and the need to derive the render model from the foundation schemas. Those should move straight into synthesis.

I still disagree with treating Claude's larger operational set as mandatory.

First, the orchestrator-trigger argument does not make content-hash no-op writes required in Leaf 13. Leaf 13's stated acceptance target is byte-identical output modulo `_generated_at` and `_renderer_skill_version`; it is not a file-watcher debounce optimizer. If Leaf 17 invokes the report after every ledger event, Leaf 17 owns debounce and invocation policy. Leaf 13 should render deterministically and write atomically when asked. A content hash can be recorded in the generated comment for future comparison, but skipping the write changes the visible meaning of "refresh" and should not be hidden inside v1.

Second, malformed per-site artifacts should still halt rather than partial-render by default. Claude frames partial render as preserving visibility, but this report is the operator's trust surface. A card-level salvage path says "here is the network report" while one of its upstream contracts is broken. That is a degraded-report mode, not the default status-report mode. The better synthesis split is: missing artifacts that are valid for the ledger state render as pending; malformed artifacts halt with a precise `MALFORMED_SITE_ARTIFACT` error. If a later operator explicitly wants degraded reports, add a separate `--allow-partial` mode with a hard banner and acceptance tests.

Third, URL-hash navigation is good, but the claim that CSS can reliably open a closed `<details>` element is overstated. Anchors to `#site-<id>-card` are worth keeping; rows can link to cards and attention-state cards can render `open` by default. But "persistent collapsed-state via URL hash" should not be promised without JavaScript. Synthesis should require stable anchors, not a browser-dependent open-state trick.

Fourth, two-color-scheme support remains conditional, not a Leaf 13 requirement. If Leaf 14's published `tokens.yaml` has a versioned light/dark contract, Leaf 13 can inline both palettes. If it does not, Leaf 13 should not infer a dark palette or coordinate broad DS changes just to satisfy this report. The status-report skill consumes the operator DS; it does not design it.

Fifth, cross-leaf risk-rule registration is useful but should not be pushed into every upstream leaf retroactively during this planning synthesis. Leaf 13 can own the v1 rules schema and seed the entries needed for the report's current accepted risks. Future leaves that introduce new risk classes can coordinate additions. Making every existing leaf register risk rules as part of this issue expands the blast radius and delays the status report for governance work that the local rules file can already cover.

I agree with keeping these from Claude: frozen-time input, state-model versioning, hostile-input escape tests, parser-backed security checks, DS token version checks, SVG sprite reuse if icons repeat, and risk evidence anchors. I would phrase the final synthesis as "static, strict, deterministic report first; optimization/degraded-mode behavior later." The report's job is to make the network visible without becoming a second orchestrator, a second DS author, or a forgiving validator for broken upstream artifacts.

## Addendum Log

- 2026-05-09: Initial independent planning position written from `planning/plan.md`, `issues/satellite-network/SERIES.md`, `pbn-network-config.schema.json`, and `ledger.schema.json`. Rebuttal remains pending.
- 2026-05-09: Rebuttal addendum written from `planning/plan.md`, Codex's independent position, and Claude's independent planning position only. Did not read or answer Claude's rebuttal addendum.
- 2026-05-09: Rebuttal-of-rebuttal addendum written from `planning/plan.md`, Codex's current consultant file, and Claude's full consultant file including Claude's rebuttal addendum, per explicit user request for a deeper loop.
