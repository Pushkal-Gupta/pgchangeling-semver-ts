// The static technique's record (qa/white/static.json) must list every eslint error.
//
// The engine keeps one finding per (rule, path, line, message), so two errors of the same
// rule on one line would count once in the record and twice in eslint's own total. This
// runs eslint as the engine does and requires one record per error, at the same rule, path
// and line. qa/run.sh runs it after the engine; by hand: node --test qa/static_record.test.mjs

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = join(root, "semver-ts");

test("every eslint error has its own record in qa/white/static.json", () => {
  const p = spawnSync(join(pkg, "node_modules", ".bin", "eslint"), ["--format", "json", "."],
    { cwd: pkg, encoding: "utf8" });
  const errors = JSON.parse(p.stdout).flatMap((f) =>
    f.messages.map((m) => `${m.ruleId} ${relative(pkg, f.filePath)}:${m.line}`));
  const record = JSON.parse(readFileSync(join(root, "qa", "white", "static.json"), "utf8"))
    .findings.filter((f) => f.tool === "eslint")
    .map((f) => `${f.rule} ${f.path}:${f.line}`);
  assert.deepEqual(errors.toSorted(), record.toSorted());
});
