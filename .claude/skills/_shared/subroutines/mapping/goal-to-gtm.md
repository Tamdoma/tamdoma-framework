---
name: mapping/goal-to-gtm
type: shared
version: "1.0.0"
description: |
  Transforms goal definitions into GTM trigger and tag payloads.
  Uses deterministic mapping from goal_type to GA4 events and GTM configurations.
  Returns ready-to-use desired-state payloads for GTM resource creation.
---

# Goal to GTM Transformation

## Purpose

Transforms business goals into concrete GTM desired-state payloads. Given a list of goals with goal_type, this subroutine produces:
- GTM trigger JSON payloads
- GA4 event tag JSON payloads
- List of events to mark as conversions

The output feeds `planning/generate-desired-state` and the GTM import serializer in `arch-create-analytics-config`.

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| `goals` | Yes | Array of goal objects (see goals-schema.yaml) |
| `measurement_id` | Yes | GA4 measurement ID for tag configuration |

## Offer rule (offer_slug bound)

When `offer_slug` is bound, apply this rule to every generated resource. Single source: `scripts/gtm-import-rules.js` (`SHARED_RESOURCE_NAMES`, `OFFER_NAME_SUFFIX`, `offerPathRegex`, `isOfferResource`).

- Shared base is exactly `SHARED_RESOURCE_NAMES`: `GA4 - Config`, `Pageview - All Pages`, `dlv - variant`.
- Every non-shared resource name ends with ` - <offer_slug>` (`OFFER_NAME_SUFFIX`).
- Every non-shared trigger carries a `{{Page Path}}` matches-regex (`matchRegex`) condition `^/<offer_slug>(/|$)` (`offerPathRegex`).
- Every offer event tag carries event parameters `offer_slug` and `variant`.
- Every resource carries `scope: shared` or `scope: offer`.

## Process

### Step 1: Initialize Output Arrays

```
triggers = []
tags = []
conversions = []
variables = []  # For e-commerce
```

### Step 1a: Create Baseline "All Pages" Trigger

To avoid relying on hard-coded GTM trigger IDs, always create an explicit baseline trigger that fires on all pages.

```json
{
  "name": "Pageview - All Pages",
  "type": "pageview"
}
```

**Notes:**
- This trigger should be treated as `trigger_ref: all_pages` for placeholder resolution.

Add to `triggers[]` first:
```
triggers.unshift(allPagesTrigger)
```

### Step 1b: Create the GA4 Destination Tag

The GA4 destination tag (`dest_ga`) sends the page view to GA4 on every page. It is the Tag Manager shape Google recommends; never emit the Google tag (`googtag`) or the legacy GA4 Configuration tag (`gaawc`).

```json
{
  "name": "GA4 - Config",
  "type": "dest_ga",
  "parameter": [
    {
      "type": "template",
      "key": "destinationId",
      "value": "{measurement_id}"
    }
  ],
  "firingTriggerId": ["__TRIGGER_REF__all_pages__"]
}
```

**Notes:**
- Add this tag to `tags[]` first, before the event tags.
- Event tags carry the measurement ID themselves as `measurementIdOverride` (a literal, not a reference to this tag).
- Event parameters use `eventSettingsTable` rows keyed `parameter` / `parameterValue`: the shape Tag Manager stores, so the apply readback compares like with like.
- This tag is Google's own destination tag for the ID, so Tag Manager adds no tag beside it.
- `scripts/serialize-gtm-import.js` resolves `__TRIGGER_REF__all_pages__` to the skill's All Pages trigger (not a GTM built-in).

Add to `tags[]`:
```
tags.unshift(ga4ConfigTag)  # Add at beginning, not end
```

### Step 2: Process Each Goal

For each goal in `goals[]`:

#### 2a. Resolve Configuration

```
IF goal.goal_type == "custom":
  event_name = goal.custom.ga4_event
  trigger_type = goal.custom.trigger_type
  trigger_source = goal.custom.trigger_source
  selector = goal.custom.selector
  is_conversion = goal.is_conversion OR false
ELSE IF goal.goal_type == "form_submission":
  event_name = generate_lead
  trigger_type = domReady
    (the page pushes form_name after the GTM snippet; Tag Manager reads
    messages first in, first out, so a gtm.js page view trigger fires before
    that push is read and sends the lead without its parameters)
  thank_you_path = goal.thank_you_path OR "/thank-you"
  thank_you_pattern = "^" + thank_you_path with one trailing "/" removed + "/?$"
    (default "^/thank-you/?$"; matches the path with or without the trailing
    slash, so it holds whatever the build's trailingSlash setting is)
  selector is ignored for this type
  is_conversion = goal.is_conversion OR true
ELSE:
  Look up goal.goal_type in goal-event-mapping.md
  event_name = mapped.ga4_event
  trigger_type = mapped.gtm_trigger_type
  selector = goal.selector OR mapped.default_selector
  is_conversion = goal.is_conversion OR mapped.conversion
```

#### 2b. Generate Trigger Payload

