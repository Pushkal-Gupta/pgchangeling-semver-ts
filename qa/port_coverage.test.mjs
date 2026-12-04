// The port's coverage while every tape replays through it (white-box, the port side).
//
// `pgchangeling qa run` runs this from semver-ts/ under
//   node --test --experimental-test-coverage --test-reporter=lcov
// ([white] port_coverage_cmd in qa/spec.toml). It feeds every request of every tape in
// shadow/ and shadow/qa/ to the adapter's answer() in this process, so Node's coverage sees
// each line and branch of the compiled port (dist/*.js) that a recorded call reaches. Whether
// each answer is right is the replay's job; here every request must get an answer that is not
// "unsupported", since every function on the tapes is ported.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { answer } from "../semver-ts/dist/protocol.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tapes = ["shadow", join("shadow", "qa")].flatMap((d) => {
  try {
    return readdirSync(join(root, d)).filter((f) => f.endsWith(".jsonl")).map((f) => join(root, d, f));
  } catch {
    return [];
  }
});

test("every recorded request gets an answer", () => {
  let n = 0;
  for (const tape of tapes) {
    for (const line of readFileSync(tape, "utf8").split("\n")) {
      if (!line.trim()) continue;
      // The tape line is the request: answer() reads fn, args and kwargs from it and
      // ignores the recorded answer, and parsing the line itself keeps integers past 2**53
      // and floats such as 1.0 as they were recorded.
      const got = answer(line);
      assert.notEqual(got, '{"unsupported":true}', `${tape}: ${line.slice(0, 120)}`);
      n += 1;
    }
  }
  assert.ok(n > 0, "no tapes found");
});
