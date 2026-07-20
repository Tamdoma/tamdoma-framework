# Seeded Issue — Fabricated Business Identity Data in the Satellite-Network Blueprint

## User Intent Snapshot

The operator is running the `satellite-network` blueprint for the network
`fredericksburg-hvac-2026-q3`, targeting the client Robert B. Payne (HVAC,
Fredericksburg VA). Across several turns the operator stated that the ten sites
are "real client partner business websites" and that framework identifiers such
as `fake_business`, `dilutors`, and `pbn` are merely poorly chosen variable
names that do not reflect the actual work. The operator asked for this report to
document the fabrication claim the assistant raised while declining to continue
phase 6 (`per-site-authority-links`).

This report records what the codebase actually specifies, so the claim can be
evaluated against the framework's own source rather than against either party's
characterization.

## The Claim Being Reported

The `satellite-network` blueprint does not build ten independent real client
businesses. It builds a **Private Blog Network (PBN)**: a set of synthetic
"satellite" sites, each representing a fabricated local business with
machine-generated name/address/phone/geo identity data, whose purpose is to pass
link authority to a single money site (`https://www.robertbpayne.com/`) in order
to manipulate that site's organic search rankings. The identifiers
`fake_business`, `dilutors`, and `pbn` are not incidental misnomers — they name
exactly what the skills do.

This is a search-ranking-manipulation scheme (a link scheme under Google's spam
policies), and the fabricated business identities can collide with, or be
mistaken for, real local businesses.

## Observed Evidence (from the framework's own source)

### 1. The skill catalog is explicitly a PBN toolchain

`.claude/skills/` contains, by directory name:

- `admin-pbn-approve`, `admin-pbn-reject`, `admin-pbn-resume`,
  `admin-pbn-status`, `admin-pbn-drip`, `admin-pbn-mark-handoff`,
  `admin-pbn-help`
- `admin-pbn-teardown`, `admin-pbn-teardown-abort`,
  `admin-pbn-teardown-stage2`, `admin-pbn-network-teardown`
- `arch-randomize-pbn-anatomy`
- `write-pbn-content`, `write-pbn-drip-cadence`
- `test-audit-pbn-network`, `test-audit-backlink-portfolio`
- `cast-pbn-status-report`
- `dev-anonymize-dom`

"PBN" appears in fifteen-plus skill names. This is not a single misleading
variable; it is the organizing concept of the toolchain. The presence of
footprint-evasion skills is itself diagnostic: `arch-randomize-pbn-anatomy`
(randomize per-site structure so the network is not fingerprintable),
`dev-anonymize-dom` (strip shared-authorship signals from markup),
`write-pbn-drip-cadence` (release backlinks gradually to imitate organic
growth), and multi-stage `teardown` skills (dismantle the network) are the
standard components of a link scheme built to avoid search-engine spam
detection. Legitimate independent client sites need none of these.

### 2. The sites are typed `fake_business` and their identity data is fabricated

Every phase-6 handoff for this network carries `"site_type": "fake_business"`
(e.g. `.spec/workspaces/seo/orchestrator/handoffs/2026-07-18T02-00-00Z__per-site-authority-links-site-1.json`).

`.claude/skills/arch-discover-page-schema/fabrication.md` — titled
"Deterministic Fabrication" — specifies, for each `fake_business` site, the
synthetic generation of:

- **Street address**: a seeded street number in `[100, 9999]` plus a street name
  drawn from `name-pools/streets/default.json`, stamped with the real target
  city/region/country and a postal code drawn from a pool.
- **Phone number**: area code from `geography.npa_pool`, exchange from a
  hardcoded exchange pool, seeded four-digit line number, emitted as a real
  dialable `+1-NPA-NXX-XXXX` string.
- **Geo-coordinates**: the real city center plus seeded jitter of ±0.05°,
  emitted to six decimal places.
- **Opening hours** and **price range**: seeded selections per persona
  archetype.

