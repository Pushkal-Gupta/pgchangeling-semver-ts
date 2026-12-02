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
/**
 * Compares two semantic versions, matching python-semver's `compare` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * compare("1.0.0", "2.0.0"); // -1
 * ```
 */
export const compare = (a: string, b: string): number => Version.parse(a).compare(b);

/**
 * Parses a semantic version into its components, matching python-semver's `parse` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * parse("1.2.3"); // { major: 1n, minor: 2n, patch: 3n, prerelease: null, build: null }
 * ```
 */
export const parse = (v: string) => Version.parse(v).toDict();

/**
 * Tests a semantic version against a comparison expression, matching python-semver's `match` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version or expression, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * match("2.3.7", ">=2.3.6"); // true
 * ```
 */
export const match = (v: string, expr: string): boolean => Version.parse(v).match(expr);

/**
 * Returns the greater version, keeping the first on a tie, matching python-semver's `max_ver` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * maxVer("1.2.3", "1.2.4"); // "1.2.4"
 * ```
 */
export const maxVer = (a: string, b: string): string => (Version.parse(b).compare(Version.parse(a)) > 0 ? b : a);

/**
 * Returns the lesser version, keeping the first on a tie, matching python-semver's `min_ver` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * minVer("1.2.3", "1.2.4"); // "1.2.3"
 * ```
 */
export const minVer = (a: string, b: string): string => (Version.parse(b).compare(Version.parse(a)) < 0 ? b : a);

/**
 * Increments the major component and resets the rest, matching python-semver's `bump_major` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * bumpMajor("1.2.3"); // "2.0.0"
 * ```
 */
export const bumpMajor = (v: string): string => String(Version.parse(v).bumpMajor());

/**
 * Increments the minor component and resets later components, matching python-semver's `bump_minor` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * bumpMinor("1.2.3"); // "1.3.0"
 * ```
 */
export const bumpMinor = (v: string): string => String(Version.parse(v).bumpMinor());

/**
 * Increments the patch component and removes suffixes, matching python-semver's `bump_patch` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * bumpPatch("1.2.3"); // "1.2.4"
 * ```
 */
export const bumpPatch = (v: string): string => String(Version.parse(v).bumpPatch());

/**
 * Increments or adds a prerelease identifier, matching python-semver's `bump_prerelease` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version or token, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * bumpPrerelease("1.2.3"); // "1.2.3-rc.1"
 * ```
 */
export const bumpPrerelease = (v: string, token: string | null = "rc"): string =>
  String(Version.parse(v).bumpPrerelease(token));

/**
 * Increments or adds a build identifier, matching python-semver's `bump_build` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version or token, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * bumpBuild("1.2.3"); // "1.2.3+build.1"
 * ```
 */
export const bumpBuild = (v: string, token: string | null = "build"): string =>
  String(Version.parse(v).bumpBuild(token));

/**
 * Removes prerelease and build suffixes, matching python-semver's `finalize_version` function.
 *
 * @throws {PyError} With `pyType` `ValueError` for an invalid version, or `TypeError` for a non-string input.
 * @example
 * ```ts
 * finalizeVersion("1.2.3-rc.5"); // "1.2.3"
 * ```
 */
export const finalizeVersion = (v: string): string => String(Version.parse(v).finalizeVersion());

/**
 * Reports whether a string is a valid semantic version, matching python-semver's `Version.is_valid` function.
 *
 * @throws {PyError} With `pyType` `TypeError` for a non-string input; invalid strings return `false` instead of throwing `ValueError`.
 * @example
 * ```ts
 * isValid("1.2.3"); // true
 * ```
 */
export const isValid = (v: string): boolean => Version.isValid(v);
