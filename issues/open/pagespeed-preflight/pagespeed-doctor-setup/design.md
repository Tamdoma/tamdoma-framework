# Design: pagespeed-doctor-setup

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.
7. New capability seeds (#782 live-site DataForSEO audit, #745 ecommerce dataLayer events). 7a the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. 7b a full new blueprint. Steers live-site-audit and analytics-tags.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.


/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: the smallest test at the real boundary is a read of the setup, SKILL and blueprint text the agent runs; the doctor's exit behaviour is a pre-existing key part observed at charting, not re-tested; S4's wording is read by the reviewing seat.

## Leaf architecture

- Owned: `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` S1 and S4, the `SKILL.md` command block, the preflight intent line in `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, and the setup-scope test "technical SEO skill defines the setup and crawl scopes used by the seo blueprint" in `integrations/tests/seo-spider-subroutines.test.ts` (it gains the pagespeed lines; no expectation removed).
- Key part, not a criterion (the leaf changes no doctor behaviour): with `PAGESPEED_API_KEY` unset the doctor CLI exits 1 with step `credential`, with it set exit 0 (`integrations/_runner.ts` sets the exit code), observed at charting in `proofs` (B F10, D G8). The doctor is a local presence check (`integrations/pagespeed/commands/doctor.ts`), no network call. Presence is not validity: a wrong key still stops C3 (stated limit).
- Excluded: `collect.ts`, a per-skill integration list or runner, doctor behaviour.
