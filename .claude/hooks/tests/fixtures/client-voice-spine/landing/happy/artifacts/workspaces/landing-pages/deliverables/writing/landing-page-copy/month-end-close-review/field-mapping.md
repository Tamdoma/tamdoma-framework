# Field Mapping

Form fields to GHL contact fields. The form has four fields and all four are required.

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Required. Split on the first space. Text after the first space goes to lastName. A single word goes to firstName. |
| restaurant | companyName | Required. |
| POS system | Custom field `pos_system` | Required. Create the custom field in GHL. Accept any POS name. |
| email | email | Required. |

The form does not collect a phone number, so no phone mapping exists.
