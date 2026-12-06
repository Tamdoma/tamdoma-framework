# Slot C: emdash-c3-dependency

**Pick: (c)** Retire `emdash-trim-area` (tag `6e11a953c8` to salvage reviewed commits) and supersede with a fresh slug whose C3 excludes cross-lane boot-flake serialization while finishing F7 (C2 plants/retentions), F6 (counts/dispositions), and non-serial F4 proofs; redirect `verify-area-collapse/state.yaml:35` `blocked-by` to it. Leave post-collapse boot-flake proof to a follow-up leaf or `flaky` T1. Preserves the contract lock and breaks the real cycle.

**Rejected:**
- **(a):** Real cycle (`emdash-kit` and cross-area serialization wait on `verify-area-collapse`), so B hits the same stop again; B also cannot fix F7 or F4 causal choices.
- **(b):** Edits handed-off `verify-area-collapse` (`state.yaml:2`, no C3 proof criterion), and `emdash-trim-area` cannot land with F7, F6, and non-serial F4 open (`review-B.md:336-360,411-415`).

**Wrong facts (`forks/emdash-c3-dependency.md:6`):**
1. "no cycle" / `verify-area-lanes` covers boot-flake files: `verify-area-lanes/brief.md:5,14` and `design.md:204` split only `test:emdash-conversion` and `test:satellite-network`. `local-dev-deadline.test.ts` and `local-dev.test.ts` (`emdash-trim-area/design.md:240,242`) stay in `test:emdash-kit` (`package.json:65`, `rest-a` `:196`), and other heavy lanes run parallel with `framework:core-heavy` until `verify-area-collapse` (`brief.md:7,46-48`).
2. `design.md:202` pre-dated `lane-shape`: `design.md:49` already named `verify-lane-split`; `:202` still rightly assigns `emdash-kit` and full serialization to `verify-area-collapse`.
3. "B rebases and proves C3 ... with F6 and F7": B fixes only F6 and hands F7 and F4 causal choices to A (`review-B.md:413-415`); F4 also leaves `spine` q15 `script-execution: FAIL` (contradicting `report.md:701`), missing `add-offer-sitemap` forced-cause proof, and unknown `astro build exited 1` (`review-B.md:338-342`).

**C3 after `verify-area-lanes`? No.** It serializes only 4/6 files (`static-parity`, `route-fidelity`, `client-acceptance`, `crawl-compare`) in `test:emdash-conversion:serial` (`--parallel=1`), leaving `local-dev-deadline`/`local-dev` in `test:emdash-kit`, other heavy lanes parallel, and non-serial F4 plus F7 open.
