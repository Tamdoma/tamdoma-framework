# Seat B: rework-route

Independent source inspection, 2026-10-21, `origin/main` at `042d4644d18e1485bea39b754d75b208285eb58c`. No other seat's notes or fork Findings read. Evidence is static inspection, not an executed rework replay. Paths below are repository-relative unless absolute.

## Q1: Return from the human gate

**Pick:** (a), with an explicit `RESUME` between stop and checked entry. Reuse the existing checkpoint and entry mechanisms. Rework must stop without discarding sites, then re-enter with the same `network_id`. Cost: several operator actions and a correction to checked entry so it cannot erase a stopped gate. Reaching the gate again requires fresh approval. Interpret “nothing is rebuilt after the human gate” as after approval, with rework returning before that approval. Record this lock clarification before implementation.

**Reject:** (b) adds a wrapper and partial-failure recovery without removing underlying work. A command that stops and immediately enters violates the carried RESUME requirement. (c) changes the generic forward checkpoint model and needs backward-transition semantics, dispatch cleanup and evidence handling anyway.

**Evidence:** `operator`, intake and supplied Carries, 2026-10-21: one gate, no clearing stop without RESUME. `better-than-training`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `enterBlueprintChecked`, `resolveCheckpointGate`, `resumeCheckpoint`, same date: stop does not advance. RESUME clears the gate. Checked entry refuses unfinished blueprint dispatches, writes a walk receipt, removes old dispatch records and unconditionally deletes the gate, with no stopped-gate refusal. `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`: 0.3.0 **and renderer/no-cycle** branch approves when sites are named, stops when none are named, returns no re-entry receipt. Update-cycle rejection can discard site bytes and pin kept builds, so it is not a neutral rework operation.

**Pitfalls/removals:** Require RESUME at the shared entry boundary, not merely in instructions. Keep named-site rejection/discard distinct from rework. Entry preflight must fail before mutation when records remain unfinished. Do not reuse an update rejection's pinned gate intent as approval for rebuilt bytes.

**Unasked:** Must the same return path cover both initial networks and open update cycles? Their reject semantics differ materially.

## Q2: Sanctioned entry points

**Pick:** Add `content-review`, `network-photo-gate`, and `network-build` beside existing `review-prep`. Copy edits enter review and run the complete suffix. Photo-only changes need their own entry. Renderer-only fixes enter build with an explicit renderer upgrade when needed. Cost: four entry contracts, including construction of valid handoffs from the network binding and durable artifacts.

**Reject:** `content-review` plus `network-build` alone omits the earliest photo-only phase. Every phase after foundation-init expands into research/planning/writing replay without demonstrated need or safe overwrite contracts. `content-review` only spends review effort for renderer-only defects and still leaves an unsafe existing `review-prep` entry unless guarded.

**Evidence:** `better-than-training`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, 2026-10-21: only review-prep declared. `.claude/skills/write-review-copy/SKILL.md`, Input/Process, and `subroutines/lanes/satellite.md`, Input/Process: review requires phase and predecessor handoffs, edits bodies, reassembles, then refinalizes. Declaration alone supplies none of those handoffs. `write-satellite-content/scripts/finalize-network.ts` rewrites manifests and synchronizes the existing batch manifest. `dev-render-satellite/scripts/photo-gate.ts`, `runPhotoGate`: reruns prepare outputs and rewrites photos with current content hashes, but requires placement input and refuses omitted existing placements on a done reply. `scripts/site-dist.ts`, `runPipeline`, overwrites tokens and recreates dist. `scripts/render-sites.ts`, `resolveRendererVersion`, keeps the existing build's renderer version unless explicitly upgraded.

**Pitfalls/removals:** Entry must reconstruct the review handoff without requiring a newly completed predecessor dispatch. Preserve existing photo placements when re-confirming them. Publish/use the fixed renderer bundle explicitly. Demonstrate an already-built network traversing each supported suffix before declaring it supported. Existing outputs alone are not a blanket refusal, but reruns are not byte-idempotent or side-effect-free.

**Unasked:** Are edits to personas, schemas, sitemap or the approved domain plan in scope? Refuse unsupported upstream drift rather than pretending these four entries repair it.

## Q3: Choosing a sufficiently early phase

**Pick:** Operator picks, entry refuses a later-than-required phase, using a small satellite-specific dependency check. Allow an earlier choice. Add successful copy-review evidence bound to reviewed bodies, evidence drafts, briefs and assembled output, and require it before build. Cost: a new review completion receipt and explicit dependency mapping. These are necessary because existing hashes cannot prove copy review happened.

**Reject:** Existing downstream checks alone: raw body edits are invisible to build input hashes, and reassembly plus rebuild can bless new bytes without a review. Automatic earliest-phase selection hides operator intent and cannot infer a judgment defect when bytes have not changed. A generic all-phase hash engine costs more than this bounded route needs.

**Evidence:** `better-than-training`, 2026-10-21: `.claude/skills/_shared/libraries/build-record.ts`, `currentBuildInputHashes`, hashes assembled `pages`, manifests, design and images, not raw bodies or a copy-review receipt. `dev-render-satellite/scripts/render-sites.ts`, `renderSiteRecorded`, records current hashes after rendering. `write-review-copy/scripts/check-review-edit.ts` stores structural invariants, not reviewed prose hashes. `write-satellite-content/scripts/verify-network.ts` checks content/evidence consistency, not execution of copy judgment.

**Pitfalls/removals:** Check both at entry and before build, since edits may happen after entry. Missing review proof must require review. Bind proof to inputs, not timestamps or matching session labels. An unchanged design can still be defective, so an operator must be able to request an earlier rerun without detectable drift.

**Unasked:** What durable artifact currently proves successful copy review of exactly these bytes? I found no such contract on the inspected build path.

## Q4: Downstream evidence

**Pick:** Keep hash-bound review/build records. Invalidate current approval/envelope references and regenerate STATUS to show rework until verification publishes current evidence. Cost: narrow lifecycle handling, rather than deleting whole output trees.

**Reject:** Blanket deletion/archive removes useful renderer pins, photo placement state and reusable review evidence. Keeping everything without changing current gate/STATUS meaning leaves a misleading pass visible during rework.

**Evidence:** `operator`, Carries, 2026-10-21: freshness is hash-only. `better-than-training`, same date: `test-audit-satellite-network/scripts/prepare-rendered-review.ts` resumes matching requests and recaptures changed build/dist/sitemap inputs. `scripts/verify-rendered-review.ts` rejects stale site/peer reviews and writes the envelope and pre-gate STATUS after verification. `render-sites.ts` reads renderer pins from existing build records.

**Pitfalls/removals:** Preserve peer evidence for network comparisons. Scope envelope invalidation to current authority, retaining historical records. Content freshness needs Q3's added review proof because rendered hashes cover a different contract. Re-entry must never inherit approval of an earlier build.

**Unasked:** Which consumers treat STATUS or an envelope's existence as current approval without checking live gate state and hashes? Audit those consumers before choosing invalidation details.
