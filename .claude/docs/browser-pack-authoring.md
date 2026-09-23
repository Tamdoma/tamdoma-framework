# Browser Pack Authoring

This guide covers authoring a new browser pack manifest. Start from the
promotion criteria in [Browser Packs](browser-packs.md); if a recipe
does not qualify as a pack, keep it as a skill-local subroutine.

The authoritative manifest contract is
[`.claude/schemas/browser-pack.schema.yaml`](../schemas/browser-pack.schema.yaml).
This guide explains the contract in prose and shows the first real pack
that uses it.

## Manifest shape

A `pack.yaml` is a raw YAML document (not markdown frontmatter). It
declares six required top-level fields plus one optional trust field.

### `id`

Globally unique, kebab-case, matches `^[a-z][a-z0-9-]*$`. The directory
name under `.claude/browser-packs/<id>/` and the manifest's `id` field
must be identical. The framework-verify pack-reference resolution check
enforces this.

### `version`

Semver string, matches `^[0-9]+\.[0-9]+\.[0-9]+$`. Pack versions are
independent from blueprint schema versions.

### `description`

Single-line prose, cap ~200 characters. Says what the pack does and for
whom. Packs are leaf-level recipes, so ColBERT density rules that apply
to skill descriptions do not apply here; prefer plain, short prose.

### `status`

Optional trust signal. Valid values are `candidate`, `verified`, and
`deprecated`. When omitted, the framework coerces the manifest to
`candidate`.

### `inputs`

Array of typed input parameters. Each entry declares:

- `name:` snake_case, matches `^[a-z][a-z0-9_]*$`
- `type:` one of `string`, `integer`, `boolean`, `enum`
- `required:` optional; defaults to `true` when omitted
- `default:` optional string-encoded default value when the input is
  omitted by the caller
- `values:` optional allowed-value list when `type: enum`
- `description:` optional human-readable purpose

Inputs that a caller does not supply fall back to `default:` when the
input is optional. Unknown caller keys are rejected by the invocation
subroutine.

### `ops`

Flat ordered list of `browser-core` operations. This is the load-bearing
non-DSL constraint: each entry has exactly two keys, `op:` and
(optional) `with:`. No other keys are permitted. The schema explicitly
forbids DSL escape hatches - `if:`, `when:`, `loop:`, `retry:`, `wait:`,
`assert:` - and the validator rejects any op entry that contains them.

- `op:` is an enum constrained to the canonical set (32
  browser-core operations): `list_tabs`, `open_tab`, `navigate`, `click`, `click_xy`,
  `type`, `eval`, `snapshot`, `screenshot`, `html`, `network`, `stop`,
  `set_geolocation`, `set_locale`, `set_timezone`, `press_key`, `scroll`,
  `select_option`, `wait_for_selector`, `upload_file`, `back`, `reload`,
  `render_html`, `extract_text_style_evidence`, `capture_creative`, `render_pdf`, `set_viewport`,
  `set_user_agent`, `emulate_device`, `emulate_media`, `set_script_enabled`, `wheel`.
- `with:` is a YAML mapping of per-op arguments. Values may reference
  caller inputs by literal substitution. Template strings are not
  allowed.

At least one op is required (`min_items: 1`).

### `outputs`

Array of literal named outputs. Each entry declares:

- `name:` snake_case
- `format:` one of `file`, `string`, `json`
- `description:` optional human-readable purpose

Formats are literal. Template-string output definitions are not
permitted; this closes the last DSL escape route.

## Flat-ops constraint

The flat-ops shape is a deliberate design choice. If a recipe needs
branching, retries, waits, or asserts, the recipe is skill-local logic,
not a pack. Keep packs dumb. A pack author should be able to read the
`ops:` list top to bottom and predict exactly what will happen.

A canonical op taking its own turn in the ordered list is a
*different mechanism* from a DSL key layered onto a neighbouring op
entry. `wait_for_selector` is the op form: it occupies one slot in the
ordered `ops:` list and its effect is bounded by a typed `timeout_ms`
parameter. A banned `wait:` key would instead be sugar hanging off a
different op's entry, turning that op into a two-step compound. The op
form keeps the list non-Turing-complete; the key form introduces
implicit control flow. The ban covers the key form only.

## Status and promotion

The four-stage ladder lives in [Browser Packs](browser-packs.md):
exploratory dry run -> project recipe -> candidate pack -> verified
pack. `status:` tracks the current global-pack stage. Reviewer policy,
signoff expectations, and deprecation discipline live in
[Browser Pack Review](browser-pack-review.md).

## Input references

