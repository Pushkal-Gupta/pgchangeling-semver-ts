// JSON-lines adapter for replaying a recorded tape: one request per line on stdin,
// {"fn", "args", "kwargs"}, one answer per line on stdout: {"result": ...},
// {"error": "<Python exception type>"} or {"unsupported": true}.
//
// Integers are read from their source text into bigint, so values beyond 2^53 survive,
// and numbers written with a point or exponent stay floats, as they were in Python.

import { call } from "./index.js";
import { PyError, PyFloat, type PyValue } from "./py.js";

type Ctx = { source?: string };

function reviver(this: unknown, _key: string, value: unknown, ctx?: Ctx): unknown {
  if (typeof value === "number") {
    const src = ctx?.source ?? String(value);
    return /[.eE]/.test(src) ? new PyFloat(value) : BigInt(src);
  }
  return value;
}

export function decode(line: string): unknown {
  return JSON.parse(line, reviver as (this: unknown, key: string, value: unknown) => unknown);
}

export function encode(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "bigint") return v.toString();
  if (v instanceof PyFloat) return Number.isFinite(v.value) ? JSON.stringify(v.value) : "null";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(encode).join(",")}]`;
  return `{${Object.entries(v as object).map(([k, x]) => `${JSON.stringify(k)}:${encode(x)}`).join(",")}}`;
}

export function answer(line: string): string {
  let req: { fn?: unknown; args?: unknown; kwargs?: unknown };
  try {
    req = decode(line) as typeof req;
  } catch {
    return encode({ unsupported: true });
  }
  if (typeof req.fn !== "string") return encode({ unsupported: true });
  const args = (Array.isArray(req.args) ? req.args : []) as PyValue[];
  const kwargs = (req.kwargs && typeof req.kwargs === "object" ? req.kwargs : {}) as Record<string, PyValue>;
  try {
    // Tape names are "module:qualname"; every ported function is reachable as semver:<name>.
    if (!req.fn.startsWith("semver:")) return encode({ unsupported: true });
    const result = call(req.fn.slice("semver:".length), args, kwargs);
    return result === undefined ? encode({ unsupported: true }) : encode({ result });
  } catch (e) {
    if (e instanceof PyError) return encode({ error: e.pyType });
    return encode({ unsupported: true });
  }
}

