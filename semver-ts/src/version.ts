// A port of python-semver's Version class (src/semver/version.py), limited to what the
// module-level functions use. Copyright notice of the original: see LICENSE.

import {
  type PyValue,
  PyFloat,
  intFromStr,
  isDecimal,
  decimalValue,
  isDict,
  pyInt,
  pyLen,
  pyRepr,
  pyStr,
  pyStrCmp,
  PyError,
  typeError,
  valueError,
} from "./py.js";

export const MAX_LENGTH = 255;
const NUMERIC_LIMIT = 10n ** BigInt(MAX_LENGTH);
const LENGTH_ERROR = `Version string exceeds maximum length of ${MAX_LENGTH} characters`;

const PRE_ID = "0|[1-9][0-9]*|[0-9]*[a-zA-Z-][0-9a-zA-Z-]*";
const BUILD_ID = "[0-9a-zA-Z-]+";
const PRERELEASE_IDENTIFIER = new RegExp(`^(?:${PRE_ID})$`);
const BUILD_IDENTIFIER = new RegExp(`^(?:${BUILD_ID})$`);
const NUM = "0|[1-9][0-9]*";
const REGEX = new RegExp(
  `^(?<major>${NUM})\\.(?<minor>${NUM})\\.(?<patch>${NUM})` +
    `(?:-(?<prerelease>(?:${PRE_ID})(?:\\.(?:${PRE_ID}))*))?` +
    `(?:\\+(?<build>(?:${BUILD_ID})(?:\\.(?:${BUILD_ID}))*))?$`,
);
// Python's re without re.ASCII: \d is any Unicode decimal digit.
const LAST_PRERELEASE = /^(.*\.)?(\p{Nd}+)$/u;
const LAST_NUMBER = /\p{Nd}+/gu;

const NAMES = ["major", "minor", "patch", "prerelease", "build"] as const;

/** Bind Python-style arguments to (major, minor=0, patch=0, prerelease=None, build=None). */
function bindVersionArgs(args: PyValue[], kwargs: Record<string, PyValue>): PyValue[] {
  if (args.length > NAMES.length) {
    throw typeError(`Version.__init__() takes from 2 to 6 positional arguments but ${args.length + 1} were given`);
  }
  const out: (PyValue | undefined)[] = [...args];
  for (const [k, v] of Object.entries(kwargs)) {
    const i = (NAMES as readonly string[]).indexOf(k);
    if (i < 0) throw typeError(`Version.__init__() got an unexpected keyword argument '${k}'`);
    if (i < args.length) throw typeError(`Version.__init__() got multiple values for argument '${k}'`);
    out[i] = v;
  }
  if (out[0] === undefined) throw typeError("Version.__init__() missing 1 required positional argument: 'major'");
  const defaults: PyValue[] = [null, 0n, 0n, null, null];
  return NAMES.map((_, i) => (out[i] === undefined ? (defaults[i] as PyValue) : (out[i])));
}

type Key = [0, number, string] | [1, 0, string];

function prereleaseKey(identifier: string): Key {
  if (!isDecimal(identifier)) return [1, 0, identifier];
  let digits = "";
  for (const ch of identifier) digits += ch < "\u0080" ? ch : String(decimalValue(ch));
  const normalized = digits.replace(/^0+/, "") || "0";
  return [0, normalized.length, normalized];
}

function cmpKey(a: Key, b: Key): number {
  if (a[0] !== b[0]) return a[0] < b[0] ? -1 : 1;
  if (a[1] !== b[1]) return a[1] < b[1] ? -1 : 1;
  return pyStrCmp(a[2], b[2]);
}

function natCmp(a: string | null, b: string | null): number {
  const ap = (a || "").split(".").map(prereleaseKey);
  const bp = (b || "").split(".").map(prereleaseKey);
  const n = Math.min(ap.length, bp.length);
  for (let i = 0; i < n; i++) {
    const c = cmpKey(ap[i] as Key, bp[i] as Key);
    if (c !== 0) return c;
  }
  return ap.length === bp.length ? 0 : ap.length < bp.length ? -1 : 1;
}

const cmpBig = (a: bigint, b: bigint): number => (a > b ? 1 : a < b ? -1 : 0);

function validateIdentifiers(value: string, pattern: RegExp, what: string): void {
  for (const identifier of value.split(".")) {
    if (!pattern.test(identifier)) {
      throw valueError(
        `${pyRepr(value)} is not a valid ${what}. It may only consist of dot-separated identifiers, made of alphanumerics and hyphens.`,
      );
    }
  }
}

