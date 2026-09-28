# Plan: editorial-identity

Direct synthesis (debate off). Sources: `brief.md` (9 done-criteria), `design.md` (QQ-O1 binding, scope, exclusions). No brief/design conflict found.

## Read-first

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (draws, seeds, handoff validation)
- `.claude/skills/arch-define-entity/data/persona.schema.json` (1.0.0 contract)
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` (legacy regression table)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (peerState, Pass 1 loop, drift guard)
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` ($defs/site, 0.5.0)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (siteInputs, briefJson)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (ITEM_KIND, loadSite, repairBrief, evidence at `04-content/evidence/<slug>.json`)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (evidence draft validation, finalEvidence)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (buildReviewProperNounAllowlist, personaPromptFragment)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`, `data/page-evidence.schema.json`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md`
- `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`
- `learnings/LESSONS.md` (2026-09-13 bun-test `./` prefix; 2026-09-26 doc-gate second-claim grep; 2026-09-13 leaf-artifacts authoritative checkout)

## Decisions

- D1 Pool file: new `.claude/skills/arch-define-entity/data/editorial-identities.json`, shape `{_schema_version:"1.0.0", records: EditorialIdentity[20]}`. `identity_id` values `ed-01`..`ed-20`, unique. Each record is an agent-authored coherent whole (`site_reason`, `topic_focus`, `research_method`, `voice`, all nonblank). Content ban: no person name, credential, date, headcount, staffing claim, or treatment claim. Size 20 covers max `package.size` 15 with margin.
- D2 Persona 1.1.0: `persona.schema.json` const becomes `1.1.0`, adds required `editorial_identity` (full pool record inline). `persona_id` formula unchanged. Business-name, archetype, and voice draws unchanged.
- D3 Generator draw: `generate-persona.ts` gains required handoff input `identity_blacklist: string[]` (identity_ids, validated against the pool). Canonicalize sorted; `identitySeed = sha256(niche|geography|site_type|seed|canonicalIdentityBlacklist)` kept separate from the existing `deterministicSeed` so all legacy draws stay byte-identical. Eligible records sorted by `identity_id`, picked with the existing `hashIndex`/`pick` machinery under label `editorial-identity`. Pure exports `selectEditorialIdentity(records, blacklist, seed)` and `assertIdentityPoolFits(poolSize, siteCount)`; empty eligible halts `identity_pool_exhausted` naming pool size and needed count.
- D4 Planner reservation: pre-scan ALL read-only peers for `editorial_identity.identity_id` before the affected loop (order-independent, so a 1.1.0 peer ordered after an affected site still reserves). 1.0.0 peers contribute nothing and are never rewritten. Planner keeps an identity blacklist alongside the persona blacklist, passes it into `generatePersona`, and pushes each affected pick. Pre-check `assertIdentityPoolFits(poolSize, config.sites.length)` halts `identity_pool_too_small` with both numbers in the message. Rerun determinism follows from config-order iteration plus fixed seeds. Snapshot-covered personas on update plans stay byte-identical via the existing drift guard; no migration.
- D5 Supplied facts: optional `supplied_facts` on `$defs/site`: `{author_name?: string(min1), narrator_headcount?: string(min1), background?: string(min1)}`, `additionalProperties: false`. Config `_schema_version` stays `0.5.0`. Missing or empty fields infer nothing.
- D6 Allowlist: supplied `author_name` joins the allowlist at all three build sites: `prepare-briefs.ts` siteInputs, `verify-network.ts` loadSite, and the `repairBrief` fallback paths (via `site.allowlist`). Implement as one helper (extend `buildReviewProperNounAllowlist` with supplied facts or a wrapper) so assembly inherits it through the brief.
- D7 Briefs: `page-brief.schema.json` adds required `editorial_identity` (same shape as D2) and optional `supplied_facts` (same shape as D5); `_schema_version` stays `1.0.0` (briefs regenerate per run). `prepare-briefs.ts` `briefJson()` sets both on every brief; initial and update briefs share that function so both are covered. `SiteInputs`/`PersonaDoc` types gain the identity; config-site lookup threads `supplied_facts` into siteInputs.
- D8 Repair briefs: `verify-network.ts` `repairBrief()` copies the prep brief when present (identity and facts ride along); the two synthesized fallbacks (dilutor_choice, page) gain `editorial_identity` from the site persona and `supplied_facts` from config. `SiteCtx` carries both.
- D9 About rewrite: `page-kind-about.md` required sections become identity-grounded (`site-purpose` from `site_reason`, `coverage-focus` from `topic_focus`, `research-method` from `research_method`, voiced by `voice`), replacing `founding-story` and `team-snippet`. `values`, `community-mention`, `cta` stay; `timeline` stays optional. Supplied facts splice only when present. No invented dates, names, or credentials. Validation section updated to match.
- D10 Disclaimer rule: single canonical instruction in new shared file `write-satellite-content/subroutines/shared/disclaimer-instruction.md`: at most one disclaimer sentence per page, phrased from the identity, stating no headcount or background unless `supplied_facts` provides it. Every `targeted/page-kind-*.md` gains a one-line pointer to it; the file is the only source of the rule. No phrase-list inference anywhere.
- D11 Prompt fragment: `personaPromptFragment()` appends identity lines plus supplied-facts lines when present; output for identity-less (1.0.0) personas is unchanged.
- D12 Evidence: `page-evidence.schema.json` adds optional `disclaimer_sentences: string[] (maxItems 1)` with `dependentRequired` on `disclaimer_body_sha256` (`^[0-9a-f]{64}$`); `_schema_version` stays `1.0.0`. `assemble-page.ts` enforces count ≤ 1, verbatim presence of each marked sentence in the session body, and hash match; violations are findings through the existing `addFinding`/`emitFindings` flow.
- D13 Repeat check: new pass in `verify-network.ts` after existing checks. Sources: (a) About bodies (manifest pages with `kind: about`) across affected sites plus every available peer (peer with unreadable or missing content dir is skipped, never a halt); (b) `disclaimer_sentences` from `04-content/evidence/*.json` on affected sites and peers, used only when the sentence appears verbatim in the published page body. Normalize by lowercasing, folding punctuation to spaces, collapsing whitespace, trimming; drop empties and any sentence whose normalized form equals a normalized `supplied_facts` value from any site. Groups spanning ≥ 2 distinct site ids emit item code `cross_site_sentence_repeat` (added to `ITEM_KIND` as `paragraphs`) on each affected page carrying the sentence, detail naming the sentence plus the other site ids. Affected-to-peer matches write repairs for affected pages only; peer briefs and manifests are never written. Follows the existing bucket → repairs → gate-repairs emit flow, never HALT.
- D14 E2E: new `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` drives the real generator, planner, brief preparation, and repeat check on a fixture network (3 affected sites, one read-only 1.0.0 peer, one read-only 1.1.0 peer ordered after an affected site). Pool-exhaustion halt is covered by unit tests on the D3 pure functions (message names pool size and site count); production pool (20) always fits legal networks (max 15), so the e2e asserts the integration path, not the halt. Run output goes under the OS temp dir; the implementation report records command, exit result, and path.
- D15 Versions: persona 1.0.0 → 1.1.0; config stays 0.5.0; brief stays 1.0.0; evidence stays 1.0.0; editorial pool is new at 1.0.0. 1.0.0 personas remain valid read-only peer inputs.
- D16 Existing tests: `generate-persona.test.ts` handoffs gain `identity_blacklist: []`, personas gain `editorial_identity`, and the legacy regression table (brand/temperament/persona_id) stays exact. `content-batch-schemas.test.ts` fixtures gain the new brief/evidence fields. Any prepare-briefs/verify/assemble/network-plan test asserting old shapes is updated to the new shapes, not weakened.

