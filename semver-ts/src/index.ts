// The module-level functions of python-semver 3 (src/semver/_deprecated.py), with the
// same names, argument handling and results. Each takes Python-shaped values (bigint for
// int, PyFloat for float) so that every call the original accepts can be expressed.

import { type PyValue, typeError } from "./py.js";
import { Version } from "./version.js";

export { Version } from "./version.js";
export { PyFloat, PyError, type PyValue } from "./py.js";

type Param = { name: string; default?: PyValue };
type Impl = (a: PyValue[], rest: Record<string, PyValue>) => PyValue;

/** Bind positional and keyword arguments the way Python does for a plain signature,
 * optionally collecting extra keywords (`**parts`). */
function bind(fn: string, params: Param[], args: PyValue[], kwargs: Record<string, PyValue>, varKw: boolean):
  [PyValue[], Record<string, PyValue>] {
  if (args.length > params.length) {
    throw typeError(`${fn}() takes ${params.length} positional arguments but ${args.length} were given`);
  }
  const out: (PyValue | undefined)[] = [...args];
  const rest: Record<string, PyValue> = {};
  for (const [k, v] of Object.entries(kwargs)) {
    const i = params.findIndex((p) => p.name === k);
    if (i < 0) {
      if (!varKw) throw typeError(`${fn}() got an unexpected keyword argument '${k}'`);
      rest[k] = v;
      continue;
    }
    if (i < args.length) throw typeError(`${fn}() got multiple values for argument '${k}'`);
    out[i] = v;
  }
  const bound = params.map((p, i) => {
    const v = out[i];
    if (v !== undefined) return v;
    if (p.default === undefined) throw typeError(`${fn}() missing required argument: '${p.name}'`);
    return p.default;
  });
  return [bound, rest];
}

function def(params: Param[], impl: Impl, varKw = false) {
  return (fn: string) => (args: PyValue[], kwargs: Record<string, PyValue> = {}): PyValue => {
    const [a, rest] = bind(fn, params, args, kwargs, varKw);
    return impl(a, rest);
  };
}

const p = (name: string, d?: PyValue): Param => (d === undefined ? { name } : { name, default: d });
const one = (f: (v: Version) => Version) => def([p("version")], ([v]) => String(f(Version.parse(v as PyValue))));

const table: Record<string, (fn: string) => (args: PyValue[], kwargs?: Record<string, PyValue>) => PyValue> = {
  compare: def([p("ver1"), p("ver2")], ([a, b]) => BigInt(Version.parse(a as PyValue).compare(b as PyValue))),
  parse: def([p("version")], ([v]) => Version.parse(v as PyValue).toDict()),
  match: def([p("version"), p("match_expr")], ([v, e]) => Version.parse(v as PyValue).match(e as PyValue)),
  max_ver: def([p("ver1"), p("ver2")], ([a, b]) => {
    const ka = Version.parse(a as PyValue);
    const kb = Version.parse(b as PyValue);
    return String(kb.compare(ka) > 0 ? b : a);
  }),
  min_ver: def([p("ver1"), p("ver2")], ([a, b]) => {
    const ka = Version.parse(a as PyValue);
    const kb = Version.parse(b as PyValue);
    return String(kb.compare(ka) < 0 ? b : a);
  }),
  format_version: def(
    [p("major"), p("minor"), p("patch"), p("prerelease", null), p("build", null)],
    (a) => String(Version.create(a)),
  ),
  bump_major: one((v) => v.bumpMajor()),
  bump_minor: one((v) => v.bumpMinor()),
  bump_patch: one((v) => v.bumpPatch()),
  bump_prerelease: def([p("version"), p("token", "rc")], ([v, t]) =>
    String(Version.parse(v as PyValue).bumpPrerelease(t as PyValue))),
  bump_build: def([p("version"), p("token", "build")], ([v, t]) =>
    String(Version.parse(v as PyValue).bumpBuild(t as PyValue))),
  finalize_version: one((v) => v.finalizeVersion()),
  replace: def([p("version")], ([v], parts) => String(Version.parse(v as PyValue).replace(parts)), true),
  "Version.is_valid": def([p("version")], ([v]) => Version.isValid(v as PyValue)),
};

/** Call a python-semver function by name with Python-shaped arguments. Returns undefined
 * when the name is not one of the ported functions. */
export function call(name: string, args: PyValue[], kwargs: Record<string, PyValue> = {}): PyValue | undefined {
  const make = table[name];
  return make === undefined ? undefined : make(name)(args, kwargs);
}

export const FUNCTIONS = Object.keys(table);

// Plain TypeScript entry points for library users.
export const compare = (a: string, b: string): number => Version.parse(a).compare(b);
export const parse = (v: string) => Version.parse(v).toDict();
export const match = (v: string, expr: string): boolean => Version.parse(v).match(expr);
export const maxVer = (a: string, b: string): string => (Version.parse(b).compare(Version.parse(a)) > 0 ? b : a);
export const minVer = (a: string, b: string): string => (Version.parse(b).compare(Version.parse(a)) < 0 ? b : a);
export const bumpMajor = (v: string): string => String(Version.parse(v).bumpMajor());
export const bumpMinor = (v: string): string => String(Version.parse(v).bumpMinor());
export const bumpPatch = (v: string): string => String(Version.parse(v).bumpPatch());
export const bumpPrerelease = (v: string, token: string | null = "rc"): string =>
  String(Version.parse(v).bumpPrerelease(token));
export const bumpBuild = (v: string, token: string | null = "build"): string =>
  String(Version.parse(v).bumpBuild(token));
export const finalizeVersion = (v: string): string => String(Version.parse(v).finalizeVersion());
export const isValid = (v: string): boolean => Version.isValid(v);
