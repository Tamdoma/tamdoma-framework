import { describe, test } from 'bun:test';
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const Ajv2020 = require("ajv/dist/2020");

const {
  BODY_LINK_SENTINEL,
  CANONICAL_PAGE_KINDS,
  assertCanonicalPageKind,
  assertClaimBindings,
  assertClientLinkSourceParity,
  assertFieldClaimCoverage,
  assertTopicBindings,
  assertNoCrossLinks,
  assertNoDilutorCollision,
  assertNoSilentlyDroppedClientLinks,
  assertRefusalsRenderingMatches,
  bodyLinks,
  buildPageProperNounAllowlist,
  buildReviewProperNounAllowlist,
  canonicalJson,
  DRIFT_HALT_CODES,
  loadProvidersDossier,
  probeRefusalFromResponse,
  detectDrift,
  derivePageSeed,
  effectiveClientAnchor,
  extractPageSubjectEntities,
  injectClientLink,
  nextFailedContentDir,
  normalizeSuppliedFacts,
  parseMarkdownDocument,
  rankItems,
  refusalPolicyAction,
  renderRefusals,
  runReviewPageChecks,
  serializeMarkdownDocument,
  sha256,
  unknownProperNoun
} = require("../scripts/content-weaver-contract.ts");
const { haltContentDir } = require("../scripts/halt-handler.ts");

const root = process.cwd();
const skillDir = path.join(root, ".claude", "skills", "write-satellite-content");
const recordedBodiesDir = path.join(skillDir, "test", "fixtures", "bodies");

function readJson(relativePath: string) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

test("skill scaffold catalog lists exactly the subroutine files on disk", () => {
  const skill = fs.readFileSync(path.join(skillDir, "SKILL.md"), "utf8");
  const catalogued = [...skill.matchAll(/\| `([^`]+)` \|/g)].map((match) => match[1]).sort();
  const onDisk: string[] = [];
  for (const partition of fs.readdirSync(path.join(skillDir, "subroutines"))) {
    for (const file of fs.readdirSync(path.join(skillDir, "subroutines", partition))) {
      if (file.endsWith(".md")) onDisk.push(`${partition}/${file.slice(0, -3)}`);
    }
  }
  assert.deepEqual(catalogued, onDisk.sort());
});

test("shared schemas and satellite-network config example validate", () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const pairs = [
    [
      ".claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json",
      ".claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json"
    ],
    [
      ".claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json",
      ".claude/workspaces/seo/satellite-network/examples/satellite-network-config.local-qa.example.json"
    ],
    [
      ".claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json",
      ".claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json"
    ]
  ];
  const validators = new Map();
  const validatorFor = (schemaPath: string) => {
    if (!validators.has(schemaPath)) validators.set(schemaPath, ajv.compile(readJson(schemaPath)));
    return validators.get(schemaPath);
  };
  for (const [schemaPath, dataPath] of pairs) {
    const validate = validatorFor(schemaPath);
    assert.equal(validate(readJson(dataPath)), true, `${dataPath}: ${JSON.stringify(validate.errors)}`);
  }
  const satelliteNetworkSchemaValidate = validatorFor(".claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json");
  const invalidDistribution = readJson(".claude/workspaces/seo/satellite-network/examples/satellite-network-config.local-qa.example.json");
  invalidDistribution.strategy.site_type_distribution.local_qa = 0;
  assert.equal(satelliteNetworkSchemaValidate(invalidDistribution), false, "local_qa distribution must be at least the local_qa sites[] count");

  const withSuppliedFacts = readJson(".claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json");
  withSuppliedFacts.sites[1].supplied_facts = { author_name: "Dana Ruiz" };
  assert.equal(satelliteNetworkSchemaValidate(withSuppliedFacts), true, `site supplied_facts: ${JSON.stringify(satelliteNetworkSchemaValidate.errors)}`);
  const unknownSubKey = readJson(".claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json");
  unknownSubKey.sites[1].supplied_facts = { author_name: "Dana Ruiz", credentials: "RN" };
  assert.equal(satelliteNetworkSchemaValidate(unknownSubKey), false, "supplied_facts must reject unknown sub-keys");
  const emptyValue = readJson(".claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json");
  emptyValue.sites[1].supplied_facts = { background: "" };
  assert.equal(satelliteNetworkSchemaValidate(emptyValue), false, "supplied_facts must reject empty-string values");
});

test("canonical page kinds stay lockstep with sitemap enum and contact has no host", () => {
  const sitemapSchema = readJson(".claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json");
  const liveKinds = sitemapSchema.properties.pages.items.properties.page_kind.enum;
  assert.deepEqual(CANONICAL_PAGE_KINDS, liveKinds);
  const anatomy = readJson(".claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json");
  assert.deepEqual(Object.keys(anatomy.page_kinds), liveKinds);
  assert.throws(() => assertCanonicalPageKind("service-city"), /PAGE_KIND_ALIAS_REJECTED/);
});

test("frontmatter schema kind enum matches canonical page kinds and validates question_detail", () => {
  const schema = readJson(".claude/skills/write-satellite-content/data/page-frontmatter.schema.json");
  assert.deepEqual(schema.properties.kind.enum, [...CANONICAL_PAGE_KINDS]);
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(schema);
  const frontmatter = {
    slug: "why-short-cycling",
    kind: "question_detail",
    _schema_version: "2.0.0",
    title: "Why Short Cycling Happens",
    meta_description: "Why short cycling happens and how to fix it.",
    schema_payload_path: "03-schema/why-short-cycling.json",
    url_path: "/questions/why-short-cycling",
    _weaver_seed: "seed",
    _weaver_skill_version: "0.1.0",
    _weave_run_id: "run-1"
  };
  assert.equal(validate(frontmatter), true, JSON.stringify(validate.errors));
  assert.equal(Object.prototype.hasOwnProperty.call(frontmatter, "placed_links"), false);
});

test("all canonical page-kind subroutines preserve canonical fixture expectations", () => {
  for (const kind of CANONICAL_PAGE_KINDS) {
    const subroutine = fs.readFileSync(path.join(skillDir, "subroutines", "targeted", `page-kind-${kind}.md`), "utf8");
    assert.equal(
      subroutine.includes("dilutor_placeholder_count") || subroutine.includes("dilutor_link_count"),
      true,
      `${kind}: dilutor count`
    );
    // writer-page-headings: templates never ask for a body H1 (the
    // renderer's hero h1 prints the planned title) and carry the
    // reader-heading line. The former section-name and body-link-host-id
    // asserts were deleted as false expectations under the new contract;
    // heading quality is judged by rendered review, not a blacklist (F3).
    assert.equal(/\bH1\b/.test(subroutine), false, `${kind}: body H1 ask`);
    assert.equal(subroutine.includes("written for the reader"), true, `${kind}: reader-heading line`);
    // Every kind states the sentinel contract: an emit rule for kinds that
    // host, a never-host rule for kinds that do not — the token appears in
    // both shapes.
    assert.equal(subroutine.includes("[[BODY_LINK_HOST]]"), true, kind);
  }
});

test("contact writer instructions carry no no-reply part and keep the no-invented-contact rule", () => {
  const subroutine = fs.readFileSync(path.join(skillDir, "subroutines", "targeted", "page-kind-contact.md"), "utf8");
  assert.equal(/no.?reply/i.test(subroutine), false, "contact subroutine: no-reply wording removed");
  assert.equal(/reach.?note/i.test(subroutine), false, "contact subroutine: reach-note removed");
  assert.equal(subroutine.includes("No invented phone, street address, email, or map location"), true, "contact subroutine: no-invented-contact rule stays");
});

// writer-part-lists: anatomy no longer carries section or host fields, so
// generated bodies are four generic reader-headed sections sized to the kind's
// word band; the sentinel belongs only to kinds whose subroutine does not
// state a never-host rule.
function fixtureBodyForKind(kind: string, anatomy: any): string {
  const contract = anatomy.page_kinds[kind];
  const subroutine = fs.readFileSync(path.join(skillDir, "subroutines", "targeted", `page-kind-${kind}.md`), "utf8");
  const bodySentinel = neverHostsBodyLink(subroutine) ? "" : "\n[[BODY_LINK_HOST]]\n";
  const dilutorCount = contract.dilutor_placeholder_count_range.min;
  const dilutors = Array.from({ length: dilutorCount }, (_value, index) => `[Dilutor ${index + 1}](https://authority.example/d-${index + 1})`).join("\n");
  const sectionCount = 4;
  const wordsPerSection = Math.ceil(contract.target_word_count_band.min / sectionCount);
  return [
    ...Array.from({ length: sectionCount }, (_value, index) => `## Part ${index + 1}\n${Array.from({ length: wordsPerSection }, () => "plain").join(" ")}`),
    bodySentinel,
    dilutors
  ].join("\n\n");
}

function neverHostsBodyLink(subroutine: string): boolean {
  return /never host|hosts no body|no body (client )?link/i.test(subroutine);
}

function validateGeneratedBodyForKind(kind: string, body: string, anatomy: any): void {
  const contract = anatomy.page_kinds[kind];
  const subroutine = fs.readFileSync(path.join(skillDir, "subroutines", "targeted", `page-kind-${kind}.md`), "utf8");
  assert.equal(/^# /m.test(body), false, `${kind}: body H1`);
  const sentinelCount = body.split(BODY_LINK_SENTINEL).length - 1;
  assert.equal(sentinelCount <= 1, true, `${kind}: sentinel max`);
  assert.equal(neverHostsBodyLink(subroutine) ? sentinelCount === 0 : sentinelCount <= 1, true, `${kind}: sentinel rule`);
  const dilutorCount = [...body.matchAll(/\[[^\]]*\]\([^)]*\)/g)].length;
  const range = contract.dilutor_placeholder_count_range;
  assert.equal(dilutorCount >= range.min, true, `${kind}: dilutor min`);
  assert.equal(dilutorCount <= range.max, true, `${kind}: dilutor max`);
  const wordCount = body.split(/\s+/).filter((word: string) => /^[a-z0-9-]+$/i.test(word)).length;
  assert.equal(wordCount >= contract.target_word_count_band.min, true, `${kind}: word min`);
  assert.equal(wordCount <= contract.target_word_count_band.max + 8, true, `${kind}: word max`);
}

test("per-kind structural validation exercises every canonical generator anatomy", () => {
  const anatomy = readJson(".claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json");
  for (const kind of CANONICAL_PAGE_KINDS) {
    validateGeneratedBodyForKind(kind, fixtureBodyForKind(kind, anatomy), anatomy);
  }
});

test("cross_links non-empty hard-halts instead of silently dropping links", () => {
  assert.throws(() => assertNoCrossLinks([{
    slug: "alpha",
    page_kind: "service",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "footer" },
    cross_links: [{ target_site_id: "site-2" }]
  }]), /CROSS_LINKS_NOT_SUPPORTED_V1: alpha/);
});

test("client links use sentinel-or-refuse contract", () => {
  const page = {
    slug: "service",
    page_kind: "service",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
    cross_links: []
  };
  const placed = injectClientLink(`Helpful paragraph ${BODY_LINK_SENTINEL}.`, page);
  assert.equal(placed.refusal, null);
  assert.match(placed.body, /\[Client\]\(https:\/\/client\.example\)/);
  const refused = injectClientLink("Helpful paragraph without host.", page);
  assert.equal(refused.refusal.reason, "no_natural_host");
  assert.throws(() => injectClientLink(`${BODY_LINK_SENTINEL} and ${BODY_LINK_SENTINEL}`, page), /MULTIPLE_BODY_LINK_HOSTS_EMITTED/);
});

test("pages without a body client link emit nothing and never append a footer", () => {
  const unlinked = injectClientLink(`Home body ${BODY_LINK_SENTINEL}.`, {
    slug: "home",
    page_kind: "home",
    cross_links: []
  });
  assert.deepEqual(unlinked, { body: `Home body ${BODY_LINK_SENTINEL}.`, refusal: null });
  // A footer-position link is renderer-owned (0.2.0 site_placement); the
  // writer emits nothing for it, so no authored <footer> is ever appended.
  const footerPlaced = injectClientLink("Home body.", {
    slug: "home",
    page_kind: "home",
    client_link: {
      url: `https://client.example/path?amp=1&quote="double"`,
      anchor_type: "branded",
      anchor_text: `Client & <Best> "Quoted"`,
      position: "footer"
    },
    cross_links: []
  });
  assert.deepEqual(footerPlaced, { body: "Home body.", refusal: null });
});

