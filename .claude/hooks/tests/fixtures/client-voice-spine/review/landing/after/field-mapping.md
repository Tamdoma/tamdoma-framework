# Form Field Mapping: Free Month-End Close Review

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Required. Split on the first space: the first word goes to firstName, the rest goes to lastName. A single word goes to firstName only. |
| restaurant | companyName | Required. The restaurant whose books are reviewed. |
| POS system | custom field `pos_system` | Required. Dropdown: Toast, Square, Clover, Other. Create the custom field in GHL before launch. |
| email | email | Required. |

No phone field. The CTA collects four fields only.
