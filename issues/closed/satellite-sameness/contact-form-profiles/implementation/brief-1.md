# Unit 1 — contact profile catalog and profile-keyed draw

## 1. Goal

Plan decisions D3 + D4 (leaf `contact-form-profiles`): grow `CONTACT_FIELD_PROFILES` to 16 profiles with unique field-name sets, key the contact-pair draw on `field_profile` (not `field_profile:layout`), replay a recorded `contact_pair` on update cycles, keep the exhaustion halt at the catalog ceiling.

## 2. Numbered acceptance criteria

1. `CONTACT_FIELD_PROFILES` holds ≥16 profiles; no two share the same set of field names. Existing 8 keep ids and field sets.
2. `previewSiteDraws` draws each affected site a `contact_pair` whose `field_profile` differs from every read-only peer's recorded profile and from every earlier drawn/replayed profile in the same run; the pair's `layout` is free.
3. An affected site whose recorded sitemap (deployed snapshot first, then artifact copy) carries a `contact_pair` replays it verbatim instead of drawing; its profile is still added to the blacklist.
4. A network with more config sites than `CONTACT_FIELD_PROFILES.length` refuses the preview with `CONTACT_PAIRS_EXHAUSTED` in `run_failures` and halts `runPlan` with `CONTACT_PAIRS_EXHAUSTED`, the message naming the counts as "contact field profiles".
5. `SiteDrawResult` entries that reach the contact draw carry `contact_pair` (drawn or replayed), including entries that later fail sitemap generation.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `CONTACT_FIELD_PROFILES`, `ContactFieldDef`, `contactPairs()`.
- `.claude/skills/_shared/scripts/site-draws.ts` — `peerDrawState` (~line 195), `drawContactPair` (~219), the `CONTACT_PAIRS_EXHAUSTED` check (~479), draw loop (~640-780), `SiteDrawResult` type (~100-130).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `CONTACT_PAIRS_EXHAUSTED` at ~635.
- `.claude/skills/design-satellite-homepage/../..//arch-plan-satellite-network/test/site-draws-preview.test.ts` — the new tests (already committed) this unit must turn green.
- Skill folder `ponytail.md` in your instructions folder.

## 4. Change list and needed interfaces

**`.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`**

Append 8 profiles after `commercial`, keeping existing entries byte-identical:

- `split_basic`: first_name req (text "First name"), last_name req (text "Last name"), email req
- `split_message`: first_name req, last_name req, email req, message req
- `split_phone`: first_name req, last_name req, email req, phone opt, message req
- `split_callback`: first_name req, last_name req, phone req
- `name_only`: name req, message req
- `email_only`: email req (only field)
- `phone_first`: phone req, email opt, message opt
- `full`: name req, company opt, email req, phone opt, subject req, message req

Labels/types follow existing conventions (`type: 'text'|'email'|'tel'|'textarea'`, `label` title case).

**`.claude/skills/_shared/scripts/site-draws.ts`**

- `peerDrawState`: `contactPairKeys` collects `pair.field_profile` values (rename to `contactProfiles` for clarity; the preview test doesn't import this field).
- `drawContactPair` — export it; change the signature's two sets to profile ids and key everything on `field_profile`:
  ```
  const available = pairs.filter((pair) => !excluded.has(pair.field_profile));
  let pair = available[hashIndex(available.length, seed, 'contact-pair')];
  if (reserved.has(pair.field_profile)) {
    const widened = new Set([...excluded, ...reserved]);
    const retryPool = pairs.filter((entry) => !widened.has(entry.field_profile));
    pair = retryPool[hashIndex(retryPool.length, seed, 'contact-pair:retry')];
  }
  ```
- Callers pass profiles: `reservedContactPairs` = flatMap of peers' recorded `field_profile`s; `contactPairBlacklist` collects `contactPair.field_profile` (drawn and replayed alike, and peer keys pushed at :652 — that line currently pushes `key` where key is now a profile id, so `contactPairBlacklist` is profile-keyed throughout).
- Replay: the recorded-sitemap load (~line 749) already runs for `contact_slug`. Move the `drawContactPair` call below that load and compute `contactPair = recordedContactPair ?? drawContactPair(...)`, where `recordedContactPair` is `recordedSitemap?.pages.find(p => p.page_kind === 'contact')?.contact_pair` (cast through the same `SitemapPage & { contact_pair?: ContactPair }` pattern used at :205). `contact_slug` still derives from the recorded page slug.
- `SiteDrawResult`: add optional `contact_pair?: ContactPair`; set it on every path where a pair was determined (drawn or replayed), including the sitemap-generation failure path.
- Exhaustion check (~line 479): `if (config.sites.length > CONTACT_FIELD_PROFILES.length)` — import `CONTACT_FIELD_PROFILES`; message `'<id>: <n> sites > <m> contact field profiles'`.

**`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`**

- ~635: same count/message change: `CONTACT_FIELD_PROFILES.length`, "contact field profiles". `network-plan.ts` imports `contactPairs` from vocabulary; add `CONTACT_FIELD_PROFILES` to that import.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: a planned test that is wrong or red returns a mismatch.
- Do not touch `checkDrift`, snapshot machinery, or the peer/persona/name paths beyond the lines named above.
- Do not change the draw seed, `hashIndex` usage, or config-hash handling; only the set keying changes.
- Do not keep `contact_pair` replay conditional on snapshot presence — the artifact sitemap fallback at :749 is the replay source when no snapshot exists.
- A mismatch names the conflict + evidence and returns instead of changing scope.

## 6. Ordered steps

1. `satellite-vocabulary.ts`: append the 8 profiles (acceptance 1).
2. `site-draws.ts`: import `CONTACT_FIELD_PROFILES`; exhaustion count/message; `peerDrawState` profile keys; `drawContactPair` profile keying + export; replay ordering; `contact_pair` on `SiteDrawResult` (acceptances 2-5).
3. `network-plan.ts`: exhaustion count/message (acceptance 4).
4. `bun install` in your worktree if `node_modules` is absent, then run the section-7 commands.

Advisory size: ~3 files, ~30 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — all 11 tests pass except the catalog test (`>= 16`) which also passes since this unit adds the profiles. (If `bun test` resolves no file, install deps first.)
- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "contact pair"` — the replay test passes; the other `-t`-unmatched tests are filtered out.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "keeps a recorded pooled contact slug"` — regression leg passes.

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

All criteria green on the commands above; commit only the listed product files with a `feat(contact-form-profiles): ...`-style message (no Test-Change trailer — product files only). Return commit ID + report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
