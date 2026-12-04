import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { answer, decode, encode } from "../protocol.js";

const tapeDirectory = new URL("../../../shadow/", import.meta.url);

for (const filename of readdirSync(tapeDirectory).filter((name) => name.endsWith(".jsonl")).sort()) {
  void test(`replays ${filename}`, () => {
    const lines = readFileSync(new URL(filename, tapeDirectory), "utf8").trimEnd().split("\n");
    // holdout.jsonl only checks a fix and never decides one, so its mismatches name the line
    // and leave out the expected and actual answers.
    const quiet = filename === "holdout.jsonl";
    const mismatches: string[] = [];

    for (const [index, line] of lines.entries()) {
      const recorded = decode(line) as { result: unknown; error: string | null };
      const expected = recorded.error === null ? { result: recorded.result } : { error: recorded.error };
      const actual = decode(answer(line));

      if (!isDeepStrictEqual(actual, expected) && mismatches.length < 5) {
        mismatches.push(
          quiet
            ? `line ${String(index + 1)}`
            : `line ${String(index + 1)}: expected ${encode(expected)}; got ${answer(line)}`,
        );
      }
    }

    assert.equal(
      mismatches.length,
      0,
      `${filename} did not match the recorded Python calls:\n${mismatches.join("\n")}`,
    );
  });
}
