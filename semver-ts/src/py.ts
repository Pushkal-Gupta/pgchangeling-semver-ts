// The small part of Python's value model that python-semver's public functions rely on:
// arbitrary-size ints (bigint), floats kept apart from ints, int() and str() of values,
// code-point lengths and code-point string ordering.

export class PyFloat {
  constructor(public readonly value: number) {}
}

export type PyValue =
  | null
  | boolean
  | bigint
  | PyFloat
  | string
  | PyValue[]
  | { [key: string]: PyValue };

export class PyError extends Error {
  constructor(public readonly pyType: "ValueError" | "TypeError" | "KeyError" | "OverflowError", message: string) {
    super(message);
    this.name = pyType;
  }
}

export const valueError = (m: string): PyError => new PyError("ValueError", m);
export const typeError = (m: string): PyError => new PyError("TypeError", m);

export const isDict = (v: PyValue): v is { [key: string]: PyValue } =>
  typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof PyFloat);

/** Python's `len()` of a str: code points, not UTF-16 units. */
export function pyLen(s: string): number {
  if (!SURROGATE.test(s)) return s.length;
  let n = 0;
  for (const _ of s) n++;
  return n;
}

/** Python's ordering of two str values (by code point). */
export function pyStrCmp(a: string, b: string): number {
  if (a === b) return 0;
  const ia = a[Symbol.iterator]();
  const ib = b[Symbol.iterator]();
  for (;;) {
    const x = ia.next();
    const y = ib.next();
    if (x.done) return y.done ? 0 : -1;
    if (y.done) return 1;
    const cx = x.value.codePointAt(0) as number;
    const cy = y.value.codePointAt(0) as number;
    if (cx !== cy) return cx < cy ? -1 : 1;
  }
}

const ND = /^\p{Nd}$/u;
const ASCII_DIGITS = /^[0-9]+$/;
const SURROGATE = /[\uD800-\uDFFF]/;

/** The decimal value of a character with general category Nd. Every Nd run in Unicode is
 * made of whole 0..9 sequences, so the value is the distance from the start of the run,
 * modulo 10. */
export function decimalValue(ch: string): number {
  if (ch >= "0" && ch <= "9") return ch.charCodeAt(0) - 48;
  let cp = ch.codePointAt(0) as number;
  let k = 0;
  while (ND.test(String.fromCodePoint(cp - 1))) {
    cp--;
    k++;
  }
  return k % 10;
}

export const isDecimalChar = (ch: string): boolean => ND.test(ch);

/** Python's `str.isdecimal()`. */
export function isDecimal(s: string): boolean {
  if (s.length === 0) return false;
  if (ASCII_DIGITS.test(s)) return true;
  for (const ch of s) if (!ND.test(ch)) return false;
  return true;
}

// The characters int() strips from a str: those for which str.isspace() is true, except
// U+001C to U+001F, which int() refuses (int("\x1c8") raises ValueError).
const PY_SPACE = new Set(
  [
    0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0x85, 0xa0, 0x1680,
    0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a,
    0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
  ].map((c) => String.fromCodePoint(c)),
);

export function pyStrip(s: string): string {
  const chars = [...s];
  let i = 0;
  let j = chars.length;
  while (i < j && PY_SPACE.has(chars[i] as string)) i++;
  while (j > i && PY_SPACE.has(chars[j - 1] as string)) j--;
  return chars.slice(i, j).join("");
}

/** Python's `int(s)` for a str, base 10. */
export function intFromStr(s: string): bigint {
  if (ASCII_DIGITS.test(s)) return BigInt(s);
  const bad = () => valueError(`invalid literal for int() with base 10: '${s}'`);
  const chars = [...pyStrip(s)];
  let i = 0;
  let neg = false;
  if (chars[0] === "+" || chars[0] === "-") {
    neg = chars[0] === "-";
    i = 1;
  }
  if (i >= chars.length) throw bad();
  let digits = "";
  let prevDigit = false;
  for (; i < chars.length; i++) {
    const ch = chars[i] as string;
    if (ch === "_") {
      if (!prevDigit) throw bad();
      prevDigit = false;
      continue;
    }
    if (!ND.test(ch)) throw bad();
    digits += String(decimalValue(ch));
    prevDigit = true;
  }
  if (!prevDigit) throw bad();
  const n = BigInt(digits);
  return neg ? -n : n;
}