Based on `trigger_type`, generate the appropriate trigger JSON:

For `cssSelector` conditions, `arg0` is the matching built-in (`{{Click Element}}` for click/linkClick, `{{Form Element}}` for formSubmission via `custom` goals only) and `arg1` is the selector literal. The serializer expands every Click - All Elements `cssSelector` on `{{Click Element}}` so each branch also matches its descendants (`A, B` serializes as `A, B, A *, B *`); the templates keep the intent selector.

**Page View (form_submission):**
```json
{
  "name": "Dom Ready - Thank You - {goal.name}",
  "type": "domReady",
  "filter": [
    {
      "type": "matchRegex",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Page Path}}"},
        {"type": "template", "key": "arg1", "value": "{thank_you_pattern}"}
      ]
    },
    {
      "type": "contains",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Page URL}}"},
        {"type": "template", "key": "arg1", "value": "form="}
      ]
    }
  ]
}
```

**Click - All Elements:**
```json
{
  "name": "Click - {goal.name}",
  "type": "click",
  "filter": [
    {
      "type": "cssSelector",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Click Element}}"},
        {"type": "template", "key": "arg1", "value": "{selector}"}
      ]
    }
  ]
}
```

**Click - Just Links:**
```json
{
  "name": "Link Click - {goal.name}",
  "type": "linkClick",
  "filter": [
    {
      "type": "cssSelector",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Click Element}}"},
        {"type": "template", "key": "arg1", "value": "{selector}"}
      ]
    }
  ],
  "waitForTags": {"type": "boolean", "value": "false"},
  "checkValidation": {"type": "boolean", "value": "false"}
}
```

**Scroll Depth:**
```json
{
  "name": "Scroll Depth - {goal.name}",
  "type": "scrollDepth",
  "parameter": [
    {"type": "template", "key": "verticalThresholdUnits", "value": "PERCENT"},
    {"type": "list", "key": "verticalThresholdsPercent", "list": [
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "25"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "50"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "75"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "90"}]}
    ]}
  ]
}
```

**YouTube Video:**
```json
{
  "name": "YouTube Video - {goal.name}",
  "type": "youTubeVideo",
  "parameter": [
    {"type": "template", "key": "triggerStartOption", "value": "DOM_READY"},
    {"type": "boolean", "key": "captureStart", "value": "true"},
    {"type": "boolean", "key": "captureComplete", "value": "true"},
    {"type": "boolean", "key": "capturePause", "value": "true"},
    {"type": "boolean", "key": "captureProgress", "value": "true"},
    {"type": "list", "key": "progressThresholdsPercent", "list": [
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "25"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "50"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "75"}]}
    ]}
  ]
}
```

**Custom Event (dataLayer):**
```json
{
  "name": "CE - {dataLayer_event}",
  "type": "customEvent",
  "customEventFilter": [
    {
      "type": "equals",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{_event}}"},
        {"type": "template", "key": "arg1", "value": "{dataLayer_event}"}
      ]
    }
  ]
}
```

Add trigger to `triggers[]` with a temporary ID reference.

#### 2c. Generate Tag Payload

**Standard Event Tag:**
```json
{
  "name": "GA4 - {event_name}",
  "type": "gaawe",
  "parameter": [
    {"type": "template", "key": "measurementIdOverride", "value": "{measurement_id}"},
    {"type": "template", "key": "eventName", "value": "{event_name}"}
  ],
  "firingTriggerId": ["__TRIGGER_REF__{trigger_ref}__"]
}
```

**Lead Event Tag (form_submission to generate_lead):**
```json
{
  "name": "GA4 - {event_name}",
  "type": "gaawe",
  "parameter": [
    {"type": "template", "key": "measurementIdOverride", "value": "{measurement_id}"},
    {"type": "template", "key": "eventName", "value": "{event_name}"},
    {"type": "list", "key": "eventSettingsTable", "list": [
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "parameter", "value": "form_name"},
          {"type": "template", "key": "parameterValue", "value": "{{dlv - form_name}}"}
        ]
      },
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "parameter", "value": "form_location"},
          {"type": "template", "key": "parameterValue", "value": "{{dlv - form_location}}"}
        ]
      }
    ]}
  ],
  "firingTriggerId": ["__TRIGGER_REF__{trigger_ref}__"],
  "tagFiringOption": "oncePerEvent"
}
```

**E-commerce Event Tag (for e-commerce goal_types):**
```json
{
  "name": "GA4 - {event_name}",
  "type": "gaawe",
  "parameter": [
    {"type": "template", "key": "measurementIdOverride", "value": "{measurement_id}"},
    {"type": "template", "key": "eventName", "value": "{event_name}"},
    {"type": "list", "key": "eventSettingsTable", "list": [
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "parameter", "value": "transaction_id"},
          {"type": "template", "key": "parameterValue", "value": "{{dlv - ecommerce.transaction_id}}"}
        ]
      },
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "parameter", "value": "items"},
          {"type": "template", "key": "parameterValue", "value": "{{dlv - ecommerce.items}}"}
        ]
      },
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "parameter", "value": "value"},
          {"type": "template", "key": "parameterValue", "value": "{{dlv - ecommerce.value}}"}
        ]
      },
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "parameter", "value": "currency"},
          {"type": "template", "key": "parameterValue", "value": "{{dlv - ecommerce.currency}}"}
        ]
      }
    ]}
  ],
  "firingTriggerId": ["__TRIGGER_REF__{trigger_ref}__"]
}
```

