# Field Mapping: Free Month-End Close Review Form

Visible fields match the campaign brief's `cta_goal`: form submit (name, restaurant, POS system, email). The brief has no phone field, so none is mapped.

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Required. Split on space |
| restaurant | companyName | Required |
| pos_system | pos_system (custom field) | Required. Create the custom field in GHL |
| email | email | Required |
| page_url | page_url | Hidden, auto-filled |
| landing_url | landing_url | Hidden, auto-filled |
| utm_source | utm_source | Hidden, auto-filled |
| utm_medium | utm_medium | Hidden, auto-filled |
| utm_campaign | utm_campaign | Hidden, auto-filled |
| utm_term | utm_term | Hidden, auto-filled |
| utm_content | utm_content | Hidden, auto-filled |
