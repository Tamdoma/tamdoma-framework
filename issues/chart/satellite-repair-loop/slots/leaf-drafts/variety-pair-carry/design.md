# Design: variety-pair-carry

## Binding decisions, verbatim

### Variety pair carry (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/variety-carry.md, `## Taken` and chosen option)

- 1a (recommended) Carry a pair verdict when both sites' design key is unchanged since the findings that judged it. Design key per package site: site_package_hash, sha256 of 04-content/chrome.json, the build record's renderer version, and the site's photo placement layout (each photos.json entry's page, placement and target, never file bytes or alt). Sites without a package are always judged. homepage_photos is always judged.

A's pick under full autopilot, not operator words: 1a. Reason: signposts 1a and 6a. Carries exactly the pairs whose judged design is unchanged; a photo swap with the same placement carries, a chrome, package, renderer or placement change re-judges. Rejected 1b: a pooled key that never carries in the reported case, plus a judge-skip path. Rejected 1c: stale carry after a chrome or renderer change. Rejected 1d: the judge cannot see what changed. Standing dissent: C wanted pooled sites and homepage_photos carried (map-rebuttal-C.md F3). Binding: the first round after the leaf carries nothing (no stored design keys).

Mechanism (B,C, from the fork's findings): prep writes 08-review/variety-carry.json listing carried pair verdicts and pairs to judge; the variety unit's carry_path names it; the judge writes verdicts only for listed pairs; writeVarietyFindings merges carried verdicts, stamps current capture hashes (so VARIETY_FINDINGS_STALE stays satisfied) and records each site's design key for the next round.

### Peer capture freshness, as consumed (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/peer-freshness.md)

- prepare-rendered-review.ts is outside MEASUREMENT_SOURCE_FILES once peer-capture-freshness lands; this leaf relies on that and does not touch measurement identity.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: remove the cause; 4a: a carry expiring once re-judges live networks on their next round (stated cost); 6a.
- Exclusion: 7a: no committed recording holds a network-variety unit (grep of fixtures/unit-outcome/rendered-review, 2026-11-28), so changing rendered-satellite-variety.md re-records nothing.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the carry is mechanical (a key compare with one right answer) and proven in the fixture runner. Whether two designs are distinct stays the judge's choice: no test holds an expected verdict; the carry only reuses a verdict the judge already recorded. The worker instruction change is read by the reviewing seat.

## Leaf architecture

- Owned: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (variety unit and carry file), `.claude/skills/_shared/libraries/satellite-review-records.ts` (`writeVarietyFindings`, the variety findings shape gaining per-site design keys, the carry file read and write), `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`.
- Consumers: `verify-rendered-review.ts` reads variety findings (capture-hash freshness, `varietyCoverageComplete`, same_design routing to a design request) and must accept merged findings unchanged; `homepage-design.ts` repair cap is untouched.
- Open for the plan: whether the variety findings schema version bumps (REVIEW_RECORD_SCHEMA_VERSION and `test:schema-version-bumps`), and where the renderer version is read from the build record.
- Exclusions: pooled-site carry and homepage_photos carry (rejected 1b); photo verdict carry (photo-carry.json, unchanged); consumer findings already written (signposts 4a).
