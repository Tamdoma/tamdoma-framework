# Design: lens-review-hub-publish

## Binding decisions, verbatim

### mockup-delivery/forks/lens-review-set.md (What the client sees in Lens)

#### Taken
Operator 2026-10-06: "1a | 2a"

- Route repair (binding): mockup lens-client-review declares `route: default` (doctor, provision, publish) in local-business-website.md:91-94, national-brand-website.md:89-92, ecommerce-website.md:89-92, advertising-landing-page.md:69-72, reverting e9e8fa5df's `site-review`. A blueprint conformance check asserts the mockup publication route includes connectors/publish, keeping legal same-phase pull and earlier-phase resolve overrides (validate-handoff-schema.ts:1390-1401). The built-site site-client-review stays site-review.
- Publication (binding): gallery, staging and review evidence read the selection S2 active set by explicit artifact identity, never a directory scan, filename glob or round number. Initial vs refine publish is decided by provenance. Lens stays a file transport. Excluded designs are omitted from later publishes and pruned by a successful mirror; selection alone does not revoke published URLs; an interrupted mirror stays unresolved.
- Q1-1a: the review link always opens one hub at /<client_slug>/ listing exactly the active designs (one card for one design), so the link is stable through selection and refinement (ensure-review-link.ts:18-71).
- Q2-2a: a relayed client pick is saved through the selection script at relay, resolved against the published path and hash. The checkpoint stays pending until edits-done, annotation pull and approval; a failed pull keeps the pick. The orchestrator rechecks the selection before refine dispatch and derives chosen_variant_path from it with the matching whole annotation snapshot; no caller-supplied path overrides it.
- Required pre-handoff proof (pending): on a disposable scoped Lens project, upload mirror/prune and review-link reuse behave as stated, with cleanup checked.

Foreclosed: site-review route for mockups; publishing a directory census; direct link for a single design (1b); saving the pick only after pull (2b).

Door proof (A,B): mirror, prune, ensure-domain and review-link reuse passed 2026-10-07 on the retained Lens Upload Verification project, with every created path, link and domain deleted and read back absent.

### phase-outcomes/forks/selection.md (Variant count and selection)

#### Taken
Operator 2026-10-06: "1 - I want to be able to build only one. There should be no limits. 3 should be default, but there's no reason to have a set number of them required. My reason is that sometimes I go outside of the framework boundaries when building the designs. I do them in a custom way, by custom prompting, in direct mode as well. | 2a - But it doesn't have to be like an exact deterministic command. I just have to be able to tell it to the orchestrator and then it will pick that one."

Reason (operator): designs are sometimes built outside the framework by custom prompting and direct mode.

