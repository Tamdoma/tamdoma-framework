import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BODY_LINK_SENTINEL } from "../content-weaver-contract";
import { runPerSiteDispatch } from "../per-site-dispatch";
import type { GenerationEvidence, GenerationRequest } from "./provider";

type ManifestPage = {
  slug: string;
  kind: string;
  generation: GenerationEvidence;
};

type WeaveManifest = {
  pages: ManifestPage[];
};

const root = process.cwd();
const tempRoot = path.join(root, ".temp", "satellite-generator-opus");
const committedCachePath = path.join(root, ".claude", "skills", "write-satellite-content", "test", "fixtures", "llm", "replay-cache.json");
const cachePath = path.join(tempRoot, "replay-cache.json");
const outputDir = path.join(tempRoot, "04-content");
const providersPath = path.join(tempRoot, "providers.json");
const handoffPath = path.join(tempRoot, "handoff.json");
const e2ePath = path.join(tempRoot, "e2e.json");

const replayedRequest: GenerationRequest = {
  prompt: "prompt:home",
  system: "system:content-weaver-fixture",
  seed: "seed:home",
  max_tokens: 512,
  banned_tokens: []
};

const capturedRequest: GenerationRequest = {
  prompt: "prompt:e2e-captured-home",
  system: "system:content-weaver-e2e",
  seed: "seed:e2e-captured-home",
  max_tokens: 512,
  banned_tokens: []
};

const stubbedBody = [
  "## hero",
  "Local service intro.",
  "",
  "## about-snippet",
  `Editorial host ${BODY_LINK_SENTINEL}.`,
  "",
  "[[DILUTOR_PLACEHOLDER_1]]",
  "[[DILUTOR_PLACEHOLDER_2]]"
].join("\n");

const expectedGeneration: Record<string, GenerationEvidence> = {
  home: { source: "replay-fixture" },
  "home-2": {
    source: "anthropic",
    requested_model: "claude-opus-5-5",
    requested_effort: "low",
    returned_model: "claude-opus-5-5"
  }
};

function stage(): void {
  fs.rmSync(tempRoot, { recursive: true, force: true });
  fs.mkdirSync(tempRoot, { recursive: true });
  fs.copyFileSync(committedCachePath, cachePath);
  fs.writeFileSync(providersPath, `${JSON.stringify({
    _schema_version: "1.0.0",
    network_id: "network-e2e",
    active: false,
    client: { name: "Client", website: "https://client.example" },
    geographies: []
  }, null, 2)}\n`);
  fs.writeFileSync(handoffPath, `${JSON.stringify({
    mode: "per-site",
    site_id: "site-e2e",
    output_dir: outputDir,
    providers_path: providersPath,
    pages: [
      {
        slug: "home",
        page_kind: "home",
        client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "footer" },
        cross_links: []
      },
      {
        slug: "home-2",
        page_kind: "home",
        client_link: { url: "https://client.example", anchor_type: "branded", anchor_text: "Client", position: "body" },
        cross_links: []
      }
    ],
    generation_requests_by_slug: { home: replayedRequest, "home-2": capturedRequest },
    dilutors_by_slug: {
      home: [],
      "home-2": [
        { title: "Authority One", url: "https://authority.example/one" },
        { title: "Authority Two", url: "https://authority.example/two" }
      ]
    },
    frontmatter_by_slug: {
      home: {
        title: "Home",
        meta_description: "Home description",
        schema_payload_path: "03-schema/home.json",
        _weaver_seed: "seed:home",
        _weaver_skill_version: "0.1.0",
        _weave_run_id: "run-e2e"
      },
      "home-2": {
        title: "Home Two",
        meta_description: "Home two description",
        schema_payload_path: "03-schema/home-2.json",
        _weaver_seed: "seed:e2e-captured-home",
        _weaver_skill_version: "0.1.0",
        _weave_run_id: "run-e2e"
      }
    }
  }, null, 2)}\n`);
}

async function main(): Promise<void> {
  stage();
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  process.env.LLM_CAPTURE = "1";
  process.env.ANTHROPIC_API_KEY = "e2e-dummy-key";
  globalThis.fetch = (async () => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify({
      content: [
        { type: "thinking", thinking: "e2e stub reasoning" },
        { type: "text", text: stubbedBody }
      ],
      model: "claude-opus-5-5"
    })
  })) as unknown as typeof fetch;

  await runPerSiteDispatch(handoffPath);

  const manifest = JSON.parse(fs.readFileSync(path.join(outputDir, "weave-manifest.json"), "utf8")) as WeaveManifest;
  fs.writeFileSync(e2ePath, `${JSON.stringify({
    _schema_version: "1.0.0",
    site_id: "site-e2e",
    pages: manifest.pages.map((page) => ({ slug: page.slug, generation: page.generation }))
  }, null, 2)}\n`);

  const mismatched = Object.entries(expectedGeneration)
    .filter(([slug, expected]) => {
      const page = manifest.pages.find((candidate) => candidate.slug === slug);
      try {
        assert.deepEqual(page === undefined ? undefined : page.generation, expected);
        return false;
      } catch {
        return true;
      }
    })
    .map(([slug]) => slug);
  if (mismatched.length > 0) {
    console.error(`E2E_GENERATION_MISMATCH pages=${mismatched.join(",")}`);
    process.exit(1);
  }
  console.log("ok - e2e generator check: home replay-fixture, home-2 anthropic capture");
}

if (require.main === module) {
  void main();
}
