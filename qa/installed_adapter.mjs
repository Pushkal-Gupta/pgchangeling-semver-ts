// The JSON-lines adapter for the installed package (the artifact technique).
//
// `pgchangeling qa run` packs semver-ts with npm, installs the tarball into a fresh folder,
// copies this file there ([artifact] prepare in qa/spec.toml) and replays every tape through
// it. It imports the package by its name, so Node resolves it from that folder's
// node_modules through the package's "exports", as a user's code would; the source tree is
// never on the path. The protocol is the one in semver-ts/src/protocol.ts, which the package
// does not ship, so the few lines it needs are written out here.

import { createInterface } from "node:readline";
import { call, PyError, PyFloat } from "pgchangeling-semver";

function reviver(_key, value, ctx) {
  if (typeof value === "number") {
    const src = ctx?.source ?? String(value);
    return /[.eE]/.test(src) ? new PyFloat(value) : BigInt(src);
  }
  return value;
}

function encode(v) {
  if (v === null || v === undefined) return "null";
  if (typeof v === "bigint") return v.toString();
  if (v instanceof PyFloat) return Number.isFinite(v.value) ? JSON.stringify(v.value) : "null";
  if (typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(encode).join(",")}]`;
  return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}:${encode(x)}`).join(",")}}`;
}

function answer(line) {
  let req;
  try {
    req = JSON.parse(line, reviver);
  } catch {
    return { unsupported: true };
  }
  if (typeof req.fn !== "string" || !req.fn.startsWith("semver:")) return { unsupported: true };
  const args = Array.isArray(req.args) ? req.args : [];
  const kwargs = req.kwargs && typeof req.kwargs === "object" ? req.kwargs : {};
  try {
    const result = call(req.fn.slice("semver:".length), args, kwargs);
    return result === undefined ? { unsupported: true } : { result };
  } catch (e) {
    return e instanceof PyError ? { error: e.pyType } : { unsupported: true };
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  if (line.trim() === "") return;
  process.stdout.write(encode(answer(line)) + "\n");
});
