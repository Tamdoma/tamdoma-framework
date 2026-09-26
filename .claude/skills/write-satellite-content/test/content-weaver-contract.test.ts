const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const Ajv2020 = require("ajv/dist/2020");

const {
  BODY_LINK_SENTINEL,
  CANONICAL_PAGE_KINDS,
  assertCanonicalPageKind,
  assertClientLinkSourceParity,
  assertNoCrossLinks,
  assertNoDilutorCollision,
  assertNoSilentlyDroppedClientLinks,
  assertRefusalsRenderingMatches,
  bannedWordSystemPrompt,
  buildDryRunReport,
  canonicalJson,
  DRIFT_HALT_CODES,
  probeRefusalFromResponse,
  detectDrift,
  derivePageSeed,
  injectClientLink,
  injectDilutors,
  nextFailedContentDir,
  parseMarkdownDocument,
  personaPromptFragment,
  refusalPolicyAction,
  renderRefusals,
  scanBannedParagraphs,
  serializeMarkdownDocument,
  voiceSeedPromptFragment
} = require("../scripts/content-weaver-contract.ts");
const { haltContentDir } = require("../scripts/halt-handler.ts");
const { captureReplayResponse, generateReplay, replayKey, writeReplayResponse } = require("../scripts/llm/replay.ts");
const { buildAnthropicRequestBody, generateAnthropic, mapAnthropicText } = require("../scripts/llm/anthropic.ts");
const { GenerationModelMismatchError } = require("../scripts/llm/provider.ts");
const { runPerSiteDispatch } = require("../scripts/per-site-dispatch.ts");

const root = process.cwd();
const skillDir = path.join(root, ".claude", "skills", "write-satellite-content");

function readJson(relativePath: string) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

function assertTest(name: string, fn: () => void): void {
  fn();
  console.log(`ok - ${name}`);
}

async function assertAsyncTest(name: string, fn: () => Promise<void>): Promise<void> {
  await fn();
  console.log(`ok - ${name}`);
}

assertTest("skill scaffold exposes 24 catalogued subroutines", () => {
  const skill = fs.readFileSync(path.join(skillDir, "SKILL.md"), "utf8");
  const catalogued = [...skill.matchAll(/\| `([^`]+)` \|/g)].map((match) => match[1]);
  assert.equal(catalogued.length, 24);
  for (const id of catalogued) {
    const [partition, name] = id.split("/");
    assert.equal(fs.existsSync(path.join(skillDir, "subroutines", partition, `${name}.md`)), true, id);
  }
});

assertTest("shared schemas and satellite-network config example validate", () => {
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
});

assertTest("canonical page kinds stay lockstep with sitemap enum and contact has no host", () => {
  const sitemapSchema = readJson(".claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json");
  const liveKinds = sitemapSchema.properties.pages.items.properties.page_kind.enum;
  assert.deepEqual(CANONICAL_PAGE_KINDS, liveKinds);
  const anatomy = readJson(".claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json");
  assert.deepEqual(Object.keys(anatomy.page_kinds), liveKinds);
  assert.equal(anatomy.page_kinds.contact.body_link_host, null);
  assert.throws(() => assertCanonicalPageKind("service-city"), /PAGE_KIND_ALIAS_REJECTED/);
});

assertTest("frontmatter schema kind enum matches canonical page kinds and validates question_detail", () => {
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

assertTest("all canonical page-kind subroutines preserve canonical fixture expectations", () => {
  const anatomy = readJson(".claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json");
  for (const kind of CANONICAL_PAGE_KINDS) {
    const subroutine = fs.readFileSync(path.join(skillDir, "subroutines", "targeted", `page-kind-${kind}.md`), "utf8");
    assert.equal(subroutine.includes("[[DILUTOR_PLACEHOLDER"), true, kind);
    assert.equal(subroutine.includes("persona_prompt_fragment"), true, `${kind}: persona fragment`);
    assert.equal(subroutine.includes("banned_word_prompt_fragment"), true, `${kind}: banned-word fragment`);
    assert.equal(subroutine.includes("page_kind_anatomy"), true, `${kind}: anatomy`);
    assert.equal(subroutine.includes("target_word_count_band"), true, `${kind}: word band`);
    assert.equal(subroutine.includes("dilutor_placeholder_count"), true, `${kind}: dilutor count`);
    for (const section of anatomy.page_kinds[kind].required_sections) {
      assert.equal(subroutine.includes(section), true, `${kind}: ${section}`);
    }
    if (anatomy.page_kinds[kind].body_link_host === null) {
      assert.equal(subroutine.includes("Do not emit `[[BODY_LINK_HOST]]`"), true, kind);
    } else {
      assert.equal(subroutine.includes("[[BODY_LINK_HOST]]"), true, kind);
      assert.equal(subroutine.includes(anatomy.page_kinds[kind].body_link_host), true, `${kind}: body-link host`);
    }
  }
});

function fixtureBodyForKind(kind: string, anatomy: any): string {
  const sections = anatomy.page_kinds[kind].required_sections;
  const bodySentinel = anatomy.page_kinds[kind].body_link_host === null ? "" : "\n[[BODY_LINK_HOST]]\n";
  const dilutorCount = anatomy.page_kinds[kind].dilutor_placeholder_count_range.min;
  const dilutors = Array.from({ length: dilutorCount }, (_value, index) => `[[DILUTOR_PLACEHOLDER_${index + 1}]]`).join("\n");
  const wordsPerSection = Math.ceil(anatomy.page_kinds[kind].target_word_count_band.min / sections.length);
  return [
    ...sections.map((section: string) => `## ${section}\n${section} ${Array.from({ length: wordsPerSection }, () => "plain").join(" ")}`),
    bodySentinel,
    dilutors
  ].join("\n\n");
}