export class Version {
  readonly major: bigint;
  readonly minor: bigint;
  readonly patch: bigint;
  readonly prerelease: string | null;
  readonly build: string | null;

  private constructor(major: bigint, minor: bigint, patch: bigint, prerelease: string | null, build: string | null) {
    this.major = major;
    this.minor = minor;
    this.patch = patch;
    this.prerelease = prerelease;
    this.build = build;
  }

  /** `Version(*args, **kwargs)` with Python's argument handling and checks. */
  static create(args: PyValue[], kwargs: Record<string, PyValue> = {}): Version {
    const values = bindVersionArgs(args, kwargs);
    for (const value of values) {
      if (typeof value === "string" && pyLen(value) > MAX_LENGTH) throw valueError(LENGTH_ERROR);
      const asInt = typeof value === "bigint" ? value : typeof value === "boolean" ? (value ? 1n : 0n) : null;
      if (asInt !== null && (asInt >= NUMERIC_LIMIT || asInt <= -NUMERIC_LIMIT)) throw valueError(LENGTH_ERROR);
    }
    const parts = [pyInt(values[0] as PyValue), pyInt(values[1] as PyValue), pyInt(values[2] as PyValue)];
    parts.forEach((value, i) => {
      if (value < 0n) throw valueError(`'${NAMES[i]}' is negative. A version can only be positive.`);
      if (value >= NUMERIC_LIMIT) throw valueError(LENGTH_ERROR);
    });
    const prerelease = values[3] === null ? null : pyStr(values[3] as PyValue);
    const build = values[4] === null ? null : pyStr(values[4] as PyValue);
    let length = parts.reduce((n, v) => n + v.toString().length, 0) + 2;
    for (const identifier of [prerelease, build]) {
      if (identifier) length += pyLen(identifier) + 1;
    }
    if (length > MAX_LENGTH) throw valueError(LENGTH_ERROR);
    return new Version(parts[0] as bigint, parts[1] as bigint, parts[2] as bigint, prerelease, build);
  }

  static of(major: bigint, minor = 0n, patch = 0n, prerelease: string | null = null, build: string | null = null): Version {
    return Version.create([major, minor, patch, prerelease, build]);
  }

  static parse(version: PyValue): Version {
    if (typeof version !== "string") throw typeError(`not expecting type '${typeName(version)}'`);
    if (pyLen(version) > MAX_LENGTH) throw valueError(LENGTH_ERROR);
    const m = REGEX.exec(version);
    if (m === null || m.groups === undefined) throw valueError(`${version} is not valid SemVer string`);
    const g = m.groups;
    return Version.create([], {
      major: g["major"] as string,
      minor: g["minor"] || "0",
      patch: g["patch"] || "0",
      prerelease: g["prerelease"] ?? null,
      build: g["build"] ?? null,
    });
  }

  static isValid(version: PyValue): boolean {
    try {
      Version.parse(version);
      return true;
    } catch (e) {
      if (e instanceof Error && e.name === "ValueError") return false;
      throw e;
    }
  }

  toDict(): { [key: string]: PyValue } {
    return { major: this.major, minor: this.minor, patch: this.patch, prerelease: this.prerelease, build: this.build };
  }

  toString(): string {
    let s = [this.major, this.minor, this.patch].join(".");
    if (this.prerelease) s += `-${this.prerelease}`;
    if (this.build) s += `+${this.build}`;
    return s;
  }

  bumpMajor(): Version {
    return Version.of(this.major + 1n);
  }

  bumpMinor(): Version {
    return Version.of(this.major, this.minor + 1n);
  }

  bumpPatch(): Version {
    return Version.of(this.major, this.minor, this.patch + 1n);
  }

  static incrementPrerelease(s: string): string {
    const m = LAST_PRERELEASE.exec(s);
    if (m) {
      const next = (intFromStr(m[2] as string) + 1n).toString();
      return m[1] ? m[1] + next : next;
    }
    return s + ".0";
  }

  static incrementString(s: string): string {
    let last: RegExpExecArray | null = null;
    for (const m of s.matchAll(LAST_NUMBER)) last = m;
    if (last) {
      const next = (intFromStr(last[0]) + 1n).toString();
      const start = last.index;
      const end = start + last[0].length;
      return s.slice(0, Math.max(end - next.length, start)) + next + s.slice(end);
    }
    return s;
  }

