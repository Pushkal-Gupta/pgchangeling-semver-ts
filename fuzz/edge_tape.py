"""A hand-written tape of edges the random tape does not reach: non-ASCII prerelease
identifiers on the dict side of compare(), Unicode digits, and huge integers (the first
376 calls); then calls aimed at the code a mutation run of the port showed no tape
testing: arguments by keyword, unknown keywords, floats, lists and dicts as parts, the
255-character limit, int() of strings, and identifiers that differ only in length.

    python edge_tape.py OUT.jsonl [--coverage]

The recorder must be importable: the pgchangeling package, or PGoblin's pgoblin.changeling
(see _recorder.py). --coverage also writes OUT.coverage.json.
"""
import sys
import warnings

from _recorder import recording, wants_coverage

warnings.simplefilter("ignore")
coverage = wants_coverage()
others = ["\u0661", "\u0661\u0662", "\U0001d7d8", "\U0001d7d9.a", "\u00e9", "z", "Z", "a.\u0663",
          "007", "0", "", "1.\uff11", "\u2167", "rc.\u0669", "\U0001F600"]
FUNCS = ["compare", "match", "bump_major", "bump_minor", "bump_patch", "bump_prerelease",
         "bump_build", "finalize_version", "parse", "max_ver", "min_ver", "format_version",
         "replace", "Version.is_valid"]
