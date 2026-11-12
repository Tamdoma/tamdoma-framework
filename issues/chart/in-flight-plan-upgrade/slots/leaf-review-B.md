# Leaf review B

Reviewed at HEAD `cd21483bd5e9c9affb12f3e38b39662bf426ef69`.
Disagreements only.

## site-address-lookup

**F1. The specified baseline preparation does not work.**

Criterion 1 and the design's Standing design require the committed
homepage-chain copy to be prepared by planning it once, without init or
patching its recorded inputs. That first plan does not complete.

I checked a new copy at this HEAD with the real command:

```sh
bun /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config /tmp/leaf-review-B-dleu3v8m/work/.spec/workspaces/seo/satellite-network/homepage-chain-2026-q4/satellite-network-config.json --control-root /tmp/leaf-review-B-dleu3v8m/work/.spec/workspaces/seo/satellite-network/homepage-chain-2026-q4 --artifact-root /tmp/leaf-review-B-dleu3v8m/work/seo/satellite-network/homepage-chain-2026-q4 --now 2026-11-11T15:00:00.000Z
```

The committed copy exits 1 with PLAN_FIT_STALE, config differs.
After calling the existing `arch-discover-providers/test/fit-helpers.ts`
`writeEligibilityOnly` on the copy, the same command exits 1 with:

```text
ANCHOR_MIX_UNPLACEABLE
needed: branded=1, partial_match=1
available: rank=1, footer=1, home=0
reason: partial_match needs a home site
```

The config stayed byte-identical to the committed seed. Only fit evidence
was reseeded for the second diagnostic. Neither run established a baseline.
The temp root and helper script were deleted with `shutil.rmtree`, and
absence was checked.

P3 proves an update-persona refusal, not that one fresh plan prepares this
seed. My older passing probes also changed the sandbox anchor mix and
rebound its config hash. The drafts omit those limits while forbidding that
preparation. Supply a concrete passing preparation within the allowed
surfaces, or choose and observe another committed fixture. Do not make this
lookup leaf repair unrelated anchor allocation merely to prepare its test.
This also affects `predeploy-replan-route` criterion 1 and its same recipe.

**F2. The readiness record attributes an unrun CLI sequence to my probe.**

The first proof says `satellite-ledger-cli.ts write-site-domain` followed by
`network-plan.ts` was run. The earlier scratch probe described in
`slots/scope-B.md` changed the temporary ledger domain directly.
It established the planner result, not the CLI wiring.
Correct the command and limit, or record an actual CLI observation.
Do not carry the command attribution into the leaf as measured evidence.

**F3. The purchase exclusion describes the wrong authority.**

Design, Exclusions: “Purchase (`purchase-approval.ts`) keeps reading the
config.” `purchaseApprovalFor` takes the approved name and mode from each
ledger site's `domain`; `runRendererPurchase` uses
`plannedDomainCandidate(site.domain)`. Config supplies other purchase inputs,
including account configuration. State that the existing ledger-domain
purchase behaviour stays unchanged. The present wording contradicts the
address fork's explanation of the split.

## renderer-address-binding

**F4. Criteria 1 and 3 cannot both pass on the stated build.**

Criterion 1 requires the old host to appear nowhere in the built site.
Criterion 3 requires an external client/provider URL on that old origin to
remain unchanged “by the build of criterion 1”. That URL necessarily retains
the old host.

The address fork binds semantic ownership, not universal host erasure.
Keep the whole-site search on an uncontaminated base fixture arm, and use
a separate external-origin collision arm with the expected external value
excluded from that absence claim. Alternatively qualify absence to the
site-owned positions. Do not make preservation of the external URL fail the
old-host search.

**F5. Criterion 2 changes the no-op contract and needs a narrower control.**

The address fork promises byte preservation on the same renderer when the
address needs no change. Criterion 2 instead compares two releases from the
same inputs. The design's “no re-serialization” decision does not establish
that broader equality.

There is an intended countercase: a site with no ledger name and a config
override. Today's `render-sites.ts::siteUrlFor` uses the base config name;
the new lookup must use `effectiveSiteDomain` and its override. Identical
input files then intentionally produce a different address from 1.16.0.
The design notices this possibility but leaves the criterion unconditional.

Define the byte-equal control as inputs where the old and new lookup answers
already agree, and distinguish that cross-release regression check from the
binding same-renderer no-op rule. Do not treat correct override handling as
a failed no-op.

**F6. The first readiness proof overstates the exercised entry point.**

It names `run-sites.ts` after a ledger address change. My probe in
`slots/address-B.md` called `site-dist.ts::renderSiteDist` directly with the
supplied old/new `siteUrl` arguments. It did not exercise `run-sites.ts`,
`siteUrlFor`, the shared lookup or a frozen bundle's version resolution.
The scratch schema projection also received the old origin explicitly.