  bumpPrerelease(token: PyValue = "rc"): Version {
    let prerelease: string;
    if (this.prerelease !== null) {
      prerelease = Version.incrementPrerelease(this.prerelease);
    } else if (token === "") {
      prerelease = "1";
    } else if (token === null) {
      prerelease = "rc.1";
    } else {
      const t = pyStr(token);
      validateIdentifiers(t, PRERELEASE_IDENTIFIER, "prerelease token");
      prerelease = t + ".1";
    }
    return Version.of(this.major, this.minor, this.patch, prerelease);
  }

  bumpBuild(token: PyValue = "build"): Version {
    let build: string;
    if (this.build !== null) {
      build = this.build;
    } else if (token === "") {
      build = "0";
    } else if (token === null) {
      build = "build.0";
    } else {
      const t = pyStr(token);
      validateIdentifiers(t, BUILD_IDENTIFIER, "build token");
      build = t + ".0";
    }
    build = Version.incrementString(build);
    if (build === this.build) build += ".0";
    return Version.of(this.major, this.minor, this.patch, this.prerelease, build);
  }

  finalizeVersion(): Version {
    return Version.of(this.major, this.minor, this.patch);
  }

  compare(other: PyValue | Version): number {
    let o: Version;
    if (other instanceof Version) o = other;
    else if (typeof other === "string") o = Version.parse(other);
    else if (other !== null && isDict(other)) o = Version.create([], other);
    else if (Array.isArray(other)) o = Version.create(other);
    else throw typeError(`Expected str, bytes, dict, tuple, list, or Version instance, but got <class '${typeName(other)}'>`);
    const x = cmpBig(this.major, o.major) || cmpBig(this.minor, o.minor) || cmpBig(this.patch, o.patch);
    if (x) return x;
    const rc1 = this.prerelease;
    const rc2 = o.prerelease;
    if (rc1 === rc2) return 0;
    if (!rc1) return rc2 ? 1 : 0;
    if (!rc2) return -1;
    return natCmp(rc1, rc2);
  }

  match(matchExpr: PyValue): boolean {
    if (Array.isArray(matchExpr)) return this.matchList(matchExpr);
    if (matchExpr !== null && isDict(matchExpr)) {
      // match_expr[:2] looks the slice up as a key (a slice is hashable from Python 3.12).
      throw new PyError("KeyError", "slice(None, 2, None)");
    }
    if (typeof matchExpr !== "string") {
      throw typeError(`'${typeName(matchExpr)}' object is not subscriptable`);
    }
    const chars = [...matchExpr];
    let prefix = chars.slice(0, 2).join("");
    let matchVersion: string;
    if (prefix === ">=" || prefix === "<=" || prefix === "==" || prefix === "!=") {
      matchVersion = chars.slice(2).join("");
    } else if (prefix && (chars[0] === ">" || chars[0] === "<")) {
      prefix = chars[0];
      matchVersion = chars.slice(1).join("");
    } else if (matchExpr && "0123456789".includes(chars[0] as string)) {
      prefix = "==";
      matchVersion = matchExpr;
    } else {
      throw valueError(`match_expr parameter should be in format <op><ver>, You provided: ${pyRepr(matchExpr)}`);
    }
    const c = this.compare(matchVersion);
    switch (prefix) {
      case ">": return c === 1;
      case "<": return c === -1;
      case "==": return c === 0;
      case "!=": return c !== 0;
      case ">=": return c >= 0;
      default: return c <= 0;
    }
  }

  /** match() given a list, as Python reads one: match_expr[:2] is a list, never equal to an
   * operator, so a first item of exactly ">" or "<" is the operator and the rest of the list
   * is the version; else a first item that is a substring of "0123456789" means "==" with the
   * whole list as the version (a first item that is not a str raises TypeError there). */
  private matchList(expr: PyValue[]): boolean {
    const first = expr[0];
    if (first === ">" || first === "<") {
      const c = this.compare(expr.slice(1));
      return first === ">" ? c === 1 : c === -1;
    }
    if (first !== undefined) {
      if (typeof first !== "string") {
        throw typeError(`'in <string>' requires string as left operand, not ${typeName(first)}`);
      }
      if ("0123456789".includes(first)) return this.compare(expr) === 0;
    }
    throw valueError(`match_expr parameter should be in format <op><ver>, You provided: ${pyRepr(expr)}`);
  }

  replace(parts: Record<string, PyValue>): Version {
    return Version.create([], { ...this.toDict(), ...parts });
  }
}

export function typeName(v: PyValue | undefined): string {
  if (v === null || v === undefined) return "NoneType";
  if (typeof v === "boolean") return "bool";
  if (typeof v === "bigint") return "int";
  if (v instanceof PyFloat) return "float";
  if (typeof v === "string") return "str";
  return Array.isArray(v) ? "list" : "dict";
}
