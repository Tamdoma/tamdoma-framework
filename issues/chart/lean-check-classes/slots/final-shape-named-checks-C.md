# Final-shape check: named-checks round 3 (slot C)

Checked against `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`, `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` (`distinct-15`, `nav-wrap`, `photo-carry`, `stub`), `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/review/negative/variety-findings.json`, and `forks/{classes,wrong-stops,named-checks}.md`.

## 1. Conflicts with locks or taken answers

- **Proof permanence (`signposts 3a` & `lean-tests` `cut-rule` Taken 2026-12-05):** Both rule that proofs are records, not permanent tests, keeping only critical deterministic tests plus the kept spines. **Fix:** State that the `[NEW]` near-copy E2E run is a **one-time leaf proof record** (or extends `homepage-chain-spine.test.ts`), not a new permanent test file.
- **No other conflicts** with `classes 3a`, `wrong-stops`, `named-checks Findings`, or `N3`.

## 2. Building the `[NEW]` proof & existing `same_design` evidence

- **Existing recordings:** None of the four `rendered-review/` recordings (`distinct-15`, `nav-wrap`, `photo-carry`, `stub`) ran `rendered-satellite-variety` — all four recorded `unit_type: 'site'` (`rendered-satellite-review`, 0 `same_design` entries). However, `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/review/negative/variety-findings.json` already holds a `same_design: true` pair (`site-1`/`site-2`, tested by `phases/chain-negative.ts`), and `distinct-15/case/sites/` already holds 15 distinct sites of real PNGs (25/site).
- **Cheapest build & cost:** Reuse 2 distinct sites from `distinct-15/case/sites/` plus 1 cloned near-copy (same layout/CSS, swapped text/photos — or the `homepage-chain` negative renders). Proving the *model* actually flags `same_design: true` on the near-copy and `false` on the distinct pair requires **1 paid model run** of `test-rendered-satellite-batch` (`unit_type: 'network-variety'`, 3 sites = 3 pairs) under the standing grant: ~40–60k tokens on Sonnet `low` effort (~$0.10–$0.25, ~30–60s).

## 3. Token cost today & cheapest effective change

From `rendered-satellite-variety.md` Step 2 and `distinct-15/case/sites/site-1/` PNG dimensions (7 non-`not_found` kinds × 1440×800 [~1,536 tok] & 360×800 [~384 tok] + `1024`/`1440` headers [~2,628 tok] + `390-menu-open` [~438 tok] + `favicon` [~12 tok]): **18 PNGs (~16.5k vision tokens) per site**. In `distinct-15`'s recording (`agent-a629eca505705b978.jsonl`), 42 PNG reads over 46 turns cost **203k cache-write, 2.93M cache-read, 25.8k output tokens**.
- **5 sites (10 pairs, 90 verdicts):** **90 PNGs** (~83k raw vision tok) -> ~120–160k cache-write, ~1.5–2.5M cache-read, ~25–35k output.
- **10 sites (45 pairs, 405 verdicts):** **180 PNGs** (~165k raw vision tok) -> ~220–260k cache-write, ~5–8M cache-read, ~80–120k output (**risks overflowing one unit's context**).
- **Lock now:** Keep `variety-carry.json` carry + real screenshot comparison + mandatory before/after token measurement.
- **Leaf measures:** (1) **Downscaled contact sheets** (side-by-side / grid at ~720px desktop, ~240px mobile: ~4× fewer vision tokens and fewer Read turns, while improving visual comparison); (2) **trimming boilerplate kinds/widths** (`thank_you`, `contact`, `1024` header: ~50% fewer images and verdict tokens). Pick the lowest-token layout that passes the planted near-copy proof.

## 4. Wrong facts in the shape

1. **Wrong recording attribution:** `distinct-15`, `nav-wrap`, `photo-carry`, `stub` are single-site (`unit_type: 'site'`) recordings, not `rendered-satellite-variety` recordings.
2. **`network-comparison.json` pairs:** `design_system_uniqueness` (`3a`) still lives in `network-comparison.json` `pairwise`; drop only the three fuzzy metrics unless `design_system_uniqueness` moves to exact-checks output.
3. **10-site context ceiling:** Running 10+ sites as separate full-res PNGs in one unit is not just pricey — it risks context overflow.
