# Brief 5 — U5: de-duplicate the satellite fixture-network seed

## 1. Goal

`bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (the `test:satellite-fixture-network` cheap-check suite member) must pass again now that `run-sites` and `check-site-design.ts --network` run the network-text gate. Its seeded two-site chain network shares cross-site text the gate correctly refuses: `# About this site`, `# Footer`, `# Next step` headings in `home.md`, `Contact`/`Home` nav labels and `not_found` copy in `chrome.json`, and a `Contact` heading. Vary site-2's (or whichever side reads cleaner) strings so no repeat group spans the two sites, keeping the chain's later recorded steps consistent.

## 2. Acceptance criteria

`akrogon run-check --leaf <leaf> --name u5-chain -- timeout --signal=KILL 120s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` exits 0 — the whole chain, including `chain-per-site-site-render` (the gated step) and the post-render review/verify steps.

## 3. Read-first list

- The red gate report (what actually repeats) — `issues/open/network-distinct-values/network-text-gates/implementation/check-final-merge-gate-1794417214670-763682.log` lines 158-204: groups `About this site`, `Contact` (nav label + heading), `Footer`, `Home` (nav label vs plan title), `Next step`, `The page may have moved.` (not_found.body), `Return to the front page` (not_found.return_link)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/` and `site-2/` — `04-content/pages/*.md`, `04-content/chrome.json`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `seedChain` (:1159+), `execChainSiteRender`, `execChainVarietyReview`, the step list
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/` — recorded contrast/verify evidence that may echo the strings (only steps that RE-READ live content matter; recorded evidence files are inputs, not re-validated text)
- `.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: files under `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/` (and only recorded files that a step re-derives expectations from — inspect first).

- Vary the repeated strings on ONE site per group (site-2 is fine): `# About this site`/`# Footer`/`# Next step`/`# Contact` headings in `home.md`/`contact.md`, `chrome.json` `nav_labels` (`/`, `/contact`), `not_found.body`, `not_found.return_link`, and the `Home` plan-vs-chrome pair (site-1's `nav_labels["/"]` is the writer carrier — vary that label).
- New strings: plain site-flavored variants ("About Sonoran Plumbing Reference", "Talk to us", "Back to the Tucson pages"). Keep them unique to one site and at least as specific as the originals; don't introduce NEW cross-site or intra-site repeats (headings compare at any length, sentences at 4+ words).
- `04-content/bodies/*.body.md` — the binding body the pages link; if a body holds the same heading text that repeats, vary it the same way (the collector reads `pages/*.md`, but the build binds bodies — keep them coherent).
- If a later chain step asserts expected findings named on these strings (check `chain-evidence*.ts` and the step detail strings), adjust the seed so the step's expectations still hold, and document in your report what you verified; do NOT edit the runner or gate code.

## 5. Do-not, reasons and exceptions

- Do NOT edit `run-fixture-network.ts`, the gate, the collector, or anything outside `fixture-network/homepage-chain/` — the harness is the specification.
- Do NOT silence the gate in the harness (no env/flag suppression) — the chain must pass with the gate on.
- Do NOT touch `audit-evidence/` recordings unless a step provably re-derives expected output from live text (check before touching).
- Mismatch rule: if the chain is genuinely incompatible with the gate (e.g., a step asserts a repeat exists), return a mismatch naming the step.

## 6. Ordered steps

1. Enumerate the exact repeated strings from the log and `grep` them inside the seed.
2. Vary one side per group; check for accidental intra-site repeats.
3. Run `timeout --signal=KILL 120s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (direct bun run for iteration; record the final green via `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates --name u5-chain -- …`).
4. If a later step fails on changed expectations, inspect its detail and re-stage per §4.

Advisory size: ~6-10 seed files, under 30 turns.

## 7. Commands

- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates --name u5-chain -- timeout --signal=KILL 120s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`

## 8. Done-when, evidence and report

§7 green, commits on HEAD, report fields filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
