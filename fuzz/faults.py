"""Put one-line faults into the port, one at a time, replay every tape on each, and put the
code back. Prints how many calls of each tape the fault makes differ.

    python3 fuzz/faults.py

Needs Node, the dependencies in semver-ts/node_modules (npm ci) and pgchangeling
(`pip install pgchangeling`, or set PGCHANGELING to the command). The source files are
restored, and the port rebuilt, even when a build or a replay fails.
"""

from __future__ import annotations

import json
import os
import shlex
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PGCHANGELING = shlex.split(os.environ.get("PGCHANGELING", "pgchangeling"))
BUILD = ["node", "semver-ts/node_modules/typescript/bin/tsc", "-p", "semver-ts"]
ADAPTER = ["node", "semver-ts/dist/adapter.js"]
FAULTS = [
    ("semver-ts/src/version.ts",
     "  if (a[1] !== b[1]) return a[1] < b[1] ? -1 : 1;\n",
     "",
     "numeric prerelease identifiers compared as strings, not by length first"),
    ("semver-ts/src/version.ts",
     '    if (build === this.build) build += ".0";\n',
     "",
     "bump_build no longer appends .0 to a build with no digits"),
    ("semver-ts/src/version.ts",
     "return s.slice(0, Math.max(end - next.length, start)) + next + s.slice(end);",
     "return s.slice(0, start) + next + s.slice(end);",
     "bump_build drops leading zeros when it increments (0099 becomes 100, not 0100)"),
    ("semver-ts/src/py.ts",
     "0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20,",
     "0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x1c, 0x1d, 0x1e, 0x1f, 0x20,",
     "int() strips U+001C to U+001F, as str.strip() does"),
]


def replay() -> dict[str, tuple[int, int]]:
    """Per tape: (calls that differ from the recording, calls)."""
    subprocess.run(BUILD, cwd=ROOT, check=True, capture_output=True)
    out: dict[str, tuple[int, int]] = {}
    for tape in sorted((ROOT / "shadow").glob("*.jsonl")):
        with tempfile.TemporaryDirectory() as tmp:
            report = Path(tmp) / "report.json"
            subprocess.run([*PGCHANGELING, "replay", str(tape), "--out", str(report),
                            "--", *ADAPTER], cwd=ROOT, capture_output=True)
            data = json.loads(report.read_text(encoding="utf-8"))
        failed = sum(len(g.get("results", [])) for g in data.get("groups", []))
        out[tape.name] = (failed, int(data["calls"]))
    return out


def main() -> int:
    base = replay()
    print("unchanged port")
    for tape, (differ, total) in base.items():
        print(f"  {tape}: {differ} of {total} calls differ")
    for rel, old, new, what in FAULTS:
        path = ROOT / rel
        src = path.read_text(encoding="utf-8")
        if src.count(old) != 1:
            raise SystemExit(f"{rel}: the line for this fault is not there once: {old!r}")
        try:
            path.write_text(src.replace(old, new), encoding="utf-8")
            counts = replay()
        finally:
            path.write_text(src, encoding="utf-8")
            os.utime(path)
        print(what)
        for tape, (differ, total) in counts.items():
            print(f"  {tape}: {differ - base[tape][0]} of {total} calls differ")
    subprocess.run(BUILD, cwd=ROOT, check=True, capture_output=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
