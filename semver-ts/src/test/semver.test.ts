import { test } from "node:test";
import assert from "node:assert/strict";
import { call, compare, bumpBuild, bumpPrerelease, maxVer, minVer, parse, PyFloat } from "../index.js";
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
