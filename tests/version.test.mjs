import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";

const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url)));
const tauriConfig = JSON.parse(await readFile(new URL("../src-tauri/tauri.conf.json", import.meta.url)));

test("package and Tauri versions stay in sync", () => {
  assert.match(packageJson.version, /^\d+\.\d+\.\d+$/);
  assert.equal(tauriConfig.version, packageJson.version);
});
