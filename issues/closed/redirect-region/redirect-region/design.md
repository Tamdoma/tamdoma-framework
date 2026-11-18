# Design: redirect-region

## Binding decisions, verbatim

### Signposts (issues/chart/installed-site-recovery/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Recovery shape (issues/chart/installed-site-recovery/forks/recovery-shape.md, Taken and correction 2026-11-18)

A's picks under full autopilot, not operator words.

- 1a (decided by 5a): region `# tamdoma:redirects:begin` / `# tamdoma:redirects:end` placed above the first non-comment rule; foreign lines kept byte-exact. A foreign rule equal in source, target and status 301 to a region rule stands and is not a duplicate. A foreign rule with the same exact source and a different target or status refuses emission before any write, naming both lines and pointing at `redirect-map-review`. Map parity and 301-only apply to region lines. Duplicate, chain and loop checks apply to any path that contains a region line; foreign-only duplicates, chains and loops are not judged. The 2,000 static / 100 dynamic budget counts the whole file. Rejected 1b (fails #675's own file) and 1c (B's precedence report: an output field with no reader; the approved map already chose the target). Dissent: B (1c).
- Correction: Q1 holds (B,C,D,E) with four details adopted into the leaf, each from the check: a foreign line that does not parse as a three-field rule (for example a conditional `Language=` rule) stays foreign text, raises no parse error, joins no chain and counts one line toward the budget (E); the chain graph follows Cloudflare first match, so the top-most rule per exact source is the hop and later same-source lines are dead (C); a `200` rewrite is not a redirect hop (B); a region target matched by a foreign splat or placeholder rule is a chain hop and is reported (D). Both directions, foreign to region and region to foreign, count (B).
- Research: Cloudflare static-assets redirects (developers.cloudflare.com/workers/static-assets/redirects/, read 2026-11-18): "If there are multiple redirects for the same source path, the top-most redirect is applied"; static redirects before dynamic; limits 2,000 static and 100 dynamic; `#` lines are comments.

Leaf split (7a): seven standalone issues, repo `framework`, no `blocked-by`: `redirect-region` (#675), `redirect-rebuild-route` (#676), `build-origin-recovery` (#677 refusal half, unsourced), `walk-rewind` (#678), `accepted-residue-close` (#680), `shared-pack-recovery` (#684), `main-session-writes` (#661). Shared files are a merge-order matter only.

Excluded here: the other questions' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a case at the script or hook boundary (the existing runner, `bun test` on the owning test file, or a fixture), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model stage, live run or outside call is involved. Committed fixtures use scrubbed synthetic domains. A deleted test or fixture names the case that still catches the same bug. Criteria 1 to 9 are fixture cases under `bun run test:redirect-continuity:fixtures` (`test:redirect-continuity` runs the same runner) (D); the Cloudflare rules are read from the cited documentation, and no deploy is made. The marker strings exist in the emitter and the verifier as a kept second copy, because `verify-redirect-continuity.ts` imports nothing from `dev-build-redirects` and that skill keeps its generation logic to itself; an agreement case in `verify-redirect-continuity-fixtures.ts`, which imports both sides, keeps them equal (D).

## Leaf architecture

Owned:
- `.claude/skills/dev-build-redirects/scripts/emit-map.ts` `emitRedirects` and its render: read the existing file, locate or insert the region, refuse a same-source conflict before writing, write atomically.
- `.claude/skills/dev-build-redirects/subroutines/phases/emit-map.md`: state the region and the refusal.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`: read the region from the file's markers, which alone mark ownership, and compare its lines against the map recomputation it already does (`buildApprovedContext`, `expectedForms`) (B,C,D,E); `parseRules` `Malformed redirect rule` and non-canonical source errors only for region lines, foreign lines kept as text (D,E); map parity and 301-only on the region; first-match, status-aware chain and loop detection over paths containing a region line, with splat and placeholder matching of region targets against foreign sources; the built-page shadow check applies to region rules only (B); whole-file budget.
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`: state the scoped checks.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` and its fixtures; `main-session-writes` also adds `propose-map` cases there, a merge-order matter only (C,D).

Consumers of the changed state:
- `redirect-continuity-verify` (`.claude/extensions/redirect-continuity/extension.yaml`) passes `public_redirects_path` and `dist_root` unchanged and reads `dist/_redirects` (`verify-redirect-continuity.ts` reads `path.join(distRoot, "_redirects")`); the built copy carries the same region.
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` reads `dist/_redirects`, skips `#` lines and splat or placeholder sources, so markers and foreign lines need no change there (D).
- A file written by the old whole-file emitter has no markers: the next emission inserts the region and keeps the old lines as foreign, and identical lines stand under criterion 4. The verifier run on that file before any new emission sees no region and fails `Missing emitted rule`, which is the phase order the extension already runs (emission before verify) (C).

Excluded:
- The inventory: `build-redirect-inventory.ts` `--url-list` and `--prior-map` landed in `04f69df1e5`; the 200-only crawl filter stays.
- Importing foreign rules into the map, a second redirects file, and a precedence report (1c).
