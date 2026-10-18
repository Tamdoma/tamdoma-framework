# Field mapping: form to GHL contact fields

The form asks for four fields (the campaign `cta_goal`). The phone field from the standard table is left out, because the form is the only ask and the brief does not list a phone field.

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Required. Split on space |
| restaurant | companyName | Required |
| pos_system | pos_system (custom field) | Required. Options: Toast, Square, Clover |
| email | email | Required |
| page_url | page_url | Hidden, auto-filled |
| landing_url | landing_url | Hidden, auto-filled |
| utm_source | utm_source | Hidden, auto-filled |
| utm_medium | utm_medium | Hidden, auto-filled |
| utm_campaign | utm_campaign | Hidden, auto-filled |
| utm_term | utm_term | Hidden, auto-filled |
| utm_content | utm_content | Hidden, auto-filled |
