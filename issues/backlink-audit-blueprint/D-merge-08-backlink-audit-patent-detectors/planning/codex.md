# Position

The planning brief is directionally correct: [08] should land as four independent analysis subroutines, each bound to the patent-reference kit and each emitting structured findings instead of report prose. The core architecture should survive synthesis: patent surge, context fingerprint, source topicality, and branded share are separate pure analysis passes over the normalized backlink pull plus upstream anchor classification outputs, and the renderer should remain the only prose-producing component.

I would approve the broad plan only after tightening several contracts before implementation:

1. The shared finding shape needs to use actual framework row names. The current brief references `AnchorRow`, but the existing pull contract defines `AnchorSummaryRow`, `ReferringDomainRow`, and `BacklinkRow` in `.claude/skills/test-audit-backlink-portfolio/subroutines/data/csv-normalise.md`. Context fingerprint cannot be implemented faithfully from aggregate anchor rows alone because the snippets live on `BacklinkRow.snippet_left` and `BacklinkRow.snippet_right`. The evidence union should include `BacklinkRow` or detector-specific evidence row envelopes.
2. Caveat emission should be driven by the kit entries, not by stale wording in the planning brief. The current kit marks `us-8577893` and `us-8407231` hooks as grounded, while `us-7603345`, `us-10235423`, and `us-6285999` are interpretive. Detectors should resolve citation keys against `kit/patent-reference/INDEX.md` and include caveats for interpretive hooks.
3. Threshold derivation should use the canonical fixture's seeded `source_cluster` labels as test-oracle labels only. Runtime detector logic must never require `source_cluster`; it is fixture metadata, not a production input.
4. Competitor dispatch must pass each competitor's own `BacklinkPull` and classified anchors through the same detector contracts. The normalized competitor pulls already carry `manifest.competitor_slug` and competitor-specific `target_site_tokens`; detectors should not reuse the audit target's brand tokens for competitor branded-share or topicality checks.
5. Severity should mean detector signal strength, not remediation urgency. This matters most for branded share, where the plan correctly bans percentage prescriptions but still requires a severity field. A branded-share finding can be `info` or signal-strength based without implying "target this ratio."

The biggest planning gap is not the list of detectors. It is the boundary between aggregate anchor summaries and per-link evidence. Surge can work from aggregate `AnchorSummaryRow.first_seen` or per-domain `ReferringDomainRow.first_seen`, branded share can work from classified aggregate anchors, but context fingerprint and source topicality need per-link/source evidence to be auditable. If the implementation plan carries the current `AnchorRow | ReferringDomainRow` evidence union unchanged, the renderer will receive findings that look structured but cannot prove the detected pattern row-by-row.

# Recommended Direction

Keep the four-subroutine split and refine the contracts before moving to implementation planning.

Recommended detector inputs:

- `analysis/patent-surge-detection`: `BacklinkPull`, `ClusteredAnchorSummaryRow[]`.
- `analysis/patent-context-fingerprint`: `BacklinkPull`, `ClusteredAnchorSummaryRow[]`.
- `analysis/patent-source-topicality`: `BacklinkPull`, `ClusteredAnchorSummaryRow[]`.
- `analysis/patent-branded-share`: `BacklinkPull`, `ClassifiedAnchorSummaryRow[]`.

Recommended finding contract:

```typescript
interface PatentFinding {
  detector_id: "patent-surge-detection" | "patent-context-fingerprint" | "patent-source-topicality" | "patent-branded-share";
  citation_keys: Array<"us-6285999" | "us-7603345" | "us-8407231" | "us-8577893" | "us-10235423">;
  severity: "info" | "low" | "medium" | "high" | "critical";
  scope: "target" | "competitor";
  competitor_slug?: string;
  pattern_name: string;
  evidence: {
    anchor_rows: ClusteredAnchorSummaryRow[];
    referring_domain_rows: ReferringDomainRow[];
    backlink_rows: BacklinkRow[];
    metrics: Record<string, number>;
  };
  caveats: string[];
}
```

Each detector can populate only the evidence arrays it actually uses. Empty arrays are clearer than a loose union because the renderer and validators can inspect the finding without guessing which row type they received.

Recommended per-detector refinements:

