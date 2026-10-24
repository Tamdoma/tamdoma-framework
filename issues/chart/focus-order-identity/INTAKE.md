# Intake: focus-order-identity

## Scope

Destination: The rendered-review focus-order capture continues past different elements that share tag, id and text, and stops only when focus returns to an element already visited or at its stated bound. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#355
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#355

# Rendered-review focus-order capture stops early when two focusable elements share tag, id and text

Source: Tamdoma/tamdoma-framework#355
URL: https://github.com/Tamdoma/tamdoma-framework/issues/355

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On satellite network `sbb-scarsdale-ny-2026-q4`, the rendered review's keyboard focus-order capture stopped after a few Tab presses on pages that have two focusable elements with the same tag, id and text, for example two `<a>` links with the same label and no id. The capture then reported a short focus order, which is incomplete evidence for the reviewer.

## Location

`.claude/skills/_shared/libraries/page-measure.mjs`, `measureFocusOrder` (about lines 915-925 at release e456953bc).

## Reproduction

1. Build a page with two links that share text and have no id (for example two "Read more" links).
2. Run the page-measure focus-order capture on it.
3. The loop breaks at the second matching link because its key `tag|id|text` is already in `seen`.

Frequency: every page with a repeated link label.

## Expected behavior

The capture continues until focus returns to an element already visited, not until it meets a different element with the same label.

## Urgency

Rendered review receives truncated focus-order evidence and can miss focus defects later on the page. Local workaround used: key `seen` on the active element's index in `document.getElementsByTagName('*')` instead of `tag|id|text`. The next framework update overwrites that local change.

## Suspected cause

`measureFocusOrder` uses `desc.tag + '|' + desc.id + '|' + desc.text` as the loop-stop key. That key identifies a label, not an element, so two different elements with the same label look like a focus cycle.
Whose view: agent.
Files read: `.claude/skills/_shared/libraries/page-measure.mjs` (consumer copy and release e456953bc).
Not inspected: other callers of the focus capture.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "focus order page-measure" and "measureFocusOrder", limit 10, and the filing account's reports since 2026-10-19).

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