Keep its measured output results, but correct the command and wiring limits.
The proposed real-entry/frozen-release proof remains work for this leaf.

## predeploy-replan-route

**F1 applies here too.** The “first planned once” preparation is not a passing
procedure for criterion 1 under the draft's restrictions.

**F7. The preview's downstream prediction has no owned interface and depends
on work assigned to its successor.**

Criterion 2 promises the real content redo size. The design requires reuse
of content prep's own selection code. Today `prepare-briefs.ts::unitFor`
and brief construction are private. `main` writes ranked-window data,
prunes content, writes briefs/request data and manifests, then calls
`unfinishedUnits`. The latter reads on-disk inputs. Calling it against the
old briefs does not predict completion against the proposed new plan.
There is no existing read-only projected-content selector to import.

The route leaf does not own extraction from `prepare-briefs.ts` or changes
to `unit-outcomes.ts`. Those surfaces belong conditionally to `replan-walk`,
which is blocked by this leaf. The later leaf's criteria 3 and 4 then require
its results to equal the already-delivered preview.

There is a second mismatch: this design fixes the preview's homepage scope
at missing/named-request designs, while `replan-walk` criterion 6 requires
admission to change after name/page-list changes. The preview must describe
that resulting behaviour too.

Give the read-only prediction interface and its extraction an explicit
owner in this earlier leaf, with the later leaf consuming the same selector.
If those surfaces cannot be assigned here, merge the two replan leaves.
As drafted, the split lets neither implementer finish the cross-leaf count
promise independently in the declared dependency order.

**F8. Calculating the full proposed result without writes needs a producer
surface that this leaf does not own.**

The order decision requires full calculation before the cycle-drop commit.
Today's `arch-define-entity/scripts/generate-persona.ts::generatePersona`
constructs the persona and immediately writes both persona and log files.
Its voice composition and other construction helpers are private.
`previewSiteDraws` exposes draw information, not the complete producer output.

Writing a temporary persona during preview violates the no-write contract.
Copying the producer logic into the new calculation would duplicate its
rule. Name and own the minimal pure producer extraction, with its existing
writer consuming it, or define a demonstrated existing interface that avoids
both. “One shared calculation, module open for the plan” does not currently
grant ownership of this missing producer interface.

**F9. Two literal interfaces are wrong.**

- `DEPLOY_PENDING_PATH` is in
  `.claude/skills/dev-cf-pages-deploy/scripts/libraries/paths.ts`, not
  `.claude/skills/dev-cf-pages-deploy/libraries/paths.ts`.
- The `updateRun` variable is in `network-plan.ts::planSites`, not `runPlan`.
  `runPlan` reads cycles and computes affected sites separately. That
  distinction matters when projecting the ledger before either path runs.

**F10. Criterion 9 must preserve the agreed evidence short circuit.**

It promises the existing error for an invalid snapshot without qualifying
which evidence is actually read. `deployedSiteIds` uses
`fromLedger.has(site_id) || await currentSnapshot(...)`. A completed deploy
entry establishes live without opening a redundant broken snapshot, as the
design and edges binding explicitly require.

Specify the invalid-snapshot arm with no prior ledger-positive evidence for
that site, and promise propagation of errors from required reads. Do not
add a validation sweep merely to make the unconditional wording true.

## replan-walk

**F7 applies here too.** The predecessor cannot deliver its exact content and
design forecast using interfaces currently owned only by this successor.

**F11. Criterion 7 requires rejection even for a no-op replan.**

“A build made before the replan is refused ... until the site is built again”
must be conditioned on a replan changing a hashed render input.
`staleBuildInputs` compares bytes and the site URL, not event ordering or
the time of the last plan entry. The route's baseline deliberately leaves
all plan files byte-identical. A previously fresh build remains valid in
that case. Enforcing the literal criterion would need new change tracking
or a block the forks did not select.

The readiness limit is also factually wrong: it says no existing test
changes a plan file after build. The cited
`renderer-deploy-contract.test.ts` contains
`page schema changed after build is refused naming page_schema`; it calls
`staleInputCase` and mutates `02-schema/schema.json` after creating the
renderer fixture. P12's whole-file invocation includes it. Correct that
proof record. The real remaining integration proof is a changed plan
produced by the replan route reaching that existing refusal.

**F12. The bound empty-choice arm has no explicit owner.**

The replan-contract binding names an open choice, an applied choice, an
empty one and a sibling with none. Criterion 5 and the route's criterion 2
substitute “withdrawal alone” for the empty choice. Those states differ:
the observed withdrawal-only state has no cycle or choice file, whereas a
valid null choice has a file and can become a
`NO_REPLACEMENT_CHOSEN` rejected outcome through
`finalize-network.ts::resolveCycleSite`.

Define the bound empty arm explicitly and assign it to the record-removal
and downstream-authority proofs. A withdrawal-only arm remains useful, but
does not by itself test the leftover null-choice/rejected-record state.
