One disagreement, on dropdown labels.

The merge says labels with fixed values underneath are proven by ContentEditor.tsx:2299-2316 and BlockKitFieldWidget.tsx:101-110. The editor does read `opt.value` and `opt.label`, but nothing shown gets a label into a field definition. The REST field schema declares `options: z.array(z.string())` for collection fields, block fields and sub-fields (api/schemas/schema.ts:82,104,297), and the docs describe `options` as "an array of allowed values" (field-types.mdx:239). BlockKitFieldWidget is the plugin Block Kit UI, not a content field. I found no place where a string option becomes a `{value, label}` pair, which is consistent with the field report seeing raw keys.

So "labels are avoidable" is a probe, not a fact: seed one select with `{value, label}` objects through `emdash seed --validate` and the REST schema path, and read the dropdown. Until it passes, the conversion uses readable values, as my 2a said. If it passes, B's version is better and mine is dropped.

No other disagreements. Conceded: #3476 is fixed by admin.astro:29, and 29 enabled locales is the right count.