function validateGeneratedBodyForKind(kind: string, body: string, anatomy: any): void {
  const contract = anatomy.page_kinds[kind];
  for (const section of contract.required_sections) {
    assert.equal(body.includes(`## ${section}`), true, `${kind}: ${section}`);
  }
  const sentinelCount = body.split(BODY_LINK_SENTINEL).length - 1;
  assert.equal(sentinelCount <= 1, true, `${kind}: sentinel max`);
  assert.equal(contract.body_link_host === null ? sentinelCount === 0 : sentinelCount <= 1, true, `${kind}: sentinel rule`);
  const dilutorCount = [...body.matchAll(/\[\[DILUTOR_PLACEHOLDER_(\d+)\]\]/g)].length;
  assert.equal(dilutorCount >= contract.dilutor_placeholder_count_range.min, true, `${kind}: dilutor min`);
  assert.equal(dilutorCount <= contract.dilutor_placeholder_count_range.max, true, `${kind}: dilutor max`);
  const wordCount = body.split(/\s+/).filter((word: string) => /^[a-z0-9-]+$/i.test(word)).length;
  assert.equal(wordCount >= contract.target_word_count_band.min, true, `${kind}: word min`);
  assert.equal(wordCount <= contract.target_word_count_band.max + contract.required_sections.length * 2, true, `${kind}: word max`);
}

assertTest("per-kind structural validation exercises every canonical generator anatomy", () => {
  const anatomy = readJson(".claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json");
  for (const kind of CANONICAL_PAGE_KINDS) {
    validateGeneratedBodyForKind(kind, fixtureBodyForKind(kind, anatomy), anatomy);
  }
});

assertTest("cross_links non-empty hard-halts instead of silently dropping links", () => {
  assert.throws(() => assertNoCrossLinks([{
    slug: "alpha",
    page_kind: "service",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "footer" },
    cross_links: [{ target_site_id: "site-2" }]
  }]), /CROSS_LINKS_NOT_SUPPORTED_V1: alpha/);
});

