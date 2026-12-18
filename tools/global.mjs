import path from "node:path";
import Module, { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url));
const localModules = path.join(here, "..", "node_modules");

function globalRoot() {
  try {
    return execFileSync("npm", ["root", "-g"], { encoding: "utf8", timeout: 10000 }).trim();
  } catch (error) {
    return process.env.APPDATA ? path.join(process.env.APPDATA, "npm", "node_modules") : "";
  }
}

const globalModules = globalRoot();
const paths = [process.env.NODE_PATH, localModules, globalModules].filter(Boolean);

process.env.NODE_PATH = [...new Set(paths)].join(path.delimiter);
Module._initPaths();

const require = createRequire(import.meta.url);

export function loadPackage(name) {
  return require(name);
}

export async function loadPlaywright() {
  return require("playwright");
}

export { localModules, globalModules };
