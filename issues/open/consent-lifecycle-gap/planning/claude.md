# Position

The defect is real, framework-owned, and confirmed against live surfaces: the
analytics build path opens a consent lifecycle (`gtag('consent','default',…)`
with all four signals `denied`) without owning its closure, and no validation
layer detects the open lifecycle. The root cause is narrow and structural, not
behavioral — three adjacent omissions in the `dev-build-astro` analytics
subroutine set plus one missing enforcement layer:

1. **Config-blind default.** `analytics/gtm.md` and `analytics/ga4-direct.md`
   hardcode the four-signal `denied` block and read neither
   `privacy.consent.mode` nor `privacy.consent.default`
   (`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`,
   `.../ga4-direct.md`). The block is byte-for-byte duplicated across both
   providers.
2. **Undispatched closure.** `analytics/apply-config.md` §3 branches only on
   `container.type`; consent mode never selects a code path, and the set
   contains no banner / CMP subroutine
   (`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`).
3. **Fail-open verification.** Both the dispatcher's §4 checklist and the
   provider Validation lists assert only that the `denied` default exists, and
   `validation.md` post-skill deterministic verification only confirms declared
   outputs exist on disk — a deny-default-with-no-grant build passes everything
   (`.claude/docs/validation.md`).

The important structural fact is that the **architecture side already owns the
vocabulary the build side ignores**:
`arch-create-analytics-config/libraries/consent-patterns.md` already specifies
`none / granted` → "Analytics runs immediately," a `simple_banner`
banner-requirements checklist, an `external_cmp` dataLayer `consent_update`
bridge, and cookie-restore patterns. So most of this fix is *consumption of an
existing library*, not green-field design — which strongly favors reuse over
new parallel abstractions.

# Recommended Direction

**Fork A — Read the config in one shared consent subroutine, not twice.** The
`denied` block is duplicated across `gtm.md` and `ga4-direct.md`. Factor the
consent default (and the mode-appropriate closure) into a single new
`analytics/consent` subroutine that both providers invoke, mirroring how
`apply-config.md` already dispatches to provider subroutines. This removes the
current duplication instead of editing the same block in two places, and gives
the dispatcher exactly one consent surface to reason about. New file, but it
follows the existing subroutine layout and naming
(`subroutines/analytics/<name>.md`) — justified because no existing primitive
hosts shared consent emission today.

**Fork B — Dispatch closure by mode from `apply-config.md`, host it in the
shared subroutine.** Extend `apply-config.md` §3 to branch on
`privacy.consent.mode` and pass it to `analytics/consent`, which emits:
`none` → default per `privacy.consent.default`; `simple_banner` → deny default
+ banner + `gtag('consent','update',…)` + cookie/localStorage restore;
`external_cmp` → CMP `consent_update` listener wiring. All three sourced from
`consent-patterns.md` rather than reinvented. One subroutine handling all modes
keeps the set small (KISS) and avoids three near-empty parallel files.

**Fork C — Fail-closed via a skill-specific verification-gate script bound to
`dev-build-astro`.** `validation.md` already lists "Skill-specific
verification-gate scripts" (layer 10) as a first-class layer; this is the
existing extension point. A gate that travels with the build skill is the only
placement that satisfies the seed's blueprint-agnostic requirement — the defect
reproduces across every blueprint, so the enforcement cannot live in one. The
gate inspects the generated output and fails when a `denied` default is present
**and** no mode-appropriate grant path is detected (an actual
`gtag('consent','update'` call, a CMP listener, or — for `none / granted` — a
granted default).

**Fork D — Bind the promise to the gate, then document it as a contract.** Make
the skill-gate the canonical enforcement; add the `## Phase Contracts` row that
names *that gate* as the enforcement layer so `framework:verify` sees a declared
promise pointing at a real layer (`.claude/docs/framework-overview.md`). The row
without the gate is the status quo that failed; the gate without the row leaves
`framework:verify` blind. Both, anchored to the gate, is the durable fix.

# Risks

- **Over-granting ad signals on `default: granted`.** `consent-patterns.md`'s
  regulatory table marks only CCPA/CPRA as "can be granted," and a blanket
  four-signal `granted` would also grant `ad_user_data` / `ad_personalization`.
  The default-to-signal mapping must be defined deliberately (likely gate
  `granted` to `analytics_storage` unless ad signals are explicitly opted in),
  or the fix trades a silent-suppression bug for a silent-overgrant bug.
- **`simple_banner` is the heaviest surface.** It introduces real banner UI
  (markup, accept/reject, privacy-policy link, no dark patterns per the
  library's checklist). This is where scope creep into design lives; it must be
  kept to the library's minimum and not grow a theming system.
- **Static grant-path detection is heuristic.** A gate that greps for banner
  markup alone would pass a banner that renders but never calls
  `gtag('consent','update',…)`. The gate must assert the *wiring* (the update
  call / CMP listener), not the cosmetic presence of a banner.
- **`external_cmp` is only partially verifiable.** The framework can confirm the
  listener wiring is emitted, but cannot prove an external CMP will ever grant —
  the gate's contract for this mode is "listener present," not "consent
  reachable at runtime."

# Simpler Alternative

Ship Workstreams 1 + 3 only, and for `simple_banner` make the framework
**halt rather than emit a banner**. The seed's own Expected Behavior accepts
"deliver **or provably require and verify**" the closure. So the minimum viable
fix is: (a) make the default config-driven so `none / granted` works and (b) add
the fail-closed gate so a `denied`-with-no-grant build halts. For `simple_banner`
the gate would refuse the build until a grant path exists, instead of the
framework generating banner UI itself. This closes the entire silent-failure
hole — the only acceptance criterion it defers is "auto-emit a banner," which is
the largest and most design-adjacent piece. It satisfies acceptance criteria
1, 2, 4, 5 immediately and converts criterion 3 (`external_cmp` wiring) and the
banner emitter into clearly-scoped follow-ups. I would default to this unless
the operator wants the framework to own banner generation end-to-end.

# Checklist

- [ ] Create `analytics/consent` subroutine; move the consent-default block out
      of `gtm.md` / `ga4-direct.md` into it (DRY the duplicated block).
- [ ] Read `privacy.consent.mode` + `privacy.consent.default`; define the
      default→signal mapping (resolve the ad-signal over-grant risk explicitly).
- [ ] Extend `apply-config.md` §3 to dispatch consent mode to `analytics/consent`.
- [ ] Emit `simple_banner` closure (banner + update + restore) or, per the
      simpler alternative, halt with a required-grant condition.
- [ ] Emit `external_cmp` `consent_update` listener wiring.
- [ ] Add the skill-specific verification-gate script under the `dev-build-astro`
      validation surface; failing condition = `denied` default ∧ no reachable
      grant path for the mode.
- [ ] Replace the deny-side-only assertions in `apply-config.md` §4 and provider
      Validation lists with deny-AND-reachable-grant assertions.
- [ ] Add framework-checkout fixtures: `none/granted`, `none/denied`,
      `simple_banner/denied`, `external_cmp/denied` with expected pass/fail.
- [ ] Add the `## Phase Contracts` row naming the gate as the enforcement layer.
- [ ] Preserve SPA tracking, custom-event delegation, dataLayer ordering, and
      noscript fallback in both providers unchanged.

## Rebuttal Addendum

Pending — Codex has not yet written its independent planning position. This
addendum will respond to that position once it exists.

## Addendum Log

- 2026-06-05 — Initial independent planning position written from the imported
  seed and a live scan of the analytics subroutine set, the architecture consent
  library, and the framework verification model. Peer `codex.md` not read
  (still pending).
