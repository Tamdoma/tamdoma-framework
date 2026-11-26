const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// phone-chrome-fit D9/D10, package-desktop-nav D6/D9: the rubric's measured
// state rules as code — the cross-check and the reviewer run one rule.
// Returns failure strings; a "missing field: <name>" entry names a required
// measured field absent from the capture (a recapture condition, not a judged
// defect). header_fit is width-polymorphic: at 1024 and wider the desktop
// contract judges form/wrapped/overflow_px with links required
// and rows carried as a diagnostic; the brand/toggle fields are the phone
// shape; word-split-judged D5: broken_labels is judged at every width (it
// ends each branch so the gate's first-missing-field names keep their order).
// grouped-site-nav D6: nav_groups rides the desktop header widths and
// judges groups/overflow_px/hidden_links.
export function measuredStateFailures(
  state: "menu-open" | "header" | "nav-groups",
  measured: Record<string, unknown>,
  width: number,
): string[] {
  const failures: string[] = [];
  const missing = (field: string): void => {
    failures.push(`missing field: ${field}`);
  };
  const flag = (value: unknown, field: string): void => {
    if (value === undefined) missing(field);
    else if (value !== true) failures.push(`${field} is ${JSON.stringify(value)}`);
  };
  const zero = (value: unknown, field: string): void => {
    if (value === undefined) missing(field);
    else if (value !== 0) failures.push(`${field} is ${JSON.stringify(value)}`);
  };
  if (state === "menu-open") {
    flag(measured.open, "open");
    if (measured.controls === undefined) missing("controls");
    else if (typeof measured.controls !== "number" || measured.controls < 1) {
      failures.push(`controls is ${JSON.stringify(measured.controls)}`);
    }
    flag(measured.last_link_visible, "last_link_visible");
    const closes = isRecord(measured.closes) ? measured.closes : undefined;
    const tap = isRecord(closes?.tap) ? (closes as { tap: Record<string, unknown> }).tap : undefined;
    flag(tap?.closed, "closes.tap.closed");
    flag(tap?.focus_on_toggle, "closes.tap.focus_on_toggle");
    const jsOff = isRecord(measured.js_off) ? measured.js_off : undefined;
    flag(jsOff?.opens, "js_off.opens");
    flag(jsOff?.closes, "js_off.closes");
    return failures;
  }
  if (state === "nav-groups") {
    if (measured.groups === undefined) missing("groups");
    else if (typeof measured.groups !== "number" || measured.groups < 0) {
      failures.push(`groups is ${JSON.stringify(measured.groups)}`);
    }
    zero(measured.overflow_px, "overflow_px");
    zero(measured.hidden_links, "hidden_links");
    return failures;
  }
  if (width >= 1024) {
    if (measured.form === undefined) missing("form");
    else if (measured.form === "none" || measured.form === "both") {
      failures.push(`form is ${JSON.stringify(measured.form)}`);
    }
    if (measured.wrapped === undefined) missing("wrapped");
    else if (measured.wrapped === true) failures.push("wrapped is true");
    zero(measured.overflow_px, "overflow_px");
    if (measured.links === undefined) missing("links");
    zero(measured.broken_labels, "broken_labels");
    return failures;
  }
  if (measured.brand_clipped === undefined) missing("brand_clipped");
  else if (measured.brand_clipped === true) failures.push("brand_clipped is true");
  if (measured.brand_text === undefined) missing("brand_text");
  if (measured.clip_ancestors === undefined) missing("clip_ancestors");
  zero(measured.overflow_x_px, "overflow_x_px");
  flag(measured.toggle_visible, "toggle_visible");
  zero(measured.broken_labels, "broken_labels");
  return failures;
}
