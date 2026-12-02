# shapeshift-semver-ts

[![Licence: BSD-3-Clause](https://img.shields.io/badge/licence-BSD--3--Clause-blue.svg)](LICENSE)

A TypeScript port of the module-level functions of the Python package
[python-semver](https://pypi.org/project/semver/) 3 (commit `72734e6`), proved by
replaying 24,876 calls recorded from the Python original. It uses Node built-ins only, and
the TypeScript compiler and Node's type definitions are its only development dependencies.
It is a worked example of the Shapeshifter replay in PGoblin
([pgremlin.com](https://pgremlin.com)): record what the old code really did, replay it on
the new code, fix the biggest group of differences, repeat. The sibling examples are
[shapeshift-humanize-go](https://github.com/Pushkal-Gupta/shapeshift-humanize-go) (Python
to Go) and [shapeshift-inflection](https://github.com/Pushkal-Gupta/shapeshift-inflection)
(Python to Rust).

## Use it

The package is `@pgremlin/semver-py`. It is not on the npm registry yet; until it is,
install the built package from the
[v0.1.0 release](https://github.com/Pushkal-Gupta/shapeshift-semver-ts/releases/tag/v0.1.0):

```sh
npm install https://github.com/Pushkal-Gupta/shapeshift-semver-ts/releases/download/v0.1.0/pgremlin-semver-py-0.1.0.tgz
```

```ts
import { compare, match, parse, bumpMinor, finalizeVersion, isValid } from "@pgremlin/semver-py";

compare("1.0.0", "2.0.0");        // -1
match("2.3.7", ">=2.3.6");        // true
parse("1.2.3");                   // { major: 1n, minor: 2n, patch: 3n, prerelease: null, build: null }
bumpMinor("1.2.3");               // "1.3.0"
finalizeVersion("1.2.3-rc.5");    // "1.2.3"
isValid("1.2.3");                 // true
```

These are the documentation examples the unit tests check. Version numbers are `bigint`.
Invalid input throws a `PyError` whose `pyType` is the exception Python raises, and
`call(name, args, kwargs)` calls any ported function by its Python name. The library has
no runtime dependencies and its files import no Node built-in modules. The port's page on
the Shapeshift site, with its match rate and how to replay the tapes, is
<https://shapeshift.pgremlin.com/ports/semver-ts>.

## Quick start

To work on the port, you need Node 22 or later and npm.

```sh
git clone https://github.com/Pushkal-Gupta/shapeshift-semver-ts
cd shapeshift-semver-ts
(cd semver-ts && npm ci && npm test)
```

`npm test` compiles with `tsc` (strict type checking) and runs the unit tests in
`semver-ts/src/test/`. The tapes are replayed with PGoblin, as shown below.

## What was ported

`compare`, `match`, `parse` (returns a dict), `max_ver`, `min_ver`, `format_version`,
`bump_major`, `bump_minor`, `bump_patch`, `bump_prerelease`, `bump_build`,
`finalize_version`, `replace`, and `Version.is_valid`. In python-semver 3 all but the last
live in `semver._deprecated` and are re-exported as `semver.<name>`; they emit
deprecation warnings, which the port does not.

The port keeps Python's rules where the functions depend on them: integers of any size
(bigint, up to the library's 255-character limit), `int()` of strings (whitespace, signs,
digit separators `_`, Unicode digits), `str()` of non-string parts (`True`, `1e+16`),
lengths in code points, Python's argument binding (unknown keywords and missing arguments
raise `TypeError`), and `ValueError` versus `TypeError` exactly where the original raises
them.

## How the port is proved

A tape is a file of calls recorded from the original Python library while it ran: each
line holds one call with its arguments and either its result or the name of the exception
it raised. Replaying a tape sends every call to the port, through a small adapter program,
and compares the answers. A call matches when the port gives the same result, or raises
the same exception type. The tapes are the specification: when the port and the original
disagree, the original's recorded answer is the right one.

All four tapes were recorded from python-semver 3 on Python 3.12. Replayed today:

| Tape | Calls | Where the calls came from | Match |
|---|---|---|---|
| `shadow/suite.jsonl` | 159 | python-semver's own test suite and documentation examples | 159 of 159 |
| `shadow/random.jsonl` | 4,229 | `fuzz/gen_tape.py`, seed 20261202: about 300 calls per function, versions built from random parts with valid and invalid numbers, prerelease and build identifiers | 4,229 of 4,229 |
| `shadow/holdout.jsonl` | 20,112 | the same generator, seed 7, recorded after the port matched the first two tapes and never used to change anything | 20,112 of 20,112 |
| `shadow/edge.jsonl` | 376 | `fuzz/edge_tape.py`: non-ASCII and Unicode-digit prerelease identifiers passed to `compare()` as a dict or list, integers at the 10^255 limit, floats as parts | 376 of 376 |

In the original, 14 of the suite calls, 1,504 of the random calls, 7,009 of the holdout
calls and 12 of the edge calls end in an exception; those count only when the port raises
the same exception type.

To rerun the replay, install PGoblin, build the port and replay each tape from the
repository root:

```sh
curl -fsSL https://pgremlin.com/install.sh | sh
(cd semver-ts && npm ci && npm run build)
goblin shapeshift replay shadow/suite.jsonl -- node semver-ts/dist/adapter.js
goblin shapeshift replay shadow/random.jsonl -- node semver-ts/dist/adapter.js
goblin shapeshift replay shadow/holdout.jsonl -- node semver-ts/dist/adapter.js
goblin shapeshift replay shadow/edge.jsonl -- node semver-ts/dist/adapter.js
```

Add `--out report.json` for the full list of calls that differ. The adapter reads one JSON
request per line, `{"fn", "args", "kwargs"}`, and answers one line: `{"result": ...}`,
`{"error": "<Python exception type>"}`, or `{"unsupported": true}`.

A replay that always passes proves little, so three one-line faults were put into the
compiled port and replayed. Each was caught, but the random tape caught them on only a
handful of calls, so a clean replay is evidence, not a guarantee. [LOG.md](LOG.md) has
each iteration of the replay loop.

### What the tapes do not cover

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

### Recording a tape

The suite tape was recorded with PGoblin's recorder while python-semver's tests ran, for
example:

```
python -m pgoblin.shapeshift --tape suite.jsonl --target semver:compare ... -- -q tests/ docs/
```

and the others with the generators in `fuzz/`, with python-semver installed.

## Speed

100,000 `compare()` calls on the same 162 pairs of valid versions (`bench/pairs.json`,
cycled), best of five runs, run three times on one arm64 machine under macOS:

| | Time for 100,000 calls |
|---|---|
| Python 3.12.3, `semver.compare` (with its deprecation wrapper, warnings ignored) | 627 to 638 ms |
| Python 3.12.3, `Version.parse(a).compare(b)` | 525 to 534 ms |
| Node 24.21.0, the port's `compare` (after one warm-up run) | 134 to 141 ms |

To reproduce, run `python bench/bench.py` with python-semver installed, and
`node bench/bench.mjs` after building.

## Project layout

```
semver-ts/src/version.ts   the Version class, as far as the functions use it
semver-ts/src/index.ts     the functions, by their Python names, and plain TypeScript ones
semver-ts/src/py.ts        int(), str(), len() and string order as Python has them
semver-ts/src/adapter.ts   the JSON-lines program the replay talks to
semver-ts/src/test/        the unit tests
semver-ts/README.md        the npm package's readme
shadow/                    the recorded tapes
fuzz/                      the generators that recorded the random and edge tapes
bench/                     the speed comparison
LOG.md                     each iteration of the replay loop
```

## Contributing

Fixes, new recorded cases and clearer documentation are all welcome.
[CONTRIBUTING.md](CONTRIBUTING.md) has the setup, the checks and the counts a change must
keep. In short: pick an issue (the
[good first issues](https://github.com/Pushkal-Gupta/shapeshift-semver-ts/issues?q=is%3Aopen+label%3A%22good+first+issue%22)
are the place to start), comment on it to say you are taking it, write a test that fails
on `main`, fix the port, run `npm test` and every replay, and open a pull request that
says `Closes #N`. Never edit a tape to make it match. Everyone taking part follows the
[code of conduct](CODE_OF_CONDUCT.md).

**AI policy:** AI-assisted contributions are welcome with disclosure in the pull request;
see [AGENTS.md](AGENTS.md).

## Using pgremlin with this repository

pgremlin, the PGoblin bot, reads an issue, writes a test that fails, fixes the code, and
stops with a bundle for you to review. Once you approve it, your own bot opens the pull
request as a draft in your fork, never here. Fork this repository, clone your fork under
`~/Desktop` with an `upstream` remote pointing here, then:

```sh
curl -fsSL https://pgremlin.com/install.sh | sh
goblin init
goblin app-create
goblin learn Pushkal-Gupta/shapeshift-semver-ts
goblin fix Pushkal-Gupta/shapeshift-semver-ts#N
```

`goblin init` writes `goblin.toml` and finds your clone (pass `--scan <folder>` if it is
not under `~/Desktop`). `goblin app-create` makes your own bot, which can write only to
your forks. `goblin learn` drafts the policy pack that tells PGoblin how to build and test
this repository; read the draft before the first run. pgremlin leaves claimed issues
alone, so claim the issue in a comment first. If you then want the change merged here,
open the pull request yourself and disclose the AI use.

## Security

Please report a vulnerability privately, as [SECURITY.md](SECURITY.md) describes, not in a
public issue.

## Licence

BSD 3-Clause. python-semver is distributed under the BSD 3-Clause licence; its notice is
kept in [LICENSE](LICENSE), and this port is distributed under the same terms.

## About pgremlin

pgremlin is the bot of PGoblin, made by Pushkal Gupta. Its Shapeshifter records what old
code does and replays it on a port, as this repository shows. Install it and read more at
[pgremlin.com](https://pgremlin.com).