Add tag to `tags[]`.

#### 2d. Track Conversions

```
IF is_conversion:
  Add event_name to conversions[]
```

### Step 3: Generate Variables (if needed)

If any goal has e-commerce goal_type, generate required GTM variables:

```json
{
  "name": "dlv - ecommerce.items",
  "type": "v",
  "parameter": [
    {"type": "integer", "key": "dataLayerVersion", "value": "2"},
    {"type": "boolean", "key": "setDefaultValue", "value": "false"},
    {"type": "template", "key": "name", "value": "ecommerce.items"}
  ]
}
```

Similar for `dlv - ecommerce.value`, `dlv - ecommerce.currency`, `dlv - ecommerce.transaction_id`.

If any goal has form_submission goal_type, generate lead variables:

```json
{
  "name": "dlv - form_name",
  "type": "v",
  "parameter": [
    {"type": "integer", "key": "dataLayerVersion", "value": "2"},
    {"type": "boolean", "key": "setDefaultValue", "value": "false"},
    {"type": "template", "key": "name", "value": "form_name"}
  ]
}
```

```json
{
  "name": "dlv - form_location",
  "type": "v",
  "parameter": [
    {"type": "integer", "key": "dataLayerVersion", "value": "2"},
    {"type": "boolean", "key": "setDefaultValue", "value": "false"},
    {"type": "template", "key": "name", "value": "form_location"}
  ]
}
```

### Step 4: Return Results

```
GOAL_TO_GTM_RESULT
==================
Goals processed: {count}
Triggers: {triggers.length}
Tags: {tags.length}
Conversions: {conversions.length}
Variables: {variables.length}

--- TRIGGERS ---
{JSON.stringify(triggers, null, 2)}
--- END TRIGGERS ---

--- TAGS ---
{JSON.stringify(tags, null, 2)}
--- END TAGS ---

--- CONVERSIONS ---
{JSON.stringify(conversions)}
--- END CONVERSIONS ---

--- VARIABLES ---
{JSON.stringify(variables, null, 2)}
--- END VARIABLES ---
```

## E-commerce Goal Types

The following goal_types automatically get e-commerce event parameters:

- `view_item`
- `view_item_list`
- `select_item`
- `add_to_cart`
- `remove_from_cart`
- `view_cart`
- `begin_checkout`
- `add_shipping_info`
- `add_payment_info`
- `purchase`
- `refund`
- `add_to_wishlist`
- `view_promotion`

## Error Handling

| Error | Response |
|-------|----------|
| Unknown goal_type | `HALT: UNKNOWN_GOAL_TYPE: {goal_type}` |
| Custom without config | `HALT: MISSING_CUSTOM_CONFIG: goal_type=custom requires custom field` |
| Invalid trigger_source | `HALT: INVALID_TRIGGER_SOURCE: must be selector, dataLayer, or url` |

## Usage Example

**Input:**
```yaml
goals:
  - goal_type: form_submission
    name: "Contact Form"
  - goal_type: purchase
    name: "Purchase"
measurement_id: "G-REAL123456"
```

**Output:**
```
GOAL_TO_GTM_RESULT
==================
Goals processed: 2
Triggers: 2
Tags: 2
Conversions: 2
Variables: 6

--- TRIGGERS ---
[
  {
    "name": "Dom Ready - Thank You - Contact Form",
    "type": "domReady",
    "filter": [...]
  },
  {
    "name": "CE - purchase",
    "type": "customEvent",
    "customEventFilter": [...]
  }
]
--- END TRIGGERS ---

--- TAGS ---
[
  {
    "name": "GA4 - generate_lead",
    "type": "gaawe",
    ...
  },
  {
    "name": "GA4 - purchase",
    "type": "gaawe",
    ...
  }
]
--- END TAGS ---

--- CONVERSIONS ---
["generate_lead", "purchase"]
--- END CONVERSIONS ---

--- VARIABLES ---
[
  {"name": "dlv - form_name", ...},
  {"name": "dlv - form_location", ...},
  {"name": "dlv - ecommerce.items", ...},
  {"name": "dlv - ecommerce.value", ...},
  {"name": "dlv - ecommerce.currency", ...},
  {"name": "dlv - ecommerce.transaction_id", ...}
]
--- END VARIABLES ---
```

## Invocation from Skills

```markdown
### Step N: Transform Goals to GTM Payloads

Invoke subroutine: mapping/goal-to-gtm
- goals: {goals from input}
- measurement_id: {measurement_id}

Parse result to extract triggers[], tags[], conversions[], variables[].
```
