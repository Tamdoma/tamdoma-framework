# Design: working-title-name

## Binding decisions, verbatim

From issues/chart/satellite-walk-unblock/forks/site-identity.md, Taken:

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: when business_name_override is absent, the persona business name defaults to the site's working_title. This applies only to sites with no recorded persona. working_title is required on every config site (satellite-network-config.schema.json:906-914,929-932), the examples pair it with its own domain (example.json:185-194), and no production code reads it today (C). Networks already planned keep their recorded names (drift lock, LESSONS 2026-10-29). The leaf states this plainly.

Reason: the operator already writes the matching name, so this closes the inflow of mismatched names with no new field, no word-splitting heuristic and no extra operator work. Neither repo search found a reliable domain-to-name decoder (B, C).

Rejected: deriving the name from the domain label (no reliable split, B, C). Requiring an operator pair through the override (B), which adds work when working_title is already required. A blocking name-vs-domain check (C's backstop), dropped because the operator sets both fields and string equality cannot decide branding (B). A replace-domain command for already-planned networks (Off route: finite existing stock; the #518 workaround exists).

Standing dissent: B wants a pre-purchase amendment path for already-planned networks. C wants a forward consistency check between working_title and preferred_name.

Correction 2026-11-01 after the focused check (slots/final-check-B.md, slots/final-check-C.md), A's pick under autopilot:
- The default lives in the preview draw that network-plan uses as its name source (site-draws.ts previewSiteDraws, EffectiveSite :128-168 gains working_title; network-plan.ts:887-889 passes draw.business_name), not in generate-persona alone (C).
- One check decides whether a title is a valid business name: the persona rule /^[A-Z][A-Za-z0-9 &',.\-]{2,63}$/ (generate-persona.ts:184; persona.schema.json:27). init.ts refuses a site with no override whose working_title fails it, naming the site and the rule. This happens before config_hash is recorded, so the operator fixes the config and reruns init (B, C).
- A ledger initialized before this change can still hold such a title. For those sites only, the preview keeps today's drawn name, and the plan log records why. Halting there would create a dead end, because config edits after init are refused (init.ts:141-146; LESSONS 2026-10-29).

From issues/chart/site-identity/forks/default-mechanics.md, Taken:

Taken 2026-11-01, A's pick under autopilot (not operator words).

Name order per site, in previewSiteDraws:
1. business_name_override when set (today's rule, unchanged).
2. The recorded persona name when the site has a persona file under its artifact root or a snapshot, in any mode, including pre-cycle replans (B).
3. working_title, carried as its own EffectiveSite field, when it passes the persona name rule and clashes with no reserved name.
4. Otherwise a draw, allowed only when the config cannot change: a ledger with no update cycles, which after this change can only be a pre-change ledger. The preview result carries the reason and network-plan writes it to the plan log. A site whose config can change (an open update cycle) fails instead, naming the site, the title and the rule (C).

Reservation: titles that step 3 will use are reserved before any draw, with overrides and recorded names; titles of sites that keep a recorded name or fall back are not reserved (B and C combined).

Init: on the fresh path, before any write, init refuses a site with no override whose working_title fails the persona name rule or clashes (businessNamesClash) with another site's title or override, naming both sites and the rule. One rule definition: reuse BUSINESS_NAME_PATTERN and businessNamesClash, no copied regex. The existing-ledger branch is untouched.

Ledger-less preview consumers (build-pools.ts:824, dilutor-fit.ts:111) treat a title refusal as the refusal it is, not a pool failure (C).

Tests: give the init- and plan-running fixtures valid, distinct titles; keep the legacy-draw proofs drawing; restrict pools-test C4 to drawn names; update network-plan.test.ts:959's expectation.

Rejected: folding into override (halts planned networks); C's recorded-persona-only fallback (strands never-planned old ledgers, B); A's cycle-only key without step 2 (misclassifies old sites, C); allocation-time-only reservation (an earlier draw can take a later title, B); plan-time-only clash refusal (dead end).

Standing dissent: none recorded yet; the final-shape check follows.

Correction 2026-11-01 after the focused check (../slots/final-check-B.md item 2, ../slots/final-check-C.md D1-D2), A's pick under autopilot:
- Init compares fixed names only: each no-override site's working_title against every other site's fixed name, where a site's fixed name is its override when set, otherwise its title. An overridden site's title is never compared or reserved. This is the same set the preview reserves (B, C).
- Step 4 applies only when a ledger exists. A ledger-less preview (build-pools.ts:767-782,820-843; dilutor-fit.ts:111-146) draws for a failing or clashing title as today, so pool and fit stages never halt on a name; init stays the one refusal point for fresh networks (C). With a ledger: no update cycle, draw with a plan-log reason; open update cycle, fail naming the site, the title and the rule.

From issues/chart/site-identity/forks/fixture-recordings.md, Taken:

Taken 2026-11-01, A's pick under autopilot (not operator words): 1a.

Reason: the recorded-output rule keys on changed model inputs, and every page brief carries "Write as {business_name}" (B's evidence), so a partial or no re-record leaves the fixture proving the lane over stale inputs. Splitting lets the actual fix for #512 and #518 merge on deterministic proofs while only the re-record waits on a grant and a paid run. The re-record needs the code (real dependency), so it is blocked by the code leaf.

Rejected: 1b (ties the fix to a paid run's outcome), 1c (knowingly reuses invalid recordings; A cannot waive standing design), 1d (B: pages' inputs change too), config edits (reseed everything).

Standing dissent: C holds that the re-record buys no proof for the fix and that a fixture run showing what turns red should precede any grant request (map-rebuttal-C.md). Addressed in part: the code leaf runs the fixture on its own head first, and the re-record leaf's grant is bounded by session count.

Correction 2026-11-01 after the focused check (../slots/final-check-B.md item 1), A's pick under autopilot: 1b replaces 1a. One leaf implements the default, then re-records the fixture content weave on that code, then refreshes dists and renderer expectations, and lands only with valid recordings. Reason: the cheap check runs the fixture on every merge (package.json:208, issues/config.yaml checks), so a code-only merge would pass over recordings whose inputs changed, which the recorded-output rule forbids even when green. The grant is approved before the leaf opens. The lane runs as Claude Code skill forks (write-satellite-batch/SKILL.md: context fork, model claude-sonnet-5-5, effort high), so the leaf's implementer seat must be a Claude harness; the handoff review asks the seat question. C's standing dissent (no re-record) stays recorded.

Proof 2026-11-05 (A, under the operator's "a4 01" approval of slots/grant-draft.md):
- command: `bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-03 operator grants" --units site-1/contact`, run in a detached scratch worktree at 49c5e2f7c6 (root `node_modules` linked), started 2026-11-05T16:51:56Z.
- identity: the operator's Claude Code login on this machine (value never read); sessions at the pinned tier claude-sonnet-5-5, effort high.
- observed: exit 0, wall 146 s, 2 sessions (1 write-satellite-batch via meta-batch-slot-6, 1 content-verify copy judgment), 2 verify gate rounds, $0.67 total (recording-meta.json `total_cost_usd`), cycle fixture-weave-rerecord-2026-11-05T16-52-05-595Z. The recorder rewrote site-1 `briefs/contact.json`, `pages/contact.md`, `evidence/contact.json`, `weave-manifest.json` and replaced `recording-meta.json` with this run's units only.
- cleanup: recorder printed scratch root /tmp/fixture-weave-record-wLZa8d absent and 0 ~/.claude.json trust keys left; the worktree was removed (`git worktree remove --force`, `test ! -e` absent), its output discarded.
- limits: proves one named page unit through the real lane with this identity and the 2026-11-04 recorder at HEAD; it does not prove the 75-unit run, the handoff count (one per site today, 11 needed at `units_per_batch` 8), chrome repair, or the new names.

## Grant and recorder

The re-record runs only under the grant in readiness.yaml (operator "a4 01", 2026-11-05). `record-fixture-weave.ts` asserts one batch handoff per named site; at `units_per_batch` 8 the 75 page units emit 11 handoffs, so the leaf changes that count to the handoffs batch-lane emits and keeps the session guard (create handoffs plus 1 mechanical repair per named site plus 1 copy repair; at most 2 judgment sessions). The leaf may change the recorder's `GRANT` literal to name this grant. Runs may be split by unit groups; the grant's bounds count all runs together. The charting proof (issues/chart/site-identity/forks/fixture-recordings.md, Proof 2026-11-05) shows one unit through the lane in 146 s for $0.67.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/scripts/site-draws.ts` (`previewSiteDraws` name order, `EffectiveSite` gains `working_title`, reservation);
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (export `BUSINESS_NAME_PATTERN` so init and the preview share the one rule with `businessNamesClash`);
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (fresh-path title refusal before any write, reusing `BUSINESS_NAME_PATTERN` and `businessNamesClash`);
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (plan-log reason for a legacy draw);
- `.claude/workflow/scripts/record-fixture-weave.ts` (handoff count, grant literal);
- the fixture network content under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/*/04-content` and its dists and renderer expectations, written only by the recorder and the render path;
- tests: init- and plan-running fixtures get valid distinct titles, legacy-draw proofs keep drawing, `test/fixture-network/phases/pools-test.ts` C4 restricted to drawn names, `network-plan.test.ts` no-override expectation.

Consumers of the changed state: `generate-persona.ts` (name substituted into tone and writing instructions), `prepare-briefs.ts` page briefs, renderer chrome, `build-pools.ts` and `dilutor-fit.ts` ledger-less previews.

Exclusions: a replace-domain command; a name-versus-domain check; the fixture control config; the homepage-chain seed and G23 recordings; the bookstore fixture; client `.spec`.
