# Disavow scope, merged notes

Merged 2026-10-12 from disavow-scope-A.md and disavow-scope-B.md. S = `.claude/skills/test-audit-backlink-portfolio/`. Robert run = `/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z/` (read-only).

## Q1. Corroboration
Agreed:
- The two-family rule stays. Ahrefs `is_spam` must never count twice, and a lone vendor flag never renders (A,B).
- Cause in #228: the anchors miss every seed phrase, so [16] puts them in Tier 0, and only [15] remains (`S/subroutines/analysis/disavow-tail-build.md:141-184`) (A,B).
- Robert run: 59 rows from 32 `.shop` domains share one promotional anchor, all Tier 0, 0 rendered lines (B). A's read of the same run: 61 of 62 `.shop` rows are `is_spam=true`, 0 of 62 have both snippets, so context-fingerprint cannot fire on them. The anchor names the target domain, which excludes it from the long-anchor Tier 3 rule (`S/subroutines/analysis/toxicity-tiering.md:117-125`) (A).
- Google limits disavow to substantial problem links plus an actual or likely manual action (support.google.com/webmasters/answer/2648487, 2026-10-12). Haynes (mariehaynes.com/disavow-blacklist-tool, 2022-03-01) warns against deciding from toxic-link tools. The gate is our own conservative candidate rule (B).
Disagreement:
- (A, blind) Add surge as a third family, with high or critical surges contributing their window's referring domains.
- (B) Surge is timing, not toxicity, and a PR spike surges too (`S/subroutines/analysis/patent-surge-detection.md:27`). B would add a sourced SEO-sales anchor pattern with negative cases instead.
- (A, revised after B's data) Neither. Add an anchor-content rule that needs no wording list: the same normalized long anchor on many distinct referring domains is Tier 3, even when it names the target. That catches the next batch whatever its words. A drops surge because B's PR-spike point stands.

## Q2. Scope and protected domains
- Root collapse is the cause of `domain:pages.dev`. All four reported names are in the PSL private section (publicsuffix.org, 2026-10-12) (A,B).
- (B) Pick: exact source host everywhere, with no collapse. Grouping, dedup and rendering use the same host, and Google allows subdomain entries (Google help, 2026-10-12). Tenants cannot corroborate each other, and no PSL dependency is needed. (A) switches to this. A's blind pick was PSL registrable domain via `tldts`, which still infers a wider scope.
- Protected list: a structured list in the manifest, written at justification-gate, with the target host added automatically and the operator confirming the rest. New candidates that hit it are left out with a recorded reason, and the audit still reaches review (A,B). (B) adds host or host-and-subdomains scope plus a reason. Only a prior line that covers a protected host stops the cumulative build for operator correction, never a silent delete.

## Q3. Prior-run discovery
- (B) Pick: remove automatic folder discovery. Analysis takes an explicit prior file, either the last list actually uploaded or, for a draft-only chain, the previous reviewed cumulative draft labelled as not submitted, or a confirmed "no prior" baseline. Google: each upload replaces the whole list, so run folders cannot prove what was submitted (Google help, 2026-10-12). This also removes name parsing and ties. A draft chain keeps A+B+C only when each run names the previous reviewed draft (B rebuttal F3). The latest per-run `disavow.txt` lacks older entries (`disavow-tail-build.md:224-228`) (B). (A) switches to this. A's blind pick was a fixed name pattern, which keeps guessing which file was submitted.
- Human step per run: the operator supplies the file or confirms the baseline (B).

## Q4. Toxic tail
- Toxic tail = target, in-window Tier 1-3 rows, as exact hosts, carried in `findings.json` so the diff keeps four prior reads. The prose pin to `raw/toxic-links-summary.json` and the fixture's topicality-only set both change (A,B). (B) puts the list in the toxicity summary (`flagged_hosts`), which findings already embeds. Old packs without the field fail explicitly.
- "No longer flagged" means absent from this window, not proven clean (B Q8).

## New questions
- B Q5: should a surge alone set `disavow_justification.status: justified` (`S/subroutines/prep/justification-gate.md:45-49`)? B recommends no.
- B Q6: should the reviewer-only TLD file contain uploadable `domain:shop` lines, or comments only? B recommends comments only.

## Rebuttal (B)
- F1: repetition alone can also hit syndicated releases, quoted text, directory descriptions and widgets, and Ahrefs can flag scraped copies of good content. B keeps the sourced content pattern and treats repetition as review evidence only.
- F2: if the repetition rule is used, the floors are at least 200 normalized characters and 10 distinct hosts, with URL-only anchors excluded. In the Robert export this selects only the one 393-character testimonial (65 rows, 36 hosts, 35 with `is_spam=true`, `R/raw/backlinks.csv:46`). At 80 characters and 5 hosts it also selects a repeated naked URL (`:123`).
