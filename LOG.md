# Port log

Python to TypeScript, python-semver 3 (commit 72734e6) module-level functions.
Tapes: suite (159 calls from the project's own tests and docs), random (4,229 calls,
seed 20261202), holdout (20,112 calls, seed 7, recorded after the port matched the first
two and never used to fix anything).

| Iteration | Suite tape | Random tape | Group fixed |
|---|---|---|---|
| 1 | 0.0% (0/159) | 0.0% (0/4,229) | Every call came back unsupported: tape names are `semver:<fn>` and the adapter looked them up without the module prefix. The adapter now strips `semver:`. |
| 2 | 100.0% (159/159) | 100.0% (4,229/4,229) | None left. |
| 3 | 100.0% | 100.0% | No mismatch group; a speed change only (ASCII fast paths in int(), isdecimal and len, which a profile showed costing most of the time). Replayed again to check behaviour did not move. Holdout: 100.0% (20,112/20,112). Edge tape (376 hand-picked calls: non-ASCII and Unicode-digit prerelease identifiers on the dict and list side of compare(), integers at the 10^255 limit, floats as parts): 100.0%. |

Mutation check after iteration 3, to see that the tapes can fail: three one-line changes
to the compiled port, each replayed on both tapes.

| Mutation | Suite tape | Random tape |
|---|---|---|
| Numeric prerelease identifiers compared as strings, not by length first | 95.6% | 99.9% |
| bump_build no longer appends `.0` to a build with no digits | 95.6% | 99.7% |
| bump_build drops leading zeros when incrementing (`0099` to `100`) | 95.0% | 99.6% |

## The proof kit (2026-12-03)

Each tape was recorded again from python-semver 72734e6 on Python 3.12.3, with the
PGchangeling recorder and `--coverage`, into a scratch directory; all four came back byte
for byte the same, so the tapes did not change. The random tape is 4,200 generator steps
and the holdout 20,000; some steps also call `Version.is_valid` and `parse` to build an
argument, and the recorder keeps those calls too, which gives 4,229 and 20,112 calls.

`pgchangeling mutate` over `semver-ts/src/*.ts` (the unit tests left out): 420 mutants,
219 killed, 101 survived, 99 did not compile, 1 timed out (68.4%). The survivors pointed at
calls no tape made, and 473 calls aimed at them were recorded from the original and added
after the 376 of the edge tape. The first replay of the 849-call edge tape matched 828:

| Group | Calls | Fix |
|---|---|---|
| `int()` of a string with U+001C to U+001F around it | 7 | `int()` strips what `str.isspace()` accepts except those four, so it raises `ValueError`; the port's strip set now leaves them out. |
| `str()` of a list or dict holding characters that are not printable | 14 | `repr()` writes them as `\xhh`, `\uhhhh` or `\Uhhhhhhhh`; the port now escapes every character `str.isprintable()` rejects, not only the C0 controls and DEL. |

After the fixes all 849 matched and every other tape still matched in full. A second
mutation run (431 mutants, the fixes added 11) left 52 survivors; 21 more calls (empty
identifiers on the dict side of `compare()`, floats with exponent -9) killed 2 of them,
and the edge tape ends at 870 calls. The last run: 278 killed, 50 survived, 102 did not
compile, 1 timed out (84.8%). The 50 left are explained in `shadow/verification.json`.

The three faults above were put in again, now on the TypeScript source and replayed on all
four tapes, with a fourth for the `int()` fix; the README has the counts. The second fault
now fails no suite call, where the earlier check reported 95.6% on the suite tape; that
change was made to the compiled port and not kept, so the two cannot be compared line by
line.

## Release testing (2026-12-03)

`pgchangeling qa run` (24 techniques, `qa/spec.toml`) recorded new cases on python-semver
72734e6 on Python 3.12 and replayed them on the port. Equivalence partitioning failed 1 of
298 cases and fuzzing 1 of 2,800:

| Group | Calls | Fix |
|---|---|---|
| `match()` with a list or dict as the expression | 2 | Python indexes the expression: a list's first item picks the operator (`">"`, `"<"`, or a substring of `"0123456789"` for `==`) and the rest of the list is the version, and a dict raises `KeyError` (a slice is hashable from Python 3.12). The port raised `TypeError` for anything that was not a str; it now reads a list and a dict as Python does. |

The first failing cases were `match("2.3.7", ["<1.0.0"])` (Python: `ValueError`) and,
shrunk by the fuzzer, `match("2.2.3", {})` (Python: `KeyError`). A unit test of eleven
list, dict and int expressions, each answer recorded from the original, failed before the
fix. After it every technique passes the gate. `maxVer` and `minVer` now call the same code
as `max_ver` and `min_ver`, so the tapes reach the public TypeScript names too.

## Version 0.1.1 (2026-12-04)

0.1.0 is already on npm with other contents, so this release is 0.1.1 (`package.json`,
`package-lock.json`, `qa/spec.toml`). The static technique's record listed 21 eslint
findings where eslint reported 24: the qa engine keeps one finding per rule, path, line and
message, and two lines held more than one (`bind()`'s argument-count message, two numbers;
`Version.toString()`, three bigints). Both lines now build the same strings without a
template literal of a number (`String()` and `join(".")`), so eslint reports 19, the record
lists 19, and `qa/static_record.test.mjs` (run by `qa/run.sh`) fails if the two counts part
again. It failed before the change.
