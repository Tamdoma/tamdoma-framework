// Builds the live-proof deliverable by running the documented planning steps
// as written: goal-to-gtm.md for the goals form_submission and phone_click,
// generate-desired-state.md Steps 3 (native_tags), 4, 5 and 6, then the
// write-deliverables/execute-run serializer command. Called once per label set:
//   bun live-fixture.ts <deliverable-dir> <measurement-id> <gtm-public-id> <ga4-property-id> <lead-label> <phone-label>
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";

const SKILL = "/home/ivan/.akrogon/worktrees/framework/native-ads-tags/.claude/skills/arch-create-analytics-config";

type JsonObject = { [key: string]: unknown };

const template = (key: string, value: string): JsonObject => ({ type: "template", key, value });

const [dir, measurementId, gtmPublicId, propertyId, leadLabel, phoneLabel] = process.argv.slice(2);
if (!dir || !measurementId || !gtmPublicId || !propertyId || !leadLabel || !phoneLabel) {
  console.error("usage: bun live-fixture.ts <dir> <measurement-id> <gtm-public-id> <ga4-property-id> <lead-label> <phone-label>");
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });

const record = {
  method: "native_tags" as const,
  conversion_id: "AW-000000000",
  labels: { generate_lead: leadLabel, phone_call: phoneLabel },
  source: "live proof of the native-ads-tags leaf, placeholder conversion ID",
};
const digitsOnly = record.conversion_id.replace(/^AW-/, "");

// --- _shared/subroutines/mapping/goal-to-gtm.md ---
// Step 1a/1b: baseline all-pages trigger first, GA4 destination tag first.
const triggers: JsonObject[] = [{ name: "Pageview - All Pages", type: "pageview" }];
const tags: JsonObject[] = [
  {
    name: "GA4 - Config",
    type: "dest_ga",
    parameter: [template("destinationId", measurementId)],
    firingTriggerId: ["__TRIGGER_REF__all_pages__"],
  },
];
const conversions: string[] = [];
const variables: JsonObject[] = [];

// Goal form_submission -> generate_lead (goal-event-mapping row; conversion default true).
triggers.push({
  name: "Dom Ready - Thank You - Contact Form",
  type: "domReady",
  filter: [
    { type: "matchRegex", parameter: [template("arg0", "{{Page Path}}"), template("arg1", "^/thank-you/?$")] },
    { type: "contains", parameter: [template("arg0", "{{Page URL}}"), template("arg1", "form=")] },
  ],
});
// Trigger refs resolve by index below (Step 4); goal triggers get goal_<index>.
tags.push({
  name: "GA4 - generate_lead",
  type: "gaawe",
  parameter: [
    template("measurementIdOverride", measurementId),
    template("eventName", "generate_lead"),
    {
      type: "list",
      key: "eventSettingsTable",
      list: [
        { type: "map", map: [template("parameter", "form_name"), template("parameterValue", "{{dlv - form_name}}")] },
        { type: "map", map: [template("parameter", "form_location"), template("parameterValue", "{{dlv - form_location}}")] },
      ],
    },
  ],
  firingTriggerId: ["__TRIGGER_REF__goal_1__"],
  tagFiringOption: "oncePerEvent",
});
conversions.push("generate_lead");
for (const name of ["form_name", "form_location"]) {
  variables.push({
    name: `dlv - ${name}`,
    type: "v",
    parameter: [
      { type: "integer", key: "dataLayerVersion", value: "2" },
      { type: "boolean", key: "setDefaultValue", value: "false" },
      template("name", name),
    ],
  });
}

// Goal phone_click -> phone_call, Click - Just Links, default selector a[href^="tel:"], conversion true.
triggers.push({
  name: "Link Click - Phone Call",
  type: "linkClick",
  filter: [
    { type: "cssSelector", parameter: [template("arg0", "{{Click Element}}"), template("arg1", 'a[href^="tel:"]')] },
  ],
  waitForTags: { type: "boolean", value: "false" },
  checkValidation: { type: "boolean", value: "false" },
});
tags.push({
  name: "GA4 - phone_call",
  type: "gaawe",
  parameter: [template("measurementIdOverride", measurementId), template("eventName", "phone_call")],
  firingTriggerId: ["__TRIGGER_REF__goal_2__"],
});
conversions.push("phone_call");

// --- generate-desired-state.md Step 3 (native_tags only) ---
const configTemplate = JSON.parse(fs.readFileSync(path.join(SKILL, "kit/gtm-templates/google-ads-config-tag.json"), "utf8")) as JsonObject;
const linkerTemplate = JSON.parse(fs.readFileSync(path.join(SKILL, "kit/gtm-templates/google-ads-linker-tag.json"), "utf8")) as JsonObject;
const awctTemplate = fs.readFileSync(path.join(SKILL, "kit/gtm-templates/google-ads-conversion-tag.json"), "utf8");

const stripNotes = (resource: JsonObject): JsonObject => {
  const copy = { ...resource };
  delete copy._notes;
  return copy;
};

// 1. Config tag first.
const configTag = stripNotes(configTemplate);
((configTag.parameter as JsonObject[])[0] as { value: string }).value = record.conversion_id;
tags.push(configTag);

// 2. Conversion Linker second, parameter stays the explicit empty array.
tags.push(stripNotes(linkerTemplate));

