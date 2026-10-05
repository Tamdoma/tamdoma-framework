# Review A: technical-seo-audit-contradictions

Base reviewed: `e612d10ee07104ad28aa51abe8a1a6520b4dad76` · Head reviewed: `989ae0a14` (31 commits: 30 `fix(test-audit-technical-seo)` + 1 `k4-policy:`).

## Verification evidence

- Diff scope: 19 files, all inside `.claude/skills/test-audit-technical-seo/` plus generated `.claude/workflow/skill-dependencies.yaml` (byte-identical to a fresh `bun run generate:deps` — verified by re-running the generator; required by the R06 `produces:` addition).
- Spot-verified winners against live files: severity-classification.md:24-26 (missing sitemap/canonical/404-in-sitemap High ✓), :59-60 (chains 2-4 Medium, 5+ High ✓), security-technical-guide.md:35-38 (HSTS Medium, X-Frame/X-Content-Type Low ✓), schema-structured-data-guide.md:62-70 (Product required = @type/name/image/offers/offers.price/offers.priceCurrency, availability Recommended ✓), whole-skill-planning.md:64 (P2-P4 combined phase block → leaf labels P2-P3 correct ✓), whole-skill-validation.md:55+146 (V3 = Site Architecture; V3/V4/V8 for the ecommerce leaf ✓; `### Planning Mode Deliverables` exists at :135, so the R51 retarget resolves ✓), arch-create-ia/kit/contracts.md (SERVICE-AREA, SERVICE-AREA-COMBO real types ✓), technical-seo-fix blueprint:86-91 (consumes the audit pack ✓).
- Losing-literal greps (AC2): `140-155`, `max 2 hops`, `~90%`, `the two modes`, `default-loaded technical SEO`, `Step V2-V3` — zero remaining hits. Remaining `P2-P4` hit (whole-skill-planning.md:64) names the combined phase block, correctly unchanged. `PLB or SAB` at meta-tag-generation.md:115 is the local leaf's own scoped input, correctly unchanged.
- Byte-stable surface: `description:` frontmatter value unchanged (only diff hit is a new `produces` entry's own `description:` field); `ecommerce-seo-validation.md:190` `rel=next/prev` row untouched (verified in diff).
- Checks at head (reported + logs present): hooks:parity 0, contracts:verify 0, hooks:selftest 2196/2196, test:redirect-continuity:tsc 0 — all equal to base results; no rerun needed, no code changed.
- Protocol artifacts present: rows/verdicts/judge/decisions chain under `.temp/`, three separate subagents (verifier, blind judge, accepting second agent), stale-fact quotes re-confirmed by fetch (R26/R27, R37), R29 accepted with rationale, judge blind score 28/32 recorded.
- AREA.md/docs: no AREA.md touched; skill docs are the changed surface itself, verified above. No documented behavior elsewhere changed.

## Findings

### Nits

- N1 — `security-audit.md` R21 wording "No chains longer than 1 redirect" plus parenthetical "(2-4 hops: Medium, 5+: High)" reads slightly compressed, but it is consistent with the flag-not-limit fix and severity-classification bands. Deferred: prose flow, no wrong fact today; promote to Fix only if a reader can show it misstates which hop count flags.
- N2 — SKILL.md R06 `produces` entry omits `consumers:` (its consumer is the technical-seo-fix *blueprint*, not a skill input binding). The `existing-url-inventory` entry sets the same pattern precedent and contracts:verify passes, so no defect today; promote if a consumer-binding test later requires it.
- N3 — R29 (k4-policy) is a policy call by design; accepted per the count/accept protocol and recorded. Not a defect — noted for the operator as the one non-evidence pick.

### Fixes

None.

## Verdict

`ready` — all three done-criteria evidenced (scan record complete, true rows fixed per-commit with zero residual losing literals, non-true rows untouched), checks green at head matching base, design exclusions honored.

## Re-check (2026-10-05, after check.repair + check.fix + rebase)

Prior reviewed head `989ae0a14`; repaired head `748c0b6bf`; rebased head `dbf1d1ab7` (new base `33d21cb7`).

- F1 confirmed repaired: `dbf1d1ab7` replaces the all-eight claim with route-specific wording — verified against `SKILL.md:144-159` `context_loading.targets` (`full` + each `whole-skill-*` phase maps all 8 libraries; leaf subroutines map subsets). New sentence matches the real injection contract.
- F2 confirmed repaired: 33 files under `implementation/evidence/` in the authoritative leaf — the full scan/verdict/judge/decisions chain plus all base/head/repair/merge check logs. Report now names exact heads and corrected counts (36 md files, 18 changed skill files + generated deps). Spot-checked: R28 excluded, R48 policy-blocked present in `decisions.md`.
- F3 confirmed repaired: `ecommerce-seo-validation.md:236-242` + checklist `:298` require BreadcrumbList on all page types with no FUNCTIONAL exemption; the ecommerce-website blueprint wires `planning-ecommerce` → `validation-ecommerce` (lines 25-29, 194-198). A confirmed same-field consumer = real evidence; B-side fix stands, `k4-policy:` correctly not applied, judge disagreement retained and score 28/32 unchanged.
- Merge check: B's `framework:verify` exit-2 was worktree dep staleness (`markdown-it`, `typescript` absent). A's check.fix ran `bun install --frozen-lockfile` and reran → exit 0 (`checkfix-framework-verify.log` retained). No defect in the leaf.
- Rebase integrity: range-diff showed all 34 commits unchanged per B's merge record; this re-check inspected only the repair diff `748c0b6bf`→`dbf1d1ab7` (single quickref line) plus artifact changes.
- No new Fix; N1-N3 from initial review stand as Nits (N1 partially discharged by the report's honest commit mapping).

Verdict: `ready` unchanged.
