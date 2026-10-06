# Implementation report: technical-seo-audit-contradictions

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76` · Implemented head: `989ae0a14c4158322cf5f22a503a7c464e07b769` · Repaired head: `748c0b6bfeb276574ba49fb8a865d83cfeeb8783` · Mode: delegated (9 workers, 4 waves).

## Scan record (brief criterion 1)

52 candidate rows scanned from all 36 `.md` files under `.claude/skills/test-audit-technical-seo/` by three scanning workers (sets: SKILL+kit+docs; libraries+validation+finalize; phases+planning+prep). Per-row record — both quoted sides, class, evidence or judge decision — lives in the merged scan/decision artifacts:

- [evidence/rows.md](evidence/rows.md) (scan: both sides, file:line, proposed class, flags)
- [evidence/verdicts.md](evidence/verdicts.md) (verifier: class + deciding evidence)
- [evidence/judge.md](evidence/judge.md) (blind picks)
- [evidence/decisions.md](evidence/decisions.md) (second-agent acceptance → final)

Final classes: **33 fix** (32 evidenced + R29 judge-accepted), 17 look-alike, 0 unresolved-unsure, 1 excluded (R28, `ecommerce-seo-validation.md:190` — owned by stale-and-math-facts leaf), 1 policy-blocked (R48, only in-scope side is a byte-stable `description:` value).

**Judge blind score on evidenced true rows: 28/32** (87.5%). Disagreements: R06 (judge no-conflict, evidence: SKILL.md `produces:` omission is real), R10 (no-conflict; SERVICE-AREA types missing from meta tables is real per arch-create-ia contracts), R26 (judge A; Google's merchant-listing doc puts `offers.availability` under Recommended → B), R47 (judge A; confirmed all-page-types BreadcrumbList validation consumer → BreadcrumbList kept on FUNCTIONAL under the no-rich-schema exemption, compact-Organization added).

**No-evidence row R29:** judge picked A (`ecommerce-seo-validation.md` line ~174's conditioned rule — separate-page variants may self-canonicalize — over the line ~182/~273 penalty). Accepting second agent: accepted, rationale recorded in decisions.md. Commit `k4-policy:`.

**Stale-fact quote confirmation (second agent, this session, all fetched):**
- R26/R27 — `developers.google.com/.../merchant-listing` (updated 2026-09-08): `availability` sits under Offer "Recommended properties"; Product required = name/image/offers. Quote-confirmed → subroutine aligned to library.
- R37 — `.../consolidate-duplicate-urls` (updated 2026-07-10) + `.../301-redirects` (updated 2026-04-14): no percentage-loss figure exists; "signals get consolidated" quote confirmed. The `~90% link equity` claim dropped. Negative evidence only — the 2010-era figure appears nowhere in current Google docs.

## Fixes (criterion 2): row-to-commit record

The 33 original source commits name their candidate rows. R14/R15 describe one sitemap-line defect and share its commit. R12 and R13 each have a national fix commit and share an ecommerce follow-up commit. The table below records those relationships without claiming independent commits for duplicate replacements. The F1 quickref correction adds one repair commit. R29 carries `k4-policy:` prefix. Post-fix grep: zero losing-side literals remain inside the skill (`140-155`, `max 2 hops`, `90%`, "the two modes", "default-loaded", "Step V2-V3", "P2-P4" leaf label all clear; remaining hits verified as correctly-scoped non-losing occurrences).

## No-change rows (criterion 3)

17 look-alike rows changed no file (e.g. error/warning/info spider taxonomy vs Critical/High/Medium/Low severity system — no defined mapping, not a contradiction). R28 excluded, R48 policy-blocked — both changed no file. **Seed candidates (side outside the skill):** R11 — `produces` binding vs dev-build-astro input naming is consistent by inheritance; recorded for review as a cross-skill wording seed.

## Changed files and reasons

18 files under `.claude/skills/test-audit-technical-seo/` (SKILL.md, 5 kit files, 2 libraries, 10 subroutines) + `.claude/workflow/skill-dependencies.yaml` (regenerated via `bun run generate:deps` after the R06 `produces:` addition — required by contracts:verify; byte-identical to a fresh generation).

## Commands run

| Command | Base | Head | Wall time |
|---|---|---|---|
| `bun run hooks:parity` | 0 | 0 (17/17) | seconds |
| `bun run contracts:verify` | 0 | 0 (`contracts: ok`) | seconds |
| `bun run hooks:selftest` | 0 (2196 pass) | 0 (2196 pass, 17858 expects) | ~2 min each |
| `bun run test:redirect-continuity:tsc` | 0 | 0 | seconds |

Logs: retained under [evidence/](evidence/) as `{base,head}-*.log`, plus `repair-*.log` from check.repair. Pre-existing `contracts: warn` output for `test-audit-backlink-portfolio` files present at base and head — unrelated.

## Known limitations

- L1: R29's fix is a policy decision (judge + second-agent accept), not external truth — revertable `k4-policy:` commit, named here per design.
- L2: R37's fix rests on absence of the figure in current dated Google docs; the direct 2016-era refutation source (Illyes tweet) was unfetchable (web.archive.org 429). No model memory was used as a source.
- K11 unused-looking-text candidates observed during scan: dead "Skip to Output" pointer (fixed by R51), stale quickref on-demand section (fixed by R09). No surviving unused-looking text was flagged for K11 beyond these.

## Unverified criteria

None. The durable records and check.repair evidence below supersede the original temporary-only record and R09/R47 rationale. AC1 (scan record), AC2 (per-row commits, zero losing literals), AC3 (no look-alike/unsure/external-side edits; `:190` and `description:` untouched — verified via `git diff`) all proven.

## Durable scan coverage

All 36 markdown paths are named in the retained scanner records [set 1](evidence/scan-set1.md), [set 2](evidence/scan-set2.md), and [set 3](evidence/scan-set3.md). Base-side quotes in rows.md have been matched to actual base text and their line numbers corrected. Final classifications, blind picks and acceptance are linked above.

| File | Scan set |
|---|---|
| `SKILL.md` | 1 |
| `docs/consumer-design-notes.md` | 1 |
| `kit/audit-report-template.md` | 1 |
| `kit/meta-mapping-template.md` | 1 |
| `kit/orchestration.md` | 1 |
| `kit/planning-meta-mapping-template.md` | 1 |
| `kit/quickref.md` | 1 |
| `kit/schema-recommendations-template.md` | 1 |
| `libraries/crawling-indexation-guide.md` | 2 |
| `libraries/international-seo-guide.md` | 2 |
| `libraries/mobile-indexing-guide.md` | 2 |
| `libraries/on-page-elements-guide.md` | 2 |
| `libraries/schema-structured-data-guide.md` | 2 |
| `libraries/security-technical-guide.md` | 2 |
| `libraries/severity-classification.md` | 2 |
| `libraries/site-architecture-guide.md` | 2 |
| `subroutines/finalize/audit-merge.md` | 2 |
| `subroutines/phases/whole-skill-crawl.md` | 3 |
| `subroutines/phases/whole-skill-planning.md` | 3 |
| `subroutines/phases/whole-skill-setup.md` | 3 |
| `subroutines/phases/whole-skill-validation.md` | 3 |
| `subroutines/planning/content-cluster-mapping.md` | 3 |
| `subroutines/planning/ecommerce-meta-tag-generation.md` | 3 |
| `subroutines/planning/ecommerce-schema-recommendation.md` | 3 |
| `subroutines/planning/meta-tag-generation.md` | 3 |
| `subroutines/planning/national-meta-tag-generation.md` | 3 |
| `subroutines/planning/national-schema-recommendation.md` | 3 |
| `subroutines/planning/schema-recommendation.md` | 3 |
| `subroutines/prep/compute-audit-batches.md` | 3 |
| `subroutines/prep/redirect-inventory.md` | 3 |
| `subroutines/validation/content-cluster-validation.md` | 2 |
| `subroutines/validation/crawling-analysis.md` | 2 |
| `subroutines/validation/ecommerce-seo-validation.md` | 2 |
| `subroutines/validation/security-audit.md` | 2 |
| `subroutines/validation/spider-findings-ingest.md` | 2 |
| `subroutines/validation/spider-findings-triage.md` | 2 |

## Source commit mapping

| Commit | Decision |
|---|---|
| `1ee73cd5fe329c9179e821a0ab7f83e4c6b93c15` | fix(test-audit-technical-seo): R14,R15 missing sitemap check is High severity per crawling-indexation-guide and severity-classification |
| `1d17dfd7abc737980a241b7ddbad9334baf3eac5` | fix(test-audit-technical-seo): R16 sitemap containing 404 URLs is High severity per severity-classification |
| `6dcd7badf139488380fbd6669b69811b76dcf8e0` | fix(test-audit-technical-seo): R17 missing canonical is High severity per crawling guide and severity-classification |
| `430629fc328330d253e26a3395440e363442257b` | fix(test-audit-technical-seo): R18 missing HSTS is Medium severity per security-technical-guide |
| `57cafb217cd4fd75601494d5008f7f4ff447cde5` | fix(test-audit-technical-seo): R19 missing X-Content-Type-Options is Low severity per security-technical-guide |
| `9677f24641cc04db0de3dfc9374a9b54b62f14b8` | fix(test-audit-technical-seo): R20 missing X-Frame-Options is Low severity per security-technical-guide |
| `beafc072e174b1c68b35dae71bc7781728319eb2` | fix(test-audit-technical-seo): R21 flag redirect chains over 1 hop per security-technical-guide |
| `14f5ca0f8ac8f7c5991ea8f755b1761723781bfe` | fix(test-audit-technical-seo): R22 rate 2-4 hop redirect chains Medium per severity-classification |
| `02ea69053abebc6906ff508126c60468ed2e94f6` | fix(test-audit-technical-seo): R23 different mobile content is Medium severity per severity-classification |
| `cdc5e2bec948514caa3630e92eabc38177b905b4` | fix(test-audit-technical-seo): R26 offers.availability is Recommended not Required per schema guide and Google merchant listing |
| `89919ff2308bd5d3bb4d2f68dd2ab84901a40907` | fix(test-audit-technical-seo): R27 Product required set is name image offers per schema guide; description sku brand.name Recommended |
| `9e767477e906ed99a4f964c6d4f2aa316475c63a` | k4-policy: fix(test-audit-technical-seo): R29 penalize only near-duplicate variant pages without canonical to parent |
| `f4c9359408247ad480742d2bdce72c30a11d961a` | fix(test-audit-technical-seo): R32 ecommerce validation runs in steps V3 V4 V8 per whole-skill-validation phase map |
| `b4f665102d0dfb181a93158c59c13a16c4f21479` | fix(test-audit-technical-seo): R37 drop unsupported ~90% link equity figure for 301 redirects |
| `9b968c07f3f5de5fd50b9a700bb371506e0baa11` | fix(test-audit-technical-seo): R02 quickref covers all four modes, not just planning and validation |
| `eb2ba92420b13fcbc8ae09a5351ad9376427577f` | fix(test-audit-technical-seo): R03 libraries load per resolved target, not default-loaded |
| `ea881b617f918e28952c1db4c5aff7bcb2d549af` | fix(test-audit-technical-seo): R04 audit report scope enum accepts validation |
| `daa53102a2d8e6f486a70432962b71f0e221f25b` | fix(test-audit-technical-seo): R06 produces registers the findings.json/remediation-plan.md audit pack |
| `749d9c259883b6605f12e732b70426bf64ad6f35` | fix(test-audit-technical-seo): R08 kit templates use full business_type enum |
| `7d31f70577304a671afb6a8b53ad4cdf439c111e` | fix(test-audit-technical-seo): R09 libraries are bound per target, not loaded on-demand |
| `98589a587b8ca8813dbe6734c80cb7c8877bb914` | fix(test-audit-technical-seo): R10 meta format tables cover SERVICE-AREA and SERVICE-AREA-COMBO |
| `e311400ef339ab0cf1fc9b3b64e550349a38fda0` | fix(test-audit-technical-seo): R40 ecommerce meta leaf runs P2-P3, matching repo meta/schema step convention |
| `af5f72890f915a54dadb4370337b200f768b512b` | fix(test-audit-technical-seo): R12 meta description optimal is 150-160, not 140-155 |
| `9bbfc28246fbe4f3ccbf198a78de234ff6afea5a` | fix(test-audit-technical-seo): R13 meta description hard max is 160, not 155 |
| `f29a08b61d4c5479200b0069ff94f9fd7af695a1` | fix(test-audit-technical-seo): R41 leaf validation band is 150-160 per library criterion |
| `99fad60f87ae11b1b79fb8c11eaf1ef2d9f86997` | fix(test-audit-technical-seo): R42 output examples use 150-160 char descriptions per unscoped checklist |
| `45fcb2d008ff7b9f0f4d5db60b269019e63dc7e2` | fix(test-audit-technical-seo): R44 organization schema is per-page self-contained, no cross-page @id |
| `8c7004fc98e81d8e384d52f212fc48ecd619e4bc` | fix(test-audit-technical-seo): R45 organization entity required on every page, not HOME only |
| `7919e9b35ac30c2b6a4769864d82102a90fe936d` | fix(test-audit-technical-seo): R46 per-page organization entity in @id table, mapping, checklist |
| `4a000a6372a2d4e1e269bb73e11fa75ba8d5c199` | fix(test-audit-technical-seo): R47 FUNCTIONAL pages keep BreadcrumbList under no-rich-schema exemption |
| `9b2a71b78a7ea26d41d42478e0a6278714c6d44a` | fix(test-audit-technical-seo): R49 batch enumeration covers full IA taxonomy incl SERVICE-AREA types |
| `8b2c84e144dbf053a0156863672cfb685c48f902` | fix(test-audit-technical-seo): R51 retarget dangling Output pointer to validation deliverables block |
| `989ae0a14c4158322cf5f22a503a7c464e07b769` | fix(test-audit-technical-seo): R12,R13 ecommerce meta leaf description length is 150-160 (hard max 160), matching the library criterion |

## check.repair corrections (2026-10-05)

- F1 / R09: commit `748c0b6bf` replaces the all-eight-for-every-route claim with route-specific library injection. Before: the planning-local worker received an all-eight claim alongside only two injected libraries. After: the quickref describes the exact subset mechanism and permits reading an additional needed library. The runtime context mappings are unchanged. See [route proof](evidence/repair-route-proof.log).
- F2: all seven scan/decision files and all eight original check logs are retained under this leaf's implementation/evidence directory. The report now links those records, names the exact implemented/repaired heads, lists all 36 scanned paths and maps every original commit. These issue artifacts are separate from repository documentation, so this repair adds no source commit.
- F3 / R47: confirmed the actual same-field consumer at ecommerce-seo-validation.md section 6, its missing-BreadcrumbList finding and all-page-types checklist. The ecommerce-website blueprint runs the producing planning-ecommerce route and consuming validation-ecommerce route. FUNCTIONAL has no exemption in that consumer. This evidence decides the existing chosen side without a majority rule or policy decision. The retained verifier and acceptance records cite that reader. The blind judge's A pick stays recorded, so the evidenced-row score remains 28/32. This evidence-record repair changes no source behavior and needs no source commit.

## Repair verification

All configured checks completed with exit 0 at repaired head `748c0b6bfeb276574ba49fb8a865d83cfeeb8783`:

| Check | Result | Log |
|---|---|---|
| `bun run hooks:parity` | 17 pass, 0 fail | [parity](evidence/repair-parity.log) |
| `bun run contracts:verify` | contracts: ok | [contracts](evidence/repair-contracts.log) |
| `bun run hooks:parity && bun run contracts:verify` | exit 0 | [test](evidence/repair-test.log) |
| `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | exit 0, AKROGON_BASE set to recorded base | [test_changed](evidence/repair-test-changed.log) |
| `bun run hooks:selftest` | 2196 pass, 0 fail, 17858 expectations | [selftest](evidence/repair-selftest.log) |
| `bun run test:redirect-continuity:tsc` | exit 0 | [typecheck](evidence/repair-redirect-tsc.log) |

[Acceptance proof](evidence/repair-acceptance-proof.log) confirms the same 52 row IDs across all four records, 102 base-text quotes matched at corrected file:line references, 36 scanned markdown paths, absent losing literals, the protected description and excluded pagination row unchanged, and the 19-file source diff scope. [Runtime route proof](evidence/repair-route-proof.log) records planning-local (2 libraries), analysis (2), prep (0), validation-ecommerce (6) and default (8), plus the injected all-page-types BreadcrumbList consumer.

No merge checks ran in this pass. No operator action or Handed to A item remains.

## check.fix (2026-10-05) — merge-check repair

B's merge pass hit `framework:verify` exit 2 on the rebased head `dbf1d1ab7`: `markdown-it`/`typescript` packages absent from this worktree's `node_modules` (deps are declared in package.json; the worktree install predated their addition on main). Repair per B's handoff: `bun install --frozen-lockfile` (599 packages, no lockfile change), then `AKROGON_BASE=33d21cb7 bun run framework:verify` → **exit 0** (core 1856s, fast group green; zero `markdown-it`/`typescript` errors, 2206+ selftest pass). No source commits; environment repair only. Log: `implementation/evidence/checkfix-framework-verify.log`.