// 3. One conversion tag per label in label order, trigger copied verbatim.
for (const [eventName, label] of [
  ["generate_lead", record.labels.generate_lead],
  ["phone_call", record.labels.phone_call],
] as const) {
  const gaawe = tags.find(
    (tag) =>
      tag.type === "gaawe" &&
      (tag.parameter as JsonObject[]).some((parameter) => parameter.key === "eventName" && parameter.value === eventName),
  );
  if (gaawe === undefined) {
    console.error(`ADS_EVENT_MISSING: no gaawe tag for "${eventName}"`);
    process.exit(1);
  }
  const conversionTag = stripNotes(
    JSON.parse(
      awctTemplate
        .replaceAll("__EVENT_NAME__", eventName)
        .replaceAll("__CONVERSION_ID_DIGITS__", digitsOnly)
        .replaceAll("__CONVERSION_LABEL__", label),
    ) as JsonObject,
  );
  conversionTag.firingTriggerId = [...(gaawe.firingTriggerId as string[])];
  tags.push(conversionTag);
}

// --- generate-desired-state.md Step 4/5: assign _trigger_ref on every
// trigger, then validate every tag's trigger placeholder resolves.
const triggerRefs = new Set<string>();
triggers.forEach((trigger, index) => {
  const ref = trigger.name === "Pageview - All Pages" ? "all_pages" : `goal_${index}`;
  trigger._trigger_ref = ref;
  triggerRefs.add(ref);
});
for (const tag of tags) {
  for (const firing of tag.firingTriggerId as string[]) {
    const match = /^__TRIGGER_REF__(.+)__$/.exec(firing);
    if (match !== null && !triggerRefs.has(match[1])) {
      console.error(`INVALID_TRIGGER_REF: Tag "${tag.name}" references unknown trigger ref "${match[1]}"`);
      process.exit(1);
    }
  }
}

// --- Step 6: desired-state object (apply-elected: no import_requirements carrier).
const triggerRefDetails = Object.fromEntries(
  triggers.map((trigger, index) => {
    const ref = trigger.name === "Pageview - All Pages" ? "all_pages" : `goal_${index}`;
    return [ref, { name: trigger.name, index }];
  }),
);
const desiredState = {
  $schema: "gtm-desired-state-v1",
  generated: new Date().toISOString(),
  project_slug: "tamdoma-test-948",
  mode: "apply",
  measurement_id: measurementId,
  triggers,
  tags,
  variables,
  conversions,
  _metadata: {
    goals_processed: 2,
    clarity_enabled: false,
    trigger_refs: triggerRefDetails,
    // declined-import.md Step 4: the fidelity carrier on both arms.
    import_requirements: { applicable: true, clarity_enabled: false, public_id: gtmPublicId },
  },
};

// security-hints Steps 1–3 and 5 for this GTM, GA4, no-Clarity record.
const hints = fs.readFileSync(path.join(SKILL, "subroutines/output/security-hints.md"), "utf8");
const nativeAdsHints = hints.slice(hints.indexOf("### Step 5:"), hints.indexOf("### Step 6:"));
const includeAds = nativeAdsHints.includes(`IF google_ads.method == "${record.method}":`);
const applicableHints = hints.slice(hints.indexOf("### Step 1:"), hints.indexOf("### Step 4:")) + (includeAds ? nativeAdsHints : "");
const contributionRows = [...applicableHints.matchAll(/directive: '([a-z-]+)',\s*source: '([^']+)',\s*request_kind: '([a-z]+)'/g)];
const security = [
  "security:",
  "  csp_contributions:",
  ...contributionRows.flatMap(([, directive, source, kind]) => [
    "    - producer: analytics",
    "      origin: analytics-config",
    `      directive: ${directive}`,
    `      source: ${JSON.stringify(source)}`,
    `      request_kind: ${kind}`,
    "      applicability: production",
  ]),
  "  csp_posture:",
  "    script_src_inline: true",
  "    style_src_inline: true",
].join("\n");

// write-deliverables Step 2 persists the security-hints output.
fs.writeFileSync(path.join(dir, "gtm-desired-state.json"), JSON.stringify(desiredState, null, 2));
fs.writeFileSync(
  path.join(dir, "analytics-config.yaml"),
  `container:\n  type: gtm\ngoals:\n  - name: Contact Form\n    goal_type: form_submission\n  - name: Phone Call\n    goal_type: phone_click\n${security}\n`,
);
fs.writeFileSync(
  path.join(dir, "analytics-apply-branch.json"),
  JSON.stringify(
    {
      $schema: "analytics-apply-branch-v1",
      decision: "apply-elected",
      mode: "apply",
      api_mode: "enabled",
      existing_targets: {
        gtm_container_public_id: gtmPublicId,
        ga4_measurement_id: measurementId,
        ga4_property_id: propertyId,
      },
    },
    null,
    2,
  ),
);
fs.writeFileSync(path.join(dir, "live-integrations.yaml"), `google_ads:\n  method: native_tags\n  conversion_id: "${record.conversion_id}"\n  labels:\n    generate_lead: "${leadLabel}"\n    phone_call: "${phoneLabel}"\n  source: "${record.source}"\n`);

// --- write-deliverables Step 4 / execute-run Step 3b: the serializer command, verbatim.
execFileSync(
  "node",
  [path.join(SKILL, "scripts/serialize-gtm-import.js"), "--desired-state", path.join(dir, "gtm-desired-state.json"), "--output", path.join(dir, "gtm-container-import.json")],
  { stdio: "inherit" },
);

// execute-run Step 3b: verify before any Google call.
execFileSync("node", [path.join(SKILL, "scripts/verify-gtm-import.js"), "--deliverable-dir", dir], { stdio: "inherit" });

console.log(JSON.stringify({ deliverable: dir, conversions, labels: record.labels }));
