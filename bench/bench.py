"""100,000 compare() calls in Python on the pairs in pairs.json (cycled)."""
import json, sys, timeit, warnings
from pathlib import Path
import semver
from semver import Version

pairs = json.loads((Path(__file__).parent / "pairs.json").read_text())
N = 100_000
calls = [pairs[i % len(pairs)] for i in range(N)]
warnings.simplefilter("ignore")

def module_fn():
    for a, b in calls:
        semver.compare(a, b)

def method():
    for a, b in calls:
        Version.parse(a).compare(b)

for name, fn in [("semver.compare (deprecated wrapper)", module_fn), ("Version.parse(a).compare(b)", method)]:
    best = min(timeit.repeat(fn, number=1, repeat=5))
    print(f"python {sys.version.split()[0]} {name}: {best*1000:.1f} ms for {N} calls (best of 5)")
