# Field Mapping

Form: Free month-end close review. Submit action: form submit.

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Required. Split on the first space. If there is no space, lastName stays empty. |
| restaurant | companyName | Required. |
| pos_system | Custom field `pos_system` | Required. Select with fixed options: Toast, Square, Clover. Create the custom field in GHL before launch. |
| email | email | Required. |

Fields the form does not collect: phone.
