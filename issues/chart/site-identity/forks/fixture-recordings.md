# Fixture names and recordings

## Question

Q1. The default renames every site in the satellite fixture network (its config cannot change without reseeding every draw). What happens to the committed recordings that were written under the old names?

### Carries

- Lock: issues/chart/satellite-walk-unblock/forks/site-identity.md Taken and its Correction 2026-11-01 (A's picks).
- Split reason: issues/chart/satellite-walk-unblock/forks/scope-split.md Correction 2026-11-01.
- Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, recorded-output rule.

## Findings

Merged notes: ../slots/map-merged.md Fork 1; rebuttals ../slots/map-rebuttal-B.md item 1, ../slots/map-rebuttal-C.md Fork 1.

- better-than-training · init.ts:128 hashes the whole config; site-draws.ts:468-473 and :682 seed every draw from it (read 2026-11-01). Any fixture config edit reseeds all draws, so keeping today's names by config edit is out (A,B,C).
- better-than-training · fixture-network/control/satellite-network-config.json:163,195,211,227: four titles pass the persona rule, no override. The default turns every fixture name into its title (A,B,C).
- better-than-training · grep 2026-11-01: today's names appear outside dist only in sites/site-{1..4}/04-content/chrome.json (A,C). But generate-persona.ts:445-446,728 substitute the name into tone_of_voice and writing_instructions ("Write as {business_name}", data/archetypes.json:7-8), prepare-briefs.ts:955-957 copies both into every page brief, and the writer consumes the brief (B). So every page recording's model-facing input changes.
- better-than-training · standing-design.md recorded-output rule: a fresh call is made when a model-facing input changed; recordings are re-recorded, never hand-patched; a fresh call runs only under a covering grant. The rule keys on changed inputs, not on literal name bytes (B).
- better-than-training · commit 2674f4dbe1 (2026-10-18): the last real re-record ran prepare-briefs, 11 write-satellite-batch sessions (claude-sonnet-5-5, high), finalize-network and verify-network, then re-rendered dists through renderSiteDist and re-recorded 13 renderer expectations with --record. No dollar figure is recorded.
- better-than-training · dev-render-satellite/scripts/run-sites.ts:5-8 renders a network with --frozen-time (B). C: the runner copies the recorded dist (run-fixture-network.ts:674, :1303), so a rebuild is a recording refresh, not a runner change.
- Unaffected (A,B,C): homepage chain (committed seed personas, G23 grant consumed), bookstore fixture, D13 determinism (run1 vs run2).
- Deterministic test edits (C): phases/pools-test.ts:66-76 C4 requires a frozen name-topic word in every name; apply it to drawn names only. network-plan.test.ts:959 asserts a no-override site keeps its generated name.

Round (A, under autopilot):

1a (recommended) Two leaves. The code leaf lands the default with deterministic proofs and test edits and needs no grant. A second leaf, blocked by it, re-records the fixture content weave (chrome, pages, judgments) through the real lane under a bounded grant, then refreshes dists and renderer expectations through the existing render path. Cost: one paid recording run; the chart waits for the operator's grant.
1b One leaf doing both. Cost: the fix for live networks waits on the paid run succeeding.
1c Keep every recording and state the gap (C). Cost: reuses recordings whose input changed, against the recorded-output rule.
1d Re-record chrome only (A's first view). Cost: page recordings stay tied to a changed brief.

## Taken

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