- Surge detection should declare whether its primary time series is anchor `first_seen`, referring-domain `first_seen`, or link `first_seen_link`. I recommend link-first detection when `BacklinkPull.links` is available, with aggregate anchor/referring-domain rows included as supporting evidence.
- Context fingerprint should be explicitly per-link because the available context snippets are `snippet_left` and `snippet_right` on `BacklinkRow`. The rare-token rule should operate over `snippet_left + anchor + snippet_right`, not aggregate anchor text alone.
- Source topicality should use clustered anchors for expected target topic and referring-domain/backlink source evidence for observed source topic. If source text is absent, the subroutine should emit a lower-confidence finding only when anchor/source mismatch is still grounded by available fields, not invent source text.
- Branded share should compute count ratios from classified aggregate anchors and include `branded_count`, `total_count`, `naked_url_count`, `exact_match_count`, and `editorial_citation_gap`. It should not emit target percentages, recommended percentages, or "healthy range" language.

Recommended output and registration:

- Each subroutine returns `PatentFinding[]` under a stable output key.
- If an artifact is needed for later phases, write deterministic detector-specific JSON beside the existing analysis outputs and let the phase wiring or renderer assemble the final findings list.
- Add all four rows to the `test-audit-backlink-portfolio` `SKILL.md` subroutine table through the existing `meta-update-skill-subroutines` convention.

# Risks

- **High: Evidence rows may be too weak if the contract stays aggregate-only.** Context fingerprint and source topicality need row-level proof. Without `BacklinkRow` evidence, the report can cite a patent but cannot show the actual repeated context or off-topic source rows.
- **High: Caveats can drift from the patent kit.** The brief says surge/context mappings are speculative, but the current kit marks the surge/context hooks as grounded and several other hooks as interpretive. Implementation should query or copy from the kit entry, not hard-code a planning-note label.
- **Medium: Branded-share severity can smuggle in percentage prescriptions.** The plan bans target percentages, but severity labels can still read like a recommendation. The subroutine docs must define severity as signal strength only.
- **Medium: Competitor findings can be wrong if target tokens leak into competitor runs.** Competitor pulls have their own `target_site_tokens`; the detector dispatch must treat each competitor as the subject of its own pull.
- **Medium: Fixture labels can leak into runtime logic.** The canonical fixture's `source_cluster` is useful for threshold derivation and tests, but production CSVs will not carry that label.
- **Low: Four independent detectors can duplicate small bits of citation and severity mapping.** Keep shared constants only if the implementation already has a local pattern for them; otherwise document the required values in each subroutine to avoid premature abstraction.

# Simpler Alternative

The simplest acceptable version is documentation-first and subroutine-contract-only:

- Add the four subroutine markdown files.
- Define inputs, outputs, detector procedure, threshold derivation, citation keys, caveat source, and verification in each file.
- Register the four subroutines in `SKILL.md`.
- Defer shared TypeScript helper extraction until an implementation issue proves executable code needs it.

This is preferable to building a shared patent-detector runtime layer during planning. The framework currently expresses these audit steps as subroutine contracts, and the next safe step is to make those contracts precise enough that implementation can execute them without inventing semantics.

# Checklist

- [ ] Replace `AnchorRow` in the planning contract with existing row contracts: `AnchorSummaryRow`, `ClusteredAnchorSummaryRow`, `ReferringDomainRow`, and `BacklinkRow`.
- [ ] Decide whether `PatentFinding.evidence` uses explicit arrays (`anchor_rows`, `referring_domain_rows`, `backlink_rows`) instead of a broad row union.
- [ ] Require citation keys to be the five current keys in `kit/patent-reference/INDEX.md`: `us-6285999`, `us-7603345`, `us-8407231`, `us-8577893`, `us-10235423`.
- [ ] Require caveats to come from interpretive kit hooks/entries rather than from detector-local prose.
- [ ] Define severity as detector signal strength, not remediation priority.
- [ ] Document that `source_cluster` is a fixture/test-oracle label and must not be read by runtime detector logic.
- [ ] Make context fingerprint operate on `BacklinkRow.snippet_left`, `BacklinkRow.anchor`, and `BacklinkRow.snippet_right`.
- [ ] Make source topicality use clustered anchors plus source-domain/backlink evidence, with no invented source text when source fields are absent.
- [ ] Make branded-share compute counts and editorial gap only, with no target percentages or healthy-range language.
- [ ] Verify each detector runs independently over the target pull and every competitor pull.
- [ ] Verify competitor-scoped findings include `scope: "competitor"` and the correct `competitor_slug`.
- [ ] Verify target-scoped findings omit `competitor_slug`.
- [ ] Verify each detector fires on its seeded canonical fixture cluster and not on the clean branded/editorial baseline.
- [ ] Verify every emitted `citation_key` resolves through `kit/patent-reference/INDEX.md`.
- [ ] Verify all four subroutines are registered through the skill subroutine table.

