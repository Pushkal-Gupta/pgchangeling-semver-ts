"""A small hand-written tape of edges the random tape does not reach: non-ASCII prerelease
identifiers on the dict side of compare(), Unicode digits, and huge integers.

    python edge_tape.py OUT.jsonl
"""
import sys
import warnings

from pgoblin.shapeshift import Recorder, save_tape

warnings.simplefilter("ignore")
others = ["\u0661", "\u0661\u0662", "\U0001d7d8", "\U0001d7d9.a", "\u00e9", "z", "Z", "a.\u0663",
          "007", "0", "", "1.\uff11", "\u2167", "rc.\u0669", "\U0001F600"]
with Recorder(["semver:compare", "semver:replace", "semver:format_version"]) as rec:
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
save_tape(sys.argv[1], rec.calls)
print(f"recorded {len(rec.calls)} call(s), skipped {rec.skipped}", file=sys.stderr)
