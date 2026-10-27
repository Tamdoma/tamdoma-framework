# Brief: call-phase-checkpoint

## What

`journey-strategy-audit-call` in `.claude/extensions/journey-strategy-buildout/extension.yaml` becomes `checkpoint: true`, so a walk that selects journey-strategy-buildout arms the call phase's manual checkpoint gate and advances past it on the operator's approval after the `strategy/journey-strategy-audit` callee returns. The extension registry's manifest validator reports a finding, naming the extension and the phase, for every manifest phase whose skill is `manual` and whose `checkpoint` is `false` (absent or non-boolean values keep their existing schema findings) (A,C), so selecting such an extension is refused through the existing `invalid-manifest` path before any walk runs.

## Why

#393: the call phase is `skill: manual` with `checkpoint: false`, so the call phase has no armed checkpoint through which the operator can close it: advance-phase and SKIP refuse, and reconcile arms nothing (A,B); every walk with this extension stops after the strategy audit. Commit f468d9f98 fixed the same mechanism for blueprint phases only, and nothing refuses the combination when an extension manifest is loaded, including hand-authored and generated manifests.

## Done-criteria

1. On the composed phase sequence of `website/national-brand-website` with `journey-strategy-buildout` selected, entering `journey-strategy-audit-call` arms its manual checkpoint gate, and reconciling a state sitting at that phase with `blueprint_call: null` and no gate arms it; both fail on current main and pass after the change.
2. A manifest phase whose skill is `manual` and whose `checkpoint` is `false` makes the registry validator report a finding whose extension is that extension and whose reason names that phase (A,C), the extension is absent from the registry's valid extensions, and selecting it is refused as `invalid-manifest` with that finding; a manifest phase with `skill: manual` and `checkpoint: true` reports no such finding.
3. Every extension manifest shipped under `.claude/extensions` loads with no manual-checkpoint finding.
4. The `meta-create-extension` writer instructions state the same rule: an inserted `skill: manual` phase carries `checkpoint: true` (A,C).
