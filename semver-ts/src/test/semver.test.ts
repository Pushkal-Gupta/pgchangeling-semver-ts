import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  bumpBuild,
  bumpMajor,
  bumpMinor,
  bumpPatch,
  bumpPrerelease,
  call,
  compare,
  finalizeVersion,
  isValid,
  match,
  maxVer,
  minVer,
  parse,
  PyFloat,
} from "../index.js";
import { answer } from "../protocol.js";

test("prerelease precedence follows semver 2.0.0", () => {
  const ordered = ["1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta", "1.0.0-beta",
    "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0"];
  for (let i = 0; i + 1 < ordered.length; i++) {
    assert.equal(compare(ordered[i] as string, ordered[i + 1] as string), -1);
    assert.equal(compare(ordered[i + 1] as string, ordered[i] as string), 1);
  }
});

test("numbers beyond 2^53 keep their exact value", () => {
  const big = "123456789012345678901234567890";
  assert.equal(parse(`${big}.0.1`).major, BigInt(big));
  assert.equal(call("bump_major", [`${big}.0.1`]), "123456789012345678901234567891.0.0");
});

test("bump_build keeps leading zeros and appends .0 when there is no digit", () => {
  assert.equal(bumpBuild("1.2.3+build.0099"), "1.2.3+build.0100");
  assert.equal(bumpBuild("1.2.3+abc"), "1.2.3+abc.0");
  assert.equal(bumpPrerelease("1.2.3", null), "1.2.3-rc.1");
});

test("max_ver and min_ver keep the first argument on a tie", () => {
  assert.equal(maxVer("1.0.0+a", "1.0.0+b"), "1.0.0+a");
  assert.equal(minVer("1.0.0+a", "1.0.0+b"), "1.0.0+a");
});

test("plain TypeScript API documentation examples match python-semver", () => {
  assert.equal(compare("1.0.0", "2.0.0"), -1);
  assert.deepEqual(parse("1.2.3"), {
    major: 1n,
    minor: 2n,
    patch: 3n,
    prerelease: null,
    build: null,
  });
  assert.equal(match("2.3.7", ">=2.3.6"), true);
  assert.equal(maxVer("1.2.3", "1.2.4"), "1.2.4");
  assert.equal(minVer("1.2.3", "1.2.4"), "1.2.3");
  assert.equal(bumpMajor("1.2.3"), "2.0.0");
  assert.equal(bumpMinor("1.2.3"), "1.3.0");
  assert.equal(bumpPatch("1.2.3"), "1.2.4");
  assert.equal(bumpPrerelease("1.2.3"), "1.2.3-rc.1");
  assert.equal(bumpBuild("1.2.3"), "1.2.3+build.1");
  assert.equal(finalizeVersion("1.2.3-rc.5"), "1.2.3");
  assert.equal(isValid("1.2.3"), true);

  const declarations = readFileSync(new URL("../index.d.ts", import.meta.url), "utf8");
  assert.equal(declarations.match(/@example/g)?.length, 12);
});

test("Python int() and str() rules apply to version parts", () => {
  assert.equal(call("format_version", [new PyFloat(2.7), " 1_0 ", "\u0663"]), "2.10.3");
  assert.equal(call("format_version", [1n, 2n, 3n, new PyFloat(1e16)]), "1.2.3-1e+16");
  assert.equal(call("format_version", [1n, 2n, 3n, true]), "1.2.3-True");
});

test("the adapter maps Python exceptions by name", () => {
  assert.equal(answer('{"fn":"semver:parse","args":["1.2"],"kwargs":{}}'), '{"error":"ValueError"}');
  assert.equal(answer('{"fn":"semver:compare","args":[1],"kwargs":{}}'), '{"error":"TypeError"}');
  assert.equal(answer('{"fn":"semver:replace","args":["1.2.3"],"kwargs":{"bogus":1}}'), '{"error":"TypeError"}');
  assert.equal(answer('{"fn":"semver:nope","args":[],"kwargs":{}}'), '{"unsupported":true}');
  assert.equal(answer('{"fn":"semver:parse","args":["1.2.3-rc.1"],"kwargs":{}}'),
    '{"result":{"major":1,"minor":2,"patch":3,"prerelease":"rc.1","build":null}}');
});

test("match() with a list or dict expression reads it as Python indexes it", () => {
  // Recorded from python-semver 72734e6 on Python 3.12 (shadow/qa/ep.jsonl and fuzz.jsonl):
  // match_expr[:2] of a dict raises KeyError (a slice is hashable from 3.12), and a list is
  // read item by item, so its first item picks the operator and the rest is the version.
  const m = (expr: unknown) => answer(JSON.stringify({ fn: "semver:match", args: ["2.3.7", expr] }));
  assert.equal(m(["<1.0.0"]), '{"error":"ValueError"}');
  assert.equal(m({}), '{"error":"KeyError"}');
  assert.equal(m({ a: 1 }), '{"error":"KeyError"}');
  assert.equal(m([]), '{"error":"ValueError"}');
  assert.equal(m([">", 1, 0, 0]), '{"result":true}');
  assert.equal(m(["1", 2, 3]), '{"result":false}');
  assert.equal(m([1, 2, 3]), '{"error":"TypeError"}');
  assert.equal(m([""]), '{"error":"ValueError"}');
  assert.equal(m(["<"]), '{"error":"TypeError"}');
  assert.equal(m([">=", "1.0.0"]), '{"error":"ValueError"}');
  assert.equal(m(7), '{"error":"TypeError"}');
});
