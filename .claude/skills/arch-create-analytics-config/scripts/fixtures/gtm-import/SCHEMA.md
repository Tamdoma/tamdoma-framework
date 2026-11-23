Supported GTM import export schema

This directory pins the export dialect emitted by serialize-gtm-import.js and accepted by verify-gtm-import.js. Source templates keep API spelling. The serializer normalizes at the single boundary.

Envelope

    {
      "exportFormatVersion": 2,
      "exportTime": "2026-08-07T00:00:00Z",
      "containerVersion": {
        "path": "accounts/0/containers/0/versions/0",
        "accountId": "0",
        "containerId": "0",
        "containerVersionId": "0",
        "container": {
          "accountId": "0",
          "containerId": "0",
          "name": "GTM-TEST123",
          "publicId": "GTM-TEST123",
          "usageContext": ["WEB"],
          "fingerprint": "0"
        },
        "tag": [],
        "trigger": [],
        "variable": [],
        "builtInVariable": []
      }
    }

Notes: exportFormatVersion is 2. exportTime equals desired-state generated, never wall clock, for determinism. Placeholder ids are 0. Path is fixed. Container name equals public id. Public id comes from _metadata import_requirements public_id, format ^GTM-[A-Z0-9]+$. builtInVariable uses capital I and is omitted when empty.

Enum families, UPPER_SNAKE in output

Nested type, for parameter and condition and map and list entries:

    template to TEMPLATE, boolean to BOOLEAN, integer to INTEGER, list to LIST, map to MAP, tagReference to TAG_REFERENCE, triggerReference to TRIGGER_REFERENCE, equals to EQUALS, contains to CONTAINS, startsWith to STARTS_WITH, endsWith to ENDS_WITH, matchRegex to MATCH_REGEX, cssSelector to CSS_SELECTOR, urlMatches to URL_MATCHES, less to LESS, lessOrEquals to LESS_OR_EQUALS, greater to GREATER, greaterOrEquals to GREATER_OR_EQUALS.

Idempotent, UPPER passes through. Unknown halts serializer.

Trigger root type, triggers only:

    always to ALWAYS, pageview to PAGEVIEW, domReady to DOM_READY, windowLoaded to WINDOW_LOADED, click to CLICK, linkClick to LINK_CLICK, formSubmission to FORM_SUBMISSION, customEvent to CUSTOM_EVENT, historyChange to HISTORY_CHANGE, jsError to JS_ERROR, timer to TIMER, scrollDepth to SCROLL_DEPTH, youTubeVideo to YOU_TUBE_VIDEO, elementVisibility to ELEMENT_VISIBILITY, init to INIT, consentInit to CONSENT_INIT, serverPageview to SERVER_PAGEVIEW, triggerGroup to TRIGGER_GROUP.

Tag and variable root type stays lowercase template id, for example dest_ga and gaawe and v and c, byte unchanged.

Enum fields by name:

    tagFiringOption: unlimited to UNLIMITED, oncePerEvent to ONCE_PER_EVENT, oncePerLoad to ONCE_PER_LOAD.
    consentStatus: notSet to NOT_SET, notNeeded to NOT_NEEDED, needed to NEEDED.

A parameter whose key is consentStatus is a value, untouched. Only fields named tagFiringOption and consentStatus normalize.

Conditions

Every condition in filter and customEventFilter and autoEventFilter is binary. arg0 is a variable reference like {{Click Element}}. arg1 is the literal. Example linkClick CSS_SELECTOR with arg0 {{Click Element}} and arg1 form selector. Custom event uses {{_event}} in arg0.

Variables

User variables live in variable array. _event enclosed in double braces is intrinsic and never declared. Other double-brace references minus user names minus intrinsics must be built-in catalog keys, emitted as type and name entries in builtInVariable. Unknown gives UNRESOLVED_VARIABLE_REFERENCE.

Built-in catalog: Click Classes, Click Element, Click ID, Click Target, Click Text, Click URL, Event, Form Classes, Form Element, Form ID, Form Target, Form Text, Form URL, Page Hostname, Page Path, Page URL, Referrer.

Real-export extra fields, optional

Real GTM UI exports may carry fingerprint and accountId and containerId on resources and monitoringMetadata and tagManagerUrl and features and tagIds and formatValue. Verifier ignores them. Serializer never emits them.

See real-export gtm-container-import.json, a public recipe container with no client data, validated directly against envelope and enums and conditions and descriptor and references.
