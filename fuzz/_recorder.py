"""The recorder the generators use, with branch coverage of the original when asked.

The public pgchangeling package carries the recorder (`pip install "pgchangeling[coverage]"`);
PGoblin carries the same one as pgoblin.changeling. With `--coverage` anywhere on the
command line, coverage.py measures python-semver in branch mode inside recorded calls only
(plus the import), as `pgchangeling record --coverage` does, and writes
`<tape>.coverage.json` next to the tape. The tape is the same, byte for byte, either way.
"""

from __future__ import annotations

import sys
from collections.abc import Iterator, Sequence
from contextlib import contextmanager, nullcontext
from typing import Any

try:
    from pgchangeling import Recorder, save_tape
    from pgchangeling import cover
except ImportError:
    from pgoblin.changeling import Recorder, save_tape  # type: ignore[no-redef]
    from pgoblin.changeling import cover  # type: ignore[no-redef]


def wants_coverage() -> bool:
    """True when `--coverage` was given; it is taken off sys.argv."""
    if "--coverage" in sys.argv:
        sys.argv.remove("--coverage")
        return True
    return False


@contextmanager
def recording(targets: Sequence[str], out: str, coverage: bool) -> Iterator[Any]:
    """Record calls to `targets` inside the block, then save the tape to `out`."""
    probe = cover.CoverageProbe(cover.scope_of(targets)) if coverage else None
    rec = Recorder(list(targets), around=probe.during if probe else None)
    with probe.during() if probe else nullcontext():  # the import counts, as in `record`
        rec.__enter__()
    try:
        yield rec
    finally:
        rec.__exit__(None, None, None)
    save_tape(out, rec.calls)
    print(f"recorded {len(rec.calls)} call(s), skipped {rec.skipped}", file=sys.stderr)
    if probe is not None:
        report = probe.report()
        cover.write_report(cover.coverage_path(out), report)
        print(f"coverage: lines {report['lines'][0]} of {report['lines'][1]}, branches "
              f"{report['branches'][0]} of {report['branches'][1]}", file=sys.stderr)
