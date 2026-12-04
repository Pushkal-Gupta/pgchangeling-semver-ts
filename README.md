# pgchangeling-semver-ts

[![Licence: BSD-3-Clause](https://img.shields.io/badge/licence-BSD--3--Clause-blue.svg)](LICENSE)

A TypeScript port of the module-level functions of the Python package
[python-semver](https://pypi.org/project/semver/) 3 (commit `72734e6`), proved by
replaying 25,370 calls recorded from the Python original. It uses Node built-ins only, and
its development dependencies are the TypeScript compiler, Node's type definitions and eslint.
It is a worked example of [PGchangeling](https://changeling.pgremlin.com), the replay check
in PGoblin ([pgremlin.com](https://pgremlin.com)): record what the old code really did,
replay it on the new code, fix the biggest group of differences, repeat. The replay tool
is public as [pgchangeling](https://github.com/Pushkal-Gupta/pgchangeling). The sibling
examples are [pgchangeling-humanize-go](https://github.com/Pushkal-Gupta/pgchangeling-humanize-go)
and [pgchangeling-timeparse-go](https://github.com/Pushkal-Gupta/pgchangeling-timeparse-go)
(Python to Go), and [pgchangeling-inflection](https://github.com/Pushkal-Gupta/pgchangeling-inflection)
and [pgchangeling-pep440-rs](https://github.com/Pushkal-Gupta/pgchangeling-pep440-rs)
(Python to Rust).

## Use it

The package is [`pgchangeling-semver`](https://www.npmjs.com/package/pgchangeling-semver) on
npm:

```sh
npm install pgchangeling-semver@0.1.1
```

Version 0.1.1 is the first with the fixes and the release testing below; 0.1.0 on npm is
the earlier build.

```ts
import { compare, match, parse, bumpMinor, finalizeVersion, isValid } from "pgchangeling-semver";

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
the PGchangeling site, with its match rate and how to replay the tapes, is
<https://changeling.pgremlin.com/ports/semver-ts>.

## Quick start

To work on the port, you need Node 22 or later and npm.

```sh
git clone https://github.com/Pushkal-Gupta/pgchangeling-semver-ts
cd pgchangeling-semver-ts
(cd semver-ts && npm ci && npm test)
```

`npm test` compiles with `tsc` (strict type checking), runs the unit tests in
`semver-ts/src/test/`, and replays every tape. PGchangeling can also replay individual tapes,
as shown below.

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

## Proof

A tape is a file of calls recorded from the original Python library while it ran: each
line holds one call with its arguments and either its result or the name of the exception
it raised. Replaying a tape sends every call to the port, through a small adapter program
(`semver-ts/src/adapter.ts`), and compares the answers. The tapes are the specification:
when the port and the original disagree, the original's recorded answer is the right one.
Everything below is recorded in [`shadow/verification.json`](shadow/verification.json),
and one command checks it:

```sh
./verify.sh
```

It runs `npm test` (the build with strict type checking, then the unit tests), replays
every tape with PGchangeling, and checks each tape's SHA-256, call count and matched count
against `shadow/verification.json` (`pgchangeling manifest check`). It needs Node 22 or
later, `npm ci` in `semver-ts/`, and `pip install pgchangeling`. `./verify.sh --full` also
records all four tapes again from python-semver in a fresh environment, requires each to
be identical byte for byte to the one in `shadow/`, and prints the coverage below.

### Known divergences

None on the tapes. Two were found while this proof was put together, and both are fixed:

- `int()` of a string strips the characters for which `str.isspace()` is true, except
  U+001C to U+001F: `int("\x1c8")` raises `ValueError`. The port stripped those four as
  well, so `format_version("\x1c8\x1f", 0, 0)` gave a version where Python raises.
- `str()` of a list or dict used as a prerelease or build writes characters that are not
  printable as escapes (`'\x80'`, `'\xad'`, `' '`, `'\U000e0001'`). The port
  escaped only the C0 controls and DEL.

Calls for both were recorded from the original and added to the edge tape. Of its 849
calls at that point, the port matched 828 before the fixes and all 849 after them.

### Tapes

All four tapes were recorded from python-semver at commit `72734e6` (its source says
3.2.0; the last tag before it is 3.1.3) on Python 3.12.3. Replayed with
`pgchangeling replay`:

| Tape | Calls | Where the calls came from | Match |
|---|---|---|---|
| `shadow/suite.jsonl` | 159 | python-semver's own test suite and documentation examples | 159 of 159 |
| `shadow/random.jsonl` | 4,229 | `fuzz/gen_tape.py`, 4,200 steps, seed 20261202: about 300 calls per function, versions built from random parts with valid and invalid numbers, prerelease and build identifiers | 4,229 of 4,229 |
| `shadow/holdout.jsonl` | 20,112 | the same generator, 20,000 steps, seed 7, recorded after the port matched the first two tapes and never used to change anything | 20,112 of 20,112 |
| `shadow/edge.jsonl` | 870 | `fuzz/edge_tape.py`: the first 376 calls are the earlier edge tape, byte for byte (non-ASCII and Unicode-digit identifiers on the dict and list side of `compare()`, integers at the 10^255 limit, floats as parts); the 494 after them were added after the mutation runs below | 870 of 870 |

In the original, 14 of the suite calls, 1,504 of the random calls and 7,009 of the
holdout calls end in an exception; those count only when the port raises the same
exception type.

### Comparison rules

- Integers compare exactly (the adapter reads them from their JSON text into `bigint`, so
  10^254 stays exact), and a number written with a point or an exponent stays a float.
- Two floats, or an int and a float, match within `math.isclose` (relative 1e-9); no
  recorded result holds a float.
- Booleans match by value and type, strings, lists and dicts exactly, and None must be
  None.
- Exceptions match by type name (`ValueError`, `TypeError`), not by message.
- Calls whose arguments or result do not survive JSON are skipped by the recorder; none
  of these tapes skipped one.

### Coverage of the original

Each tape was recorded again with `--coverage` (branch coverage with coverage.py 7.18.0,
measured only inside recorded calls and during the import) into a scratch directory, and
each re-recorded tape was byte for byte the one in `shadow/`. The count is over the whole
`semver` package, command line included:

| Tape | Lines | Branches |
|---|---|---|
| suite | 363 of 518 | 79 of 150 |
| random | 380 of 518 | 90 of 150 |
| edge | 363 of 518 | 81 of 150 |
| holdout | 382 of 518 | 93 of 150 |
| all four | 387 of 518 | 98 of 150 |

Of the two files the port translates, the tapes together run 80 of the 81 lines of
`_deprecated.py` and 275 of the 346 lines (91 of 128 branches) of `version.py`. What no
tape runs is code the ported functions never call: the command line (`cli.py`,
`__main__.py`), `parse_version_info`, the comparison operators and their decorator, the
read-only property setters, `__iter__`, `__getitem__`, `__repr__`, `__hash__`,
`next_version`, `is_compatible`, `bump_prerelease(bump_when_empty=True)` and parsing with
optional minor and patch. The reports are `shadow/*.coverage.json`.

### Mutation testing

`pgchangeling mutate` changed the port's source one place at a time
(`semver-ts/src/*.ts` except the unit tests), rebuilt it with `tsc` and replayed every
tape. A mutant is killed when a call that matched now differs; one that no longer compiles
is unviable and left out of the score.

| | Mutants | Killed | Survived | Unviable | Timed out | Score |
|---|---|---|---|---|---|---|
| Before (edge tape of 376 calls) | 420 | 219 | 101 | 99 | 1 | 68.4% |
| After the first calls were added (edge tape of 849) | 431 | 276 | 52 | 102 | 1 | 84.2% |
| After the second (edge tape of 870) | 431 | 278 | 50 | 102 | 1 | 84.8% |

The two fixes above changed `py.ts`, so the later runs have 11 more mutants. Every survivor
of each run was looked at:

- **Missed, now killed (45 of the first 101).** Calls the tapes lacked: arguments by
  keyword (the first argument included) and keywords no function takes, floats and lists
  as prerelease and build (`str()` and `repr()` of them), `int()` of strings with signs,
  `_` separators and spaces around them and of `False`, numbers and strings at the 255-character limit
  (including 10^243, which a lower limit would refuse), astral characters counted by code
  point, identifiers that differ only in length, and empty identifiers on the dict side
  of `compare()`. Each was recorded from the original and added at the end of the edge
  tape. Seven more survivors went away with the rewritten `repr()` line, and one no longer
  compiles.
- **Equivalent or unreachable (the 50 left).** 26 cannot change an answer: a comparison
  that runs only when two values differ, where `<` and `<=` agree; limits that the
  255-character length check always reaches first; paths whose only difference is an
  error message. 11 are in `truthy()`, which nothing calls. 5 are in the adapter's answer
  to a request that is not a call of a ported function. 4 are in the TypeScript-named
  `maxVer` and `minVer`, which the adapter does not use; the unit tests check them.
  2 change only `repr()` of an infinite float, which JSON cannot carry. 2 are in the new
  escape code, at U+0100 and U+10000, both printable.

The timeout is a mutant that never answers; it counts neither as killed nor as a survivor.
`shadow/verification.json` lists every survivor with its reason.

### Faults put in on purpose

Four one-line faults were put into the port, one at a time, and every tape replayed, then
the faults were taken out (`python3 fuzz/faults.py`). Calls that differ:

| Fault | Suite (159) | Random (4,229) | Edge (870) | Holdout (20,112) |
|---|---|---|---|---|
| numeric prerelease identifiers compared as strings, not by length first | 7 | 4 | 4 | 12 |
| `bump_build` no longer appends `.0` to a build with no digits | 0 | 9 | 0 | 38 |
| `bump_build` drops leading zeros when it increments (`0099` to `100`) | 1 | 2 | 0 | 2 |
| `int()` strips U+001C to U+001F, as `str.strip()` does | 0 | 0 | 7 | 0 |

Every fault is caught, but no single tape catches all four.

### What the tapes do not cover

- `bytes` arguments. Python accepts them in `parse` and `compare`, but JSON cannot carry
  them, so the port only accepts strings and raises `TypeError` otherwise.
- `Version` objects or subclasses passed as arguments, `parse_version_info` (it returns an
  object), the command-line functions, and the `Version` methods no function uses.
- A list passed as `match_expr`. Python slices the list and can go on to compare; the port
  raises `TypeError` for anything that is not a string. Nothing recorded such a call.
- The deprecation warnings.
- Unicode version drift: Python 3.12 knows the decimal digits and printable characters of
  Unicode 15.0, while Node's `\p{...}` classes follow the Unicode version of its ICU, so
  characters added later may be digits, or printable, in one and not the other.
- NaN and infinity, which the recorder cannot write as JSON.
- Other platforms: the tapes were recorded and replayed on one arm64 machine under macOS.
- A clean replay is evidence, not a guarantee: 50 mutants still pass every tape, for the
  reasons above.

### Recording a tape

The suite tape was recorded with the PGchangeling recorder while python-semver's tests
ran, from a checkout of commit `72734e6`, with the project's pytest options but without
pytest-cov:

```
python -m pgchangeling --tape shadow/suite.jsonl --target semver:compare \
    --target semver:match ... --target semver:replace [--coverage] -- -q \
    -o addopts="--import-mode=importlib --doctest-glob='*.rst' --doctest-modules" \
    tests/ docs/
```

and the others with `python fuzz/gen_tape.py OUT N SEED [--coverage]` and
`python fuzz/edge_tape.py OUT [--coverage]`, with python-semver and the recorder installed
(`pip install "pgchangeling[coverage]"`). The generators import the recorder from
`pgchangeling`, or from `pgoblin.changeling`, the same recorder as PGoblin ships it.
`./verify.sh --full` runs all of this with the exact arguments.

To measure everything again and rewrite the manifest (fields a person wrote are kept):

```sh
(cd semver-ts && npm run build)
pgchangeling mutate --src 'semver-ts/src/*.ts' --exclude 'semver-ts/src/test/*' \
    --link semver-ts/node_modules --build "cd semver-ts && npx tsc -p ." -j 6 \
    --timeout 20 --out mutation.json -- node semver-ts/dist/adapter.js
pgchangeling manifest write --port semver-ts --coverage --mutation mutation.json \
    -- node semver-ts/dist/adapter.js
```

### Release testing

Before release 0.1.1, 24 testing techniques run against the port with python-semver (commit
`72734e6`, on Python 3.12) as the oracle, and `pgchangeling qa check` gates on them
(`qa/run.sh` runs everything; `qa/spec.toml` holds the cases' source, `qa/REPORT.md` the
full report, and the new tapes are in `shadow/qa/`). Every black-box and gray-box case was
called on python-semver, recorded, and replayed on the port. The white-box measures are
taken on python-semver's module functions and the `Version` methods they use; the port's
own line and branch coverage under every tape is reported beside them (795 of 817 lines,
415 of 436 branches of the compiled JavaScript, with Node's coverage). The artifact
technique packs the package with `npm pack`, installs the tarball in a fresh folder,
replays every tape through `qa/installed_adapter.mjs` (which imports the installed package
by name) and checks each stated result in the README example.

| Technique | Cases | Result | Metric |
|---|---|---|---|
| Equivalence partitioning (`ep`) | 321 | pass | cases matching the original: 321 of 321 |
| Boundary values (`bva`) | 75 | pass | cases matching the original: 75 of 75 |
| Decision table (`decision`) | 68 | pass | cases matching the original: 68 of 68 |
| State transitions (`state`) | - | not applicable | The ported functions are pure: each call builds a fresh Version from its arguments and returns a new string, number, bool or dict, and python-semver's module functions keep nothing between calls (no cache, no global, no mutable object handed back), so there are no states or transitions to walk; call sequences are covered by use case testing instead. |
| Use cases (`usecase`) | 27 | pass | cases matching the original: 27 of 27 |
| Error guessing (`errorguess`) | 219 | pass | cases matching the original: 219 of 219 |
| Pairwise (`pairwise`) | 256 | pass | value pairs covered by the rows: 405 of 405 |
| Fuzzing (`fuzz`) | 2,800 | pass | cases matching the original: 2,800 of 2,800 |
| Statement coverage (`statement`) | 29,928 | pass | lines of the ported functions run on the original: 179 of 184 |
| Branch coverage (`branch`) | 29,928 | pass | branches of the ported functions taken on the original: 87 of 92 |
| Basis paths (`path`) | 29,928 | pass | basis paths taken (V = cyclomatic complexity per function): 77 of 85 |
| Condition coverage (`condition`) | 29,928 | pass | condition outcomes seen (each atomic condition true and false): 101 of 116 |
| Multiple condition (`mcc`) | 29,928 | pass | condition combinations seen (short-circuit vectors, decisions with at most 4 conditions): 95 of 107 |
| MC/DC (`mcdc`) | 29,928 | pass | conditions shown to independently affect their decision: 45 of 58 |
| Loop testing (`loop`) | 29,928 | pass | loop iteration classes reached (0, 1, 2, many): 17 of 24 |
| Data flow (all-uses) (`dataflow`) | 29,928 | pass | def-use pairs exercised (all-uses: c-uses, and p-uses per branch): 311 of 339 |
| Mutation (`mutation`) | 444 | pass | mutants killed: 295 of 341 |
| Static analysis (`static`) | 2 | pass | open findings (of all findings): 0 of 19 |
| Risk matrix (`matrix`) | 14 | pass | functions at the depth their risk requires: 14 of 14 |
| Targeted regression (`regression`) | 29,928 | pass | calls matching on every tape: 29,928 of 29,928 |
| Defect patterns (`pattern`) | 710 | pass | cases matching the original: 710 of 710 |
| Orthogonal arrays (`oat`) | 81 | pass | cases matching the original: 81 of 81 |
| Installed artifact (`artifact`) | 29,929 | pass | tape calls and examples passing on the installed artifact: 29,929 of 29,929 |
| Security (`security`) | 152 | pass | security checks passed: 4 of 4 |

They found one bug, now fixed: `match()` given a list or a dict as its expression. Python
indexes the expression (`match_expr[:2]`), so a list's first item picks the operator and a
dict raises `KeyError`; the port raised `TypeError` for both. The first failing case was
`match("2.3.7", ["<1.0.0"])` (Python: `ValueError`), and fuzzing shrank the dict case to
`match("2.2.3", {})` (Python 3.12: `KeyError`). The surviving mutants are each classified
in `qa/spec.toml` with the reason no tape can kill them, and each eslint finding left at the
strict setting is suppressed there with its reason.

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
shadow/                    the recorded tapes, their coverage reports and verification.json
fuzz/                      the generators that recorded the random and edge tapes, the
                           recorder they share (_recorder.py) and the fault check
verify.sh                  reproduces verification.json
bench/                     the speed comparison
LOG.md                     each iteration of the replay loop
```

## Contributing

Fixes, new recorded cases and clearer documentation are all welcome.
[CONTRIBUTING.md](CONTRIBUTING.md) has the setup, the checks and the counts a change must
keep. In short: pick an issue (the
[good first issues](https://github.com/Pushkal-Gupta/pgchangeling-semver-ts/issues?q=is%3Aopen+label%3A%22good+first+issue%22)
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
goblin learn Pushkal-Gupta/pgchangeling-semver-ts
goblin fix Pushkal-Gupta/pgchangeling-semver-ts#N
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

pgremlin is the bot of PGoblin, made by Pushkal Gupta. Its PGchangeling records what old
code does and replays it on a port, as this repository shows. Install it and read more at
[pgremlin.com](https://pgremlin.com).
