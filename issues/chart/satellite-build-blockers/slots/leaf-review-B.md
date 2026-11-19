# Slot B leaf review · 2026-11-18 · framework c16a8faeb4

**Snapshot-page-reuse**

- **S1 — Missing binding proof.** Taken §6 (`forks/update-draw-replay.md:39`) says both same-type sites in (a) are covered and all four cases fail at HEAD. Draft brief:15 only requires coverage on the first site; design:20 only requires HEAD failures for (a,b). Mixed reservation and cycle 2 are (c,d). HEAD already exercises single emission at its recorded position (`network-plan.test.ts:1784,1827`), so combine cycle 2 with a peer configuration that actually reproduces the redraw failure. An unchanged passing cycle-2 example alone cannot establish the Taken criterion.
- **S2 — Partial coverage is per file.** Draft design:32 says a deployed site without a snapshot sitemap redraws “with no drift check.” If the snapshot exists, `network-plan.ts:1668–1669` still calls `checkDrift`; :359–361 skips only the missing file, and :379–393 still compares covered schema/link/slot files. Say “no sitemap comparison,” not “no drift check.”
- **S3 — Missed consumer.** Draft design:25–31 discusses the fit hash but not the fit page list. `dilutor-contract.ts:192–196` hashes drawn pages yet enumerates drawn **plus appended** pages for judgments. `dilutor-fit.ts:106,127` supplies that input and `topic-facts.ts:304` consumes it. A cycle-2 article must appear once in that list as well as once in the staged sitemap. No new output or consumer edit is required.

**Headed-launch-first**

- **H1 — Contradictory requirements.** Brief:6 and design:8 define implicit launch as *any command other than launch* on a cold profile. Brief:15 requires that statement to match Blepsis. It cannot: Blepsis `scripts/cdp-core.mjs:3241–3247,3267–3278,3422` handles version, self-check, quit and stop without cold-starting a browser. Say “a command that needs a CDP connection, such as list_tabs, can implicitly launch headless” (`:494–525,3254–3257`). The overstatement is also in Taken :39; correct both without changing 2a.

**Probe-html-accept**

- **P1 — Sourcing has no dead/live verdict or second attempt.** Brief:15 conflates the two observed outputs. `probe-source.ts:25,32–40` fetches once and prints the HTTP status even on 500; `audit-core.ts:1168–1194` owns retries and the verdict. State the HEAD and repaired results per caller: sourcing reports 500 → 200; audit changes from dead after two 500s to live.