## Rebuttal Addendum

Claude and I agree on the core shape: four separate detectors, citation keys instead of patent strings, detector purity, fixture-grounded thresholds, competitor dispatch, and no detector-authored prose. That convergence is strong enough that synthesis should not reopen the mega-detector question or the citation-key contract.

The remaining disagreements are contract-level, and they should be resolved before implementation planning.

First, Claude's `PatentFinding.evidence` shape is still too loose for the data that exists. It keeps `anchor_rows?: AnchorRow[]` and `domain_rows?: ReferringDomainRow[]`, but `AnchorRow` is not the current framework name, and the per-link snippets needed for context fingerprint live on `BacklinkRow.snippet_left` and `BacklinkRow.snippet_right`. Optional broad buckets also make renderer and validator behavior ambiguous. I still recommend explicit arrays for `anchor_rows`, `referring_domain_rows`, and `backlink_rows`, with each detector populating the arrays it actually used. That is the smallest contract change that makes context-fingerprint and source-topicality auditable.

Second, Claude's fallback rules go farther than this issue should allow. The proposed context-fingerprint fallback to anchor-text-only when snippets are unavailable changes the detector from a surrounding-context detector into an anchor-permutation detector. That may be a valid future degraded-mode detector, but it is not the patent-context pass described here. The source-topicality fallback to domain-name token analysis has the same problem: it can manufacture weak source-topic evidence from a domain label alone. Given the user's no-fallback preference and the plan's "fix root causes, not symptoms" posture, I recommend no fallback behavior in detector logic. If required evidence is absent, the subroutine contract should define whether it emits no finding or an explicit low-confidence/insufficient-evidence structured result, not silently switch algorithms.

Third, Claude's caveat model still says caveats come from speculative mappings, but the live patent kit distinguishes grounded and interpretive hooks. The synthesis should avoid stale "speculative mapping" wording and instead bind caveat behavior to the kit entry's actual hook status. In the current kit, `us-8577893` and `us-8407231` hooks are grounded, while `us-7603345`, `us-10235423`, and `us-6285999` are interpretive. The detector output can carry resolved caveat text or a kit-derived caveat key, but the source of truth must be the kit, not detector-local prose.

Fourth, Claude adds useful `finding_id` thinking, but it should be standardized carefully. A stable finding identity is valuable for [10]'s diff, yet the formula must not depend on sequence alone if row ordering changes. If synthesis keeps `finding_id`, define it from deterministic components such as detector id, scope, competitor slug when present, pattern name, and a stable evidence fingerprint.

Fifth, Claude's source-topicality contract mixes this issue with [15] and [16] concerns. A hard `DR < 30` gate may reduce false positives, but it imports vendor-quality judgment into a patent-topicality detector. The sibling Ahrefs signal and toxicity-tiering issues already own vendor/toxicity grading. For [08], source-topicality should emit the topical mismatch finding with its evidence and severity; [11], [15], and [16] can decide how much corroboration it needs for disavow work.

Sixth, Claude's branded-share recommendation correctly fixes severity at `info`, but the statement that the client report should not show the metric by default belongs to [12], not this detector issue. The detector should output ratio and editorial gap without prescription. Renderer placement is a separate planning decision.

My recommended synthesis path is therefore merged rather than adversarial: take Claude's citation-key flow, pure-detector stance, threshold documentation discipline, severity-as-signal framing, and `finding_id` idea; combine them with my stricter evidence row contract, no silent fallback rule, kit-derived caveat semantics, and a cleaner boundary against [12], [15], and [16].

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-05-02: Codex initial independent planning position written from `planning/plan.md` plus live framework artifacts, without reading `planning/claude.md`.
- 2026-05-02: Codex planning rebuttal addendum written against Claude's independent planning position only.
