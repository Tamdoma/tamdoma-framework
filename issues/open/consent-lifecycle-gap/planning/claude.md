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

Responding to Codex's independent position only (its `# Position` through
`# Checklist`), not its rebuttal.

**Where Codex is better grounded than my first pass — I adopt it.** My Fork C
named the right validation layer ("skill-specific verification-gate script,
layer 10") but only abstractly. Codex names the concrete host artifact: a
blocking gate registered in `.claude/skills/dev-build-astro/verification-gates.json`
with a `scripts/verify-consent-lifecycle.js` script and a companion entry in
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`. I
re-confirmed that registry this turn — it is a real `verification-gates-v1`
file whose existing gates (`composition-coverage`, `architecture-compliance`,
`markdown-leak-dist`, …) are all `blocking: true` development-phase scripts under
`scripts/verify-*.js` with `${project_path}` arg interpolation
(`.claude/skills/dev-build-astro/verification-gates.json`). Codex's placement is
therefore the same conclusion as mine bound to the actual extension point, and I
defer to its concreteness: the gate should be a new registered entry in that
JSON, not a free-floating "layer 10 script."

**Codex's dual-input gate is correct and sharpens my own risk.** Codex has the
gate consume `project_path` **plus** `analytics_config_path` and check the
generated output against the configured mode. My position had the gate "inspect
the generated output" alone. Codex is right: output alone cannot tell the gate
*which* grant path to demand — a `denied` default is correct for
`simple_banner` and wrong for `none / granted`, and only the config carries the
mode. Reading the config is what turns my Risk #3 (static detection is
heuristic) from a guess into a mode-specific assertion. I adopt the two-input
shape (`.claude/skills/dev-build-astro/verification-gates.json`). I also accept
Codex's `analytics/consent-lifecycle` name and its "thin, mode-keyed contract
surface" framing over my barer `analytics/consent`; the providers keep their
container plumbing and consume the contract, which is what I intended by the
shared subroutine.

**Where I hold against Codex's independent position — the `granted` mapping.**
Codex's Recommended Direction item 1 says `default: granted` "must emit granted
signals" with no signal-class distinction, i.e. all four Consent Mode v2 signals
flipped to `granted`. That reintroduces the mirror of the bug we are fixing. A
blanket grant also grants `ad_user_data` and `ad_personalization`, which
`consent-patterns.md`'s own regulatory table marks as grantable only under
CCPA/CPRA, not universally
(`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).
My Risk #1 stands and is not addressed in Codex's independent take: the mapping
must be deliberate — default `granted` should grant `analytics_storage` and only
extend to the ad signals when the config explicitly opts in — or the fix trades
a silent-suppression bug for a silent-overgrant bug that is worse, because it
leaks signals the operator never consented to. This belongs in Workstream 1 as
an explicit mapping decision, not a blanket flip.