test("effectiveClientAnchor returns phrased draft text only for partial_match", () => {
  const partial = { url: "https://client.example", anchor_type: "partial_match", anchor_text: "planned anchor", position: "body" as const };
  const branded = { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" as const };
  assert.equal(effectiveClientAnchor(partial, "phrased anchor text"), "phrased anchor text");
  assert.equal(effectiveClientAnchor(partial), "planned anchor");
  assert.equal(effectiveClientAnchor(branded, "phrased anchor text"), "Client");
});

test("client-link source parity covers body links, phrased text, and skips link-less pages", () => {
  const footerPage = {
    slug: "home",
    page_kind: "home",
    client_link: { url: "https://client.example/?a=1&b=2", anchor_type: "branded", anchor_text: "Client & Co", position: "footer" },
    cross_links: []
  };
  const bodyPage = {
    slug: "service",
    page_kind: "service",
    client_link: { url: "https://client.example/service", anchor_type: "partial_match", anchor_text: "Client service", position: "body" },
    cross_links: []
  };
  const unlinkedPage = { slug: "about", page_kind: "about", cross_links: [] };
  const bodySource = injectClientLink(`Service body ${BODY_LINK_SENTINEL}.`, bodyPage).body;
  assertClientLinkSourceParity([footerPage, bodyPage, unlinkedPage], { home: "Home body.", service: bodySource, about: "About body." }, []);
  // Parity compares against the phrased draft text when the evidence draft
  // carries one for a partial_match link.
  const phrasedSource = "Service body [phrased crew anchor](https://client.example/service).";
  assert.throws(
    () => assertClientLinkSourceParity([bodyPage], { service: phrasedSource }, []),
    /CLIENT_LINK_SOURCE_MISMATCH: service/
  );
  assertClientLinkSourceParity([bodyPage], { service: phrasedSource }, [], { service: "phrased crew anchor" });
  assert.throws(
    () => assertClientLinkSourceParity([bodyPage], { service: "Service body without a host." }, []),
    /CLIENT_LINK_SOURCE_MISMATCH: service/
  );
  assert.throws(
    () => assertClientLinkSourceParity([bodyPage], { service: `Service body ${BODY_LINK_SENTINEL}.` }, []),
    /BODY_LINK_SENTINEL_NOT_REPLACED: service/
  );
  assertClientLinkSourceParity([bodyPage], { service: "Service body without a host." }, [{
    page_slug: "service",
    planned_anchor: "Client service",
    planned_position: "body",
    planned_target_url: "https://client.example/service",
    reason: "no_natural_host",
    candidate_section_excerpt: "",
    probe_response: null,
    weaver_recommended_action: "Replan."
  }]);
});

test("silently-dropped checks skip pages without a planned body link", () => {
  const unlinkedPage = { slug: "about", page_kind: "about", cross_links: [] };
  const footerPage = {
    slug: "home",
    page_kind: "home",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "footer" },
    cross_links: []
  };
  assertNoSilentlyDroppedClientLinks([unlinkedPage, footerPage], { about: [], home: [] }, []);
});

test("10-page happy path places every planned body link with no refusals", () => {
  const pages = Array.from({ length: 10 }, (_value, index) => ({
    slug: `page-${index + 1}`,
    page_kind: "service",
    client_link: {
      url: "https://client.example",
      anchor_type: "branded",
      anchor_text: `Client ${index + 1}`,
      position: "body"
    },
    cross_links: []
  }));
  const manifestLinksBySlug: Record<string, Array<{ kind: string }>> = {};
  const refusals = [];
  for (const page of pages) {
    const result = injectClientLink(`Paragraph ${BODY_LINK_SENTINEL}.`, page);
    assert.equal(result.refusal, null);
    manifestLinksBySlug[page.slug] = [{ kind: "client" }];
  }
  assertNoSilentlyDroppedClientLinks(pages, manifestLinksBySlug, refusals);
});

test("body-link refusal policy modes map to halt or continue", () => {
  assert.equal(refusalPolicyAction("halt", 1), "halt");
  assert.equal(refusalPolicyAction("warn", 1), "continue");
  assert.equal(refusalPolicyAction("operator_override", 1), "halt");
  assert.equal(refusalPolicyAction("halt", 0), "continue");
});

test("contact no-host refusal fixture records refusal and policy behavior", () => {
  const page = {
    slug: "contact",
    page_kind: "contact",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
    cross_links: []
  };
  const result = injectClientLink("Contact us during office hours.", page);
  assert.equal(result.refusal.reason, "no_natural_host");
  assert.equal(refusalPolicyAction("halt", 1), "halt");
  assert.equal(refusalPolicyAction("warn", 1), "continue");
  assert.equal(refusalPolicyAction("operator_override", 1), "halt");
});

test("anchor-text probe NO response produces anchor mismatch refusal", () => {
  const refusal = probeRefusalFromResponse({
    slug: "service",
    page_kind: "service",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
    cross_links: []
  }, "A local recommendation paragraph.", "NO: anchor topic does not match the host paragraph.");
  assert.equal(refusal.reason, "anchor_text_mismatch");
  assert.equal(probeRefusalFromResponse({
    slug: "service",
    page_kind: "service",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
    cross_links: []
  }, "A local recommendation paragraph.", "YES: compatible."), null);
});

test("dilutor ledger collision halts the dry run", () => {
  assert.throws(() => assertNoDilutorCollision(["https://authority.example/one"], ["https://authority.example/one"]), /DILUTOR_URL_COLLISION/);
});

test("front matter read and write are deterministic and keep placed_links out", () => {
  const serialized = serializeMarkdownDocument({
    slug: "service",
    kind: "service",
    title: "Service",
    meta_description: "Service description",
    schema_payload_path: "03-schema/service.json",
    _weaver_seed: "seed",
    _weaver_skill_version: "0.1.0",
    _weave_run_id: "run-1"
  }, "Body\n\n---\n\nHorizontal rule stays in the body.");
  const parsed = parseMarkdownDocument(serialized);
  assert.equal(parsed.frontmatter.slug, "service");
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.frontmatter, "placed_links"), false);
  assert.match(parsed.body, /Horizontal rule stays in the body/);
  assert.equal(serialized, serializeMarkdownDocument(parsed.frontmatter, parsed.body));
});

test("refusals renderer is sorted and byte-stable", () => {
  const refusals = [
    {
      page_slug: "z-page",
      planned_anchor: "Zed",
      planned_position: "body",
      planned_target_url: "https://client.example/z",
      reason: "no_natural_host",
      candidate_section_excerpt: "",
      probe_response: null,
      weaver_recommended_action: "Review."
    },
    {
      page_slug: "a-page",
      planned_anchor: "Alpha",
      planned_position: "body",
      planned_target_url: "https://client.example/a",
      reason: "anchor_text_mismatch",
      candidate_section_excerpt: "Excerpt",
      probe_response: "NO: mismatch",
      weaver_recommended_action: "Re-plan."
    }
  ];
  const first = renderRefusals(refusals);
  const second = renderRefusals(refusals);
  assert.equal(first, second);
  assert.equal(first.indexOf("## a-page") < first.indexOf("## z-page"), true);
  assert.equal(renderRefusals([]), "");
  assertRefusalsRenderingMatches(refusals, first);
  assert.throws(() => assertRefusalsRenderingMatches(refusals, `${first}\nchanged`), /REFUSALS_RENDERING_DRIFT/);
});

test("page seed changes when persona hash changes", () => {
  const common = {
    site_id: "site-1",
    page_slug: "service",
    sitemap_page_hash: "sitemap",
    link_plan_page_hash: "link-plan",
    dilutors_page_hash: "dilutors",
    weaver_skill_version: "0.1.0",
    model_id: "claude-opus-4-7",
    network_seed: "network"
  };
  assert.notEqual(
    derivePageSeed({ ...common, persona_content_hash: "persona-a" }),
    derivePageSeed({ ...common, persona_content_hash: "persona-b" })
  );
});

test("normalizeSuppliedFacts maps undefined and {} to absent, keeps populated objects", () => {
  assert.equal(normalizeSuppliedFacts(undefined), undefined);
  assert.equal(normalizeSuppliedFacts({}), undefined);
  const facts = { author_name: "Dana Ruiz", narrator_headcount: "two reviewers", background: "Ten years" };
  assert.equal(normalizeSuppliedFacts(facts), facts);
  const partial = { background: "Local homeowner" };
  assert.equal(normalizeSuppliedFacts(partial), partial);
});

test("author name joins the review allowlist only when nonblank", () => {
  const geography = {
    target_city: "Tucson",
    providers: [{
      name: "Sunward Air",
      website: { value: "https://sunward.example", source_url: "https://s.example", observed_at: "2026-09-01" },
      city: { value: "Tucson", source_url: "https://s.example", observed_at: "2026-09-01" },
      google_rating: null,
      google_review_count: null,
      facts: []
    }],
    ranking: { criterion: "google_rating", direction: "desc", evidence: [], order: ["Sunward Air"] }
  };
  const base = buildReviewProperNounAllowlist(geography, {});
  const withAuthor = buildReviewProperNounAllowlist(geography, {}, { author_name: "Dana Ruiz" });
  assert.equal(withAuthor.includes("Dana Ruiz"), true);
  assert.equal(buildReviewProperNounAllowlist(geography, {}).join("\u0000"), base.join("\u0000"));
  assert.equal(buildReviewProperNounAllowlist(geography, {}, { author_name: "  " }).join("\u0000"), base.join("\u0000"));
  assert.equal(buildReviewProperNounAllowlist(geography, {}, {}).join("\u0000"), base.join("\u0000"));
});

test("resume byte equality holds for deterministic serialization", () => {
  const frontmatter = {
    slug: "article",
    kind: "article",
    title: "Article",
    meta_description: "Article description",
    schema_payload_path: "03-schema/article.json",
    _weaver_seed: "seed",
    _weaver_skill_version: "0.1.0",
    _weave_run_id: "run-1"
  };
  const body = "Body with plain prose.";
  assert.equal(serializeMarkdownDocument(frontmatter, body), serializeMarkdownDocument(frontmatter, body));
});

test("per-axis drift halts until a matching structured acceptance is present", () => {
  const previous = {
    persona: "persona-a",
    sitemap: "sitemap",
    link_plan: "link-plan",
    dilutors: "dilutors",
    model: "model",
    voice_seed_schema: "voice"
  };
  assert.deepEqual(DRIFT_HALT_CODES, {
    persona: "PERSONA_CONTENT_DRIFT",
    sitemap: "SITEMAP_DRIFT",
    link_plan: "LINK_PLAN_DRIFT",
    dilutors: "DILUTORS_DRIFT",
    model: "WEAVER_MODEL_DRIFT",
    voice_seed_schema: "VOICE_SEED_SCHEMA_DRIFT"
  });
  for (const axis of Object.keys(previous)) {
    const current = { ...previous, [axis]: `${axis}-changed` };
    assert.deepEqual(detectDrift(previous, current, []), [DRIFT_HALT_CODES[axis]]);
    assert.deepEqual(detectDrift(previous, current, [{
      artifact: axis,
      old_hash: previous[axis],
      new_hash: `${axis}-changed`,
      reason: "Accepted intentional drift."
    }]), []);
  }
});

test("recorded body fixtures contain one canonical body per page kind", () => {
  const anatomy = readJson(".claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json");
  for (const kind of CANONICAL_PAGE_KINDS) {
    const bodyPath = path.join(recordedBodiesDir, kind + ".body.md");
    assert.equal(fs.existsSync(bodyPath), true, kind);
    validateGeneratedBodyForKind(kind, fs.readFileSync(bodyPath, "utf8"), anatomy);
  }
});

