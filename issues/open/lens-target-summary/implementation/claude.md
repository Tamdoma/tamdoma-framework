# Position

Planning left nothing to re-decide; the implementation question is purely mechanical, and the live surfaces confirm the plan maps cleanly onto them. `formatTargetSummary` sits at `integrations/lens/shared.ts:163-177` with the branch order text+`quote`, element+`selector`, `page`, type-independent `text`, deliberate fallback — the new branch drops in after line 169 with no other code motion. `integrations/lens/shared.ts`. The pull test already has exactly the shape we need to extend: one mocked `fetch` returning a three-annotation payload (`quote` at lines 178-190, `selector` at 191-202, empty-object `page` at 203-214), JSON assertions by array index (`snapshot.annotations[0]` / `[2]`, lines 238-249), and three loose Markdown `toContain` checks (lines 252-254). `integrations/tests/lens.test.ts`.

The one execution decision the planning brief leaves to implementation is *where the new fixtures live*: a second pull test with its own mock, or extension of the existing fixture list. I recommend extending the existing test's annotation array from three to five entries. That keeps one mocked fetch, matches the file's single-scenario idiom, and gets all five exact `- Target:` assertions against one artifact pair — but it carries two knock-on edits the plan does not spell out: `expect(result.count).toBe(3)` becomes `toBe(5)`, and the index-based JSON assertions must stay aligned with insertion order (safe, because `writeLensArtifacts` serializes `params.annotations` in fetch order; only the Markdown path re-groups and re-sorts). `integrations/lens/shared.ts:240-278`, `integrations/tests/lens.test.ts:229`.

# Recommended Direction

**Formatter (one edit).** Insert after the existing `selector` branch at `integrations/lens/shared.ts:169`:

```ts
if (targetType === 'element' && typeof target.css_selector === 'string' && target.css_selector.trim()) {
  return target.css_selector.trim();
}
```

Nothing else in the file changes; `formatTargetSummary` stays unexported and `kind` stays unread. `integrations/lens/shared.ts`.

**Tests (extend the existing pull test).** In `integrations/tests/lens.test.ts`, add two annotations to the mocked payload:

- `ann_4`: `target_type: 'element'`, `target_json: JSON.stringify({ kind: 'css', css_selector: '.cta-button' })` — the live shape, `kind` present but its value never asserted, per the planning decision. The selector deliberately does not extend the legacy `#hero` fixture (see Risks).
- `ann_5`: `target_type: 'element'`, `target_json: JSON.stringify({ kind: 'css' })` — the unknown shape, containing none of `quote` / `selector` / `css_selector` / `text` so it cannot leak into the type-independent `text` fallback at `integrations/lens/shared.ts:173-175`.

Put both on a distinct `page_url` (e.g. `https://example.com/c`) so the Markdown grouping stays legible; give them distinct timestamps following the existing ascending pattern.

Update the count assertion to 5, then replace the three loose Markdown checks with exact full-line assertions:

```ts
expect(markdown).toContain('- Target: First note');
expect(markdown).toContain('- Target: #hero');
expect(markdown).toContain('- Target: .cta-button');
expect(markdown).toContain('- Target: Whole page');
expect(markdown).toContain('- Target: No target summary available');
```

Keep the existing `## https://example.com/a` and `Fix spacing` checks — they lock grouping and comment rendering, which the exact target lines do not. For JSON preservation, assert the live-shape target with strict equality rather than a partial match, since the contract is "preserved verbatim":

```ts
expect(snapshot.annotations[3].target).toEqual({ kind: 'css', css_selector: '.cta-button' });
```

The existing `annotations[0]` / `annotations[2]` matchers keep passing unchanged because insertion order is preserved in the JSON artifact. `integrations/tests/lens.test.ts`.

**Verification.** Required gate: `bun test integrations/tests/lens.test.ts` (credential-free; the mock replaces `globalThis.fetch`). `bun run integrations:verify` stays conditional and is expected to be skipped — no export, config, or registration changes. Scripts confirmed at `package.json:19-20`. `package.json`.

Execution order: formatter branch → fixtures → assertions → run the gate. No worktree ceremony is strictly needed for a two-file change, but if implement-issue runs in the managed worktree per the standard flow, that is where these two edits land.

# Risks

- **Assertion collision on `- Target: #hero`.** `toContain('- Target: #hero')` is a substring match, so the live-shape line `- Target: #hero .cta-button` would also satisfy it — the legacy-`selector` assertion cannot prove the legacy fixture alone if the fixtures share a prefix. Mitigation: either give the live fixture a selector that does not extend the legacy one, or (simpler) keep `#hero` / `#hero .cta-button` but assert the legacy line as `'- Target: #hero\n'` with the trailing newline. The cleanest is distinct selectors; I recommend `.cta-button` alone for the live fixture. `integrations/tests/lens.test.ts`.
- **Index drift in JSON assertions.** Appending fixtures keeps `[0]`-`[2]` stable; inserting mid-array would silently shift `annotations[2]`'s `page` matcher onto an element annotation whose `toMatchObject` would fail loudly — append only. `integrations/tests/lens.test.ts:245-249`.
- **Markdown ordering is not fetch ordering.** `groupAnnotations` sorts open-before-resolved, then `updatedAt` descending (`integrations/lens/shared.ts:186-192`); any assertion about line *sequence* would be fragile. All five target assertions are content-only `toContain`, so this risk is avoided by construction — keep it that way.
- **Fallback fixture rot.** If a future edit adds a `text` field to `ann_5`, the fallback test silently stops proving the fallback. The exclusion rule (`quote`/`selector`/`css_selector`/`text`) is in the plan's checklist; worth a one-line comment on the fixture only if the file's existing comment density supports it — it currently has zero comments, so rely on the plan instead. `integrations/tests/lens.test.ts`.