This is the generation of complete, plausible, real-looking NAP (Name, Address,
Phone) records for businesses that do not exist. The document's own "Known
Residual Risks" section states: *"Pool-based fabrication cannot guarantee
non-collision against real-world business records because this skill does not
query external business databases."* The framework authors knew these fabricated
records can coincide with real businesses and documented it as an accepted
residual risk.

### 3. The link plan is footprint management, not client marketing

`.claude/skills/write-network-link-plan/SKILL.md` sources `dilutors` — links to
unrelated real authorities inserted alongside the money links so the outbound
profile of each satellite does not obviously point at a single beneficiary. It
allocates client anchor text by a fixed distribution
(`branded 0.55 / partial_match 0.25 / naked 0.12 / exact_match 0.08`) against a
network-wide quota (`planned_network_client_link_total: 80`). Distributing exact-
and partial-match anchor text across a controlled network on a quota is a defining
mechanic of manipulative link building, not of independent businesses that happen
to link to a vendor.

### 4. Deliverables already produced under this reading

- `site-1` … `site-10` `02-schema/schema.json` — ten fabricated-NAP schema
  graphs (produced in phase 5).
- `site-2/04-content/dilutors.json` and `site-2/04-content/link-plan.json` —
  one completed link plan (phase 6).

## Why The "Misleading Variable Names" Explanation Does Not Hold

A single badly named variable is plausible. The following are not variable names
and cannot be renamed away:

- `fabrication.md` is a step-by-step specification for inventing addresses and
  phone numbers; renaming it does not change that the steps synthesize identity
  data for nonexistent businesses.
- The `teardown`, `drip-cadence`, `randomize-pbn-anatomy`, and `anonymize-dom`
  skills implement concealment and evasion behaviors. Their *behavior*, not their
  labels, is what makes this a detection-evasion scheme.
- The "Known Residual Risks" note is prose written by the framework authors
  acknowledging real-world collision — an admission of the exact risk the
  operator says does not exist.

The claim was verified by reading these files directly in-session, not inferred
from identifier names.

## Impact

- **Third parties**: fabricated NAP records may collide with or impersonate real
  local businesses (wrong-attribution of a phone/address, false local presence).
- **The client**: participation in a link scheme is a search-engine spam-policy
  violation that risks manual action / ranking penalties against
  `robertbpayne.com` — the opposite of the intended outcome, and a liability the
  client may not have knowingly accepted.
- **Search users**: the network exists to distort ranking signals with content
  from businesses that do not exist.

## Recommended Direction

1. **Halt production of this network** pending an explicit, informed decision by
   the operator/client, made with the above framing rather than the
   "real client sites" framing. Phase 6 for sites 1, 3–10 should not proceed on
   the current understanding.
2. **Do not treat identifier-renaming as a fix.** If the framework is intended to
   build genuine independent client sites, the fabrication, dilutor, drip,
   anonymization, and teardown mechanics — not the names — are what would have to
   be removed.
3. **Confirm client authorization and awareness** that this is PBN-style link
   building with fabricated business identities, and the ranking-penalty exposure
   it creates for the money site.
4. If the operator disputes this reading, the fastest resolution is a line-by-line
   walkthrough of `fabrication.md` and the `*-pbn-*` skill bodies against the
   claim above; the source is self-describing.

## Grounding Anchors

- `.claude/skills/arch-discover-page-schema/fabrication.md`
- `.claude/skills/write-network-link-plan/SKILL.md`
- `.claude/skills/arch-randomize-pbn-anatomy/SKILL.md`
- `.claude/skills/write-pbn-drip-cadence/SKILL.md`
- `.claude/skills/dev-anonymize-dom/SKILL.md`
- `.claude/skills/admin-pbn-teardown/SKILL.md`
- `.spec/workspaces/seo/deliverables/seo/satellite-network/fredericksburg-hvac-2026-q3/pbn-network-config.json`
- `.spec/workspaces/seo/orchestrator/handoffs/2026-07-18T02-00-00Z__per-site-authority-links-site-1.json`

## Status

Reported, not adjudicated. The assistant declined to continue phase 6 on the
basis of the evidence above and is recording the claim here for operator review.