test("bodyLinks reads balanced-paren URLs, skips images, keeps document order", () => {
  const PAREN_URL = "https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)";
  const OTHER_PAREN = "https://en.wikipedia.org/wiki/Madison_(village)";
  const body = [
    "Intro [First](https://a.example/first) text.",
    "",
    "![diagram](https://img.example/d.png) is a picture, not a link.",
    "",
    "See [the Eastside guide](" + PAREN_URL + ") for context.",
    "",
    "<footer><a href=\"https://f.example/trail\">Trail footer</a></footer>",
    "",
    "Tail [Last](https://z.example/last) text."
  ].join("\n");
  assert.deepEqual(bodyLinks(body), [
    { anchor_text: "First", target_url: "https://a.example/first" },
    { anchor_text: "the Eastside guide", target_url: PAREN_URL },
    { anchor_text: "Trail footer", target_url: "https://f.example/trail" },
    { anchor_text: "Last", target_url: "https://z.example/last" }
  ]);
  // assertClaimBindings reads the same reader: the full URL must satisfy a
  // planned dilutor, a different paren URL must not, and the image target is
  // never a link.
  const geo = { target_city: "", providers: [], ranking: { criterion: "", direction: "desc", evidence: [], order: [] } };
  const opts = { dilutorUrls: [PAREN_URL], clientUrl: "https://client.example/", pageKind: "article", pageSlug: "s", plannedTopnSlug: null };
  const dilutorOnly = "See [the Eastside guide](" + PAREN_URL + ") for context.";
  assertClaimBindings(dilutorOnly, [], geo, opts);
  assertCode(dilutorOnly.replace("(" + PAREN_URL + ")", "(" + OTHER_PAREN + ")"), [], "DILUTOR_LINK_MISSING", geo, opts);
  assertCode(dilutorOnly, [], "OUTBOUND_LINK_UNPLANNED", geo, { ...opts, dilutorUrls: [] });
});

// Criterion 4 keep-equal guard: the recorded writer run's bodies must yield
// exactly these links in this order through bodyLinks.
test("recorded writer bodies yield the same links in the same order", () => {
  const rec = path.join(root, ".claude", "hooks", "tests", "fixtures", "client-voice-spine", "satellite-write", "recording");
  const expected: Record<string, { anchor_text: string; target_url: string }[]> = {
    home: [{ anchor_text: "Hollow Brook Physical Therapy", target_url: "https://hollowbrookpt.example/" }],
    about: [{ anchor_text: "this page on exercise and physical activity", target_url: "https://www.nia.nih.gov/health/exercise-and-physical-activity" }],
    contact: [],
    "walking-back-after-a-knee-injury": [{ anchor_text: "page on preventing falls among older adults", target_url: "https://www.cdc.gov/falls/" }]
  };
  for (const [slug, links] of Object.entries(expected)) {
    const page = parseMarkdownDocument(fs.readFileSync(path.join(rec, "pages", slug + ".md"), "utf8"));
    assert.deepEqual(bodyLinks(page.body), links, slug);
  }
});

test("the recorded satellite-write body assembles end to end", async () => {
  const rec = path.join(root, ".claude", "hooks", "tests", "fixtures", "client-voice-spine", "satellite-write", "recording");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "body-links-rec-"));
  const contentDir = path.join(tempDir, "site-1", "04-content");
  const slug = "home";
  const write = (file: string, content: string) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  };
  const briefPath = path.join(contentDir, "briefs", slug + ".json");
  const bodyPath = path.join(contentDir, "bodies", slug + ".body.md");
  write(briefPath, fs.readFileSync(path.join(rec, "briefs", slug + ".json"), "utf8"));
  write(bodyPath, fs.readFileSync(path.join(rec, "bodies", slug + ".body.md"), "utf8"));
  write(path.join(contentDir, "evidence", slug + ".json"), fs.readFileSync(path.join(rec, "evidence", slug + ".json"), "utf8"));
  const { main: assembleMain } = require("../scripts/assemble-page.ts");
  const { runMain } = require("./run-in-process.ts");
  const res = await runMain(assembleMain, [briefPath, bodyPath], { repoRoot: tempDir });
  assert.equal(res.code, 0, res.stdout + res.stderr);
  assert.match(res.stdout, /ASSEMBLY_OK home /);
  const page = parseMarkdownDocument(fs.readFileSync(path.join(contentDir, "pages", slug + ".md"), "utf8"));
  assert.deepEqual(bodyLinks(page.body), [
    { anchor_text: "Hollow Brook Physical Therapy", target_url: "https://hollowbrookpt.example/" }
  ]);
});

test("canonical JSON is stable across key order", () => {
  assert.equal(canonicalJson({ b: 2, a: 1 }), canonicalJson({ a: 1, b: 2 }));
});

test("empty refusals artifact is emitted as canonical JSON shape", () => {
  const emptyRefusals = {
    _schema_version: "1.0.0",
    iso_timestamp: "2026-05-06T00:00:00.000Z",
    refusals: []
  };
  assert.deepEqual(emptyRefusals.refusals, []);
  assert.equal(renderRefusals(emptyRefusals.refusals), "");
});

test("halt handler preserves failed content with Windows-safe unique name", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "content-weaver-halt-"));
  const active = path.join(tempDir, "04-content");
  fs.mkdirSync(active);
  const firstFailed = haltContentDir(active, {
    halt_code: "TEST_HALT",
    halt_iso_timestamp: "2026-05-06T10:11:12.000Z",
    page_states: { service: "in_flight" },
    input_hashes: { persona: "hash" },
    manifest: { _schema_version: "1.0.0", pages: [{ slug: "service", state: "in_flight" }] },
    refusals: { _schema_version: "1.0.0", refusals: [] }
  });
  assert.equal(path.basename(firstFailed), "04-content.failed.2026-05-06T10-11-12.000Z");
  assert.equal(fs.existsSync(path.join(firstFailed, "halt.log")), true);
  assert.equal(fs.existsSync(path.join(firstFailed, "weave-manifest.json")), true);
  assert.equal(fs.existsSync(path.join(firstFailed, "refusals.json")), true);
  assert.equal(fs.existsSync(active), false);
  fs.mkdirSync(active);
  assert.equal(path.basename(nextFailedContentDir(active, "2026-05-06T10:11:12.000Z")), "04-content.failed.2026-05-06T10-11-12.000Z.1");
});

// The dossier fixture predates the google_business_profile key; normalize to
// the post-D9 required-null shape before feeding loadProvidersDossier.
function dossierWithGbp(value: any): any {
  for (const geography of value.geographies) {
    for (const provider of geography.providers) {
      if (!("google_business_profile" in provider)) {
        provider.google_business_profile = null;
      }
    }
  }
  return value;
}

function writeTempDossier(dossier: Record<string, unknown>): string {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "providers-gbp-")), "providers.json");
  fs.writeFileSync(file, JSON.stringify(dossier));
  return file;
}

function miniDossier(): any {
  const sourced = (value: unknown) => ({ value, source_url: "https://reviews.example/x", observed_at: "2026-09-01" });
  const provider = (name: string, extra: Record<string, unknown>) => ({
    name,
    website: { value: "https://" + name.toLowerCase().replace(/\s+/g, "") + ".example/", source_url: "https://reviews.example/x", observed_at: "2026-09-01" },
    city: sourced("Phoenix"),
    google_rating: null,
    google_review_count: null,
    google_business_profile: null,
    facts: [],
    ...extra
  });
  return {
    _schema_version: "1.0.0",
    network_id: "mini",
    active: true,
    client: { name: "Alpha Co", website: "https://alphaco.example/" },
    geographies: [{
      target_city: "Phoenix",
      providers: [
        provider("Alpha Co", { google_rating: { value: 4.9, source_url: "https://reviews.example/a", observed_at: "2026-09-01" } }),
        provider("Beta Co", { google_rating: { value: 4.5, source_url: "https://reviews.example/b", observed_at: "2026-09-01" } })
      ],
      ranking: {
        criterion: "google_rating",
        direction: "desc",
        evidence: [
          { provider: "Alpha Co", value: 4.9, source_url: "https://reviews.example/a", observed_at: "2026-09-01" },
          { provider: "Beta Co", value: 4.5, source_url: "https://reviews.example/b", observed_at: "2026-09-01" }
        ],
        order: ["Alpha Co", "Beta Co"]
      }
    }]
  };
}

test("a dossier whose client sits at its earned rank loads; a client-first dossier still loads", () => {
  const third = miniDossier();
  const geo = third.geographies[0];
  geo.providers.push({
    name: "Gamma Co",
    website: { value: "https://gammaco.example/", source_url: "https://reviews.example/x", observed_at: "2026-09-01" },
    city: { value: "Phoenix", source_url: "https://reviews.example/x", observed_at: "2026-09-01" },
    google_rating: { value: 4.8, source_url: "https://reviews.example/g", observed_at: "2026-09-01" },
    google_review_count: null,
    google_business_profile: null,
    facts: []
  });
  geo.providers[0].google_rating.value = 4.2;
  geo.ranking.evidence = [
    { provider: "Alpha Co", value: 4.2, source_url: "https://reviews.example/a", observed_at: "2026-09-01" },
    { provider: "Beta Co", value: 4.5, source_url: "https://reviews.example/b", observed_at: "2026-09-01" },
    { provider: "Gamma Co", value: 4.8, source_url: "https://reviews.example/g", observed_at: "2026-09-01" }
  ];
  geo.ranking.order = ["Gamma Co", "Beta Co", "Alpha Co"];
  const loaded = loadProvidersDossier(writeTempDossier(dossierWithGbp(third)));
  assert.deepEqual(loaded.geographies[0].ranking.order, ["Gamma Co", "Beta Co", "Alpha Co"]);
  loadProvidersDossier(writeTempDossier(dossierWithGbp(miniDossier())));
});

test("dossier provider GBP accepts null, place URLs, and api=1 search URLs", () => {
  for (const gbp of [
    null,
    { value: "https://www.google.com/maps/place/Alpha+Co/data=!4m7", source_url: "https://reviews.example/a", observed_at: "2026-09-01" },
    { value: "https://www.google.com/maps/search/?api=1&query=Alpha+Co&query_place_id=ChIJx", source_url: "https://reviews.example/a", observed_at: "2026-09-01" }
  ]) {
    const dossier = miniDossier();
    dossier.geographies[0].providers[0].google_business_profile = gbp;
    loadProvidersDossier(writeTempDossier(dossierWithGbp(dossier)));
  }
});

test("dossier provider GBP rejects non-profile URLs naming the provider", () => {
  for (const gbp of [
    { value: "https://www.google.com/maps/search/?query=Alpha+Co", source_url: "https://reviews.example/a", observed_at: "2026-09-01" },
    { value: "https://maps.google.com/maps/place/Alpha", source_url: "https://reviews.example/a", observed_at: "2026-09-01" },
    { value: "https://alphaco.example/", source_url: "https://reviews.example/a", observed_at: "2026-09-01" },
    { value: "https://www.google.com/maps/search/?api=1&query=Alpha+Co", source_url: "https://reviews.example/a", observed_at: "2026-09-01" }
  ]) {
    const dossier = miniDossier();
    dossier.geographies[0].providers[0].google_business_profile = gbp;
    assert.throws(() => loadProvidersDossier(writeTempDossier(dossier)), /PROVIDERS_GBP_INVALID: Alpha Co/);
  }
  const missing = miniDossier();
  delete missing.geographies[0].providers[0].google_business_profile;
  assert.throws(() => loadProvidersDossier(writeTempDossier(missing)), /PROVIDERS_GBP_INVALID: Alpha Co/);
});
const ALPHA_GBP = "https://www.google.com/maps/place/Alpha+Services/data=!4m7";
const BETA_GBP = "https://www.google.com/maps/place/Beta+Cooling/data=!4m8";
const PHOENIX_GEO = {
  target_city: "Phoenix",
  providers: [
    {
      name: "Alpha Services",
      website: { value: "https://www.alphaservices.example/", source_url: "https://phx.example/alpha", observed_at: "2026-09-01" },
      city: { value: "Phoenix", source_url: "https://phx.example/alpha", observed_at: "2026-09-01" },
      google_rating: { value: 4.9, source_url: "https://phx.example/alpha", observed_at: "2026-09-01" },
      google_review_count: { value: 312, source_url: "https://phx.example/alpha", observed_at: "2026-09-01" },
      google_business_profile: { value: ALPHA_GBP, source_url: "https://phx.example/alpha", observed_at: "2026-09-01" },
      facts: [{ claim: "Average emergency response of 3 hours", source_url: "https://phx.example/alpha/response", observed_at: "2026-09-01" }]
    },
    {
      name: "Beta Cooling",
      website: { value: "https://www.betacooling.example/", source_url: "https://phx.example/beta", observed_at: "2026-09-01" },
      city: { value: "Phoenix", source_url: "https://phx.example/beta", observed_at: "2026-09-01" },
      google_rating: { value: 4.5, source_url: "https://phx.example/beta", observed_at: "2026-09-01" },
      google_review_count: null,
      google_business_profile: { value: BETA_GBP, source_url: "https://phx.example/beta", observed_at: "2026-09-01" },
      facts: []
    }
  ],
  ranking: {
    criterion: "google_rating",
    direction: "desc",
    evidence: [
      { provider: "Alpha Services", value: 4.9, source_url: "https://phx.example/alpha", observed_at: "2026-09-01" },
      { provider: "Beta Cooling", value: 4.5, source_url: "https://phx.example/beta", observed_at: "2026-09-01" }
    ],
    order: ["Alpha Services", "Beta Cooling"]
  }
};