# Simpler Alternative

A separate second pull test with its own two-annotation mock would avoid touching the existing count and index assertions. I recommend against it: it duplicates the ~50-line fetch mock for no isolation benefit, and the plan's exact-assertion tightening for `quote`/`selector` has to edit the existing test anyway, so the "don't touch the existing test" saving never materializes.

# Checklist

- [ ] Insert the `css_selector` branch after `integrations/lens/shared.ts:169`; verbatim idiom of the surrounding branches; no other formatter change.
- [ ] Append `ann_4` (live shape: `kind` + `css_selector`, element type) and `ann_5` (unknown shape: `kind` only, element type) to the existing pull-test payload on a new `page_url`, with ascending timestamps.
- [ ] Update `expect(result.count).toBe(3)` → `toBe(5)`; leave `annotations[0]`/`annotations[2]` JSON matchers untouched.
- [ ] Add strict-equality JSON preservation assertion for `ann_4`'s `target` object.
- [ ] Replace/extend Markdown assertions with the five exact `- Target:` lines; pick a live-shape selector that is not a substring-extension of the legacy `#hero` fixture (recommend `.cta-button`).
- [ ] Keep the existing page-heading and comment assertions.
- [ ] Run `bun test integrations/tests/lens.test.ts`; all tests pass credential-free.
- [ ] Skip `bun run integrations:verify` unless exports/config/registration changed (not expected).
- [ ] Confirm no edits outside `integrations/lens/shared.ts` and `integrations/tests/lens.test.ts`; no README, parser, or pull-command changes.

## Rebuttal Addendum

Codex's independent implementation position and mine agree on every substantive execution decision: the identical `css_selector` branch placed after the existing `selector` branch, `kind` kept opaque, testing through the existing mocked `pull` path without exporting the helper, exact `- Target:` assertions for all five shapes, JSON preservation for the live fixture, `bun test integrations/tests/lens.test.ts` as the sole required gate, `integrations:verify` conditional-only, and no README or parser edits. I verified Codex's pipeline claim against the live command: mocked response → `parseLensAnnotation` → `writeLensArtifacts`, with `count` derived from `annotations.length` and JSON order equal to fetch order (`integrations/lens/commands/pull.ts:32-54`). There is no fork on direction. `integrations/lens/commands/pull.ts`.

Where Codex improves on my position, and I adopt it:

- **Implementation-plan hygiene flag.** Codex correctly notes `implementation/plan.md` still carries scaffold wording ("To be synthesized from planning once approved") and must be synthesized before execution. My position skipped this process observation; the synthesis pass will resolve it by rewriting the execution brief. `issues/open/lens-target-summary/implementation/plan.md` is issue artifact context, not a code contract, but the flag is right.

Where my position fills gaps Codex leaves open, restated for synthesis:

- **The `- Target: #hero` substring collision.** Codex's checklist asserts `- Target: #hero` via `toContain` and separately adds a live fixture with an unspecified `<bare css selector>`. If that live selector extends `#hero` (for example `#hero .cta-button`), the legacy assertion is satisfied by the live line and stops proving the legacy fixture. The synthesis must pin the constraint: the live fixture's selector must not begin with the legacy fixture's `#hero` (I recommend `.cta-button`). `integrations/tests/lens.test.ts`.
- **Knock-on edits from extending the existing test.** Codex says "keep the existing mocked pull test as the execution surface" but does not name the mechanical consequences: `expect(result.count).toBe(3)` becomes `toBe(5)` (count is `annotations.length` in the command result, `integrations/lens/commands/pull.ts:54`), and new fixtures must be appended, not inserted, so the index-based JSON matchers `snapshot.annotations[0]`/`[2]` stay aligned (`integrations/tests/lens.test.ts:238-249`). The execution plan should carry both items explicitly. `integrations/tests/lens.test.ts`.
- **Strictness of the JSON preservation assertion.** Codex says "preserved unchanged" without naming the matcher. `toMatchObject` is a partial match and would pass even if the formatter path added or dropped sibling keys; the contract "preserved verbatim" needs `toEqual` on the live fixture's `target` object. `integrations/tests/lens.test.ts`.

Net: no unresolved fork. The synthesis should be Codex's plan plus my three execution-mechanics pins (non-colliding live selector, count/append-only knock-ons, strict `toEqual` preservation), and it should rewrite `implementation/plan.md` from scaffold to execution brief as Codex flags.

## Addendum Log

- 2026-07-02: Placeholder file created at issue import.
- 2026-07-02: Independent implementation position written against `implementation/plan.md` and inherited `planning/plan.md`; live surfaces re-verified (`integrations/lens/shared.ts:163-177`, `integrations/tests/lens.test.ts` pull fixtures and assertions, `package.json:19-20`).
- 2026-07-02: Implementation rebuttal addendum written against Codex's independent implementation position; verified Codex's pull-pipeline claim against `integrations/lens/commands/pull.ts`.
