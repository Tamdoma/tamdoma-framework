# Seeded Framework Issue

## User Intent Snapshot

The operator sent a client to a published mockup review link. The client opened it and saw a structurally broken page — no styling, raw unstyled links, no images. The operator's words: this is what we are presenting to the client, and we cannot send them an update on a broken mockups page.

He asked what the framework-level defect is, given that the publish path has *two* blocking gates and both of them passed.

## Observed Symptom

A publish round completed successfully. Every gate in the path reported pass. The served page was unusable.

The mockup host serves published content under a per-client path prefix. The artifact that was published resolved all of its own subresources and internal links from the site root, not from that prefix. So the served HTML asked for a stylesheet at `/_astro/<hash>.css` — which 404s — while the file it needed sat at `/<client_slug>/_astro/<hash>.css`, which returns 200 and 134 KB of CSS. Every stylesheet, every image, and every navigation link beneath the entry document failed the same way.

The entry document itself loaded fine. That is precisely why nothing caught it.

## Expected Behavior

The framework should not be able to hand a client a review link to a surface that cannot render itself. Either the publish path rewrites root-absolute references to the serving prefix, or it refuses the publish and reports that the artifact is not subpath-safe. Silently publishing a structurally broken review surface — and reporting success — is the outcome that must not happen.

## Violated Framework Intent

The connector's publish contract states where content is served: uploaded content lives under the per-client path prefix on the mockup host, and the review link's start URL resides there by construction.

The contract then establishes subpath-safety for exactly one artifact — the one the framework generates itself. The gallery generator is documented as linking every variant with **relative hrefs**. Relative hrefs are subpath-safe by construction; that is the mechanism, and it works.

But subpath-safety is treated as a *property the framework guarantees for its own artifact* rather than as a *precondition the publish path requires of everything it serves*. For every artifact the caller supplies, the same property is assumed and never checked. The framework never states the precondition, so a caller cannot honor it deliberately; and never verifies it, so a caller cannot violate it visibly.

Self-contained single-file mockup variants — inline CSS, no navigation — satisfy the unstated precondition by accident. That accident is why the path has worked until now. It is not a contract; it is a coincidence of the artifact shape the path was first exercised with.

## Why This Is Framework-Owned

The framework can close this without knowing anything about the consumer application. Everything involved is framework code: the connector's publish subroutine, the integration's upload command and its pre-validation hook, and the gallery generator.

The framework also already owns the two facts needed to enforce the contract. It knows the serving prefix — it constructs the upload route and the review-link start URL from the client slug. And it already inspects the upload set before transport. It has both the knowledge and the insertion point. What is missing is the rule.

A typed halt code for this failure class already exists: `MOCKUP_CONTENT_NOT_SERVED`, raised when the host answers but the served content is missing or mismatched against the verified upload. The vocabulary is in place. The *scope* of the check that would raise it is the gap.

## Broken Systemic Contract

**The publish path verifies that the bytes arrived and that the front door opens. It never verifies that the building has walls.**

There are two blocking gates in the path, and each is structurally incapable of catching this failure.

**Gate 1 — upload mirror verification.** The upload command enumerates the local folder, runs a pre-validation pass, mirrors the files verbatim to the mockup route, prunes remote files absent locally, and then re-reads the remote set and fails unless the remote file set exactly equals the local file set.

That is a rigorous gate — for *transport*. It proves every byte landed and nothing stale remained. It proves nothing about whether the landed bytes can resolve each other at the path they landed at. The pre-validation hook that runs before transport checks the filename allowlist; it does not read file contents. There is no path rewriting anywhere in the command.

**Gate 2 — the identity round-trip.** The publish subroutine's blocking liveness step fetches exactly one URL — the gallery index — and confirms the served bytes contain the expected title and variant link markers. Its stated purpose is to prove Worker identity: that the host answering is the Mockups Worker fronting *this* upload, rather than merely reachable.

It succeeds at that. But it fetches the entry document and stops. It never requests a single subresource the entry document references, and never follows a single internal link. A published surface whose every stylesheet, image, and nav link 404s passes this gate unchanged, because the one document the gate looks at is the one document that still works.

