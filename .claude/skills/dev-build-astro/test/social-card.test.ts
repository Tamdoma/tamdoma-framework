import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOCIAL_CARD = path.join(HERE, "..", "scripts", "social-card.ts");

const scratch: string[] = [];
afterEach(() => {
  while (scratch.length > 0) rmSync(scratch.pop() as string, { recursive: true, force: true });
});

const TOKENS = `meta:
  project: "Café Ñandú & Co."
  theme_mode: "light"
semantic:
  colors:
    light:
      brand:
        accent: "#985304"
        onAccent: "#FFFFFF"
`;

function project(tokens?: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "social-card-"));
  scratch.push(dir);
  mkdirSync(path.join(dir, "public"), { recursive: true });
  mkdirSync(path.join(dir, "design-system"), { recursive: true });
  if (tokens !== undefined) {
    writeFileSync(path.join(dir, "design-system", "tokens.yaml"), tokens);
  }
  return dir;
}

function run(projectDir: string): { exitCode: number | null; stderr: string } {
  const proc = Bun.spawnSync([process.execPath, SOCIAL_CARD, "--project-path", projectDir, "--design-system", path.join(projectDir, "design-system")], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return { exitCode: proc.exitCode, stderr: proc.stderr.toString() };
}

test("card is a 1200x630 JPEG under 300KB on the accent color", async () => {
  const dir = project(TOKENS);
  const result = run(dir);
  expect(result.exitCode).toBe(0);
  const cardPath = path.join(dir, "public", "og-image.jpg");
  expect(existsSync(cardPath)).toBe(true);
  const bytes = readFileSync(cardPath);
  const meta = await sharp(bytes).metadata();
  expect(meta.format).toBe("jpeg");
  expect(meta.width).toBe(1200);
  expect(meta.height).toBe(630);
  expect(bytes.length).toBeLessThan(300 * 1024);
  // A rendered site name means the image is not a flat fill: a solid 1200x630
  // JPEG of one color is far smaller and byte-identical to a blank card.
  const flat = await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#985304" } }).jpeg({ quality: 80 }).toBuffer();
  expect(bytes.equals(flat)).toBe(false);
});

test("missing site name, accent or onAccent halts naming the input and writes no card", () => {
  const cases: Array<[string, string]> = [
    [TOKENS.replace('  project: "Café Ñandú & Co."\n', ""), "meta.project"],
    [TOKENS.replace('        accent: "#985304"\n', ""), "semantic.colors.light.brand.accent"],
    [TOKENS.replace('        onAccent: "#FFFFFF"\n', ""), "semantic.colors.light.brand.onAccent"],
  ];
  for (const [tokens, input] of cases) {
    const dir = project(tokens);
    const result = run(dir);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain(input);
    expect(existsSync(path.join(dir, "public", "og-image.jpg"))).toBe(false);
  }
});

test("rerun after a token color change replaces the card and leaves other public files", async () => {
  const dir = project(TOKENS);
  writeFileSync(path.join(dir, "public", "marker.txt"), "marker bytes");
  const first = run(dir);
  expect(first.exitCode).toBe(0);
  const before = readFileSync(path.join(dir, "public", "og-image.jpg"));

  writeFileSync(path.join(dir, "design-system", "tokens.yaml"), TOKENS.replace("#985304", "#1D4ED8"));
  const second = run(dir);
  expect(second.exitCode).toBe(0);
  const after = readFileSync(path.join(dir, "public", "og-image.jpg"));

  expect(after.equals(before)).toBe(false);
  expect(readFileSync(path.join(dir, "public", "marker.txt"), "utf8")).toBe("marker bytes");
});