assertTest("client links use sentinel-or-refuse contract", () => {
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

assertTest("footer client links emit explicit context-escaped anchors", () => {
  const page = {
    slug: "home",
    page_kind: "home",
    client_link: {
      url: `https://client.example/path?amp=1&quote="double"&apostrophe='single'&angle=<tag>`,
      anchor_type: "branded",
      anchor_text: `Client & <Best> "Quoted" 'Apostrophe'`,
      position: "footer"
    },
    cross_links: []
  };
  const placed = injectClientLink("Home body.", page);
  assert.equal(placed.refusal, null);
  assert.equal(
    placed.body,
    `Home body.\n\n<footer><a href="https://client.example/path?amp=1&amp;quote=&quot;double&quot;&amp;apostrophe=&#39;single&#39;&amp;angle=&lt;tag&gt;">Client &amp; &lt;Best&gt; "Quoted" 'Apostrophe'</a></footer>\n`
  );
  assert.equal(placed.body.includes("[Client"), false);
});

assertTest("client-link source parity requires the exact injected form", () => {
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
  const footerSource = injectClientLink("Home body.", footerPage).body;
  const bodySource = injectClientLink(`Service body ${BODY_LINK_SENTINEL}.`, bodyPage).body;
  assertClientLinkSourceParity([footerPage, bodyPage], { home: footerSource, service: bodySource }, []);
  assert.throws(
    () => assertClientLinkSourceParity([footerPage], { home: "https://client.example/?a=1&b=2" }, []),
    /CLIENT_LINK_SOURCE_MISMATCH: home/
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

assertTest("local_qa cluster body links halt as link-plan regressions", () => {
  assert.throws(() => injectClientLink("Topic cluster body.", {
    slug: "airflow-basics",
    page_kind: "topic_cluster",
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
    cross_links: []
  }), /QA_BODY_LINK_PLAN_VIOLATION/);
});

assertTest("local_qa question body links require qa_client_cta marker", () => {
  assert.throws(() => injectClientLink(`Answer body ${BODY_LINK_SENTINEL}.`, {
    slug: "why-short-cycling",
    page_kind: "question_detail",
    qa_client_cta: false,
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
    cross_links: []
  }), /QA_BODY_LINK_PLAN_VIOLATION/);
  const placed = injectClientLink(`Answer body ${BODY_LINK_SENTINEL}.`, {
    slug: "why-short-cycling",
    page_kind: "question_detail",
    qa_client_cta: true,
    client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
    cross_links: []
  });
  assert.equal(placed.refusal, null);
  assert.match(placed.body, /\[Client\]\(https:\/\/client\.example\)/);
});

assertTest("10-page happy path places every planned body link with no refusals", () => {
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

assertTest("body-link refusal policy modes map to halt or continue", () => {
  assert.equal(refusalPolicyAction("halt", 1), "halt");
  assert.equal(refusalPolicyAction("warn", 1), "continue");
  assert.equal(refusalPolicyAction("operator_override", 1), "halt");
  assert.equal(refusalPolicyAction("halt", 0), "continue");
});

assertTest("contact no-host refusal fixture records refusal and policy behavior", () => {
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

assertTest("anchor-text probe NO response produces anchor mismatch refusal", () => {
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

assertTest("dilutor injection validates count and ledger collision", () => {
  const body = "A [[DILUTOR_PLACEHOLDER_1]] and B [[DILUTOR_PLACEHOLDER_2]].";
  const injected = injectDilutors(body, [
    { title: "Authority One", url: "https://authority.example/one" },
    { title: "Authority Two", url: "https://authority.example/two" }
  ], "service", 2, 4);
  assert.match(injected, /\[Authority One\]\(https:\/\/authority\.example\/one\)/);
  assert.throws(() => injectDilutors(body, [{ title: "One", url: "https://authority.example/one" }], "service", 2, 4), /DILUTOR_COUNT_MISMATCH/);
  assert.throws(() => assertNoDilutorCollision(["https://authority.example/one"], ["https://authority.example/one"]), /DILUTOR_URL_COLLISION/);
});

assertTest("banned-word reroll path records rerolls and halts on exhausted budgets", () => {
  const cleaned = scanBannedParagraphs({
    paragraphs: ["This paragraph says delve."],
    bannedTokens: ["delve"],
    rerollCandidates: { 0: ["This paragraph is clean."] },
    perParagraphBudget: 3,
    runCeiling: 3
  });
  assert.deepEqual(cleaned, { paragraphs: ["This paragraph is clean."], rerolls: 1 });
  assert.throws(() => scanBannedParagraphs({
    paragraphs: ["delve"],
    bannedTokens: ["delve"],
    rerollCandidates: { 0: ["delve again", "delve still", "delve last"] },
    perParagraphBudget: 3,
    runCeiling: 5
  }), /BANNED_WORD_REROLL_EXHAUSTED/);
  assert.throws(() => scanBannedParagraphs({
    paragraphs: ["delve", "delve"],
    bannedTokens: ["delve"],
    rerollCandidates: { 0: ["clean"], 1: ["clean"] },
    perParagraphBudget: 3,
    runCeiling: 1
  }), /WEAVER_REROLL_CEILING_EXCEEDED/);
});

assertTest("front matter read and write are deterministic and keep placed_links out", () => {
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

assertTest("refusals renderer is sorted and byte-stable", () => {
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

assertTest("page seed changes when persona hash changes", () => {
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

assertTest("voice seed fragments differentiate formal and informal personas", () => {
  const formal = voiceSeedPromptFragment({
    vocabulary_register: "formal",
    sentence_length_target_cv: 0.35,
    sentence_starter_avoidance: ["Also", "And"],
    idiom_preference: "none"
  });
  const informal = voiceSeedPromptFragment({
    vocabulary_register: "informal",
    sentence_length_target_cv: 0.7,
    sentence_starter_avoidance: ["Furthermore", "Therefore"],
    idiom_preference: "light"
  });
  assert.notEqual(formal, informal);
  assert.match(formal, /Vocabulary register: formal/);
  assert.match(informal, /Vocabulary register: informal/);
});

assertTest("persona and banned-word prep fragments are deterministic pure transforms", () => {
  const persona = personaPromptFragment({
    brand_archetype: "local helper",
    tone_of_voice: "plain",
    writing_instructions: ["avoid hype", "stay specific"],
    voice_seed: {
      vocabulary_register: "plain",
      sentence_length_target_cv: 0.4,
      sentence_starter_avoidance: ["Also"],
      idiom_preference: "none"
    }
  });
  assert.match(persona, /Brand archetype: local helper/);
  assert.equal(
    bannedWordSystemPrompt(["delve", " synergy "], ["delve", "tapestry"]),
    "Avoid these banned tokens exactly: delve, synergy, tapestry."
  );
});

assertTest("resume byte equality holds for deterministic serialization", () => {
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
  const body = "Body with [[DILUTOR_PLACEHOLDER_1]].";
  assert.equal(serializeMarkdownDocument(frontmatter, body), serializeMarkdownDocument(frontmatter, body));
});

assertTest("per-axis drift halts until a matching structured acceptance is present", () => {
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

await assertAsyncTest("replay fixture cache contains one canonical response per page kind", async () => {
  const previousCachePath = process.env.LLM_REPLAY_CACHE_PATH;
  process.env.LLM_REPLAY_CACHE_PATH = path.join(skillDir, "test", "fixtures", "llm", "replay-cache.json");
  for (const kind of CANONICAL_PAGE_KINDS) {
    const response = await generateReplay({
      prompt: `prompt:${kind}`,
      system: "system:content-weaver-fixture",
      seed: `seed:${kind}`,
      max_tokens: 512,
      banned_tokens: []
    });
    assert.match(response.text, new RegExp(`page_kind: ${kind}`));
  }
  if (previousCachePath === undefined) {
    delete process.env.LLM_REPLAY_CACHE_PATH;
  } else {
    process.env.LLM_REPLAY_CACHE_PATH = previousCachePath;
  }
});

assertTest("per-site dispatch success path invokes both post-weave client-link guards", () => {
  const dispatchSource = fs.readFileSync(path.join(skillDir, "scripts", "per-site-dispatch.ts"), "utf8");
  const dropGuardCall = "assertNoSilentlyDroppedClientLinks(handoff.pages, manifestLinksBySlug, refusals);";
  const parityGuardCall = "assertClientLinkSourceParity(handoff.pages, emittedSourceBySlug, refusals);";
  const serializedSourceRead = "fs.readFileSync(path.join(pagesDir, `${page.slug}.md`), \"utf8\")";
  assert.equal(dispatchSource.split(dropGuardCall).length - 1, 1);
  assert.equal(dispatchSource.split(parityGuardCall).length - 1, 1);
  assert.equal(dispatchSource.indexOf(dropGuardCall) > dispatchSource.indexOf(serializedSourceRead), true);
  assert.equal(dispatchSource.indexOf(parityGuardCall) > dispatchSource.indexOf(dropGuardCall), true);
});

await assertAsyncTest("per-site dispatch fixture uses replay provider and writes weave outputs", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "content-weaver-dispatch-"));
  const outputDir = path.join(tempDir, "04-content");
  const cachePath = path.join(tempDir, "replay-cache.json");
  const request = {
    prompt: "dispatch:home",
    system: "system:content-weaver-fixture",
    seed: "dispatch-seed",
    max_tokens: 512,
    banned_tokens: []
  };
  writeReplayResponse(cachePath, request, {
    text: `## hero\nLocal service intro.\n\n## about-snippet\nEditorial host ${BODY_LINK_SENTINEL}.\n\n[[DILUTOR_PLACEHOLDER_1]]\n[[DILUTOR_PLACEHOLDER_2]]`,
    model_id: "replay",
    model_version_snapshot: "fixture",
    wall_clock_seconds: 0,
    evidence: { source: "replay-fixture" }
  });
  const providersPath = path.join(tempDir, "providers.json");
  fs.writeFileSync(providersPath, `${JSON.stringify({
    _schema_version: "1.0.0",
    network_id: "network-1",
    active: false,
    client: { name: "Client", website: "https://client.example" },
    geographies: []
  }, null, 2)}\n`);
  const handoffPath = path.join(tempDir, "handoff.json");
  fs.writeFileSync(handoffPath, `${JSON.stringify({
    mode: "per-site",
    site_id: "site-1",
    output_dir: outputDir,
    providers_path: providersPath,
    pages: [
      {
        slug: "home",
        page_kind: "home",
        client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
        cross_links: []
      }
    ],
    generation_requests_by_slug: { home: request },
    dilutors_by_slug: {
      home: [
        { title: "Authority One", url: "https://authority.example/one" },
        { title: "Authority Two", url: "https://authority.example/two" }
      ]
    },
    frontmatter_by_slug: {
      home: {
        _schema_version: "2.0.0",
        title: "Home",
        meta_description: "Home description",
        schema_payload_path: "03-schema/home.json",
        url_path: "/",
        _weaver_seed: "dispatch-seed",
        _weaver_skill_version: "0.1.0",
        _weave_run_id: "run-1"
      }
    }
  }, null, 2)}\n`);
  const previousCachePath = process.env.LLM_REPLAY_CACHE_PATH;
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  await runPerSiteDispatch(handoffPath);
  assert.equal(fs.existsSync(path.join(outputDir, "pages", "home.md")), true);
  assert.equal(fs.existsSync(path.join(outputDir, "weave-manifest.json")), true);
  assert.equal(fs.existsSync(path.join(outputDir, "refusals.json")), true);
  const manifest = JSON.parse(fs.readFileSync(path.join(outputDir, "weave-manifest.json"), "utf8"));
  assertNoSilentlyDroppedClientLinks(JSON.parse(fs.readFileSync(handoffPath, "utf8")).pages, { home: manifest.pages[0].links }, []);
  if (previousCachePath === undefined) {
    delete process.env.LLM_REPLAY_CACHE_PATH;
  } else {
    process.env.LLM_REPLAY_CACHE_PATH = previousCachePath;
  }
});

await assertAsyncTest("per-site dispatch resolves canonical output_dir under repo root", async () => {
  const tempDir = path.join(root, ".temp", "write-satellite-content", "canonical-output-dir");
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });
  const outputDir = path.join(tempDir, "04-content");
  const cachePath = path.join(tempDir, "replay-cache.json");
  const request = {
    prompt: "dispatch:canonical-home",
    system: "system:content-weaver-fixture",
    seed: "dispatch-canonical-seed",
    max_tokens: 512,
    banned_tokens: []
  };
  writeReplayResponse(cachePath, request, {
    text: `## hero\nLocal service intro.\n\n## about-snippet\nEditorial host ${BODY_LINK_SENTINEL}.\n\n[[DILUTOR_PLACEHOLDER_1]]`,
    model_id: "replay",
    model_version_snapshot: "fixture",
    wall_clock_seconds: 0,
    evidence: { source: "replay-fixture" }
  });
  const providersPath = path.join(tempDir, "providers.json");
  fs.writeFileSync(providersPath, `${JSON.stringify({
    _schema_version: "1.0.0",
    network_id: "network-canonical",
    active: false,
    client: { name: "Client", website: "https://client.example" },
    geographies: []
  }, null, 2)}\n`);
  const handoffPath = path.join(tempDir, "handoff.json");
  fs.writeFileSync(handoffPath, `${JSON.stringify({
    mode: "per-site",
    site_id: "site-canonical",
    output_dir: "/.temp/write-satellite-content/canonical-output-dir/04-content",
    providers_path: providersPath,
    pages: [
      {
        slug: "home",
        page_kind: "home",
        client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
        cross_links: []
      }
    ],
    generation_requests_by_slug: { home: request },
    dilutors_by_slug: {
      home: [
        { title: "Authority One", url: "https://authority.example/one" }
      ]
    },
    frontmatter_by_slug: {
      home: {
        _schema_version: "2.0.0",
        title: "Home",
        meta_description: "Home description",
        schema_payload_path: "03-schema/home.json",
        url_path: "/",
        _weaver_seed: "dispatch-canonical-seed",
        _weaver_skill_version: "0.1.0",
        _weave_run_id: "run-canonical"
      }
    }
  }, null, 2)}\n`);
  const previousCachePath = process.env.LLM_REPLAY_CACHE_PATH;
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  await runPerSiteDispatch(handoffPath);
  assert.equal(fs.existsSync(path.join(outputDir, "pages", "home.md")), true);
  assert.equal(fs.existsSync(path.join(outputDir, "weave-manifest.json")), true);
  if (previousCachePath === undefined) {
    delete process.env.LLM_REPLAY_CACHE_PATH;
  } else {
    process.env.LLM_REPLAY_CACHE_PATH = previousCachePath;
  }
});

assertTest("dry-run report records feasibility blockers without prose generation", () => {
  const report = buildDryRunReport({
    site_id: "site-1",
    linkPlanPages: [{
      slug: "contact",
      page_kind: "contact",
      client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
      cross_links: []
    }],
    noHostKinds: ["contact"],
    plannedDilutorUrls: ["https://authority.example/one"],
    ledgerUrls: ["https://authority.example/one"]
  });
  assert.equal(report.prose_generated, false);
  assert.deepEqual(report.blocking_codes, ["BODY_LINK_HOST_INFEASIBLE", "DILUTOR_URL_COLLISION"]);
});

assertTest("canonical JSON is stable across key order and replay key is seed-sensitive", () => {
  assert.equal(canonicalJson({ b: 2, a: 1 }), canonicalJson({ a: 1, b: 2 }));
  const request = {
    prompt: "Prompt",
    system: "System",
    seed: "seed",
    max_tokens: 100,
    banned_tokens: ["delve"]
  };
  assert.notEqual(replayKey(request), replayKey({ ...request, seed: "seed-2" }));
  assert.equal(replayKey(request), replayKey({ ...request }));
});

await assertAsyncTest("replay provider reads canonical cache entries", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "content-weaver-replay-"));
  const cachePath = path.join(tempDir, "replay-cache.json");
  const request = {
    prompt: "Prompt",
    system: "System",
    seed: "seed",
    max_tokens: 100,
    banned_tokens: []
  };
  writeReplayResponse(cachePath, request, {
    text: "Generated body",
    model_id: "replay",
    model_version_snapshot: "fixture",
    wall_clock_seconds: 0,
    evidence: { source: "replay-fixture" }
  });
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  const response = await generateReplay(request);
  assert.equal(response.text, "Generated body");
});

await assertAsyncTest("replay capture mode writes live response into cache", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "content-weaver-capture-"));
  const cachePath = path.join(tempDir, "replay-cache.json");
  const request = {
    prompt: "Prompt",
    system: "System",
    seed: "seed",
    max_tokens: 100,
    banned_tokens: []
  };
  const captured = await captureReplayResponse(cachePath, request, async () => ({
    text: "Live body",
    model_id: "anthropic-test",
    model_version_snapshot: "snapshot",
    wall_clock_seconds: 0,
    evidence: { source: "replay-fixture" }
  }));
  assert.equal(captured.text, "Live body");
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  const replayed = await generateReplay(request);
  assert.equal(replayed.text, "Live body");
});

assertTest("anthropic request body carries only model, effort, and prompt", () => {
  const request = {
    prompt: "Write the page.",
    system: "System prompt.",
    seed: "seed-1",
    max_tokens: 512,
    banned_tokens: ["delve"]
  };
  const body = buildAnthropicRequestBody(request);
  assert.equal(body.model, "claude-opus-5-5");
  assert.equal(body.output_config.effort, "low");
  assert.deepEqual(body.messages, [{ role: "user", content: request.prompt }]);
  for (const key of ["temperature", "top_p", "top_k", "logit_bias", "seed", "banned_tokens"]) {
    assert.equal(Object.prototype.hasOwnProperty.call(body, key), false, key);
  }
});

assertTest("anthropic text mapping concatenates text blocks and throws on zero text", () => {
  const message = {
    content: [
      { type: "thinking", thinking: "reasoning" },
      { type: "text", text: "A" },
      { type: "text", text: "B" }
    ],
    model: "claude-opus-5-5"
  };
  assert.equal(mapAnthropicText(message), "AB");
  assert.throws(
    () => mapAnthropicText({ content: [{ type: "thinking" }, { type: "tool_use" }], model: "claude-opus-5-5" }),
    /ANTHROPIC_NO_TEXT_BLOCKS model=claude-opus-5-5 block_types=thinking,tool_use/
  );
});

async function withStubbedAnthropic(status: number, responseBody: string, run: () => Promise<void>): Promise<void> {
  const previousFetch = globalThis.fetch;
  const previousApiKey = process.env.ANTHROPIC_API_KEY;
  globalThis.fetch = (async () => ({ ok: status >= 200 && status < 300, status, text: async () => responseBody })) as unknown as typeof fetch;
  process.env.ANTHROPIC_API_KEY = "test-dummy";
  try {
    await run();
  } finally {
    globalThis.fetch = previousFetch;
    if (previousApiKey === undefined) {
      delete process.env.ANTHROPIC_API_KEY;
    } else {
      process.env.ANTHROPIC_API_KEY = previousApiKey;
    }
  }
}

await assertAsyncTest("generateAnthropic returns text and evidence from a stubbed response", async () => {
  const request = { prompt: "Prompt", system: "System", seed: "seed", max_tokens: 100, banned_tokens: [] };
  await withStubbedAnthropic(200, JSON.stringify({ content: [{ type: "text", text: "Body" }], model: "claude-opus-5-5" }), async () => {
    const result = await generateAnthropic(request);
    assert.equal(result.text, "Body");
    assert.deepEqual(result.evidence, {
      source: "anthropic",
      requested_model: "claude-opus-5-5",
      requested_effort: "low",
      returned_model: "claude-opus-5-5"
    });
  });
  await withStubbedAnthropic(200, JSON.stringify({ content: [{ type: "text", text: "Body" }], model: "claude-opus-5-5-20260901" }), async () => {
    const result = await generateAnthropic(request);
    assert.equal(result.evidence.returned_model, "claude-opus-5-5-20260901");
  });
});

await assertAsyncTest("generateAnthropic rejects mismatched returned models with structured fields", async () => {
  const request = { prompt: "Prompt", system: "System", seed: "seed", max_tokens: 100, banned_tokens: [] };
  for (const returnedModel of ["claude-sonnet-5", "claude-opus-5-5-preview"]) {
    await withStubbedAnthropic(200, JSON.stringify({ content: [{ type: "text", text: "Body" }], model: returnedModel }), async () => {
      await assert.rejects(generateAnthropic(request), (error: unknown) => {
        assert.equal(error instanceof GenerationModelMismatchError, true);
        const mismatch = error as InstanceType<typeof GenerationModelMismatchError>;
        assert.equal(mismatch.requested_model, "claude-opus-5-5");
        assert.equal(mismatch.requested_effort, "low");
        assert.equal(mismatch.returned_model, returnedModel);
        return true;
      });
    });
  }
});

await assertAsyncTest("generateAnthropic surfaces non-2xx status and body", async () => {
  const request = { prompt: "Prompt", system: "System", seed: "seed", max_tokens: 100, banned_tokens: [] };
  await withStubbedAnthropic(400, "invalid request body", async () => {
    await assert.rejects(generateAnthropic(request), /ANTHROPIC_GENERATE_FAILED status=400 body=invalid request body/);
  });
});

await assertAsyncTest("capture mode writes no cache entry when the live response mismatches", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "content-weaver-capture-block-"));
  const cachePath = path.join(tempDir, "replay-cache.json");
  writeReplayResponse(cachePath, { prompt: "other", system: "System", seed: "other", max_tokens: 100, banned_tokens: [] }, {
    text: "Existing body",
    model_id: "replay",
    model_version_snapshot: "fixture",
    wall_clock_seconds: 0,
    evidence: { source: "replay-fixture" }
  });
  const before = fs.readFileSync(cachePath, "utf8");
  const request = { prompt: "Prompt", system: "System", seed: "seed", max_tokens: 100, banned_tokens: [] };
  const previousCachePath = process.env.LLM_REPLAY_CACHE_PATH;
  const previousCapture = process.env.LLM_CAPTURE;
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  process.env.LLM_CAPTURE = "1";
  try {
    await withStubbedAnthropic(200, JSON.stringify({ content: [{ type: "text", text: "Body" }], model: "claude-sonnet-5" }), async () => {
      await assert.rejects(generateReplay(request), /ANTHROPIC_MODEL_MISMATCH/);
    });
    assert.equal(fs.readFileSync(cachePath, "utf8"), before);
  } finally {
    if (previousCachePath === undefined) {
      delete process.env.LLM_REPLAY_CACHE_PATH;
    } else {
      process.env.LLM_REPLAY_CACHE_PATH = previousCachePath;
    }
    if (previousCapture === undefined) {
      delete process.env.LLM_CAPTURE;
    } else {
      process.env.LLM_CAPTURE = previousCapture;
    }
  }
});

await assertAsyncTest("per-site dispatch writes no page or manifest when generation mismatches", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "content-weaver-dispatch-block-"));
  const outputDir = path.join(tempDir, "04-content");
  const cachePath = path.join(tempDir, "replay-cache.json");
  const request = {
    prompt: "dispatch:mismatched-home",
    system: "system:content-weaver-fixture",
    seed: "dispatch-mismatched-seed",
    max_tokens: 512,
    banned_tokens: []
  };
  writeReplayResponse(cachePath, { prompt: "other", system: "System", seed: "other", max_tokens: 100, banned_tokens: [] }, {
    text: "Existing body",
    model_id: "replay",
    model_version_snapshot: "fixture",
    wall_clock_seconds: 0,
    evidence: { source: "replay-fixture" }
  });
  const providersPath = path.join(tempDir, "providers.json");
  fs.writeFileSync(providersPath, `${JSON.stringify({
    _schema_version: "1.0.0",
    network_id: "network-1",
    active: false,
    client: { name: "Client", website: "https://client.example" },
    geographies: []
  }, null, 2)}\n`);
  const handoffPath = path.join(tempDir, "handoff.json");
  fs.writeFileSync(handoffPath, `${JSON.stringify({
    mode: "per-site",
    site_id: "site-1",
    output_dir: outputDir,
    providers_path: providersPath,
    pages: [
      {
        slug: "home",
        page_kind: "home",
        client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
        cross_links: []
      }
    ],
    generation_requests_by_slug: { home: request },
    dilutors_by_slug: {
      home: [
        { title: "Authority One", url: "https://authority.example/one" }
      ]
    },
    frontmatter_by_slug: {
      home: {
        _schema_version: "2.0.0",
        title: "Home",
        meta_description: "Home description",
        schema_payload_path: "03-schema/home.json",
        url_path: "/",
        _weaver_seed: "dispatch-mismatched-seed",
        _weaver_skill_version: "0.1.0",
        _weave_run_id: "run-1"
      }
    }
  }, null, 2)}\n`);
  const previousCachePath = process.env.LLM_REPLAY_CACHE_PATH;
  const previousCapture = process.env.LLM_CAPTURE;
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  process.env.LLM_CAPTURE = "1";
  try {
    await withStubbedAnthropic(200, JSON.stringify({ content: [{ type: "text", text: "Body" }], model: "claude-sonnet-5" }), async () => {
      await assert.rejects(runPerSiteDispatch(handoffPath), /ANTHROPIC_MODEL_MISMATCH/);
    });
    assert.equal(fs.existsSync(path.join(outputDir, "pages", "home.md")), false);
    assert.equal(fs.existsSync(path.join(outputDir, "weave-manifest.json")), false);
  } finally {
    if (previousCachePath === undefined) {
      delete process.env.LLM_REPLAY_CACHE_PATH;
    } else {
      process.env.LLM_REPLAY_CACHE_PATH = previousCachePath;
    }
    if (previousCapture === undefined) {
      delete process.env.LLM_CAPTURE;
    } else {
      process.env.LLM_CAPTURE = previousCapture;
    }
  }
});

assertTest("empty refusals artifact is emitted as canonical JSON shape", () => {
  const emptyRefusals = {
    _schema_version: "1.0.0",
    iso_timestamp: "2026-05-06T00:00:00.000Z",
    refusals: []
  };
  assert.deepEqual(emptyRefusals.refusals, []);
  assert.equal(renderRefusals(emptyRefusals.refusals), "");
});

assertTest("halt handler preserves failed content with Windows-safe unique name", () => {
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
