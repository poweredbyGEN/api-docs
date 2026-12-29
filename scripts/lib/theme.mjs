// GEN's one light and dark theme is the published gen-ui package. The build
// reads its two CSS files at the latest release; no colour is copied here.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { request } from "./fetch.mjs";

const REGISTRY = "https://git.gen.pro/api/packages/GEN/npm/@poweredbygen%2Fgen-ui";
const FILES = ["src/styles/tokens-all.generated.css", "src/styles/theme-light.generated.css"];
const check = (css) => {
  for (const mark of ["[data-theme='dark']", "[data-theme='light']", "--g-surface-page", "--g-text-accent"]) {
    if (!css.includes(mark)) throw new Error(`DOCS_THEME_INVALID missing ${mark}`);
  }
  return css;
};

async function registry(url) {
  const token = process.env.GITEA_NPM_TOKEN;
  if (!token) throw new Error("GITEA_NPM_TOKEN is required (or GEN_UI_DIR, a gen-ui checkout)");
  const response = await request(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`DOCS_THEME_UNREADABLE HTTP ${response.status}`);
  return response;
}

const latest = async () => {
  const data = await (await registry(REGISTRY)).json();
  return data.versions[data["dist-tags"].latest];
};
const local = () => check(FILES.map((file) => readFileSync(path.join(process.env.GEN_UI_DIR, file), "utf8")).join("\n"));

export const themeVersion = async () =>
  process.env.GEN_UI_DIR ? createHash("sha256").update(local()).digest("hex") : (await latest()).version;

export async function readTheme() {
  if (process.env.GEN_UI_DIR) return { css: local(), version: await themeVersion() };
  const { version, dist } = await latest();
  const bytes = Buffer.from(await (await registry(dist.tarball)).arrayBuffer());
  if (dist.integrity && dist.integrity !== `sha512-${createHash("sha512").update(bytes).digest("base64")}`) throw new Error("DOCS_THEME_CORRUPT");
  const dir = mkdtempSync(path.join(os.tmpdir(), "gen-ui-"));
  try {
    writeFileSync(path.join(dir, "p.tgz"), bytes);
    execFileSync("tar", ["-xzf", "p.tgz", ...FILES.map((file) => `package/${file}`)], { cwd: dir });
    return { css: check(FILES.map((file) => readFileSync(path.join(dir, "package", file), "utf8")).join("\n")), version };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
