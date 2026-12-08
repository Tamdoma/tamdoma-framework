# Field Mapping: form to GHL contact fields

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Required. Split on space |
| restaurant | companyName | Required |
| pos_system | pos_system | Required. Custom contact field. Toast, Square or Clover |
| email | email | Required |
| page_url | page_url | Hidden, auto-filled |
| landing_url | landing_url | Hidden, auto-filled |
| utm_source | utm_source | Hidden, auto-filled |
| utm_medium | utm_medium | Hidden, auto-filled |
| utm_campaign | utm_campaign | Hidden, auto-filled |
| utm_term | utm_term | Hidden, auto-filled |
| utm_content | utm_content | Hidden, auto-filled |

The form has no phone field, so the phone mapping is not used.