## Interfaces

```ts
interface EditorialIdentity {
  identity_id: string; // ^ed-[0-9]{2}$
  site_reason: string;
  topic_focus: string;
  research_method: string;
  voice: string;
}
interface SuppliedFacts {
  author_name?: string;
  narrator_headcount?: string;
  background?: string;
}
interface Persona11 extends Persona10 {
  _schema_version: '1.1.0';
  editorial_identity: EditorialIdentity;
}
interface PageBriefAdditions {
  editorial_identity: EditorialIdentity; // required
  supplied_facts?: SuppliedFacts;
}
interface PageEvidenceAdditions {
  disclaimer_sentences?: string[]; // max 1
  disclaimer_body_sha256?: string; // required when sentences non-empty
}
```

## Acceptance criteria

- AC1 Pool holds 20 complete unique records; every field nonblank; agent review of all records for invented personal/treatment facts is recorded in the implementation report. (brief 1)
- AC2 Generator picks deterministically by seed, writes `editorial_identity`, schema is 1.1.0, `persona_id` unchanged. (brief 2)
- AC3 No two sites in a network share an `identity_id`; peer ids reserved first regardless of order; small pool halts naming pool size and site count; reruns are identical. (brief 3)
- AC4 `supplied_facts` is optional per site, config version unchanged, existing configs byte-identical, author name passes assembly/verification/repair briefs, empty fields infer nothing. (brief 4)
- AC5 Every initial and update brief carries identity plus any supplied facts. (brief 5)
- AC6 About sections come from the identity plus supplied facts only; at most one identity-phrased disclaimer sentence; disclaimers marked in hash-bound evidence; no phrase-list inference. (brief 6)
- AC7 Repeat check compares normalized About and marked-disclaimer sentences across affected sites and all available peers, skips supplied strings, emits `cross_site_sentence_repeat`/`paragraphs` on affected pages only, and follows the repair flow without HALT. (brief 7)
- AC8 E2E asserts distinct identities with the 1.1.0 peer's id reserved, both peers byte-identical, identity in every brief, identical rerun, repair entries for a planted cross-site "One person.", a repeated marked disclaimer on a non-About page, an affected-to-peer match with no peer write, supplied author name through assembly/verification/repair brief, and unchanged personas on an update-plan rerun with the original config hash; run output saved under OS temp with command/exit/path recorded. (brief 8)
- AC9 Configured `checks` commands pass. (brief 9)

