# Position

Independent planning position for `polish-shared-skills`, written from `planning/plan.md` plus a live scan of the three folders. The peer consultant file was not read.

Measured inventory: `_shared/` holds 157 markdown files (~19.2k lines) and 48 code files (~4.5k lines: 45 `.ts`, 2 `.js`, 1 `.mjs`); `_principles/` is 9 flat markdown files totalling 256 lines; `_template/` is 6 files / 697 lines (`.claude/skills/_shared/`). The consumption graph confirms the brief's leverage claim and names the epicenter: `common-boilerplate.md` is referenced 70+ times across 32 skills — 36 references to `#subroutine-execution-contract` and 34 to `#dispatch-contract`, plus eight more cited anchors (`#input-validation`, `#no-fill-in-contract`, `#size-check`, `#log-requirements`, `#validation-checklist`, `#halt-protocol`, `#acceptance-criteria`, `#delta-acceptance`) (`.claude/skills/_shared/common-boilerplate.md`). Those anchor IDs are this leaf's most important frozen surface: renaming a heading that generates one silently breaks every referencing skill with no automated detection. The implementation plan should treat the anchor list as a frozen API, verified by grep before and after every edit to that file.

The machine-parsed freeze map beyond anchors, confirmed live: `scan-skill-shape.ts` matches the exact catalog heading `## Subroutines`, the two-segment subroutine ID regex, the literal `handoff.subroutines` string, the `## Migration Status` section format with status values `oversized|in-migration|migrated|intentionally-deferred|exempt`, the exempt-marker format, and `HARD_THRESHOLD = 500` (`.claude/hooks/scripts/scan-skill-shape.ts:343`); `section-shape-contract.ts` exports 13 role-name constants consumed simultaneously by the section-alignment scanner and component maps — rename-frozen (`.claude/skills/_shared/schemas/section-shape-contract.ts:1`); `humanizer-contract/INDEX.md` is simultaneously prose and machine-parsed source of truth — its rule IDs, adapter paths, and embedded YAML block are read by `rule-loader.ts` (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`); and `_principles/*.md` filenames are bound in the orchestrator's category table (`.claude/workflow/orchestrator.md`).

Prose findings worth planning around:

- `common-boilerplate.md` uses 13+ bold-as-heading `**Step N:**`/`**Required Output:**` markers instead of real headings (`.claude/skills/_shared/common-boilerplate.md:12`). Promoting them to `###` headings is the standard's fix (Part II §3/§7) and *adds* anchors without renaming existing ones — but given this file's blast radius, the plan must verify existing anchor slugs are heading-derived and unchanged, with the verification recorded; if any anchor is at risk, keep the bolds and log the hygiene item instead.
- The OAuth token-refresh procedure (~20 lines: prerequisites, curl refresh, `HALT: TOKEN_REFRESH_FAILED`) is near-verbatim in three connector subroutines (`.claude/skills/_shared/subroutines/connectors/gsc-api.md:71`, `ga4-admin-api.md:53`, `gtm-api.md:78`) — a within-leaf dedup candidate; all three copies live here, so extraction to a shared connector procedure is sanctioned, provided the halt token and step semantics stay byte-stable and the connectors' injected text still carries what each skill needs at runtime.
- Two subroutine files lack the `name:/type:/version:/description:` frontmatter all 16 siblings carry (`.claude/skills/_shared/subroutines/README.md`); `gsc-api-cookbook.md` is typed `reference` while registered as a subroutine (`.claude/skills/_shared/subroutines/connectors/gsc-api-cookbook.md:3`); "procedure" vs "subroutine" terminology drifts in two files — one-term-per-concept fixes (Part II §2).
- `digital-pr-angle-library.md` is the largest file in `_shared` at 850 lines with no sub-file structure, while its sibling `impeccable-design-contract` demonstrates the per-topic split pattern this leaf can reuse (`.claude/skills/_shared/libraries/digital-pr-angle-library.md`).
- Two genuine doc/code tensions to record in the plan: `patterns/index.md` claims "Tested — include inline test cases or test file" as a pattern requirement while zero of the four pattern files carry tests — correcting the claim versus adding tests is a policy fork for the operator, not a silent edit (`.claude/skills/_shared/patterns/index.md:23`); and `principles-meta.md`'s "under 80 lines you're missing detail" floor coexists undiscoverably with the scanner's 500-line ceiling — a cross-reference fixes the discoverability without touching either bound (`.claude/skills/_principles/principles-meta.md:44`).
- `_template/SKILL.md` inlines a dispatch-rule summary *and* points to `common-boilerplate.md#dispatch-contract`, creating a second source of truth in the very file every new skill is stamped from (`.claude/skills/_template/SKILL.md:148`). The fix direction (trim the inline copy to a pure pointer) must be checked against leaf 06's `meta-create-skill`, which consumes the template — the brief already binds that consistency, and the safe order is: this leaf adjusts the template only in ways that keep `meta-create-skill`'s generated output structurally byte-equivalent.

Code findings: the two CommonJS `.js` libraries (`markdown-leak-walker/index.js` at 198 lines, `meta-slice/index.js`) are the only untyped files in an otherwise fully typed stack — JS→TS conversion is allowed only if they are substantially restructured anyway (Locked Decision 10), and both are consumed by other leaves' gate runners, so their exported call signatures are frozen either way (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`). `verify-secret-env-index.ts` bundles logic, a ~75-line inline self-test, and CLI entry in one 364-line file — an in-library split candidate (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:274`). The two `skip-marker.ts` files in humanizer-validator and mockup-paragraph-coverage are structurally identical but differ in comment keyword and halt type — unifying them would couple two independent libraries; record as a considered-and-rejected dedup with the reason, which is exactly what Decision 4's evidence bar is for (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts:3`). No `any` in the TS files; catches narrow properly — this code is healthier than the hooks tree.

One equivalence trap to name: replacing hand-rolled `readJson` wrappers with `Bun.file().json()` converts sync code to async — that is restructuring, not a drop-in equivalent, and should not be sold as a free §11 win (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:127`).

# Recommended Direction

Adopt the brief's workstreams with this concretization:

1. Workstream A produces three frozen maps before any edit: the anchor-ID inventory for `common-boilerplate.md` (grep-derived, with referencing-skill counts), the scanner-matched string list from `scan-skill-shape.ts`/`scan-section-shape-alignment.ts`, and the library→consumer map (which fixture runners exercise which library). Baseline all those runners.
2. Sequence prose by blast radius: `_principles/` (small, meaning-frozen, clarity-only) → `_shared/subroutines/` (injected prose; Part II §§1–4 at full strength since injection cost is real) → library docs and INDEX files (respecting machine-parsed blocks) → `common-boilerplate.md` last, as its own checkpointed step with the anchor verification → `_template/` in coordination with the leaf-06 consistency rule.
3. Code per library, consuming runners as the acceptance instrument after each: secret-env, image-slot-coverage, mockup-paragraph-coverage, humanizer-validator, then the two `.js` libraries (format/comment-only unless a restructuring case is made in the plan).
4. The three sanctioned dedups/splits, each with evidence: OAuth-refresh extraction; `digital-pr-angle-library.md` per-topic split (following the impeccable-design-contract pattern, `git mv`-derived); frontmatter added to the two outlier subroutine files (mechanical consistency, not new policy).
5. Escalate two forks to plan approval rather than deciding silently: the `patterns/index.md` false-requirement fix direction, and whether `_template`'s inline dispatch summary becomes a pure pointer.

# Risks

- Blast radius is the defining risk: an anchor rename or a `## Subroutines`-adjacent format change in the template breaks consumers in seven other leaves that are being polished in parallel. Mitigation: the frozen maps land in the implementation plan verbatim, and every `common-boilerplate.md`/`_template` edit carries a targeted grep-diff in its parity note.
- Injected-prose rewrites change what spawned skills literally read; Part II trims must survive the deletion test per line, and any sentence that a consuming skill quotes or greps (dispatch contract phrases, halt lines) is frozen even though it looks like free prose.
- The OAuth dedup changes three files that three different connector flows read at runtime; if library-injection composes those files independently, the extracted shared file must be reachable from each — verify the injection mechanism resolves the reference before committing to extraction (`.claude/hooks/infrastructure/`).
- `_template` edits do not propagate to existing stamped skills, creating template-vs-population drift; keep template changes cosmetic-within-structure and record the drift model as a known property, not a defect to fix here.
- The humanizer-contract INDEX and rules YAML gate live content deliverables (leaf 12 coupling); its machine-parsed blocks are byte-frozen and even prose edits there should be minimal and evidence-noted.

# Simpler Alternative

Prose-only: polish `_principles`, subroutines, and library docs; leave all 48 code files and the template untouched. This captures the injection-quality win at maybe 40% of effort but abandons the code half of the framework's most-reused libraries and fails Decision 20 (uniform depth). Recommended only as the sequencing front-half; the full pass should proceed with `common-boilerplate.md` and `_template` staged last so the highest-risk edits ride on a fully green tree.

# Checklist

- [ ] Workstream A: anchor-ID inventory with reference counts; scanner-string freeze map; library→consumer/runner map; baselines green.
- [ ] Workstream B: per-library Part I pass in the order above; secret-env self-test split; `.js` libraries format-only unless restructuring case approved; parity note per file; sync/async equivalence trap avoided.
- [ ] Workstream C: `_principles` clarity pass (meaning frozen); subroutine prose Part II with IDs/frontmatter normalized; OAuth dedup with injection-mechanism verification; `digital-pr-angle-library` split; `common-boilerplate.md` checkpointed pass with anchor verification; `_template` coordinated with leaf-06 consistency rule; two escalated forks listed for plan approval.
- [ ] Workstream D: all gates plus every touched library's consuming runners green; frozen-map grep-diffs empty; deferred findings (skip-marker rejected dedup, patterns-index tension, principles dual-bound) recorded; index rows updated only where purposes changed.

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of _shared/_principles/_template (2026-07-01); rebuttal pending Codex's independent position.