Binding decisions:
- S1 count: default 3, the operator may ask for any N >= 1, no upper limit. No gate holds a fixed count or a hidden ceiling (includes pairing.ts:20 two-digit variant names). Reopens variant-brief-planner/design.md:16-19 (Q4-A "configurable count" foreclosure) by this answer.
- S2 active artifact set (B R01): every mockup consumer (review, content pairing, finalization, repairs, publication, refine input) reads one active set, never a directory census or a count. Without a selection it is the full declared plan, missing outputs included. With a selection it is the selected artifact only. Single-candidate distinctness (P2) records an explicit not-applicable outcome, never fabricated `distinct`.
- S3 selection source (B R02): the selection names a batch variant or an operator-made design under the project's mockups directory. An operator-made design enters through an explicit operator-artifact admission branch that binds path, hash and operator provenance, discharges generation inventory without a fake dispatch record, feeds real content requirements into a single-artifact review (absent plan requirements never pass vacuously), and is accepted as an initial refine source.
- S4 evidence (B R04): selection is not proof of passing. Review freshness reuses the existing evidence set (HTML plus local asset hashes, review-variants.mjs:161-174, check-review-evidence.ts:105-131). A change to the selected artifact or its assets before refine voids that evidence and the review reruns. The delivered refine-round review exemption (rendered-variant-review/design.md:55) is unchanged. The refined final.html becomes the active artifact as today.
- S5 recording (B R05): the operator states the pick in plain words to the orchestrator, no fixed syntax. Selection fields (selected artifact path and hash, selection log with the operator's words verbatim and date) change only through one selection script, the same ownership pattern as the progression tuple guard (validate-progression-tuple.ts:87-90). Write/Edit to those fields is refused for every caller, and the script refuses forked callers (host agent_id, hook-logger.ts:152-155). The guard runs before the orchestrator-path allowance (validate-orchestrator-work.ts:324-334). The selection belongs to the active project walk and is cleared on blueprint re-entry like the extension fields (hook-state-checkpoint.ts:761-777).
- S6 no selection: all planned variants are judged and the client picks at lens-client-review. This path depends on mockup-delivery's lens-client-review route repair (local-business-website.md:91-94) (B R06).
- Moved to forks/close-rule.md (B R03): how a selection retires excluded obligations, including pending HALT/verification/effort/deferred signals and still-running excluded workers.

Foreclosed: fixed count of 3; keep-3-built-plus-selection only (1a); worker-written `chosen` in summary.json (2c); exact command syntax (2a as proposed); added checkpoint phase (2b).

#### Correction 2026-10-06
Operator (with the close-rule answer): "Just make sure that we are both on the same wavelength. The default build is 3, but I want this step to be able to give me the freedom to bring in my own variation from outside or from using a direct mode, or blueprint mode (whatever) and then it an lock it in. The three should just be a good non-binding default."

- Restates S1 (3 is a non-binding default) and S3 (operator-made designs). Adds: the design may come from any source (outside the repo, direct mode or blueprint mode). Proposed shape pending B check: locking in a design given by a path outside the project's mockups directory copies its HTML and local assets into the mockups directory first; admission binds the copied bytes, never the outside path.
- B check (slots/selection-correction-check-B.md F1-F3), accepted and binding: import resolves the outside design's relative and root-absolute references through an explicit source-root and destination mapping (query strings and fragments kept) and fails admission when a required local file cannot be resolved (review-variants.mjs:86-94, stage-publish-set.ts:44-60); the importer establishes the full local dependency set including files referenced from copied CSS and modules, and review/publication freshness covers that same set (review-variants.mjs:75-97); the import is assembled and hashed in an isolated destination, then the guarded selection writer points at the completed snapshot, and a failed import leaves the previous selection and assets untouched (stage-publish-set.ts:116-127).

Exclusions from these decisions:
- selection S1-S5 and the correction belong to selection-active-set. This leaf consumes the active set and the selection script, and owns S6's dependency on the route repair.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Never mock auth: criterion 3 runs live with the real Lens identities from the framework .env on the retained Lens Upload Verification project, consumed only inside the run process (A,B). The project key covers uploads, lists and path deletes. The partner key covers ensure-domain and the review link.
- Cleanup (A,B): the framework upload refuses an empty set (`integrations/lens/commands/upload.ts:97-102`), so cleanup deletes each recorded written path by exact path (`upload.ts:45-51`), including paths written before an interruption. The run deletes each review link it created and a domain it created (Lens `workers/api/src/v1Routes.ts` has both DELETE routes) and reads back absence. A preflight empty list and one run at a time keep the mirror from touching anything else.
- Domain prerequisite (A,B): `ensure-review-link.ts:74-76` refuses START_URL_NOT_ALLOWED until the project has a serving domain. The door proof created it with ensure-domain and deleted it after, so criterion 3 does the same.
- Served HTML (A,B): Lens injects one widget script tag into served HTML (lens `workers/mockups/src/index.ts:180`), so byte checks on served HTML strip that tag first.
- Chain: Lens responses are an outside stage. Staging, prune decisions and link reuse are tested on responses recorded from the pre-handoff proof run (source and date recorded). Criterion 3 is the one real call through the consumer.
- The route regression is a bug fix: show the failing conformance check before the blueprint revert and the pass after.
- Negative cases kept: interrupted mirror (consequence: client sees a half-updated hub), unpublished pick (consequence: refine on the wrong design), caller-supplied path (consequence: annotations applied to another design).

## Leaf architecture
Owned surfaces:
- Blueprint routes: `.claude/workspaces/website/blueprints/local-business-website.md:91-94`, `national-brand-website.md:89-92`, `ecommerce-website.md:89-92`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:69-72`.
- Conformance check in the blueprint contract checks run by `contracts:verify`, honoring `.claude/hooks/validation/validate-handoff-schema.ts:1390-1401` overrides.
- Publication staging in dev-lens-connector (`.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`) and gallery and evidence (`check-review-evidence.ts`) reading the active set.
- Hub link reuse in `integrations/lens/commands/ensure-review-link.ts:18-71` with the hub at `/<client_slug>/`.
- Relay-time pick save and refine-dispatch selection recheck in the connector and orchestrator instructions.

Exclusions: selection writer and active set (selection-active-set), site-client-review route (unchanged), Lens server behavior.

Dependencies: selection-active-set.