/** Python's `int(x)` for the JSON-shaped values a call can carry. */
export function pyInt(v: PyValue): bigint {
  if (typeof v === "bigint") return v;
  if (typeof v === "boolean") return v ? 1n : 0n;
  if (v instanceof PyFloat) {
    if (!Number.isFinite(v.value)) {
      throw Number.isNaN(v.value)
        ? valueError("cannot convert float NaN to integer")
        : new PyError("OverflowError", "cannot convert float infinity to integer");
    }
    return BigInt(Math.trunc(v.value));
  }
  if (typeof v === "string") return intFromStr(v);
  if (v === null) {
    throw typeError("int() argument must be a string, a bytes-like object or a real number, not 'NoneType'");
  }
  throw typeError(`int() argument must be a string, a bytes-like object or a real number, not '${Array.isArray(v) ? "list" : "dict"}'`);
}

/** Python's `repr(float)`. */
export function floatRepr(x: number): string {
  if (Number.isNaN(x)) return "nan";
  if (!Number.isFinite(x)) return x > 0 ? "inf" : "-inf";
  if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
  const sign = x < 0 ? "-" : "";
  const [mant, expStr] = Math.abs(x).toExponential().split("e") as [string, string];
  const digits = mant.replace(".", "");
  const exp = Number(expStr); // value = 0.digits * 10^(exp+1)
  if (exp < -4 || exp >= 16) {
    const m = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
    const e = Math.abs(exp) < 10 ? `0${Math.abs(exp)}` : String(Math.abs(exp));
    return `${sign}${m}e${exp < 0 ? "-" : "+"}${e}`;
  }
  if (exp < 0) return `${sign}0.${"0".repeat(-exp - 1)}${digits}`;
  if (digits.length <= exp + 1) return `${sign}${digits}${"0".repeat(exp + 1 - digits.length)}.0`;
  return `${sign}${digits.slice(0, exp + 1)}.${digits.slice(exp + 1)}`;
}

// What str.isprintable() is false for: other (Cc, Cf, Cs, Co, Cn) and separator (Zl, Zp,
// Zs) characters, except the space. repr() writes them as escapes.
const NOT_PRINTABLE = /^[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Zs}]$/u;

function escape(cp: number): string {
  if (cp < 0x100) return "\\x" + cp.toString(16).padStart(2, "0");
  if (cp < 0x10000) return "\\u" + cp.toString(16).padStart(4, "0");
  return "\\U" + cp.toString(16).padStart(8, "0");
}

/** Python's `repr(str)`, enough for values nested in a list or dict. */
function strRepr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = q;
  for (const ch of s) {
    const cp = ch.codePointAt(0) as number;
    if (ch === q || ch === "\\") out += "\\" + ch;
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else if (ch !== " " && NOT_PRINTABLE.test(ch)) out += escape(cp);
    else out += ch;
  }
  return out + q;
}

export function pyRepr(v: PyValue): string {
  if (typeof v === "string") return strRepr(v);
  return pyStr(v);
}

/** Python's `str(x)`. */
export function pyStr(v: PyValue): string {
  if (v === null) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "bigint") return v.toString();
  if (v instanceof PyFloat) return floatRepr(v.value);
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return `[${v.map(pyRepr).join(", ")}]`;
  return `{${Object.entries(v).map(([k, x]) => `${strRepr(k)}: ${pyRepr(x)}`).join(", ")}}`;
}

/** Python's truthiness, for the values used here. */
export function truthy(v: PyValue): boolean {
  if (v === null) return false;
  if (typeof v === "boolean") return v;
  if (typeof v === "bigint") return v !== 0n;
  if (v instanceof PyFloat) return v.value !== 0;
  if (typeof v === "string") return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return Object.keys(v).length > 0;
}
