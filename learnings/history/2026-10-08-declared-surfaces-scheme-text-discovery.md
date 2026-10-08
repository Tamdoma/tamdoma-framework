# declared-surfaces-scheme-text-discovery

Date: 2026-10-08
Case: declared-surfaces-contrast check.repair, A N4.

Scheme discovery searches emitted HTML and CSS as raw text.

Evidence: measure-text-contrast.ts emittedSchemes uses DARK_MEDIA_PATTERN on every .css and .html. A literal prefers-color-scheme: dark in page content can request an extra dark measurement.

Disposition: Deferred because extra coverage does not certify an unmeasured rendition as passing. Promote if real emitted content causes an incorrect outcome or materially disrupts verification.

Learning: Raw-text scheme discovery can increase coverage from page prose; distinguish benign extra measurements from missed rendered schemes.