When an op argument should resolve from a caller input, use the exact
value shape `{ input: "<name>" }` as the direct value inside `with:`.
Example:

```yaml
with:
  text: { input: "search_query" }
```

Any other value shape is treated literally.

## Credential Surface

Credential-bearing op fields use a reserved binding form inside `with:`,
not a new pack input type. The two reserved shapes are:

```yaml
with:
  password: { secret_env: "SITE_PASSWORD" }
```

or:

```yaml
with:
  password: { secret_env: { input: "password_env_name" } }
```

Issue 09 ships the contract and validator guardrails only. The
allowlist is empty in v1, so every live pack using `{ secret_env }`
still fails validation until the follow-on canonical-op issue activates
the first allowlisted field. Treat the examples here as illustrative of
the contract shape, not as an invokable pack pattern yet.

Keep secrets out of framework files. Pack manifests, prose docs,
blueprints, recipes, overrides, and run manifests must not contain
literal credentials. The reserved binding form carries only an env-var
name or an input that resolves to an env-var name later.

Operator-side transport patterns for getting that env var into
`process.env` live in [Secret Env Operator Setup](secret-env-operator-setup.md).
That guide stays within the same binding shape and does not introduce a
framework-owned store or a new pack-level credential lane.

Illustrative example only until the follow-on canonical-op issue ships
the first allowlist entry:

```yaml
inputs:
  - name: username
    type: string
    required: true
  - name: password_env_name
    type: string
    required: true
ops:
  - op: auth_basic
    with:
      username: { input: "username" }
      password: { secret_env: { input: "password_env_name" } }
```

## Request Interception Contract

Issue 10 reserves a contract-only request-mutation surface for future
pack work. Author against the dedicated
[Browser Pack Interception](browser-pack-interception.md) guide rather
than duplicating the contract inline here. That guide owns the manifest
fields, reserved op names, candidate-only status rule, empty allowlist
behavior, and the residual `eval` gap note.

## Canonical op reference

This reference section records the seven canonical ops added in issue 07.
The other canonical ops remain valid; this section focuses on the surfaces
pack authors were missing most often.

### `press_key`

Purpose: press a key on the currently focused element.

`with:` shape:

```yaml
with:
  key: "Enter"
  modifiers: ["ctrl", "shift"] # optional
```

Semantics: `press_key` acts on current focus. It does not locate or focus an
element on its own, so pair it with a prior `click` or another focus-producing
action when the target element matters.

Worked example:

```yaml
ops:
  - op: click
    with:
      selector: "input[name='q']"
  - op: press_key
    with:
      key: "Enter"
```

Scope constraints: use it for bounded keyboard actions only. Do not treat it
as a substitute for arbitrary shortcut scripting or higher-order control flow.

### `scroll`

Purpose: either scroll a specific element into view or scroll the page by a
bounded delta.

`with:` shape:

```yaml
with:
  selector: "#results"
```

or

```yaml
with:
  x: 0
  y: 600
```

Semantics: the selector form runs a fixed in-page helper that calls
`scrollIntoView`; the delta form runs a fixed helper that calls
`window.scrollBy`. Pack input never supplies JavaScript here.

Worked example:

```yaml
ops:
  - op: scroll
    with:
      selector: "#pricing"
```

Scope constraints: choose either `selector` or `x`/`y`, never both. When you
need custom scrolling logic, that is an `eval` decision, not a `scroll`
extension.

### `select_option`

Purpose: choose a single option in a native `<select>` element.

`with:` shape:

```yaml
with:
  selector: "select[name='city']"
  value: "zagreb"
```

or

```yaml
with:
  selector: "select[name='city']"
  label: "Zagreb"
```

Semantics: the op finds a native `<select>`, sets the matching option, then
dispatches bubbling `input` and `change` events. It does not support custom
div-based dropdown widgets.

Worked example:

```yaml
ops:
  - op: select_option
    with:
      selector: "select[name='country']"
      label: "Croatia"
```

Scope constraints: exactly one of `value` or `label` is allowed. Custom widget
dropdowns still require other primitives.

### `wait_for_selector`

Purpose: wait until a selector becomes present or absent.

`with:` shape:

```yaml
with:
  selector: "#results"
  state: "present"    # optional; defaults to "present"
  timeout_ms: 5000    # optional; defaults to 10000 and clamps at 30000
```

Semantics: this is a bounded polling wait for DOM presence, not a general
sleep primitive. `timeout_ms` is an upper bound, not a delay request.

Worked example:

```yaml
ops:
  - op: click
    with:
      selector: "button[type='submit']"
  - op: wait_for_selector
    with:
      selector: "#results"
      state: "present"
      timeout_ms: 8000
```