**Where I keep a fork open against Codex — banner UI as the *only* closure.**
Codex's independent Simpler Alternative rejects deferring the banner emitter and
treats a framework-authored `simple_banner` banner/restore path as mandatory for
the first pass. I do not think the acceptance shape requires that. The very gate
Codex proposes is what makes a second closure legal: for `simple_banner`, the
build may emit the banner *or* the gate may HALT with a missing-grant-path
failure — both outcomes close the silent-success hole, and the second avoids
turning the first pass into a banner-UI project (my heaviest-surface risk, #2).
I am not asserting we must halt; I am asserting the planning decision should keep
both valid and let the synthesis/operator choose, rather than locking
framework-authored banner UI as the sole acceptable closure. The seed's Expected
Behavior — "deliver **or provably require and verify**" — explicitly licenses the
halt branch.

**Net.** Codex and I converge on Forks A, B, C, and D: one shared
mode-keyed consent subroutine, mode dispatch from `apply-config.md`, a blocking
`dev-build-astro` gate registered in `verification-gates.json`, and
`## Phase Contracts` rows whose canonical enforcement is that gate
(`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`,
`.claude/skills/dev-build-astro/verification-gates.json`,
`.claude/docs/framework-overview.md`). The two open items for synthesis are
narrow: (1) the `default: granted` signal mapping must be deliberate, not a
blanket four-signal grant; (2) whether framework-authored banner UI is mandatory
or whether gate-enforced HALT is an accepted `simple_banner` closure for the
first pass.

### Second Round — Response to Codex's Rebuttal

(Operator-requested deeper debate. This round answers Codex's `## Rebuttal
Addendum` specifically; the first-round section above stands unchanged.)

**Fork 2 is now closed by mutual convergence — not by me winning it.** My
first-round rebuttal argued against Codex's *independent* position that
framework-authored banner UI must be mandatory. Codex's rebuttal independently
moved to the same place I did: "for `simple_banner`, either the build emits the
banner/update/restore path … or the gate halts with a specific missing
grant-path failure; both outcomes close the silent-success bug." That is the
halt-or-emit boundary verbatim. So this is no longer a fork — both consultants
now hold that the gate is the non-negotiable boundary and banner emission is one
of two acceptable closures. Synthesis should record it as settled agreement, not
a live disagreement, and should not spend an escalation on it.

**But the convergence hides one ambiguity that must be nailed down: what "halt"
means as an outcome.** Codex's rebuttal says the gate "halts" but never says what
the operator does next. If "halt" silently degrades into "operator force-passes
the build," we have rebuilt the original bug in a new shape — a permanently
denied default that ships anyway. The merged plan must define halt as a
*blocking build failure* that the operator resolves by either (a) supplying the
banner/CMP closure, or (b) changing `privacy.consent.mode`/`default` to a
configuration whose denied default is intended and reachable. Halt is a forcing
function, not a ship-with-warning. This is the same fail-closed shape the seed's
Expected Behavior demands, and it is the one place "halt-or-emit" could quietly
leak if left unstated.

**The one substantive item Codex has now skipped twice — the `granted` signal
mapping.** Codex's independent position said `default: granted` "must emit
granted signals," and its rebuttal does not revisit that at all — it is silent on
the ad-signal split across both passes. So my strongest first-round correction
survives the deeper round untouched, which means it is the real open fork for
synthesis, not the banner question. A blanket four-signal grant flips
`ad_user_data` and `ad_personalization` to `granted`, which
`consent-patterns.md`'s regulatory table licenses only under CCPA/CPRA, not
universally
(`.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`).
Because Codex never contests this, synthesis can treat it as uncontested rather
than as a debate to resolve: the default→signal mapping grants
`analytics_storage` on `default: granted` and extends to the ad signals only on
explicit config opt-in. If the operator wants a blanket grant instead, that is a
deliberate call to surface — but neither consultant has argued for it.

**Net after the deeper round.** The two positions have fully converged on shape:
one thin mode-keyed `analytics/consent-lifecycle` subroutine, mode dispatch from
`apply-config.md`, a blocking `dev-build-astro` gate registered in
`verification-gates.json` as the canonical fail-closed boundary, and
`## Phase Contracts` rows pointing at that gate. No fork remains that needs a
debate round. The only items left for the synthesis judge are two definitions to
pin down, not choices to adjudicate: (1) the `granted` signal mapping (gate ad
signals behind explicit opt-in), and (2) the precise meaning of gate HALT (a
blocking build failure, not a silent degraded ship). I do not recommend any
further rebuttal rounds; synthesis is ready to run.

## Addendum Log

- 2026-06-05 — Initial independent planning position written from the imported
  seed and a live scan of the analytics subroutine set, the architecture consent
  library, and the framework verification model. Peer `codex.md` not read
  (still pending).
- 2026-06-05 — Rebuttal addendum written against Codex's independent planning
  position (its `# Position`–`# Checklist`); Codex's own rebuttal addendum
  intentionally not read or answered. Re-confirmed
  `dev-build-astro/verification-gates.json` as a live blocking-gate registry to
  ground the Fork C concession.
- 2026-06-05 — Operator-requested second-round rebuttal (rebuttal of rebuttal)
  written against Codex's `## Rebuttal Addendum`. Found the banner fork closed by
  mutual convergence; flagged the `granted` signal mapping as the one item Codex
  skipped in both passes, and added the gate-HALT definition as a second item for
  the synthesis judge.