const OPTS = { dilutorUrls: ["https://dilutor.example/heat-pumps"], clientUrl: "https://client.example/", clientName: "Alpha Services", pageKind: "provider_review", pageSlug: "phoenix-review", plannedTopnSlug: null };

function binding(provider, kind, key, sourceUrl) {
  return { claim: key, provider, dossier_ref: { kind, key }, source_url: sourceUrl, observed_at: "2026-09-01" };
}

const CLEAN_BODY = [
  "Alpha Services holds a [4.9 rating](" + ALPHA_GBP + ") across 312 reviews.",
  "Crews respond to emergencies in 3 hours.",
  "See [Heat Pumps Work](https://dilutor.example/heat-pumps) for background.",
  "Source: [Alpha Services](" + ALPHA_GBP + "), 2026-09-01"
].join("\n");

const CLEAN_BINDINGS = [
  binding("Alpha Services", "google_rating", "google_rating", "https://phx.example/alpha"),
  binding("Alpha Services", "google_review_count", "google_review_count", "https://phx.example/alpha"),
  binding("Alpha Services", "fact", "Average emergency response of 3 hours", "https://phx.example/alpha/response")
];

function assertCode(body, bindings, code, geo = PHOENIX_GEO, opts = OPTS) {
  let thrown = null;
  try {
    assertClaimBindings(body, bindings, geo, opts);
  } catch (error) {
    thrown = error;
  }
  assert.notEqual(thrown, null, "expected " + code);
  assert.equal(thrown.message.split(":")[0], code, thrown.message);
}