with recording([f"semver:{f}" for f in FUNCS], sys.argv[1], coverage):
    import semver
    for base in ["1.0.0-1", "1.0.0-a", "1.0.0-rc.9", "1.0.0", "1.0.0-7", "1.0.0-12.a"]:
        for o in others:
            for f, a, k in [(semver.compare, (base, {"major": 1, "prerelease": o}), {}),
                            (semver.compare, (base, [1, 0, 0, o]), {}),
                            (semver.replace, (base,), {"prerelease": o}),
                            (semver.format_version, (1, 0, 0, o, o), {})]:
                try:
                    f(*a, **k)
                except (ValueError, TypeError):
                    pass
    for n in [10**254, 10**255 - 1, 10**255, -(10**255), -1, True, 2**64 + 0.0, 1e300]:
        for f, a in [(semver.format_version, (n, 0, 0)), (semver.replace, ("1.2.3",))]:
            try:
                f(*a) if f is semver.format_version else f(*a, major=n)
            except (ValueError, TypeError):
                pass

    # Added after the mutation run (pgchangeling mutate). Each group names what it tests.
    def call(f, *a, **k):
        try:
            f(*a, **k)
        except (ValueError, TypeError):
            pass

    one = ["bump_major", "bump_minor", "bump_patch", "finalize_version", "parse"]
    # Every argument by keyword, the first one included; then a keyword no function takes.
    call(semver.compare, ver1="1.0.0", ver2="2.0.0")
    call(semver.compare, "1.0.0", ver2="1.0.0-rc.1")
    call(semver.compare, ver2="1.0.0", ver1="1.0.0-a")
    call(semver.compare, "1.0.0", ver1="2.0.0")
    call(semver.match, version="2.3.7", match_expr=">=2.3.6")
    call(semver.match, "2.3.7", match_expr="<2.3.6")
    call(semver.max_ver, ver1="1.0.0", ver2="2.0.0")
    call(semver.min_ver, ver1="1.0.0", ver2="2.0.0")
    for name in one:
        call(getattr(semver, name), version="1.2.3-rc.1+b.7")
    call(semver.bump_prerelease, version="1.2.3", token="dev")
    call(semver.bump_build, version="1.2.3", token="ci")
    call(semver.format_version, major=1, minor=2, patch=3, prerelease="a", build="b")
    call(semver.format_version, 1, 2, patch=3)
    call(semver.replace, version="1.2.3", major=4)
    call(semver.Version.is_valid, version="1.2.3")
    for name in FUNCS[:-1]:
        f = getattr(semver, name)
        call(f, "1.2.3", bogus=1)
        call(f, "1.2.3", "1.2.4", bogus=1)
        call(f, bogus=1)
    call(semver.Version.is_valid, "1.2.3", bogus=1)
    call(semver.format_version, 1, 2, 3, bogus=1)

    # Floats, lists and dicts as prerelease and build: str() and repr() of the value.
    floats = [0.0, -0.0, 1.0, 2.5, -2.5, 0.1, 1e-4, 1e-5, 1.5e-7, 123456789.0, 1e15, 1e16,
              1e17, 9.999999999999998e15, 1.2345678901234567e16, 1e22, 1e100, 1e300, 5e-324,
              1.7976931348623157e308, 3.14e-10, 12.75, 1e5, 1.25e-3, 2.0**53]
    for x in floats:
        call(semver.format_version, 1, 0, 0, x)
        call(semver.format_version, 1, 0, 0, None, x)
        call(semver.format_version, 1, 0, 0, -x, x)
        call(semver.replace, "1.2.3", prerelease=x)
    for x in [["a"], ["a'b"], ['a"b'], ["a'b\"c"], ["t\tb", "n\nl", "r\rr"], ["\x01"],
              ["\x1f\x7f"], ["\\"], ["\u00e9"], [1, 2.5, None, True, ["x"]], [],
              {"k": "v"}, {"a'": "b\""}, {}, {"x": [1, {"y": None}]}, [[]], ["\x00"],
              ["\x0b"], ["\x80"], ["\xad", "\xa0", "\u3000"], ["\u2028\u2029"],
              ["\U000e0001", "\ue000", "\U0010ffff"], ["\u0378", "\U0001f600"],
              ["a b", "\u1680"], {"\x9f": "\u200b"}]:
        call(semver.format_version, 1, 0, 0, x)
        call(semver.format_version, 1, 0, 0, None, x)
    for x in [True, False, 0, 7, None]:
        call(semver.format_version, 1, 0, 0, x, x)

    # int() of parts: signs, underscores, spaces, booleans.
    for x in ["-1", "-5", " -3 ", "+4", "-0", "-\u0663", "_1", "+_1", "1_", "1__2", "1_2",
              "1_2_3", "\u0661_\u0662", "", " ", "+", "-", "\u3000 7\u2003", "\x1c8\x1f",
              "\x859\x85", "0" * 255, "0" * 256, "1" + "0" * 243, False, True]:
        call(semver.format_version, x, 0, 0)
        call(semver.format_version, 0, x, 0)
        call(semver.replace, "1.2.3", patch=x)

    for c in [0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x1c, 0x1d, 0x1e, 0x1f, 0x20, 0x85, 0xa0, 0x1680,
              0x2000, 0x200a, 0x200b, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0x180e, 0xfeff]:
        call(semver.format_version, chr(c) + "8" + chr(c), 0, 0)

    # The 255-character limit: numbers near it, strings at it, lengths at the boundary.
    for k in [242, 243, 244, 249, 250, 251, 252, 253, 254]:
        call(semver.format_version, 10**k, 0, 0)
        call(semver.format_version, 0, 10**k - 1, 0)
        call(semver.format_version, 9**255 - 1 if k == 242 else 10**k, 0, 0)
    for n in range(246, 253):
        call(semver.format_version, 1, 0, 0, "a" * n)
        call(semver.format_version, 1, 0, 0, None, "b" * n)
        call(semver.format_version, 1, 0, 0, "a" * (n // 2), "b" * (n - n // 2))
        call(semver.format_version, 10**(n - 4), 0, 0)
        call(semver.format_version, 1, 0, 0, "\U0001d7d8" * n)
        call(semver.format_version, 1, 0, 0, "\U0001f600" * (n - 2) + "a")
        call(semver.format_version, 1, 0, 0, "x" * (n - 3) + "\U0001d7d8")
        call(semver.parse, "1.0.0-" + "\U0001d7d8" * (n - 6))
        call(semver.parse, "1.0.0-" + "a" * (n - 6))
        call(semver.compare, "1.0.0-" + "a" * (n - 6), "1.0.0")
        call(semver.compare, "1.0.0", {"major": 1, "prerelease": "\U0001d7d8" * (n - 6)})

    # Identifiers that differ only in length, empty identifiers, and ties broken by build.
    pairs = [("a", "ab"), ("ab", "a"), ("alpha", "alpha1"), ("rc", "rc.0"), ("a.b", "a.b.c"),
             ("a.", "a.0"), ("a.", "a"), (".", ".."), ("", "a"), ("a..b", "a.b"),
             ("\U0001d7d8", "\U0001d7d8\U0001d7d8"), ("z", "\U0001d7d8"), ("1", "a"),
             ("01", "1"), ("\u0661", "1"), ("a\U0001f600", "a\uffff")]
    for a, b in pairs:
        call(semver.compare, {"major": 1, "prerelease": a}, {"major": 1, "prerelease": b})
        call(semver.compare, "1.0.0-a", {"major": 1, "prerelease": b})
        call(semver.compare, [1, 0, 0, a], [1, 0, 0, b])
    # Second round: empty identifiers on the dict side, and floats whose exponent is -9.
    for a, b in [("a.0", "a."), ("a", "a."), ("0", "."), ("a.b", "a..b"), ("1", "1."),
                 ("a", "ab"), ("ab", "a"), ("alpha1", "alpha")]:
        call(semver.compare, "1.0.0-" + a, {"major": 1, "prerelease": b})
        call(semver.compare, "1.0.0-" + a, [1, 0, 0, b])
    for x in [1e-9, 2.5e-9, -7e-9, 1.5e-8, 9.99e-10]:
        call(semver.format_version, 1, 0, 0, x)
    for a, b in [("1.0.0+a", "1.0.0+b"), ("1.0.0+b", "1.0.0+a"), ("1.0.0", "1.0.0+x"),
                 ("1.0.0-rc.1+a", "1.0.0-rc.1+b")]:
        call(semver.max_ver, a, b)
        call(semver.min_ver, a, b)