Scope constraints: use it for DOM-state waits only. If you need arbitrary page
logic or complex settle heuristics, fall back to `eval` with an explicit
rationale.

### `upload_file`

Purpose: set a file input from a file inside the current workspace.

`with:` shape:

```yaml
with:
  selector: "input[type='file']"
  path: "fixtures/report.pdf"
```

Semantics: paths are resolved against the invoking process's `process.cwd()`;
workspace-relative only; absolute and escape paths are rejected at the runtime
layer before any DOM call happens.

Worked example:

```yaml
ops:
  - op: upload_file
    with:
      selector: "input[type='file']"
      path: "fixtures/avatar.png"
```

Scope constraints: this op is intentionally strict. If a file is outside the
workspace, move or copy it into the workspace before invoking the pack.

### `back`

Purpose: move backward through page history and wait for the destination page
to finish loading.

`with:` shape:

```yaml
with:
  steps: 1 # optional; defaults to 1
```

Semantics: `back` uses the browser's actual history entries. If there is not
enough history to move back the requested number of steps, the op fails.

Worked example:

```yaml
ops:
  - op: back
    with:
      steps: 1
```

Scope constraints: use it only when browser history is the right model. If a
page has in-app state changes that do not create history entries, `back` will
not synthesize them.

### `reload`

Purpose: reload the current page and wait for load completion.

`with:` shape:

```yaml
with:
  ignore_cache: true # optional; defaults to false
```

Semantics: `reload` triggers a browser reload and then waits for the document
to settle. `ignore_cache: true` maps to the browser's reload-without-cache
behavior.

Worked example:

```yaml
ops:
  - op: reload
    with:
      ignore_cache: true
```

Scope constraints: use `reload` when you really want a page refresh. For "wait
until the SPA finishes updating", prefer `wait_for_selector` or another
structured DOM-state check.

### `emulate_media`

Purpose: override `prefers-reduced-motion` for the current page.

`with:` shape:

```yaml
with:
  value: "reduced-motion"   # or "none" to clear
```

Semantics: adapter signature `emulate_media <target> <reduced-motion|none>`.
The override holds until `stop` or daemon teardown; `none` clears it.

Worked example:

```yaml
ops:
  - op: emulate_media
    with:
      value: "reduced-motion"
```

Scope constraints: use it for motion-preference checks only. Other media
features are not part of this op's surface.

### `set_script_enabled`

Purpose: toggle JavaScript execution on the current page.

`with:` shape:

```yaml
with:
  enabled: "false"   # or "true" to re-enable
```

Semantics: adapter signature `set_script_enabled <target> <true|false>`.
The toggle holds until `stop` or daemon teardown; pair it with `reload` when
the page must re-render without scripts.

Worked example:

```yaml
ops:
  - op: set_script_enabled
    with:
      enabled: "false"
  - op: reload
```

Scope constraints: use it for no-JS visibility checks only. It is not a
script-blocking or CSP mechanism.

### `wheel`

Purpose: dispatch a mouse wheel event with bounded deltas.

`with:` shape:

```yaml
with:
  dx: 0
  dy: 600
```

Semantics: adapter signature `wheel <target> <dx> <dy>`. Positive deltas
scroll down/right; the op scrolls via a synthesized wheel gesture
(`Input.synthesizeScrollGesture`).

Worked example:

```yaml
ops:
  - op: wheel
    with:
      dx: 0
      dy: 600
```

Scope constraints: use it when wheel-event semantics matter (lazy loaders,
scroll listeners). For plain viewport movement, `scroll` is the simpler op.

## When to use eval

Use a structured canonical op first. Reach for `eval` only when the browser
core does not already expose the action you need in a bounded shape.

Every `eval` call in a verified pack should carry a one-line rationale in
`pack.md` explaining why a structured op was insufficient.

## Authoring workflow

1. Confirm the recipe meets the promotion criteria (see
   [Browser Packs](browser-packs.md)).
2. Pick an id. Kebab-case, descriptive, stable.
3. Create the directory `.claude/browser-packs/<id>/`.
4. Author `pack.yaml` matching the schema.
5. Author `pack.md` - a prose description of the pack's purpose,
   inputs, outputs, and example invocation (the prose doc is for
   operators; it is not a manifest duplicate).
6. Run `bun run framework:verify`. The pack-schema check validates
   the manifest; the blueprint pack-reference resolution check
   confirms the id is reachable from any blueprint that opts in.

## Worked example

The first real proving pack is
[`local-business-competitor-search`](../browser-packs/local-business-competitor-search/pack.yaml).
It shows all three new pack-authoring surfaces at once:

