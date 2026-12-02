# shapeshift-semver-ts

A TypeScript port of the module-level functions of
[python-semver](https://github.com/python-semver/python-semver) 3 (commit `72734e6`), checked
by replaying calls recorded from the Python original. It uses Node built-ins only, and the
TypeScript compiler is its only development dependency.

This repository is a worked example of the Shapeshifter replay in
[PGoblin](https://pgremlin.com): record what the old code really did, replay it on the new
code, fix the biggest group of differences, repeat.

## What was ported

`compare`, `match`, `parse` (returns a dict), `max_ver`, `min_ver`, `format_version`,
`bump_major`, `bump_minor`, `bump_patch`, `bump_prerelease`, `bump_build`,
`finalize_version`, `replace`, and `Version.is_valid`. In python-semver 3 all but the last
live in `semver._deprecated` and are re-exported as `semver.<name>`; they emit
deprecation warnings, which the port does not.

The port keeps Python's rules where the functions depend on them: integers of any size
(bigint, up to the library's 255-character limit), `int()` of strings (whitespace, signs,
digit separators `_`, Unicode digits), `str()` of non-string parts (`True`, `1e+16`), lengths in code
points, Python's argument binding (unknown keywords and missing arguments raise
`TypeError`), and `ValueError` versus `TypeError` exactly where the original raises them.

```
semver-ts/src/version.ts   the Version class, as far as the functions use it
semver-ts/src/index.ts     the functions, by their Python names, and plain TypeScript ones
semver-ts/src/py.ts        int(), str(), len() and string order as Python has them
semver-ts/src/adapter.ts   the JSON-lines program the replay talks to
shadow/                    the recorded tapes
fuzz/                      the generators that recorded the random and edge tapes
bench/                     the speed comparison
LOG.md                     each iteration of the replay loop
```

Build and test with `cd semver-ts && npm install && npm test`.

## How it was proved

Four tapes, each recorded from python-semver 3 on Python 3.12, each line one call with its
arguments and either its result or the name of the exception it raised.

| Tape | Calls | Where the calls came from | Match |
|---|---|---|---|
| `shadow/suite.jsonl` | 159 | python-semver's own test suite and documentation examples (599 passed, 1 skipped while recording) | 159 of 159 |
| `shadow/random.jsonl` | 4,229 | `fuzz/gen_tape.py`, seed 20261202: about 300 calls per function, versions built from random parts with valid and invalid numbers, prerelease and build identifiers | 4,229 of 4,229 |
| `shadow/holdout.jsonl` | 20,112 | the same generator, seed 7, recorded after the port matched the first two tapes and not used to change anything | 20,112 of 20,112 |
| `shadow/edge.jsonl` | 376 | `fuzz/edge_tape.py`: non-ASCII and Unicode-digit prerelease identifiers passed to `compare()` as a dict or list, integers at the 10^255 limit, floats as parts | 376 of 376 |

About half of the random calls end in an exception in the original; those count only when
the port raises the same exception type.

It took three replays. The first matched nothing because the adapter looked functions up
without their `semver:` prefix. The second matched every call on both tapes. The third
followed a speed change and confirmed that nothing moved. `LOG.md` has the details.

A replay that always passes proves little, so three one-line faults were put into the
compiled port and replayed. Each was caught: the suite tape fell to 95.0% to 95.6% and the
random tape to 99.6% to 99.9%. The random tape catches these faults on only a handful of
calls, so a clean replay is evidence, not a guarantee.

## What the tapes do not cover

- `bytes` arguments. Python accepts them in `parse` and `compare`, but JSON cannot carry
  them, so the port only accepts strings and raises `TypeError` otherwise.
- `Version` objects or subclasses passed as arguments, `parse_version_info` (it returns an
  object), the command-line functions, and the `Version` methods no function uses
  (`next_version`, `is_compatible`, indexing, hashing, parsing with optional minor and
  patch).
- A list passed as `match_expr`. Python slices the list and can go on to compare; the port
  raises `TypeError` for anything that is not a string. Nothing recorded such a call.
- The deprecation warnings.
- Unicode version drift: Python 3.12 knows the decimal digits of Unicode 15.0, while Node's
  `\p{Nd}` follows the Unicode version of its ICU, so digits added later may be decimal in
  one and not the other.
- NaN and infinity, which the recorder cannot write as JSON.

## Speed

100,000 `compare()` calls on the same 162 pairs of valid versions (taken from the random
tape, cycled), best of five runs, on one Apple M5 Max, run three times:

| | Time for 100,000 calls |
|---|---|
| Python 3.12.3, `semver.compare` (with its deprecation wrapper, warnings ignored) | 677 to 772 ms |
| Python 3.12.3, `Version.parse(a).compare(b)` | 612 to 659 ms |
| Node 24.21.0, the port's `compare` (after one warm-up run) | 145 to 171 ms |

The first version of the port took about 815 ms, slower than Python: it converted every
number through a per-character Unicode check. ASCII fast paths brought it to the numbers
above, and the tapes were replayed again afterwards with no change. To reproduce, run
`python bench/bench.py` with python-semver installed, and `node bench/bench.mjs` after
building.

## Recording and replaying

The tapes were recorded with PGoblin's recorder, for example:

```
python -m pgoblin.shapeshift --tape suite.jsonl --target semver:compare ... -- -q tests/ docs/
```

and replayed with `goblin shapeshift replay <tape> -- node semver-ts/dist/adapter.js`. The
adapter reads one JSON request per line, `{"fn", "args", "kwargs"}`, and answers one line:
`{"result": ...}`, `{"error": "<Python exception type>"}`, or `{"unsupported": true}`.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) has the setup, the replay and the counts a change must
keep, [AGENTS.md](AGENTS.md) the instructions and AI policy for coding agents,
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) the code of conduct, and
[SECURITY.md](SECURITY.md) how to report a vulnerability.

## Licence

python-semver is distributed under the BSD 3-Clause licence; its notice is kept in
`LICENSE`, and this port is distributed under the same terms.
