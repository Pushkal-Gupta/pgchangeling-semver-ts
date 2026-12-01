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