The framework's two-tier liveness model is *reachability* then *identity*. The failure lives in a third tier that does not exist: **integrity** — can the published surface actually resolve its own references at the prefix it was published to. Both existing tiers pass while the artifact is unusable, so "publish succeeded" and "the client sees a working page" are not the same proposition, and nothing in the path distinguishes them.

## Scope Of The Framework Problem

The systemic problem is that **the mockup publish path has an unstated, unverified precondition — that published artifacts resolve their references relative to the serving prefix — and its blocking gates verify transport and entry-document identity rather than the integrity of the published surface.**

Three framework surfaces are in scope:

1. **The publish contract's input precondition.** What must be true of an artifact for it to be safely servable under a path prefix? This is currently unwritten and unenforced.
2. **The upload command's pre-validation hook.** It already inspects the file set before transport and already rejects violations. It checks filenames and not content, so it is the natural home for a subpath-safety check and currently the reason one is absent.
3. **The liveness contract's tiers.** Reachability and identity are both implemented and both blind here. A published surface is never checked for reference integrity.

## Recommended Direction

Turn the accidental property into a stated, enforced contract.

**State the precondition.** Publishing under a path prefix requires artifacts that resolve their references relative to that prefix. Say so in the publish contract. The gallery generator already honors this and should be cited as the reference implementation rather than treated as a special case.

**Enforce it before transport.** The upload pre-validation hook already reads the file set and already rejects violations with a typed error. Extend it to scan HTML for root-absolute references — subresource URLs and internal hrefs — and reject a publish whose artifacts would break under the serving prefix. Rejecting at pre-validation is strictly better than rewriting: a rewrite silently changes the artifact the operator believes they published, while a rejection tells them the artifact is the wrong shape for this path.

The alternative — rewriting root-absolute references to the prefix at upload time — is viable but should be a deliberate, opt-in choice, not the default. It makes the served surface differ from the reviewed artifact, which is a meaningful cost in a client-review path where fidelity is the entire point.

**Close the integrity tier.** The identity round-trip should verify that the published surface can resolve itself, not merely that its entry document returns bytes. Fetching the entry document's referenced subresources — or, more cheaply, asserting at pre-validation that no reference can escape the prefix — converts a gate that structurally cannot fail into one that catches the failure it exists to prevent. `MOCKUP_CONTENT_NOT_SERVED` is the right halt code; it simply needs a check with enough scope to raise it.

**Guard the generator's guarantee against drift.** The gallery's relative-href property is what makes the framework's own artifact safe. It is currently load-bearing and, as far as the contract is concerned, incidental. It should be a fixture-asserted invariant, so that the one artifact the framework guarantees cannot quietly stop being subpath-safe.

## Acceptance Criteria

- [ ] The publish contract states the subpath-safety precondition for artifacts it serves under a path prefix.
- [ ] A publish whose artifacts carry root-absolute subresource or link references fails deterministically, with a typed halt naming the offending references — rather than succeeding and serving a broken surface.
- [ ] The blocking liveness step can distinguish "the entry document returned bytes" from "the published surface resolves its own references."
- [ ] The gallery generator's relative-href property is asserted by fixture, not merely observed.
- [ ] Fixture coverage for the failure shape: a root-referencing artifact published under a prefix is rejected or flagged, and does not report success.
- [ ] Any rewriting behavior, if adopted, is opt-in and visibly reported — the operator is never told they published one artifact while a different one is served.

## Constraints And Exclusions

**Out of scope — the app-local decision about what to publish.** The consumer pointed a publish at a root-built multi-page site rather than at self-contained mockup variants. Whether that was the right call, and what the consumer should publish instead, is an application decision. The framework issue is not "the consumer published the wrong thing." It is that the framework accepted it, verified it twice, and reported success.

That distinction matters for scoping: even a caller publishing exactly the artifact shape the contract intends gets no guarantee that a future change to that artifact stays subpath-safe, because nothing checks.