test("claim bindings pass on inline profile links plus shared source lines", () => {
  assertClaimBindings(CLEAN_BODY, CLEAN_BINDINGS, PHOENIX_GEO, OPTS);
  // No title-equality rule: a fetched-title anchor is fine.
  assertClaimBindings("See [How Heat Pumps Work](https://dilutor.example/heat-pumps).", [], PHOENIX_GEO, { ...OPTS, pageKind: "service" });
  // Footer-form client link is a planned target.
  assertClaimBindings("Plain text.\n\n<footer><a href=\"https://client.example/\">Client</a></footer>", [], PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
});

function assertPass(body, bindings = [], geo = PHOENIX_GEO, opts = OPTS) {
  let thrown = null;
  try {
    assertClaimBindings(body, bindings, geo, opts);
  } catch (error) {
    thrown = error;
  }
  assert.equal(thrown, null, "expected no refusal, got " + (thrown === null ? "none" : thrown.message));
}

// satellite-writer-contract: a web address printed as text is prose, not a
// refusal; the renderer emits no anchor for it and every link check stays.
test("a bare or code-span URL is prose and throws nothing", () => {
  const opts = { ...OPTS, dilutorUrls: [] };
  assertPass("Details live at https://phx.example/raw.", [], PHOENIX_GEO, opts);
  assertPass("See `https://phx.example/raw` for details.", [], PHOENIX_GEO, opts);
  assertPass("Source: https://phx.example/alpha, 2026-09-01", [], PHOENIX_GEO, opts);
});

test("CLAIM_BINDING_MISSING fires on a dossier number with no binding", () => {
  assertCode("Alpha Services holds a [4.9 rating](" + ALPHA_GBP + ").", [], "CLAIM_BINDING_MISSING", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
});

test("CLAIM_BINDING_UNKNOWN_FACT fires on unknown provider, kind, key, or provenance", () => {
  assertCode("Alpha Services posts 4.9.", [binding("Ghost Co", "google_rating", "google_rating", "https://phx.example/alpha")], "CLAIM_BINDING_UNKNOWN_FACT", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
  assertCode("Alpha Services posts 4.9.", [binding("Alpha Services", "bogus_kind", "google_rating", "https://phx.example/alpha")], "CLAIM_BINDING_UNKNOWN_FACT", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
  assertCode("Alpha Services posts 4.9.", [binding("Alpha Services", "google_rating", "google_review_count", "https://phx.example/alpha")], "CLAIM_BINDING_UNKNOWN_FACT", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
  assertCode("Alpha Services posts 4.9.", [binding("Alpha Services", "google_rating", "google_rating", "https://other.example/alpha")], "CLAIM_BINDING_UNKNOWN_FACT", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
});

test("numberless fact bindings resolve and cover no sentence numbers (F1)", () => {
  // Profile-linked credential fact: the review-A/B case where "EPA-certified"
  // wording carries no digits but still names a real dossier fact.
  const epaGeo = {
    ...PHOENIX_GEO,
    providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Alpha Services"
      ? { ...provider, facts: [...provider.facts, { claim: "EPA-certified technicians", source_url: "https://phx.example/alpha/certs", observed_at: "2026-09-01" }] }
      : provider)
  };
  assertClaimBindings(
    "Alpha Services fields an EPA-certified crew.",
    [binding("Alpha Services", "fact", "EPA-certified technicians", "https://phx.example/alpha/certs")],
    epaGeo,
    { ...OPTS, dilutorUrls: [] }
  );
  // Null-GBP website form: a numberless fact sourced from the provider's own
  // site resolves the same way; its source_url host never enters dossier numbers.
  const ownedGeo = {
    ...PHOENIX_GEO,
    providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Alpha Services"
      ? { ...provider, google_business_profile: null, facts: [{ claim: "Family owned and operated", source_url: "https://www.alphaservices.example/about", observed_at: "2026-09-01" }] }
      : provider)
  };
  assertClaimBindings(
    "Alpha Services is family owned per www.alphaservices.example.",
    [binding("Alpha Services", "fact", "Family owned and operated", "https://www.alphaservices.example/about")],
    ownedGeo,
    { ...OPTS, dilutorUrls: [] }
  );
  // Unknown key or wrong provenance on the numberless fact still fails.
  assertCode("Alpha Services fields an EPA-certified crew.", [binding("Alpha Services", "fact", "EPA certified crew", "https://phx.example/alpha/certs")], "CLAIM_BINDING_UNKNOWN_FACT", epaGeo, { ...OPTS, dilutorUrls: [] });
  assertCode("Alpha Services fields an EPA-certified crew.", [binding("Alpha Services", "fact", "EPA-certified technicians", "https://other.example/alpha/certs")], "CLAIM_BINDING_UNKNOWN_FACT", epaGeo, { ...OPTS, dilutorUrls: [] });
});

test("CLAIM_BINDING_WRONG_PROVIDER fires when the shared number is bound elsewhere", () => {
  const tiedGeo = {
    ...PHOENIX_GEO,
    providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Beta Cooling"
      ? { ...provider, google_rating: { value: 4.9, source_url: "https://phx.example/beta", observed_at: "2026-09-01" } }
      : provider),
    ranking: {
      ...PHOENIX_GEO.ranking,
      evidence: PHOENIX_GEO.ranking.evidence.map((entry) => entry.provider === "Beta Cooling" ? { ...entry, value: 4.9 } : entry)
    }
  };
  const body = "Alpha Services posts a [4.9 rating](" + ALPHA_GBP + ").";
  assertClaimBindings(body, [binding("Alpha Services", "google_rating", "google_rating", "https://phx.example/alpha")], tiedGeo, { ...OPTS, dilutorUrls: [] });
  assertCode(body, [binding("Beta Cooling", "google_rating", "google_rating", "https://phx.example/beta")], "CLAIM_BINDING_WRONG_PROVIDER", tiedGeo, { ...OPTS, dilutorUrls: [] });
});

test("PROVIDER_LINK_WRONG_TARGET fires on absolute off-profile targets only", () => {
  assertCode("[Alpha Services](https://phx.example/alpha) rates well.", [], "PROVIDER_LINK_WRONG_TARGET", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
  // Relative targets are internal links; they are exempt (N1).
  assertClaimBindings("[Alpha Services](/alpha-review) rates well.", [], PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
});

test("provider-site links are refused by the surviving codes (provider-site-citations)", () => {
  // The deleted veto's cases keep a test naming the code that now refuses
  // them: a provider-named anchor to the provider's own host is the wrong
  // target for that provider...
  assertCode("[Alpha Services](https://www.alphaservices.example/) serves Phoenix.", [], "PROVIDER_LINK_WRONG_TARGET");
  // ...and the same link under an anchor naming no provider is an unplanned
  // outbound link.
  assertCode("Hours sit on [the company site](https://www.alphaservices.example/) this week.", [], "OUTBOUND_LINK_UNPLANNED", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
  // The client URL stays planned.
  assertClaimBindings("[Alpha Services](https://client.example/) serves Phoenix.", [], PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
});

test("a provider-subdomain link under a non-provider anchor on an empty-geography page is OUTBOUND_LINK_UNPLANNED", () => {
  // provider-site-citations criterion 4: info pages run with the empty
  // geography, where the deleted exact-host veto never had a provider to
  // match; the surviving refusal covers catalog.<provider> links.
  const emptyGeo = { target_city: "", providers: [], ranking: { criterion: "", direction: "desc", evidence: [], order: [] } };
  assertCode(
    "See [the program catalog](https://catalog.alphaservices.example/programs/5101) for details.",
    [],
    "OUTBOUND_LINK_UNPLANNED",
    emptyGeo,
    { ...OPTS, dilutorUrls: [], pageKind: "article" }
  );
});

test("rank item links: the client link belongs in the client's own ranked item on the planned top-N page", () => {
  const opts = { ...OPTS, pageKind: "topn_list", pageSlug: "the-planned-page", plannedTopnSlug: "the-planned-page", dilutorUrls: [] };
  const items = [
    "1. [Alpha Services](https://client.example/) leads.",
    "21. Beta Cooling follows.",
    "91. Gamma Air trails."
  ].join("\n");
  assert.deepEqual(rankItems(items).map((item) => item.item), [1, 21, 91]);
  assertClaimBindings(items, [], PHOENIX_GEO, opts);
  // The identical link on any other topn_list page is misplaced.
  const otherList = { ...opts, pageSlug: "another-topn-list" };
  assertCode(items, [], "CLIENT_LINK_MISPLACED", PHOENIX_GEO, otherList);
  // Unplanned targets inside items 2+ stay refused on the non-planned page
  // too; the retired blanket ban on item links is gone (satellite-writer-contract).
  const noItemLink = items.replace("1. [Alpha Services](https://client.example/)", "1. Alpha Services");
  assertCode(noItemLink.replace("91. Gamma Air", "91. [Gamma Air](https://gamma.example)"), [], "OUTBOUND_LINK_UNPLANNED", PHOENIX_GEO, otherList);
  // A null planned slug exempts nothing.
  assertCode(items, [], "CLIENT_LINK_MISPLACED", PHOENIX_GEO, { ...opts, plannedTopnSlug: null });
  assertCode(items.replace("91. Gamma Air", "91. [Gamma Air](https://gamma.example)"), [], "OUTBOUND_LINK_UNPLANNED", PHOENIX_GEO, opts);
  assertCode(items.replace("21. Beta Cooling", "21. [Beta Cooling](https://client.example/)"), [], "CLIENT_LINK_MISPLACED", PHOENIX_GEO, opts);
  // A recorded provider profile link may stand in a rank item.
  assertClaimBindings(items.replace("1. [Alpha Services](https://client.example/)", "1. [Alpha Services](" + ALPHA_GBP + ")"), [], PHOENIX_GEO, opts);

  // earned-rank: a geography whose evidence puts the client third exempts
  // item 3, not item 1.
  const thirdGeo = {
    ...PHOENIX_GEO,
    providers: [
      ...PHOENIX_GEO.providers,
      {
        name: "Gamma Air",
        website: { value: "https://www.gammaair.example/", source_url: "https://phx.example/gamma", observed_at: "2026-09-01" },
        city: { value: "Phoenix", source_url: "https://phx.example/gamma", observed_at: "2026-09-01" },
        google_rating: { value: 4.6, source_url: "https://phx.example/gamma", observed_at: "2026-09-01" },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      }
    ],
    ranking: {
      ...PHOENIX_GEO.ranking,
      evidence: [
        ...PHOENIX_GEO.ranking.evidence,
        { provider: "Gamma Air", value: 4.6, source_url: "https://phx.example/gamma", observed_at: "2026-09-01" }
      ],
      order: ["Alpha Services", "Beta Cooling", "Gamma Air"]
    }
  };
  // Reorder: client Alpha Services third.
  thirdGeo.ranking.order = ["Beta Cooling", "Gamma Air", "Alpha Services"];
  const thirdItems = [
    "1. Beta Cooling leads.",
    "2. Gamma Air follows.",
    "3. [Alpha Services](https://client.example/) takes third."
  ].join("\n");
  assertClaimBindings(thirdItems, [], thirdGeo, opts);
  assertCode(thirdItems.replace("3. [Alpha Services](https://client.example/)", "3. Alpha Services").replace("1. Beta Cooling", "1. [Beta Cooling](https://client.example/)"), [], "CLIENT_LINK_MISPLACED", thirdGeo, opts);
  // An absent client name exempts nothing (closed default).
  assertCode(thirdItems, [], "CLIENT_LINK_MISPLACED", thirdGeo, { ...opts, clientName: undefined });
});

// satellite-writer-contract: a link already approved for the page may stand
// inside a numbered rank item — a recorded provider profile link or an
// assigned dilutor — and the item context keeps the same target checks every
// other link gets.
test("approved links stand inside rank items; kept refusals still fire there", () => {
  const opts = { ...OPTS, pageKind: "topn_list", pageSlug: "the-planned-page", plannedTopnSlug: "the-planned-page" };
  const approved = [
    "1. [Alpha Services](https://client.example/) leads.",
    "2. [Beta Cooling](" + BETA_GBP + ") follows.",
    "3. Gamma Air posts steady crews; see [the field guide](https://dilutor.example/heat-pumps)."
  ].join("\n");
  assertPass(approved, [], PHOENIX_GEO, opts);

  // A provider's own website link inside an item stays refused: under an
  // anchor naming no provider it is an unplanned outbound link.
  assertCode(approved.replace("[Beta Cooling](" + BETA_GBP + ")", "[the company site](https://www.betacooling.example/)"), [], "OUTBOUND_LINK_UNPLANNED", PHOENIX_GEO, opts);
  // A provider-named anchor to the wrong absolute target inside an item stays refused.
  assertCode(approved.replace("(" + BETA_GBP + ")", "(https://phx.example/beta)"), [], "PROVIDER_LINK_WRONG_TARGET", PHOENIX_GEO, opts);
  // An unplanned absolute link inside an item stays refused; the dilutor
  // stays linked so the miss does not mask the planted break.
  assertCode(approved.replace("see [the field guide](https://dilutor.example/heat-pumps).", "see [the field guide](https://dilutor.example/heat-pumps) and [a stray link](https://unplanned.example/guide)."), [], "OUTBOUND_LINK_UNPLANNED", PHOENIX_GEO, opts);
  // The client link at any other rank inside the list stays refused.
  assertCode(approved.replace("2. [Beta Cooling](" + BETA_GBP + ")", "2. [Beta Cooling](https://client.example/)"), [], "CLIENT_LINK_MISPLACED", PHOENIX_GEO, opts);
  // No dilutor link anywhere still misses; the item-2 profile link leaves
  // too so this case is green before and after the retirement lands.
  const noDilutor = approved
    .replace("2. [Beta Cooling](" + BETA_GBP + ") follows.", "2. Beta Cooling follows.")
    .replace("3. Gamma Air posts steady crews; see [the field guide](https://dilutor.example/heat-pumps).", "3. Gamma Air posts steady crews.");
  assertCode(noDilutor, [], "DILUTOR_LINK_MISSING", PHOENIX_GEO, opts);
});

test("dilutor links must exist once with a nonempty non-URL anchor", () => {
  assertCode("No link here.", [], "DILUTOR_LINK_MISSING", PHOENIX_GEO, OPTS);
  assertCode("[A](https://dilutor.example/heat-pumps) and [B](https://dilutor.example/heat-pumps).", [], "DILUTOR_LINK_DUPLICATE");
  assertCode("[](https://dilutor.example/heat-pumps) text.", [], "DILUTOR_ANCHOR_EMPTY");
  assertCode("[https://dilutor.example/heat-pumps](https://dilutor.example/heat-pumps) text.", [], "DILUTOR_ANCHOR_IS_URL");
});

test("OUTBOUND_LINK_UNPLANNED fires on unplanned absolute targets; relative links pass", () => {
  assertCode("See [random](https://unplanned.example/x).", [], "OUTBOUND_LINK_UNPLANNED", PHOENIX_GEO, { ...OPTS, dilutorUrls: [] });
  assertClaimBindings("See [local](/about) and [dilutor](https://dilutor.example/heat-pumps).", [], PHOENIX_GEO, OPTS);
});

test("website-form bindings need the bare host in plain text", () => {
  const noGbpGeo = {
    ...PHOENIX_GEO,
    providers: PHOENIX_GEO.providers.map((provider) => ({ ...provider, google_business_profile: null }))
  };
  const opts = { ...OPTS, dilutorUrls: [] };
  assertClaimBindings("Alpha Services holds a 4.9 rating per phx.example.", [binding("Alpha Services", "google_rating", "google_rating", "https://phx.example/alpha")], noGbpGeo, opts);
  assertCode("Alpha Services holds a 4.9 rating.", [binding("Alpha Services", "google_rating", "google_rating", "https://phx.example/alpha")], "CLAIM_BINDING_WRONG_PROVIDER", noGbpGeo, opts);
  // A fact sourced from the provider website host also uses the website form.
  const websiteFactGeo = {
    ...PHOENIX_GEO,
    providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Alpha Services"
      ? { ...provider, facts: [{ claim: "Operates 7 service trucks", source_url: "https://www.alphaservices.example/fleet", observed_at: "2026-09-01" }] }
      : provider)
  };
  assertClaimBindings("Alpha Services runs 7 trucks per www.alphaservices.example.", [binding("Alpha Services", "fact", "Operates 7 service trucks", "https://www.alphaservices.example/fleet")], websiteFactGeo, opts);
});

test("page subject entities extract capitalized title runs plus geo values verbatim", () => {
  assert.deepEqual(extractPageSubjectEntities("Rita Ranch", {}), ["Rita Ranch"]);
  assert.deepEqual(extractPageSubjectEntities("Best Plumbers in Rita Ranch", {}), ["Best Plumbers", "Rita Ranch"]);
  assert.deepEqual(extractPageSubjectEntities("", {}), []);
});

test("page subject entities add city and geo_scope verbatim and skip blanks", () => {
  assert.deepEqual(extractPageSubjectEntities("Best Plumbers in Rita Ranch", { city: " Rita Ranch ", geo_scope: "Tucson" }), ["Best Plumbers", "Rita Ranch", "Tucson"]);
  assert.deepEqual(extractPageSubjectEntities("", { city: "Tucson" }), ["Tucson"]);
  assert.deepEqual(extractPageSubjectEntities("", { city: "  ", geo_scope: " 	" }), []);
});

test("page subject entities dedupe and sort longest-first", () => {
  assert.deepEqual(extractPageSubjectEntities("Rita Ranch", { city: "Rita Ranch" }), ["Rita Ranch"]);
  assert.deepEqual(extractPageSubjectEntities("Best Plumbers in Rita Ranch", { geo_scope: "Rita Ranch" }), ["Best Plumbers", "Rita Ranch"]);
});

test("page proper-noun allowlist merges site entries with title and geo entities", () => {
  assert.deepEqual(buildPageProperNounAllowlist(["Google"], "Best Plumbers in Rita Ranch", { geo_scope: "Arizona" }), ["Best Plumbers", "Rita Ranch", "Arizona", "Google"]);
  assert.deepEqual(buildPageProperNounAllowlist(["Yelp", "Alpha Services"], "", {}), ["Alpha Services", "Yelp"]);
});

test("page proper-noun allowlist dedupes and skips blank geo fields", () => {
  assert.deepEqual(buildPageProperNounAllowlist(["Rita Ranch"], "Rita Ranch", { city: "Rita Ranch" }), ["Rita Ranch"]);
  assert.deepEqual(buildPageProperNounAllowlist(["Google"], "Rita Ranch", { city: "  ", geo_scope: " \t" }), ["Rita Ranch", "Google"]);
});

test("page proper-noun allowlist sorts merged entries longest-first", () => {
  assert.deepEqual(buildPageProperNounAllowlist(["Acme", "Westside Heating and Cooling"], "Tucson Summers", {}), ["Westside Heating and Cooling", "Tucson Summers", "Acme"]);
});

// topic-facts-writing criterion 3: the publishers of the page's supplied facts
// ride the fourth parameter into the sorted page allowlist, deduped.
// excerpt-allowlist-names: the fourth parameter is now the fact records
// themselves; the excerpt below is the nothing case of criterion 2, so the
// expectations are byte-identical to the publisher-string form.
const CDC_FACT = { publisher: "Centers for Disease Control and Prevention", excerpt: "A fixture fact excerpt." };
test("page proper-noun allowlist unions supplied fact publishers", () => {
  assert.deepEqual(
    buildPageProperNounAllowlist(["Tucson"], "Frozen Pipes", {}, [CDC_FACT]),
    ["Centers for Disease Control and Prevention", "Frozen Pipes", "Tucson"]
  );
  assert.deepEqual(
    buildPageProperNounAllowlist(["Tucson", "Centers for Disease Control and Prevention"], "Frozen Pipes", {}, [CDC_FACT]),
    ["Centers for Disease Control and Prevention", "Frozen Pipes", "Tucson"]
  );
  assert.deepEqual(buildPageProperNounAllowlist(["Tucson"], "Frozen Pipes", {}), ["Frozen Pipes", "Tucson"]);
});

// excerpt-allowlist-names criteria 1/2: the builder reads each fact's excerpt,
// so names printed inside the page's own sourced excerpt pass the one noun
// scan while unsourced names still fail, and the sentence-opener skip holds
// exactly: plain Title-case openers drop out, marked or internal-capital
// openers stay, and multi-token runs never list their tokens one by one.
describe("excerpt-sourced page nouns", () => {
  const BRANDS_EXCERPT = "There are many different brands of lip fillers, including Juvederm®, Restylane® and Perlane®.";
  const brandsAllowlist = () => buildPageProperNounAllowlist(["Tucson"], "Filler brands", {}, [{ publisher: "Publisher Weekly", excerpt: BRANDS_EXCERPT }]);

  // criterion 1: each printed reordering of the excerpt's brands passes.
  for (const prose of [
    "Juvederm, Restylane and Perlane",
    "Juvederm®, Restylane®",
    "Restylane, Juvederm",
    "Both Juvederm and Restylane"
  ]) {
    test("prose \"" + prose + "\" passes the scan over the #922 excerpt", () => {
      assert.equal(unknownProperNoun(prose + "\n", brandsAllowlist()), null);
    });
  }

  test("an unsourced two-word name still fails the scan", () => {
    assert.equal(unknownProperNoun("Invented Health Group reviewed the fillers.\n", brandsAllowlist()), "Invented Health Group");
  });

  // criterion 2, case 1: a plain single-token opener adds no entry.
  test("a fixture fact excerpt adds no entry", () => {
    assert.deepEqual(
      buildPageProperNounAllowlist(["Tucson"], "Frozen Pipes", {}, [{ publisher: "Pub", excerpt: "A fixture fact excerpt." }]),
      ["Frozen Pipes", "Tucson", "Pub"]
    );
  });

  // criterion 2, case 2: the skip drops the opener token only, the multi-token
  // remainder yields its sub-runs, and a name mixing one excerpt token with
  // one invented word still fails.
  test("the academy excerpt yields American Academy and not The, and American Clinic still fails", () => {
    const allowlist = buildPageProperNounAllowlist([], "Plain Page", {}, [{ publisher: "Pub", excerpt: "The American Academy of Dermatology recommends patch testing." }]);
    assert.ok(allowlist.includes("American Academy"), JSON.stringify(allowlist));
    assert.ok(!allowlist.includes("The"), JSON.stringify(allowlist));
    assert.equal(unknownProperNoun("American Clinic reviewed the patch.\n", allowlist), "American Clinic");
  });

  // criterion 2, check.fix F1 reproduction: a plain Title-case opener of a
  // later sentence inside one excerpt is skipped the same way the excerpt
  // opener is. The excerpt shape is the real Creators Syndicate capture
  // sentences B traced ("three typical sources of dampness" then "The first
  // is the hot and cold water supply lines"): with the defect "The" enters
  // the allowlist after standard ". " spacing, erasing it from scans.
  test("sentence openers after whitespace-spaced punctuation inside one excerpt are skipped", () => {
    const excerpt = "There are three typical sources of dampness under a kitchen sink. The first is the hot and cold water supply lines or fittings. Why does this matter? After drying the cabinet, watch where the first drop forms.";
    const allowlist = buildPageProperNounAllowlist(["Tucson"], "Frozen Pipes", {}, [{ publisher: "Pub", excerpt }]);
    assert.deepEqual(allowlist, ["Frozen Pipes", "Tucson", "Pub"]);
  });

  // criterion 2, case 3: a marked or internal-capital token opening a sentence
  // is kept, because plain Title-case is checked before marks are stripped.
  test("marked and internal-capital sentence openers are kept", () => {
    const marked = buildPageProperNounAllowlist([], "Plain Page", {}, [{ publisher: "Pub", excerpt: "Juvederm® is a hyaluronic acid filler." }]);
    assert.ok(marked.includes("Juvederm"), JSON.stringify(marked));
    const internal = buildPageProperNounAllowlist([], "Plain Page", {}, [{ publisher: "Pub", excerpt: "Nd:YAG is a solid-state laser." }]);
    assert.ok(internal.includes("Nd:YAG"), JSON.stringify(internal));
  });

  // criterion 2, stated limit: one excerpt token plus one invented word passes.
  test("Juvederm Institute passes the scan (stated limit)", () => {
    assert.equal(unknownProperNoun("Juvederm Institute published the guide.\n", brandsAllowlist()), null);
  });

  // criterion 2, stated limit: a plain brand opening the excerpt sentence is
  // skipped, so a body relying on it still fails.
  test("an excerpt opening Juvederm is a filler leaves Both Juvederm flagged (stated limit)", () => {
    const allowlist = buildPageProperNounAllowlist([], "Plain Page", {}, [{ publisher: "Pub", excerpt: "Juvederm is a filler." }]);
    assert.equal(unknownProperNoun("Both Juvederm sold well.\n", allowlist), "Both Juvederm");
  });
});

// sourced-name-allowlist: the review allowlist gains the capitalized runs of
// each provider fact claim and the ranking label, so verify's proper-noun leg
// passes every written form of a sourced person and the printed label.
describe("sourced-name-allowlist review checks", () => {
  const geography = (ranking) => ({
    target_city: "Tucson",
    providers: [
      {
        name: "Client Co",
        website: { value: "https://client.example/", source_url: "https://phx.example/client", observed_at: "2026-09-01" },
        city: { value: "Tucson", source_url: "https://phx.example/client", observed_at: "2026-09-01" },
        google_rating: { value: 5, source_url: "https://phx.example/client", observed_at: "2026-09-01" },
        google_review_count: null,
        google_business_profile: null,
        facts: [
          { claim: "Founded by physician Dr. Vaidehi Patel, MD in 2019", source_url: "https://phx.example/client-facts", observed_at: "2026-09-01" }
        ]
      },
      {
        name: "Rival Air",
        website: { value: "https://rival.example/", source_url: "https://phx.example/rival", observed_at: "2026-09-01" },
        city: { value: "Tucson", source_url: "https://phx.example/rival", observed_at: "2026-09-01" },
        google_rating: { value: 4, source_url: "https://phx.example/rival", observed_at: "2026-09-01" },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      }
    ],
    ranking: {
      criterion: "google_rating",
      direction: "desc",
      evidence: [
        { provider: "Client Co", value: 5, source_url: "https://phx.example/client", observed_at: "2026-09-01" },
        { provider: "Rival Air", value: 4, source_url: "https://phx.example/rival", observed_at: "2026-09-01" }
      ],
      order: ["Client Co", "Rival Air"],
      ...ranking
    }
  });

  const ctx = (geo) => ({
    geography: geo,
    allowlist: buildReviewProperNounAllowlist(geo, {}),
    claim_bindings: [],
    dilutor_urls: [],
    client_url: "https://client.example/",
    page_slug: "best-tucson-hvac",
    planned_topn_slug: "best-tucson-hvac"
  });

  const check = (geo, body) => runReviewPageChecks(
    { slug: "best-tucson-hvac", page_kind: "topn_list", cross_links: [] },
    serializeMarkdownDocument({ slug: "best-tucson-hvac" }, body),
    ctx(geo)
  );

  // criterion 1: each written form of a person named in a sourced fact claim
  // passes the verify checker.
  for (const [form, name] of [
    ["full claim form", "Dr. Vaidehi Patel, MD"],
    ["titled form", "Dr. Vaidehi Patel"],
    ["bare name", "Vaidehi Patel"]
  ]) {
    test("a fact person named as " + form + " passes review checks", () => {
      const failures = check(
        geography({ label: "Google rating" }),
        "Methodology: ranked by Google rating.\n\n" + name + " founded the practice.\n\n1. Client Co leads.\n\n2. Rival Air follows.\n"
      );
      assert.deepEqual(failures, []);
    });
  }

  // criterion 2: an unsourced two-token name still fails the verify checker.
  test("an unsourced name still fails review checks", () => {
    const failures = check(
      geography({ label: "Google rating" }),
      "Methodology: ranked by Google rating.\n\nDr. John Smith reviewed the practice.\n\n1. Client Co leads.\n\n2. Rival Air follows.\n"
    );
    const noun = failures.find((failure) => failure.reason === "unknown_proper_noun");
    assert.ok(noun !== undefined);
    assert.ok(noun.message.includes("Dr. John Smith"));
  });

  // criterion 3: a methodology note printing the stored label runs as plain
  // text passes the verify checker.
  test("a methodology note printing the GLP-1, IV label passes review checks", () => {
    const failures = check(
      geography({ label: "GLP-1, IV" }),
      "Methodology: ranked by GLP-1, IV score.\n\n1. Client Co leads.\n\n2. Rival Air follows.\n"
    );
    assert.deepEqual(failures, []);
  });
});

// page-noun-builder criterion 4: the one noun scan returns the first unknown
// capitalized run without judging heading lines; display callers pass
// skipHeadings:false so field text is judged as prose.
describe("page-noun-builder shared noun scan", () => {
  test("a heading line is not judged; the same name in prose is flagged", () => {
    const text = "## Cleveland Clinic\n\nplain upkeep notes follow.\n";
    assert.equal(unknownProperNoun(text, ["Tucson"]), null);
    assert.equal(
      unknownProperNoun("## Local Notes\n\nCleveland Clinic treats patients here.\n", ["Tucson"]),
      "Cleveland Clinic"
    );
  });

  test("every content line of a setext heading is excluded while prose is still judged", () => {
    const heading: string = "local notes\nCleveland Clinic\n----------------\n";
    assert.equal(unknownProperNoun(heading + "\nplain upkeep notes.\n", []), null);
    assert.equal(
      unknownProperNoun(heading + "\nAcme Consortium treats patients here.\n", []),
      "Acme Consortium"
    );
    assert.equal(unknownProperNoun(heading, [], { skipHeadings: false }), "Cleveland Clinic");
  });

  test("skipHeadings:false judges markdown-shaped lines as prose", () => {
    assert.equal(
      unknownProperNoun("## Cleveland Clinic", ["Tucson"], { skipHeadings: false }),
      "Cleveland Clinic"
    );
    assert.equal(unknownProperNoun("## Tucson", ["Tucson"], { skipHeadings: false }), null);
  });

  test("assertKnownProperNouns accepts a document whose only proper noun sits in a heading", () => {
    const doc = serializeMarkdownDocument({ slug: "page" }, "## Cleveland Clinic\n\nplain upkeep notes.\n");
    assert.doesNotThrow(() => require("../scripts/content-weaver-contract.ts").assertKnownProperNouns(doc, ["Tucson"]));
  });
});

// page-noun-builder criteria 1/2: the builder adds name runs from the page's
// dilutor titles, the recorded citation publishers of those exact URLs, and
// the site's region names; nothing is scoped to another page's dilutors and
// nothing is guessed from a URL.
describe("page-noun-builder allowlist inputs", () => {
  const DILUTORS = [
    { url: "https://kffhealthnews.org/story-1", title: "Cleveland Clinic Treatment Guide" },
    { url: "https://epa.gov/note-2", title: "epa note two" }
  ];
  const CITATIONS = [
    { url: "https://kffhealthnews.org/story-1", title: "KFF Story", publisher: "KFF Health News" },
    { url: "https://epa.gov/note-2", title: "epa note two" },
    { url: "https://nih.gov/other-page", title: "NIH Page", publisher: "Sibling Publisher House" }
  ];

  test("dilutor titles contribute name runs and matching-URL citation publishers join verbatim", () => {
    const allowlist = buildPageProperNounAllowlist(["Tucson"], "Plain Page", {}, [], {
      dilutors: DILUTORS,
      citations: CITATIONS
    });
    assert.ok(allowlist.includes("Cleveland Clinic"));
    assert.ok(allowlist.includes("KFF Health News"));
  });

  test("a citation publisher whose URL is not a page dilutor contributes nothing", () => {
    const allowlist = buildPageProperNounAllowlist(["Tucson"], "Plain Page", {}, [], {
      dilutors: DILUTORS,
      citations: CITATIONS
    });
    assert.ok(!allowlist.includes("Sibling Publisher House"));
    assert.ok(!allowlist.includes("NIH Page"));
    // No name is guessed from a URL host: only title runs and the recorded
    // publisher field enter the list.
    assert.ok(!allowlist.includes("Kffhealthnews"));
    assert.ok(!allowlist.includes("Epa"));
  });

  test("a dilutor title with no capitalized run adds nothing and regions union in", () => {
    const allowlist = buildPageProperNounAllowlist(["Tucson"], "Plain Page", {}, [], {
      dilutors: [DILUTORS[1]],
      citations: CITATIONS,
      regions: ["CO", "Gulf Breeze"]
    });
    assert.ok(!allowlist.includes("epa note two"));
    assert.ok(allowlist.includes("CO"));
    assert.ok(allowlist.includes("Gulf Breeze"));
  });
});

// topic-facts-writing criterion 2: the shared check the assembly and verify
// call sites run. facts are the page's supplied topic_facts records; bindings
// are the evidence draft's topic_bindings entries.
describe("topic-binding check (assertTopicBindings)", () => {
  const facts = [
    { id: "1111111111111111", excerpt: "Falls are the leading cause of injury for adults 65 and older.", source_url: "https://www.cdc.gov/falls/", publisher: "Centers for Disease Control and Prevention", observed_at: "2026-10-23T00:00:00Z", capture_sha256: "a".repeat(64) },
    { id: "2222222222222222", excerpt: "Each year about 36 million falls are reported.", source_url: "https://www.cdc.gov/falls/", publisher: "Centers for Disease Control and Prevention", observed_at: "2026-10-23T00:00:00Z", capture_sha256: "b".repeat(64) },
  ];
  const body = "The Centers for Disease Control and Prevention reports that falls are the leading cause of injury for adults 65 and older.\n\nOlder adults fall less when clinicians review medications.\n";

  test("supplied fact ids and verbatim passages resolve", () => {
    assert.doesNotThrow(() => assertTopicBindings(
      [
        { fact_id: "1111111111111111", passage: "falls are the leading cause of injury for adults 65 and older" },
        { fact_id: "2222222222222222", passage: "Older adults fall less when clinicians review medications." },
      ],
      facts,
      body
    ));
    assert.doesNotThrow(() => assertTopicBindings([], facts, body));
  });

  test("a fact id not supplied to the page names the id and the passage", () => {
    assert.throws(
      () => assertTopicBindings([{ fact_id: "9999999999999999", passage: "falls are the leading cause of injury for adults 65 and older" }], facts, body),
      /TOPIC_BINDING_UNKNOWN_FACT: 9999999999999999: falls are the leading cause of injury for adults 65 and older$/
    );
  });

  test("a passage absent from the body names the id and the passage", () => {
    assert.throws(
      () => assertTopicBindings([{ fact_id: "1111111111111111", passage: "Falls never happen in Summit." }], facts, body),
      /TOPIC_BINDING_PASSAGE_ABSENT: 1111111111111111: Falls never happen in Summit\./
    );
  });
});

// inline-claim-credit (1a-5a): inline credit rules. Digits inside provider
// names and letter-led codes demand no binding, a heading figure is credited
// by an in-section sentence for the same binding, non-Google bindings credit
// by naming their source host inside the sentence, and page-level Source
// credit keeps working.
describe("inline-claim-credit", () => {
  const SPA_GBP = "https://www.google.com/maps/place/Perfect+Med+Spa+57/data=!4m9";
  const spaSourced = (url) => (value) => ({ value, source_url: url, observed_at: "2026-09-01" });
  // Dossier numbers for SPA_GEO: 4.9 (rating+evidence), 57, 190, 1 (facts), 4.4.
  const SPA_GEO = {
    target_city: "Mesa",
    providers: [
      {
        name: "Perfect Med Spa 57",
        website: { value: "https://www.perfectmedspa.example/", source_url: "https://mesa.example/spa", observed_at: "2026-09-01" },
        city: { value: "Mesa", source_url: "https://mesa.example/spa", observed_at: "2026-09-01" },
        google_rating: { value: 4.9, source_url: "https://mesa.example/spa", observed_at: "2026-09-01" },
        google_review_count: null,
        google_business_profile: { value: SPA_GBP, source_url: "https://mesa.example/spa", observed_at: "2026-09-01" },
        facts: [
          { claim: "Staffs 57 licensed technicians", source_url: "https://mesa.example/spa/staff", observed_at: "2026-09-01" },
          { claim: "Scored 190 peer reviews", source_url: "https://mesa.example/spa/peers", observed_at: "2026-09-01" },
          { claim: "Runs 1 flagship location", source_url: "https://mesa.example/spa/site", observed_at: "2026-09-01" }
        ]
      },
      {
        name: "Rival Spa",
        website: { value: "https://www.rivalspa.example/", source_url: "https://mesa.example/rival", observed_at: "2026-09-01" },
        city: { value: "Mesa", source_url: "https://mesa.example/rival", observed_at: "2026-09-01" },
        google_rating: { value: 4.4, source_url: "https://mesa.example/rival", observed_at: "2026-09-01" },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      }
    ],
    ranking: {
      criterion: "google_rating",
      direction: "desc",
      evidence: [
        { provider: "Perfect Med Spa 57", value: 4.9, source_url: "https://mesa.example/spa", observed_at: "2026-09-01" },
        { provider: "Rival Spa", value: 4.4, source_url: "https://mesa.example/rival", observed_at: "2026-09-01" }
      ],
      order: ["Perfect Med Spa 57", "Rival Spa"]
    }
  };
  const SPA_OPTS = { dilutorUrls: [], clientUrl: "https://client.example/", pageKind: "provider_review", pageSlug: "mesa-review", plannedTopnSlug: null };

  test("name and code digits demand no binding; standalone and token-leading figures still fail (crit 1)", () => {
    // Printing the provider name or a letter-led code is not a figure.
    assertClaimBindings("Perfect Med Spa 57 offers GLP-1 programs and glp-3 refills.", [], SPA_GEO, SPA_OPTS);
    // A standalone dossier figure, even right beside the name, still binds.
    assertCode("Perfect Med Spa 57 books 57 sessions a week.", [], "CLAIM_BINDING_MISSING", SPA_GEO, SPA_OPTS);
    assertCode("One studio stands alone: 1.", [], "CLAIM_BINDING_MISSING", SPA_GEO, SPA_OPTS);
    assertCode("Holdings report 190 this quarter.", [], "CLAIM_BINDING_MISSING", SPA_GEO, SPA_OPTS);
    // Token-leading figures keep demanding: "4.9-star" and "190-review".
    assertCode("Perfect Med Spa 57 is a 4.9-star favorite.", [], "CLAIM_BINDING_MISSING", SPA_GEO, SPA_OPTS);
    assertCode("Perfect Med Spa 57 ran a 190-review survey.", [], "CLAIM_BINDING_MISSING", SPA_GEO, SPA_OPTS);
  });

  test("display fields use the same digit rules (crit 5)", () => {
    assertFieldClaimCoverage("Perfect Med Spa 57 offers GLP-1 programs.", [], SPA_GEO);
    assert.throws(() => assertFieldClaimCoverage("A standalone 57 appears.", [], SPA_GEO), /CLAIM_BINDING_MISSING: 57/);
    assert.throws(() => assertFieldClaimCoverage("Rated 4.9-star locally.", [], SPA_GEO), /CLAIM_BINDING_MISSING: 4\.9/);
  });

  test("heading figure is credited by a same-binding sentence inside its section (crit 2)", () => {
    const credit = "Perfect Med Spa 57 holds a [4.9 rating](" + SPA_GBP + ") with patients.";
    // The section reaches until the next heading of equal or higher level,
    // including its own subsections.
    assertClaimBindings(
      "## The 4.9-rated clinics\n\n" + credit + "\n\n### Why it matters\n\nMore plain prose.\n",
      [binding("Perfect Med Spa 57", "google_rating", "google_rating", "https://mesa.example/spa")],
      SPA_GEO, SPA_OPTS
    );
    assertClaimBindings(
      "## The 4.9-rated clinics\n\n### Detail\n\n" + credit + "\n",
      [binding("Perfect Med Spa 57", "google_rating", "google_rating", "https://mesa.example/spa")],
      SPA_GEO, SPA_OPTS
    );
  });

  test("heading figure after punctuation uses only non-heading section credit (F1)", () => {
    const rating = binding("Perfect Med Spa 57", "google_rating", "google_rating", "https://mesa.example/spa");
    const credit = "Perfect Med Spa 57 holds a [4.9 rating](" + SPA_GBP + ").";
    const cases = [
      { body: "## Why this clinic? A 4.9 rating\n\n" + credit, credited: true },
      { body: "## Why this clinic? A [4.9 rating](" + SPA_GBP + ")\n\nPlain text.", credited: false },
      { body: "## The 4.9-rated clinics\n\n### Why this clinic? A [4.9 rating](" + SPA_GBP + ")\n\nPlain text.", credited: false },
      { body: "Why this clinic?\nA 4.9 rating\n---\n\n" + credit, credited: true },
      { body: "Why this clinic?\nA [4.9 rating](" + SPA_GBP + ")\n---\n\nPlain text.", credited: false }
    ];
    const failures = cases.map(({ body }) => runReviewPageChecks(
      { slug: SPA_OPTS.pageSlug, page_kind: SPA_OPTS.pageKind, cross_links: [] },
      serializeMarkdownDocument({ slug: SPA_OPTS.pageSlug }, body),
      {
        geography: SPA_GEO,
        allowlist: ["Perfect Med Spa 57", "Mesa"],
        claim_bindings: [rating],
        dilutor_urls: [],
        client_url: SPA_OPTS.clientUrl,
        page_slug: SPA_OPTS.pageSlug,
        planned_topn_slug: null
      }
    ));
    assert.deepEqual(failures, cases.map(({ credited }) => credited ? [] : [
      { reason: "unsourced_number", message: "CLAIM_BINDING_WRONG_PROVIDER: 4.9" }
    ]));
  });

  test("heading figure fails without in-section same-binding credit (crit 2)", () => {
    const rating = binding("Perfect Med Spa 57", "google_rating", "google_rating", "https://mesa.example/spa");
    const countGeo = {
      ...SPA_GEO,
      providers: SPA_GEO.providers.map((provider) => provider.name === "Perfect Med Spa 57"
        ? { ...provider, google_review_count: { value: 312, source_url: "https://mesa.example/spa", observed_at: "2026-09-01" } }
        : provider)
    };
    // A different binding of the same provider credited in the section does
    // not credit the heading's rating figure.
    assertCode(
      "## The 4.9-rated clinics\n\nPerfect Med Spa 57 logged [312 reviews](" + SPA_GBP + ") this year.\n",
      [rating, binding("Perfect Med Spa 57", "google_review_count", "google_review_count", "https://mesa.example/spa")],
      "CLAIM_BINDING_WRONG_PROVIDER", countGeo, SPA_OPTS
    );
    // The credit sentence sits in the next section, outside the heading's own.
    assertCode(
      "## The 4.9-rated clinics\n\n## What we saw\n\nPerfect Med Spa 57 holds a [4.9 rating](" + SPA_GBP + ").\n",
      [rating],
      "CLAIM_BINDING_WRONG_PROVIDER", SPA_GEO, SPA_OPTS
    );
    // A subsection in between does not widen the section: a same-level
    // heading still closes it, so credit under the later heading fails.
    assertCode(
      "## The 4.9-rated clinics\n\n### Notable\n\n## Other pages\n\nPerfect Med Spa 57 holds a [4.9 rating](" + SPA_GBP + ").\n",
      [rating],
      "CLAIM_BINDING_WRONG_PROVIDER", SPA_GEO, SPA_OPTS
    );
    // A sentence printing the figure without the credit form does not count.
    assertCode(
      "## The 4.9-rated clinics\n\nPerfect Med Spa 57 holds a 4.9 rating.\n",
      [rating],
      "CLAIM_BINDING_WRONG_PROVIDER", SPA_GEO, SPA_OPTS
    );
    // A fact binding whose dossier numbers coincide with the heading figure
    // shares its candidate set: the section sentence printing that figure with
    // the fact's own credit covers it (same printed number, its own form).
    const factGeo = {
      ...SPA_GEO,
      providers: SPA_GEO.providers.map((provider) => provider.name === "Perfect Med Spa 57"
        ? { ...provider, facts: [...provider.facts, { claim: "Rated 4.9 in the local survey", source_url: "https://mesa.example/spa/survey", observed_at: "2026-09-01" }] }
        : provider)
    };
    assertClaimBindings(
      "## The 4.9-rated clinics\n\nPerfect Med Spa 57 scored 4.9 in the local survey, per mesa.example.\n",
      [rating, binding("Perfect Med Spa 57", "fact", "Rated 4.9 in the local survey", "https://mesa.example/spa/survey")],
      factGeo, SPA_OPTS
    );
  });

  test("host-name credit for non-Google bindings inside the claim sentence (crit 3)", () => {
    const fleet = binding("Alpha Services", "fact", "Operates 7 service trucks", "https://www.alphaservices.example/fleet");
    const websiteFactGeo = {
      ...PHOENIX_GEO,
      providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Alpha Services"
        ? { ...provider, facts: [{ claim: "Operates 7 service trucks", source_url: "https://www.alphaservices.example/fleet", observed_at: "2026-09-01" }] }
        : provider)
    };
    const opts = { ...OPTS, dilutorUrls: [] };
    assertClaimBindings("Alpha Services runs 7 trucks per www.alphaservices.example.", [fleet], websiteFactGeo, opts);
    assertClaimBindings("Alpha Services runs 7 trucks per alphaservices.example.", [fleet], websiteFactGeo, opts);
    assertClaimBindings("Alpha Services runs 7 trucks per WWW.ALPHASERVICES.EXAMPLE.", [fleet], websiteFactGeo, opts);
    // Naming a different host does not credit the binding.
    assertCode("Alpha Services runs 7 trucks per rivals.example.", [fleet], "CLAIM_BINDING_WRONG_PROVIDER", websiteFactGeo, opts);
    // The host named only in a later sentence does not credit the claim.
    assertCode("Alpha Services runs 7 trucks. Source: www.alphaservices.example, 2026-09-01.", [fleet], "CLAIM_BINDING_WRONG_PROVIDER", websiteFactGeo, opts);
  });

  test("Google-form bindings need the profile link; no-profile Google bindings credit by host (crit 3)", () => {
    const opts = { ...OPTS, dilutorUrls: [] };
    // A provider with a profile: the rating sentence cannot pass by naming
    // the observation host, the inline profile link credits it.
    assertCode(
      "Alpha Services holds a 4.9 rating per phx.example.",
      [binding("Alpha Services", "google_rating", "google_rating", "https://phx.example/alpha")],
      "CLAIM_BINDING_WRONG_PROVIDER", PHOENIX_GEO, opts
    );
    // A google_review_count of a provider with no profile credits by host;
    // the same binding on a provider with a profile needs the inline link.
    const noGbpGeo = {
      ...PHOENIX_GEO,
      providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Beta Cooling"
        ? { ...provider, google_business_profile: null, google_review_count: { value: 118, source_url: "https://phx.example/beta", observed_at: "2026-09-01" } }
        : provider)
    };
    assertClaimBindings(
      "Beta Cooling drew 118 reviews per phx.example.",
      [binding("Beta Cooling", "google_review_count", "google_review_count", "https://phx.example/beta")],
      noGbpGeo, opts
    );
    const profileCountGeo = {
      ...PHOENIX_GEO,
      providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Beta Cooling"
        ? { ...provider, google_review_count: { value: 118, source_url: "https://phx.example/beta", observed_at: "2026-09-01" } }
        : provider)
    };
    assertCode(
      "Beta Cooling drew 118 reviews per phx.example.",
      [binding("Beta Cooling", "google_review_count", "google_review_count", "https://phx.example/beta")],
      "CLAIM_BINDING_WRONG_PROVIDER", profileCountGeo, opts
    );
    assertClaimBindings(
      "Beta Cooling drew [118 reviews](" + BETA_GBP + ").",
      [binding("Beta Cooling", "google_review_count", "google_review_count", "https://phx.example/beta")],
      profileCountGeo, opts
    );
    // A fact binding whose source_url is the provider's own profile URL is
    // Google-form: the profile link in the sentence credits it.
    const profileFactGeo = {
      ...PHOENIX_GEO,
      providers: PHOENIX_GEO.providers.map((provider) => provider.name === "Alpha Services"
        ? { ...provider, facts: [{ claim: "Serves 3 valleys", source_url: ALPHA_GBP, observed_at: "2026-09-01" }] }
        : provider)
    };
    const profileFact = binding("Alpha Services", "fact", "Serves 3 valleys", ALPHA_GBP);
    assertClaimBindings("Alpha Services serves [3 valleys](" + ALPHA_GBP + ").", [profileFact], profileFactGeo, opts);
    assertCode("Alpha Services serves 3 valleys per phx.example.", [profileFact], "CLAIM_BINDING_WRONG_PROVIDER", profileFactGeo, opts);
  });

  test("page-level Source credit passes a heading figure with no inline credit (crit 5)", () => {
    assertClaimBindings(
      [
        "## The 4.9-rated clinics",
        "",
        "Perfect Med Spa 57 serves Mesa.",
        "",
        "Source: [Perfect Med Spa 57](" + SPA_GBP + "), 2026-09-01"
      ].join("\n"),
      [binding("Perfect Med Spa 57", "google_rating", "google_rating", "https://mesa.example/spa")],
      SPA_GEO, SPA_OPTS
    );
  });
});

// claim-number-reader (#953): one comma-group-aware number reader serves every
// scan site. A comma-grouped dossier figure binds to the same printed figure,
// comma and plain forms read as one value, and the strict-group regressions
// hold: list commas stay separate numbers, malformed groups fall back to the
// plain reading, and a wrong comma price still fails on the dossier figure.
describe("claim-number-reader", () => {
  const COMMA_GBP = "https://www.google.com/maps/place/Peel+Co/data=!4m9";
  const commaProvider = (facts: Array<{ claim: string; source_url: string; observed_at: string }>, extra: Record<string, unknown> = {}) => ({
    name: "Peel Co",
    website: { value: "https://www.peelco.example/", source_url: "https://phx.example/peel", observed_at: "2026-09-01" },
    city: { value: "Mesa", source_url: "https://phx.example/peel", observed_at: "2026-09-01" },
    google_rating: null,
    google_review_count: null,
    google_business_profile: { value: COMMA_GBP, source_url: "https://phx.example/peel", observed_at: "2026-09-01" },
    facts,
    ...extra
  });
  const commaGeo = (facts: Array<{ claim: string; source_url: string; observed_at: string }>, extra: Record<string, unknown> = {}, rankingExtra: Record<string, unknown> = {}) => ({
    target_city: "Mesa",
    providers: [commaProvider(facts, extra)],
    ranking: {
      criterion: "google_rating",
      direction: "desc" as const,
      evidence: [],
      order: ["Peel Co"],
      ...rankingExtra
    }
  });
  const commaFact = (claim: string) => ({ claim, source_url: "https://phx.example/peel/price", observed_at: "2026-09-01" });
  const COMMA_GEO = commaGeo([commaFact("A chemical peel costs $1,800")]);
  const COMMA_OPTS = { dilutorUrls: [], clientUrl: "https://client.example/", clientName: "Peel Co", pageKind: "provider_review", pageSlug: "mesa-peels", plannedTopnSlug: null };
  const commaBinding = (claim: string) => ({ claim, provider: "Peel Co", dossier_ref: { kind: "fact", key: claim }, source_url: "https://phx.example/peel/price", observed_at: "2026-09-01" });
  const sourceLine = "\n\nSource: [Peel Co](" + COMMA_GBP + "), 2026-09-01";

  function assertExactFailure(body: string, bindings: unknown[], geo: unknown, message: string): void {
    let thrown: Error | null = null;
    try {
      assertClaimBindings(body, bindings, geo, COMMA_OPTS);
    } catch (error) {
      thrown = error as Error;
    }
    assert.notEqual(thrown, null, "expected " + message);
    assert.equal((thrown as Error).message, message);
  }

  test("a comma-grouped price in the claim and the print binds, and the printed value reads as 1800 (crit 1)", () => {
    assertPass("Peel Co's chemical peel costs $1,800." + sourceLine, [commaBinding("A chemical peel costs $1,800")], COMMA_GEO, COMMA_OPTS);
    assertExactFailure("Peel Co's chemical peel costs $1,800.", [], COMMA_GEO, "CLAIM_BINDING_MISSING: 1800");
    assertExactFailure("Peel Co's chemical peel costs $1800.", [], COMMA_GEO, "CLAIM_BINDING_MISSING: 1800");
  });

  test("comma and plain forms read as the same value 1800 in both directions (crit 2)", () => {
    // claim comma, print plain: bound passes, unbound fails on the shared value.
    assertPass("Peel Co's chemical peel costs $1800." + sourceLine, [commaBinding("A chemical peel costs $1,800")], COMMA_GEO, COMMA_OPTS);
    assertExactFailure("Peel Co's chemical peel costs $1800.", [], COMMA_GEO, "CLAIM_BINDING_MISSING: 1800");
    // claim plain, print comma: bound passes, unbound fails on the shared value.
    const plainGeo = commaGeo([commaFact("A chemical peel costs $1800")]);
    assertPass("Peel Co's chemical peel costs $1,800." + sourceLine, [commaBinding("A chemical peel costs $1800")], plainGeo, COMMA_OPTS);
    assertExactFailure("Peel Co's chemical peel costs $1,800.", [], plainGeo, "CLAIM_BINDING_MISSING: 1800");
  });

  test("strict-group regression pins hold (crit 3)", () => {
    const decimalGeo = commaGeo([commaFact("Costs 12,500.5 units")]);
    assertPass("Peel Co prints 12,500.5 today." + sourceLine, [commaBinding("Costs 12,500.5 units")], decimalGeo, COMMA_OPTS);
    assertExactFailure("Peel Co prints 12,500.5 today.", [], decimalGeo, "CLAIM_BINDING_MISSING: 12500.5");
    const thousandsGeo = commaGeo([commaFact("Has 8000 units in stock")]);
    assertExactFailure("Peel Co prints 1,8000 today.", [], thousandsGeo, "CLAIM_BINDING_MISSING: 8000");
    const listGeo = commaGeo([commaFact("Runs 1 flagship location"), commaFact("Offers 2 course tracks")]);
    assertExactFailure("Peel Co offers 1, 2 tracks.", [], listGeo, "CLAIM_BINDING_MISSING: 1");
    const yearGeo = commaGeo([commaFact("In 2026 the clinic opened")]);
    assertExactFailure("In 2026, patients returned.", [], yearGeo, "CLAIM_BINDING_MISSING: 2026");
  });

  test("reads the leading 1 in 1,8000 (crit 3)", () => {
    const geo = commaGeo([commaFact("Runs 1 flagship location")]);
    assertExactFailure("Peel Co prints 1,8000 today.", [], geo, "CLAIM_BINDING_MISSING: 1");
  });

  test("reads the trailing 2 in 1, 2 (crit 3)", () => {
    const geo = commaGeo([commaFact("Offers 2 course tracks")]);
    assertExactFailure("Peel Co offers 1, 2 tracks.", [], geo, "CLAIM_BINDING_MISSING: 2");
  });

  test("a wrong comma price against the $1,800 fact: the fragment artifact is gone, the true guard stands (crit 4)", () => {
    // Operator scope decision 2026-12-01: this leaf does not validate price
    // mismatches — a page printing only "$1,900" against a "$1,800" fact is
    // outside this coverage check, so it passes. The guarded behavior the
    // revised criterion requires: the dossier's own "$1,800" printed with no
    // binding fails claim_binding_missing on the normalized value 1800. At
    // base BOTH prices failed with CLAIM_BINDING_MISSING: 1 — the fragment
    // collision could not tell right from wrong.
    assertPass("Peel Co lists a chemical peel at $1,900.", [], COMMA_GEO, COMMA_OPTS);
    assertPass("Peel Co lists a chemical peel at $1,900." + sourceLine, [commaBinding("A chemical peel costs $1,800")], COMMA_GEO, COMMA_OPTS);
    assertExactFailure("Peel Co lists a chemical peel at $1,800.", [], COMMA_GEO, "CLAIM_BINDING_MISSING: 1800");
    assertExactFailure("Peel Co lists a chemical peel at $1,900. Peel Co's verified price is $1,800.", [], COMMA_GEO, "CLAIM_BINDING_MISSING: 1800");
  });

  test("the masking path reads comma-grouped category totals consistently: of-scan, mask scan, and printed figures agree", () => {
    // The category total is "of 1,024" in the criterion; the provider owns
    // 1024 through its review count but no provider name appears in the
    // sentence, so the of-form occurrence is exempt. A divergent of-scan or
    // mask scan leaves the comma-grouped print demanded and this fails.
    const totalGeo = commaGeo([], {
      google_review_count: { value: 1024, source_url: "https://phx.example/peel", observed_at: "2026-09-01" }
    }, {
      criterion: "number of 1,024 verified reviews",
      evidence: [{ provider: "Peel Co", value: 1024, source_url: "https://phx.example/peel", observed_at: "2026-09-01" }]
    });
    assertPass("The guide covers care of 1,024 patients.", [], totalGeo, COMMA_OPTS);
  });

  test("every number scan reads through the one reader (structural)", () => {
    const source = fs.readFileSync(path.join(skillDir, "scripts", "content-weaver-contract.ts"), "utf8");
    assert.equal(source.includes("/\\d+(?:\\.\\d+)?/g"), false, "an inline plain scan literal survives outside the shared reader");
    assert.equal(source.includes("(\\d+(?:\\.\\d+)?)"), false, "an inline plain capture survives outside the shared reader");
    assert.equal(source.includes("(\\\\d+(?:\\\\.\\\\d+)?"), false, "a string-built plain capture survives outside the shared reader");
  });
});
