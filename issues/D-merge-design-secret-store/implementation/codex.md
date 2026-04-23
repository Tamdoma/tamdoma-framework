# Position
This implementation phase should stay deliberately narrow: execute the
planning decision by writing the operator-facing env-transport doc,
updating the browser-pack docs and tracker to point at that posture, and
rewriting the implementation brief so the later canonical-op follow-on
can activate the first allowlisted secret field without reopening the
secret-store question.

The planning synthesis already settled the core choice: no
framework-owned secret-store backend, no schema change, no provider
selection surface, and env-var lookup only at op-dispatch time via a
pure resolver helper when the follow-on issue eventually activates the
first live secret field. That means this issue's own implementation
should not touch runtime resolver code, the allowlist, or canonical-op
execution surfaces. Its job is to leave behind authoritative docs and an
execution-grade brief that the follow-on issue can consume directly.

The current `implementation/plan.md` is still a placeholder seeded
before planning approval. So the first concrete implementation task is
to rewrite that file from the synthesized planning brief, not to start
editing runtime files. Once rewritten, the issue should execute only the
documentation and tracking artifacts named in planning:

- `.claude/docs/secret-env-operator-setup.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/docs/reference-index.md`
- `issues/00-browser-platform-tracker.md`

That keeps this issue scoped to decision codification and follow-on
handoff instead of quietly bundling the first runtime activation.

# Recommended Direction
Rewrite `implementation/plan.md` into a concrete execution brief for a
docs-and-handoff issue, then implement exactly that brief and stop.

The execution order I would recommend is:

1. Replace the placeholder implementation brief with inherited intent
   from `planning/plan.md`, explicitly stating that this issue does not
   ship resolver runtime code or the first live allowlist entry.
2. Author `.claude/docs/secret-env-operator-setup.md` as the canonical
   operator guide for render-into-env patterns across local, CI, and
   hosted environments, including anti-patterns and log-hygiene notes.
3. Cross-link that doc from the existing authoring and invocation docs,
   and update the invocation contract prose so it points at the planned
   activation rule without pretending activation ships in this issue.
4. Update the browser platform tracker to record the approved planning
   outcome and where the follow-on canonical-op issue picks up.
5. Seed the implementation brief language for the later canonical-op
   follow-on by recording the exact helper shape, error code, log
   behavior, and regression expectations inside this issue's
   implementation brief rather than scattering them across docs.

The key implementation constraint is separation of concerns:

- This issue codifies the chosen posture and documents operator setup.
- The later canonical-op follow-on implements `resolveSecretBinding`,
  `missing_secret_env`, the first allowlist entry, and any runtime or
  test changes tied to live credential use.

That split matches both the planning decision and the repo's current
state, where `SECRET_FIELD_ALLOWLIST` is still empty and
`invoke/browser-pack` still explicitly says it does not resolve
`{ secret_env }`.

# Risks
- If this implementation phase starts editing runtime resolver code, the
  issue will blur from "design and handoff" into "first activation,"
  which planning explicitly split into a later canonical-op issue.
- If the new operator doc is too generic and does not name concrete
  local/CI/hosted env-transport patterns, the planning acceptance
  criterion around operator setup will still be unmet even if the doc
  exists.
- If the invocation doc is rewritten as though `missing_secret_env` and
  live resolution already exist, the docs will get ahead of the shipped
  code and create a contract mismatch.
- If the implementation brief does not record the exact follow-on target
  surfaces and regression expectations, the next issue will reopen the
  same design questions instead of treating this issue as settled.

# Simpler Alternative
Do only the minimum documentation updates and skip the detailed
follow-on handoff material in the implementation brief.

That is cheaper in the short term, but I do not recommend it because
this issue's planning phase already did the hard work of specifying the
follow-on execution contract. Leaving that material out of the
implementation brief would force the canonical-op issue to reconstruct
decisions that are already settled.

# Checklist
- [ ] Rewrite `implementation/plan.md` from the synthesized
      `planning/plan.md` instead of leaving the seeded placeholder in
      place.
- [ ] Keep the inherited intent explicit: this issue implements the
      approved secret-store posture as docs/tracker/handoff work only.