- `status: candidate`
- `{ input: "<name>" }` references for `search_query`,
  `client_latitude`, and `client_longitude`
- the `set_geolocation` canonical op

Manifest:

```yaml
id: local-business-competitor-search
version: "0.1.0"
status: candidate
description: Search a general search engine for a local-business keyword while overriding Chrome's reported geolocation to the client's coordinates. Returns a results snapshot plus results HTML.
inputs:
  - name: search_query
    type: string
    required: true
  - name: client_latitude
    type: string
    required: true
  - name: client_longitude
    type: string
    required: true
  - name: max_competitors
    type: integer
    required: false
    default: "3"
ops:
  - op: open_tab
  - op: set_geolocation
    with:
      latitude: { input: "client_latitude" }
      longitude: { input: "client_longitude" }
      accuracy: 100
  - op: navigate
    with:
      url: "https://www.google.com/"
  - op: type
    with:
      selector: "textarea[name='q']"
      text: { input: "search_query" }
  - op: click
    with:
      selector: "input[name='btnK']"
  - op: snapshot
  - op: html
    with:
      selector: "#search"
outputs:
  - name: results_snapshot
    format: json
  - name: results_html
    format: string
```

Its paired prose doc follows. Use this file shape as the default for
non-consequential packs: purpose, status, inputs, outputs, example
invocation, non-goals, and `## Signoffs`.

~~~markdown
# Local Business Competitor Search

## Purpose

Search a general search engine for a local-business query while
overriding Chrome's reported geolocation to the client's coordinates.
Return a snapshot plus the `#search` results HTML for downstream
parsing.

## Status

- `candidate`
- Authored: 2026-04-19
- DOM observed: 2026-04-19

## Example Invocation

~~~yaml
phases:
  - name: local-competitor-search
    skill: <owning-skill>
    checkpoint: false
    subroutines:
      - invoke/browser-pack
    inputs:
      pack_id: local-business-competitor-search
      inputs:
        search_query: "pizza restaurant near me"
        client_latitude: "30.2672"
        client_longitude: "-97.7431"
        max_competitors: 3
~~~

`<owning-skill>` is a placeholder; replace it with the registered framework skill that owns this phase and supports the displayed invocation shape before using this snippet in a live blueprint.

## Non-Goals

- No login or authenticated state.
- No click-through into competitor sites.
- No captcha handling.

## Signoffs
~~~

## Approval Boundary

Consequential packs should add a `## Approval Boundary` section to
`pack.md` explaining exactly where automation stops and operator
approval must begin. The machine-enforced `checkpoint: true` stays in
the blueprint phase, but the pack doc needs prose that makes the
boundary obvious.

Illustrative snippet:

```yaml
phases:
  - name: add-to-cart
    skill: <owning-skill>
    checkpoint: true
    browser_packs:
      - amazon-add-to-cart
```

Illustrative only: `amazon-add-to-cart` is specified in
`browser-pack-candidates.md` and ships in the follow-on consequential-pack
issue. It is not invokable yet. `<owning-skill>` is a placeholder; replace it with the registered framework skill that owns this phase and supports the displayed invocation shape before using this snippet in a live blueprint.

## Local smoke testing

Framework tests use fixture paths under `.claude/hooks/tests/` - do not
commit throwaway packs to the real registry. The pack-schema test
exercises `validateManifest()` against synthetic inputs so the contract
shape is locked without polluting the registry.

## What not to add

- A pack-specific secret store. Credentials stay with the underlying
  `browser-core` install.
- Pack-to-pack composition. If a recipe calls another recipe, that is a
  skill-level concern, not a pack-level one.
- Cross-pack state. Each invocation is independent; persistent state is
  `browser-core`'s responsibility.

## Related

- [Browser Packs](browser-packs.md) - overview and verification.
- [Browser Pack Review](browser-pack-review.md) - reviewer bar,
  signoffs, and deprecation policy.
- [Browser Pack Candidates](browser-pack-candidates.md) - current
  promotion inventory.
- [`.claude/skills/_shared/subroutines/invoke/browser-pack.md`](../skills/_shared/subroutines/invoke/browser-pack.md) -
  invocation contract, including the reserved credential-binding shape.
- [`.claude/schemas/browser-pack.schema.yaml`](../schemas/browser-pack.schema.yaml) -
  the authoritative contract.
- [`.claude/skills/_shared/subroutines/connectors/browser-automation.md`](../skills/_shared/subroutines/connectors/browser-automation.md) -
  the underlying connector each op dispatches through.
