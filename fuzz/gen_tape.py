"""Record a tape of random calls to python-semver's module-level functions.

The original functions are called directly, inside the PGchangeling recorder, so the
tape holds what python-semver really answered. Inputs are built from random parts:
numbers (with leading zeros and very long ones now and then), prerelease and build
identifiers (valid and invalid), and small mutations of the whole string.

    PYTHONPATH=<python-semver>/src python gen_tape.py OUT.jsonl [N] [SEED] [--coverage]

The recorder must be importable: the pgchangeling package, or PGoblin's pgoblin.changeling
(see _recorder.py). --coverage also writes OUT.coverage.json.
"""

from __future__ import annotations

import random
import sys
import warnings

from _recorder import recording, wants_coverage

FUNCS = [
    "compare", "match", "bump_major", "bump_minor", "bump_patch", "bump_prerelease",
    "bump_build", "finalize_version", "parse", "max_ver", "min_ver", "format_version",
    "replace", "Version.is_valid",
]

ALNUM = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-"
ODD = ["_", " ", "\u00e9", "\u0663", "\uff11", "!", "\n", "\t", "/", "\U0001d7d8"]


def num(r: random.Random) -> str:
    k = r.random()
    if k < 0.3:
        return str(r.randint(0, 3))
    if k < 0.75:
        return str(r.randint(0, 999))
    if k < 0.78:
        return "0" + str(r.randint(0, 99))  # leading zero
    if k < 0.95:
        return str(r.randint(10**15, 10**30))
    return str(r.randint(10**80, 10**120))


def ident(r: random.Random, numeric_bias: float = 0.4) -> str:
    k = r.random()
    if k < numeric_bias:
        if r.random() < 0.06:
            return r.choice(["0" + str(r.randint(0, 9)), "00"])  # invalid in a prerelease
        return r.choice(["0", str(r.randint(0, 30)), str(r.randint(0, 10**6)),
                         str(r.randint(10**20, 10**25))])
    s = "".join(r.choice(ALNUM) for _ in range(r.randint(1, 8)))
    if r.random() < 0.02:
        s += r.choice(ODD)
    if r.random() < 0.01:
        s = ""
    return s


def dotted(r: random.Random, nb: float = 0.4) -> str:
    return ".".join(ident(r, nb) for _ in range(r.randint(1, 4)))


def version(r: random.Random) -> str:
    parts = [num(r), num(r), num(r)]
    k = r.random()
    if k < 0.04:
        parts = parts[:2]
    elif k < 0.06:
        parts = parts[:1]
    elif k < 0.08:
        parts.append(num(r))
    s = ".".join(parts)
    if r.random() < 0.45:
        s += "-" + dotted(r)
    if r.random() < 0.3:
        s += "+" + dotted(r, 0.3)
    k = r.random()
    if k < 0.03:
        s = "v" + s
    elif k < 0.05:
        s = " " + s
    elif k < 0.07:
        s += "\n"
    elif k < 0.09:
        i = r.randrange(len(s) + 1)
        s = s[:i] + r.choice(ODD + [".", "-", "+"]) + s[i:]
    elif k < 0.10:
        s = s + "-" + "a" * r.randint(200, 260)
    return s


def similar(r: random.Random, v: str) -> str:
    """Another version that often shares the main part of `v`, so that the prerelease
    ordering is exercised."""
    if r.random() < 0.5:
        return version(r)
    main = v.split("-")[0].split("+")[0]
    s = main
    if r.random() < 0.7:
        s += "-" + dotted(r)
    if r.random() < 0.3:
        s += "+" + dotted(r, 0.3)
    return s


def token(r: random.Random) -> object:
    return r.choice(["rc", "dev", "", None, "alpha.beta", "01", "0", "7", "a_b", "x-1",
                     "build", "b.0", "\u00e9", 5, "a..b", "-", "1a"])


def part_value(r: random.Random, name: str) -> object:
    if name in ("major", "minor", "patch"):
        return r.choice([r.randint(0, 50), r.randint(0, 10**20), -1, str(r.randint(0, 9)),
                         " 7 ", "1_0", "x", None, 2.7, True, "\u0663", "+4", "-0"])
    return r.choice([None, "", dotted(r), dotted(r, 0.1), 7, "a" * 260, "rc.1",
                     "\u00e9.1"])


def main() -> int:
    coverage = wants_coverage()
    out = sys.argv[1]
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 4000
    r = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 20261202)
    warnings.simplefilter("ignore")
    with recording([f"semver:{f}" for f in FUNCS], out, coverage):
        import semver
        from semver import Version
        for i in range(n):
            f = FUNCS[i % len(FUNCS)]
            v = version(r)
            try:
                if f == "compare":
                    w: object = similar(r, v)
                    k = r.random()
                    if k < 0.05:
                        p = Version.is_valid(w) and semver.parse(w)
                        w = p if p else {"major": 1, "prerelease": dotted(r)}
                    elif k < 0.08:
                        w = [1, 2, 3, dotted(r)][: r.randint(1, 4)]
                    elif k < 0.09:
                        w = r.choice([None, 3, {"majr": 1}, [1, 2, 3, 4, 5, 6]])
                    semver.compare(v, w)
                elif f == "match":
                    op = r.choice(["<", ">", "<=", ">=", "==", "!=", "", "=", "~", "^",
                                   "!", " >"])
                    semver.match(v, op + similar(r, v))
                elif f in ("max_ver", "min_ver"):
                    getattr(semver, f)(v, similar(r, v))
                elif f in ("bump_prerelease", "bump_build"):
                    if r.random() < 0.3:
                        getattr(semver, f)(v)
                    else:
                        getattr(semver, f)(v, token(r))
                elif f == "format_version":
                    args = [part_value(r, "major"), part_value(r, "minor"),
                            part_value(r, "patch")]
                    if r.random() < 0.7:
                        args = [r.randint(0, 99), r.randint(0, 99), r.randint(0, 99)]
                    kw = {}
                    if r.random() < 0.6:
                        kw["prerelease"] = part_value(r, "prerelease")
                    if r.random() < 0.4:
                        kw["build"] = part_value(r, "build")
                    semver.format_version(*args, **kw)
                elif f == "replace":
                    names = ["major", "minor", "patch", "prerelease", "build"]
                    kw = {nm: part_value(r, nm) for nm in r.sample(names, r.randint(1, 3))}
                    if r.random() < 0.05:
                        kw["bogus"] = 1
                    semver.replace(v, **kw)
                elif f == "Version.is_valid":
                    Version.is_valid(v)
                else:
                    getattr(semver, f)(v)
            except (ValueError, TypeError):
                pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