## Ordered checklist

1. C1 `arch-define-entity/data/editorial-identities.json` (new): 20 records per D1; unit test for complete records, nonblank fields, unique ids.
2. C1/C2 `arch-define-entity/data/persona.schema.json`: D2 1.1.0 shape.
3. C2 `arch-define-entity/scripts/generate-persona.ts`: D3 draw, handoff validation, pure exports, exhaustion halt.
4. C3 `arch-plan-satellite-network/scripts/network-plan.ts`: D4 pre-scan, blacklist threading, fit pre-check.
5. C4 `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`: D5 `supplied_facts`, version stays 0.5.0.
6. C4 `write-satellite-content/scripts/content-weaver-contract.ts`: D6 allowlist helper; D11 fragment extension.
7. C4/C5 `write-satellite-content/scripts/prepare-briefs.ts`: config-site threading, briefJson fields per D6/D7.
8. C5 `write-satellite-content/data/page-brief.schema.json`: D7 fields.
9. C6 `write-satellite-content/subroutines/shared/disclaimer-instruction.md` (new) + `targeted/page-kind-about.md` rewrite + one-line pointers in all other `targeted/page-kind-*.md`: D9/D10.
10. C6 `write-satellite-content/data/page-evidence.schema.json`: D12 fields.
11. C6 `write-satellite-content/scripts/assemble-page.ts`: D12 validation.
12. C4/C7 `write-satellite-content/scripts/verify-network.ts`: D6 allowlist, D8 repair-brief carryover, D13 repeat pass + ITEM_KIND entry.
13. C8 `arch-define-entity/test/editorial-identity-e2e.test.ts` (new) + D3 pure-function unit tests + D16 updates to `generate-persona.test.ts` and `content-batch-schemas.test.ts` and any shape-asserting prepare/verify/assemble/plan tests.
14. C9 Run verification below; record e2e command, exit result, temp path, and the AC1 pool agent-review findings in the implementation report.
15. Docs per the next section; grep each touched skill doc for every claim about the changed surfaces (persona version, blacklist inputs, brief/evidence fields, about sections) and update each hit.

## Docs

- Agent `.claude/skills/arch-define-entity/SKILL.md`: add `identity_blacklist` input, `editorial_identity` output, and pool-file reference.
- Agent `.claude/skills/arch-define-entity/kit/quickref.md`: update seed paragraph and output-keys/schema-version claims for the identity draw and 1.1.0.
- Agent `.claude/skills/arch-plan-satellite-network/SKILL.md`: document identity pre-scan reservation and the pool-too-small halt.
- Agent `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md`: rewritten sections, supplied-facts splicing, disclaimer pointer, validation.
- Agent `.claude/skills/write-satellite-content/subroutines/shared/disclaimer-instruction.md` (new): canonical disclaimer rule.
- Agent all other `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` (11 files): one-line pointer to the shared disclaimer rule.
- Agent `.claude/skills/write-satellite-content/SKILL.md` and `kit/quickref.md`: update only claims that name removed about sections, brief fields, or evidence fields (grep first).
- Human docs: none affected; `docs/` holds only the reference index and no human guide describes these surfaces.

## Verification

- `bun test ./claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` from the repo root (keep the `./` prefix).
- `bun test` on each touched suite (generate-persona, content-batch-schemas, prepare-briefs, verify-network, assemble-page, network-plan).
- `bun run hooks:parity && bun run contracts:verify` (the `checks.test` chain from `issues/config.yaml`).
- Confirm both fixture peers byte-identical after the e2e run and no file written under any peer repair/evidence path.

## Open limitations

- Existing networks keep snapshot-covered 1.0.0 personas until a separate migration is settled; only newly planned sites get identities.
- The post-publish audit shingle check is unchanged, so sub-five-word repeats are caught only by the pre-build check, not by audit.
- Unmarked disclaimer prose on non-About pages is invisible to the repeat check by design; detection trusts writer marking.

## Dependencies

None for this leaf. `contact-page` is downstream of this leaf and needs no ordering here.

## Credentials

None. All proof runs offline on fixtures; no env values to check.

## Repair notes (check.fix round 1, 2026-09-28)

- F1 (review-A): config schema accepts `supplied_facts: {}` but brief schema rejects it (`minProperties: 1`), and prep threads it verbatim, halting `BRIEF_SCHEMA_INVALID`. Decision: normalize-to-absent (review-A option a), not config strictness (option b). Rationale: brief 4/D5 establish tolerance of emptiness for this surface ("missing or empty fields infer nothing"); a placeholder `{}` must behave as absent everywhere rather than halt prep. Locked decisions unchanged: D5's all-optional interface and both schema versions stay as-is.
- Mechanism: one shared `normalizeSuppliedFacts` helper (empty object or undefined becomes undefined), applied at both config-reader entries (`siteInputs`, `loadSite`), so briefJson, allowlists, and repair briefs all see the normalized value. Whitespace-only field values are out of scope (already neutered downstream; brief schema accepts them).
- N1 (both reviews): `page-kind-about.md` allowlist provenance line ("from `persona_path`") corrected to the brief field.