- [ ] Preserve planning's non-goals in the execution brief:
      no runtime resolver activation, no allowlist entry, no schema
      change, no new binding form, no provider-selection configuration,
      no backend integration.
- [ ] Author `.claude/docs/secret-env-operator-setup.md` with concrete
      local, CI, hosted, and anti-pattern sections.
- [ ] Cross-link that doc from
      `.claude/docs/browser-pack-authoring.md`.
- [ ] Cross-link that doc from
      `.claude/skills/_shared/subroutines/invoke/browser-pack.md`.
- [ ] Cross-link that doc from `.claude/docs/reference-index.md`.
- [ ] Update `issues/00-browser-platform-tracker.md` to record the
      approved secret-store posture and the follow-on ownership split.
- [ ] In `implementation/plan.md`, capture the later canonical-op target
      surfaces explicitly:
      `.claude/hooks/infrastructure/pack-manifest-shared.ts`,
      `.claude/hooks/infrastructure/secret-field-registry.ts`,
      `.claude/skills/_shared/subroutines/invoke/browser-pack.md`, and
      `.claude/hooks/tests/*secret-env*` / pack-schema coverage.
- [ ] In `implementation/plan.md`, preserve the follow-on resolver
      contract explicitly:
      `resolveSecretBinding(value, envLookup, declaredInputs)`,
      `missing_secret_env`, `secret_refs`, no caching, no persistence,
      and op-dispatch-only resolution.
- [ ] Verify the finished issue only changes the planning-selected
      documentation and tracker surfaces plus `implementation/plan.md`.
- [ ] Verify no runtime behavior changes ship from this issue and the
      existing issue 09 tests remain green by construction.

## Rebuttal Addendum

Claude is right that synthesis owns the authoritative rewrite of
`implementation/plan.md`. I do not want the implementer freelancing a
replacement execution brief after synthesis; that would collapse the
judge step into execution. My earlier Step 1 was trying to force one
practical truth, not override the workflow: this issue cannot execute
against a placeholder brief. So the cleaner framing is:

- synthesis rewrites `implementation/plan.md` from the approved
  planning brief;
- execution begins only after that rewrite exists on disk;
- the implementation work then follows the synthesized brief exactly.

On Claude's second objection, I agree the full canonical-op resolver
contract should not be duplicated into `implementation/plan.md` as a
second competing source of truth. The planning brief is the canonical
home for the actual contract decision. Where I still push back is on the
implementation brief being too thin. If it only says "see planning" in
the abstract, the handoff to the later canonical-op issue stays
underspecified in practice. The merged answer I would argue for is:

- keep the full resolver contract canonical in `planning/plan.md`;
- but give `implementation/plan.md` an explicit handoff section naming
  the exact follow-on target surfaces and pointing directly at the
  planning sections that remain authoritative.

That keeps DRY intact while still making the next issue startable
without rediscovering the file map. Concretely, the synthesized
implementation brief should still call out:

- `.claude/hooks/infrastructure/pack-manifest-shared.ts`
- `.claude/hooks/infrastructure/secret-field-registry.ts`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/hooks/tests/*secret-env*` and pack-schema coverage

along with a short note that the resolver contract, `missing_secret_env`
shape, `secret_refs`, and the no-caching / no-persistence rules remain
canonical in this issue's planning brief.

On verification, Claude's Step 6 is the better execution shape. I still
want the "issue 09 tests remain green by construction" language kept,
but as an invariant under the concrete command checklist rather than as
a substitute for it.

So my rebuttal of Claude's rebuttal is: the shipped diff is still the
same five-file doc-only change set; synthesis should own the execution
brief rewrite; the planning brief should remain the only canonical home
for the resolver contract; but the synthesized implementation brief
still needs an explicit handoff section with named follow-on file
surfaces so the next issue starts from a map instead of a scavenger
hunt.

## Addendum Log

- 2026-04-23: Independent implementation position written from the
  placeholder implementation brief, the synthesized planning brief, and
  the current secret-env runtime/doc surfaces. Did not read
  `implementation/claude.md`.
- 2026-04-23: Additional deep-debate addendum written against Claude's
  implementation rebuttal at the user's explicit request.
