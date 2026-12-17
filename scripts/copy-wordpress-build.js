import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("../", import.meta.url)));
const buildDirectory = resolve(projectRoot, "dist");
const pluginBuildDirectory = resolve(projectRoot, "wordpress-plugin/verta-dashboard/dist");

if (!existsSync(buildDirectory)) {
  throw new Error("Vite build output was not found in dist.");
}

rmSync(pluginBuildDirectory, { recursive: true, force: true });
mkdirSync(dirname(pluginBuildDirectory), { recursive: true });
cpSync(buildDirectory, pluginBuildDirectory, { recursive: true });