**Out of scope — the consumer's hosting and deploy choices**, including where the production site is deployed and how its build is configured.

**Out of scope — whether the delivery surface should carry the annotation widget.** That is a project and infrastructure decision about which surfaces a client may annotate, not a framework contract defect.

**Out of scope — the site's own content defects** surfaced during the same review round. They are unrelated to the publish path.

**Preserve.** Do not weaken the upload command's empty-folder refusal, its mirror semantics, its remote-set equality check, or the two-tier reachability/identity liveness model. Those contracts are correct and should stay. The gap is that they do not compose into a guarantee that the client sees a working page.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — the publish contract: serving prefix, gallery generation with relative hrefs, upload composition point, and the blocking identity round-trip and its stated scope.
- `.claude/skills/dev-lens-connector/SKILL.md` — the two-tier liveness invariant (reachability then identity), the per-client-prefix start-url invariant, and the halt-code inventory including `MOCKUP_CONTENT_NOT_SERVED` and `UPLOAD_COMMAND_UNAVAILABLE`.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — the one framework-generated artifact, and the reference implementation of subpath-safety via relative hrefs.

### Documentation

- `.claude/docs/architecture.md` — the services-vs-integrations ownership model establishing the Lens bridge as framework-owned integration code.
- `.claude/docs/reference-index.md` — lookup map used to locate the connector skill, its scripts, and the integration surfaces.

### Workflow

- `.claude/workflow/orchestrator.md` — activation marker.

### Principles

- None consulted.

### Root Artifacts

- `integrations/lens/commands/upload.ts` — verbatim folder mirror, the content-blind pre-validation hook, and the remote-set equality check that is the transport pass/fail authority.

## Doc/Code Tensions

**1. Subpath-safety is a guarantee for the framework's artifact and an assumption for everyone else's.** The publish contract documents the gallery's relative hrefs as a property of the generator. It never states the corresponding requirement on caller-supplied artifacts, though both are uploaded to the same prefix and served the same way. A property that is load-bearing for correctness is documented as an implementation detail of one component.

**2. The blocking identity round-trip is documented as proving the host serves *this upload*; it proves the host serves *one document of* this upload.** The contract's language — confirming the served bytes round-trip against known content — reads as a check on the published surface. Its implementation scope is a single URL. For a single-file artifact those are the same claim. For any artifact with subresources they are not, and the contract does not mark where the equivalence ends.

**3. The upload pre-validation hook rejects on file shape but never on file content.** It is positioned exactly where a content-integrity check belongs, already fails the command with a typed error, and has been actively maintained — its allowlist was recently extended. The hook that exists to refuse unsafe uploads has no notion of the one unsafety that breaks the served surface.

**4. Terminology resolved.** The bug statement's "mockups page" was sharpened against the framework's vocabulary. The precise terms used throughout: the *mockup host* (the serving surface), the *review link* and its *start URL*, the *publish* **connector subroutine** of the `dev-lens-connector` **skill** (framework-native, registered under `.claude/skills/`), the *upload* **runner command** of the Lens **integration**, and *variants* versus the *refined canon* as the two contract-recognized artifact shapes for `variants_dir`. "Mockup" is used only for the client-review artifact, never for the consumer's production site — conflating the two is what made the original symptom hard to locate.

## Sanitized Evidence Summary

During a client review round, a publish placed a root-built multi-page site under the mockup host's per-client path prefix. The upload's remote-set equality check passed: every file landed, nothing stale remained. The blocking identity round-trip passed: the entry document was served and contained its expected markers.

The served page rendered with no styling at all. Its HTML requested every stylesheet, image, and navigation target from the site root rather than from the client prefix, so each request resolved to a path where nothing lived — while the corresponding file sat one prefix segment away, returning 200 and its full payload. A single reference, fetched at the root path and at the prefixed path, returns 404 and 200 respectively against the same publish.

The framework's own generated gallery is immune to this by construction, because it emits relative hrefs. That immunity is the only reason the path had not failed before, and it is a property of one artifact rather than a contract on the path.

The client was reviewing this surface while the operator was asking for feedback on it.
