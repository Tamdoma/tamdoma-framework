import { expect, test } from "bun:test";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  injectClientLink,
  pageBodySha256,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
  validateAnchorJudgments,
  type AnchorJudgment,
  type LinkPlanPage
} from "../scripts/content-weaver-contract";

const FRONTMATTER = {
  slug: "service",
  kind: "service",
  _schema_version: "2.0.0",
  title: "Service",
  meta_description: "Service description",
  schema_payload_path: "03-schema/service.json",
  url_path: "/service",
  _weaver_seed: "seed",
  _weaver_skill_version: "0.1.0",
  _weave_run_id: "run-1"
};

const BODY = [
  "Local intro with a [Sunward Air](https://www.sunwardair.example/) mention.",
  "",
  "Authority reading: [Authority One](https://authority.example/one)."
].join("\n");

const FOOTER_PAGE: LinkPlanPage = {
  slug: "service",
  page_kind: "service",
  client_link: { url: "https://client.example/", anchor_type: "branded", anchor_text: "Client Home", position: "footer" },
  cross_links: []
};

const WRITTEN = injectClientLink(BODY, FOOTER_PAGE).body;

function judgment(anchor_text: string, target_url: string): AnchorJudgment {
  return {
    anchor_text,
    target_url,
    verdict: "YES",
    rationale: "Anchors the target naturally.",
    session_id: "session-1",
    tool_use_id: "tool-1"
  };
}

function cleanJudgments(): AnchorJudgment[] {
  return [
    judgment("Sunward Air", "https://www.sunwardair.example/"),
    judgment("Authority One", "https://authority.example/one"),
    judgment("Client Home", "https://client.example/")
  ];
}

test("pageBodySha256 hashes the parsed body, ignoring manifest fields", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "content-batch-contract-"));
  const pagePath = path.join(dir, "service.md");
  fs.writeFileSync(pagePath, serializeMarkdownDocument(FRONTMATTER, WRITTEN));
  const first = pageBodySha256(pagePath);
  expect(first).toBe(sha256(parseMarkdownDocument(fs.readFileSync(pagePath, "utf8")).body));
  fs.writeFileSync(pagePath, serializeMarkdownDocument({ ...FRONTMATTER, title: "Renamed", meta_description: "Changed" }, WRITTEN));
  expect(pageBodySha256(pagePath)).toBe(first);
  fs.writeFileSync(pagePath, serializeMarkdownDocument(FRONTMATTER, `${WRITTEN}Edited sentence.`));
  expect(pageBodySha256(pagePath)).not.toBe(first);
});

test("validateAnchorJudgments accepts judgments covering every body link including the footer", () => {
  expect(() => validateAnchorJudgments(WRITTEN, sha256(WRITTEN), cleanJudgments())).not.toThrow();
});

test("validateAnchorJudgments rejects old evidence for an edited body", () => {
  const edited = `${WRITTEN}Edited sentence.`;
  expect(() => validateAnchorJudgments(edited, sha256(WRITTEN), cleanJudgments())).toThrow(/ANCHOR_JUDGMENT_BODY_MISMATCH/);
});

test("validateAnchorJudgments rejects a stale judged hash", () => {
  expect(() => validateAnchorJudgments(WRITTEN, sha256("an earlier body"), cleanJudgments())).toThrow(/ANCHOR_JUDGMENT_BODY_MISMATCH/);
});

test("validateAnchorJudgments rejects judgments for a retargeted link", () => {
  const retargeted = WRITTEN.replace("https://authority.example/one", "https://authority.example/two");
  expect(() => validateAnchorJudgments(retargeted, sha256(retargeted), cleanJudgments())).toThrow(/ANCHOR_JUDGMENT_LINK_MISMATCH/);
});
