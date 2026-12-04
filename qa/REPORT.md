# Release testing: pgchangeling-semver 0.1.1

Port of python-semver 3.2.0.dev0 (commit 72734e6) to node. Verdict: **pass**, 2026-12-04.

| Technique | Family | Result | Cases | Passed | Measure |
|---|---|---|---:|---:|---|
| ep | black | ok | 321 | 321 | cases matching the original: 321 of 321 |
| bva | black | ok | 75 | 75 | cases matching the original: 75 of 75 |
| decision | black | ok | 68 | 68 | cases matching the original: 68 of 68 |
| state | black | not applicable | 0 | 0 |  |
| usecase | black | ok | 27 | 27 | cases matching the original: 27 of 27 |
| errorguess | black | ok | 219 | 219 | cases matching the original: 219 of 219 |
| pairwise | black | ok | 256 | 256 | value pairs covered by the rows: 405 of 405 |
| fuzz | black | ok | 2800 | 2800 | cases matching the original: 2800 of 2800 |
| statement | white | ok | 29928 | 29928 | lines of the ported functions run on the original: 179 of 184 |
| branch | white | ok | 29928 | 29928 | branches of the ported functions taken on the original: 87 of 92 |
| path | white | ok | 29928 | 29928 | basis paths taken (V = cyclomatic complexity per function): 77 of 85 |
| condition | white | ok | 29928 | 29928 | condition outcomes seen (each atomic condition true and false): 101 of 116 |
| mcc | white | ok | 29928 | 29928 | condition combinations seen (short-circuit vectors, decisions with at most 4 conditions): 95 of 107 |
| mcdc | white | ok | 29928 | 29928 | conditions shown to independently affect their decision: 45 of 58 |
| loop | white | ok | 29928 | 29928 | loop iteration classes reached (0, 1, 2, many): 17 of 24 |
| dataflow | white | ok | 29928 | 29928 | def-use pairs exercised (all-uses: c-uses, and p-uses per branch): 311 of 339 |
| mutation | white | ok | 444 | 295 | mutants killed: 295 of 341 |
| static | white | ok | 2 | 2 | open findings (of all findings): 0 of 19 |
| matrix | gray | ok | 14 | 14 | functions at the depth their risk requires: 14 of 14 |
| regression | gray | ok | 29928 | 29928 | calls matching on every tape: 29928 of 29928 |
| pattern | gray | ok | 710 | 710 | cases matching the original: 710 of 710 |
| oat | gray | ok | 81 | 81 | cases matching the original: 81 of 81 |
| artifact | gray | ok | 29929 | 29929 | tape calls and examples passing on the installed artifact: 29929 of 29929 |
| security | gray | ok | 152 | 152 | security checks passed: 4 of 4 |

## Details

### ep

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/ep.jsonl`. Side: both.


### bva

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/bva.jsonl`. Side: both.


### decision

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/decision.jsonl`. Side: both.


### state

Not applicable: The ported functions are pure: each call builds a fresh Version from its arguments and returns a new string, number, bool or dict, and python-semver's module functions keep nothing between calls (no cache, no global, no mutable object handed back), so there are no states or transitions to walk; call sequences are covered by use case testing instead.

### usecase

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/usecase.jsonl`. Side: both.


### errorguess

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/errorguess.jsonl`. Side: both.


### pairwise

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/pairwise.jsonl`. Side: both.

- the rows cover 405 of 405 value pairs

### fuzz

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/fuzz.jsonl`. Side: both.

- seed 0, 200 case(s) per function

### statement

Bar: Every reachable line of each ported function runs on the original under the tapes, or is listed with a reason; the port's unreached lines are listed.
Tape: `shadow/qa/*.jsonl`. Side: both.

- 179 of 184 lines of the ported functions run on the original. Unreached, 0 without a reason: qa/work/python-semver/src/semver/version.py:468, qa/work/python-semver/src/semver/version.py:824, qa/work/python-semver/src/semver/version.py:842, qa/work/python-semver/src/semver/version.py:850, qa/work/python-semver/src/semver/version.py:852. On the port (lcov): 795 of 817 lines, 415 of 436 branches
- 22 unreached block(s) listed in the detail. Detail: qa/white/statement.json.

### branch

Bar: Every branch of each ported function is taken on the original, or listed with a reason; the port's branch coverage is reported where its tool has it.
Tape: `shadow/qa/*.jsonl`. Side: both.

- 87 of 92 branches of the ported functions taken on the original. Unreached, 0 without a reason: qa/work/python-semver/src/semver/version.py:467->468, qa/work/python-semver/src/semver/version.py:823->824, qa/work/python-semver/src/semver/version.py:841->842, qa/work/python-semver/src/semver/version.py:849->850, qa/work/python-semver/src/semver/version.py:851->852. On the port (lcov): 795 of 817 lines, 415 of 436 branches
- 22 unreached block(s) listed in the detail. Detail: qa/white/branch.json.

### path

Bar: Each ported function's basis set (V linearly independent paths, McCabe) is taken, or each path not taken is listed with a reason. Full path coverage is infinite once a loop can repeat, so the basis set is the measure.
Tape: `shadow/qa/*.jsonl`. Side: original.

- 77 of 85 basis paths taken (V = cyclomatic complexity per function). Unreached, 0 without a reason: semver.version:Version._increment_string#P3, semver.version:Version.bump_prerelease#P5, semver.version:Version.parse#P5, semver.version:Version.parse#P6, semver.version:Version.parse#P7, semver.version:Version.parse#P8, semver.version:Version.parse#P9, semver.version:Version.parse#P10. 13419 call(s) left through an exception or a finally block and are not counted as paths. Detail: qa/white/path.json.

### condition

Bar: Every atomic condition in the ported functions is seen both true and false on the original, or listed with a reason.
Tape: `shadow/qa/*.jsonl`. Side: original.

- 101 of 116 condition outcomes seen (each atomic condition true and false). Unreached, 0 without a reason: semver.version:Version._prerelease_key@L251d2c1:false, semver.version:Version._nat_cmp@L256d0c0:false, semver.version:Version._nat_cmp@L256d0c1:true, semver.version:Version._nat_cmp@L256d0c1:false, semver.version:Version._nat_cmp@L257d1c0:false, semver.version:Version._nat_cmp@L257d1c1:true, semver.version:Version._nat_cmp@L257d1c1:false, semver.version:Version.bump_prerelease@L467d1c0:true, and 7 more. Detail: qa/white/condition.json.

### mcc

Bar: Every feasible combination of condition values (as Python's short-circuit evaluation can produce them) is seen for each decision with at most 4 conditions, or listed with a reason; larger decisions are reported.
Tape: `shadow/qa/*.jsonl`. Side: original.

- 95 of 107 condition combinations seen (short-circuit vectors, decisions with at most 4 conditions). Unreached, 0 without a reason: semver.version:Version._prerelease_key@L251d2:FF, semver.version:Version._nat_cmp@L256d0:FF, semver.version:Version._nat_cmp@L256d0:FT, semver.version:Version._nat_cmp@L257d1:FF, semver.version:Version._nat_cmp@L257d1:FT, semver.version:Version.bump_prerelease@L467d1:T, semver.version:Version.parse@L823d0:T, semver.version:Version.parse@L833d3:TF, and 4 more. A vector shows T, F or - (not evaluated) per condition. Detail: qa/white/mcc.json.

### mcdc

Bar: Each atomic condition has an independence pair on the original: unique-cause MC/DC (other conditions equal, short-circuited ones as don't-care), else masking MC/DC; or it is listed with a reason. Measured on the original only.
Tape: `shadow/qa/*.jsonl`. Side: original.

- 45 of 58 conditions shown to independently affect their decision. Unreached, 0 without a reason: semver.version:Version._prerelease_key@L251d2c0:mcdc, semver.version:Version._prerelease_key@L251d2c1:mcdc, semver.version:Version._nat_cmp@L256d0c0:mcdc, semver.version:Version._nat_cmp@L256d0c1:mcdc, semver.version:Version._nat_cmp@L257d1c0:mcdc, semver.version:Version._nat_cmp@L257d1c1:mcdc, semver.version:Version.bump_prerelease@L467d1c0:mcdc, semver.version:Version.parse@L823d0c0:mcdc, and 5 more. 45 unique-cause, 0 masking. Measured on the original only: no MC/DC tool for the port's language is wired in. Detail: qa/white/mcdc.json.

### loop

Bar: Each for and while loop in the ported functions runs 0, 1, 2 and many (3 or more) times on the original where feasible; an infeasible class is listed with a reason. Comprehensions are not counted as loops.
Tape: `shadow/qa/*.jsonl`. Side: original.

- 17 of 24 loop iteration classes reached (0, 1, 2, many). Unreached, 0 without a reason: semver.version:Version.__init__@L205:0, semver.version:Version.__init__@L205:1, semver.version:Version.__init__@L205:many, semver.version:Version.__init__@L191:0, semver.version:Version.__init__@L178:0, semver.version:Version._validate_identifiers@L231:0, semver.version:Version._nat_cmp@L259:0. Most iterations seen in one entry: 6. Detail: qa/white/loop.json.

### dataflow

Bar: All-uses: every def-use pair of a local variable in the ported functions is exercised on the original, or listed with a reason (all-defs follows).
Tape: `shadow/qa/*.jsonl`. Side: original.

- 311 of 339 def-use pairs exercised (all-uses: c-uses, and p-uses per branch). Unreached, 0 without a reason: semver.version:Version._increment_string:match@L382->L383->L387, semver.version:Version._increment_string:match@L380->L383->L384, semver.version:Version._increment_string:match@L380->L385, semver.version:Version._increment_string:match@L380->L384, semver.version:Version.bump_prerelease:bump_when_empty@entry->L467->L468, semver.version:Version.bump_prerelease:patch@L468->L480, semver.version:Version.bump_prerelease:patch@L463->L468, semver.version:Version.parse:cls@entry->L842, and 20 more. All-defs: 141 of 144 definitions reach a use. Definitions never used: semver.version:Version._validate_identifiers:cls@entry. Detail: qa/white/dataflow.json.

### mutation

Bar: the mutation score is reported and every surviving mutant is classified as equivalent or unreachable with a reason.
Tape: `shadow/qa/*.jsonl`. Side: port.

- 444 mutant(s): 295 killed, 46 survived, 103 unviable, 0 timed out; score 86.5%
- classified survivor semver-ts/src/protocol.ts:39 'true' -> 'false': unreachable, The adapter's answer to a request that is not a call of a ported function (a line that is not JSON, a request with no fn, a name outside semver:, a name the port lacks, or an exception that is not a PyError). Every tape line is written by the recorder as a call of a ported python-semver function, so no tape can send such a request; and an answer of {"unsupported": false} is still not a match, so it is no less wrong.
- classified survivor semver-ts/src/protocol.ts:41 'true' -> 'false': unreachable, The adapter's answer to a request that is not a call of a ported function (a line that is not JSON, a request with no fn, a name outside semver:, a name the port lacks, or an exception that is not a PyError). Every tape line is written by the recorder as a call of a ported python-semver function, so no tape can send such a request; and an answer of {"unsupported": false} is still not a match, so it is no less wrong.
- classified survivor semver-ts/src/protocol.ts:43 '&&' -> '||': unreachable, The two forms differ only when a request's kwargs is missing, null or not an object; the recorder writes kwargs as an object on every tape line, so no tape can send such a request.
- classified survivor semver-ts/src/protocol.ts:46 'true' -> 'false': unreachable, The adapter's answer to a request that is not a call of a ported function (a line that is not JSON, a request with no fn, a name outside semver:, a name the port lacks, or an exception that is not a PyError). Every tape line is written by the recorder as a call of a ported python-semver function, so no tape can send such a request; and an answer of {"unsupported": false} is still not a match, so it is no less wrong.
- classified survivor semver-ts/src/protocol.ts:48 'true' -> 'false': unreachable, The adapter's answer to a request that is not a call of a ported function (a line that is not JSON, a request with no fn, a name outside semver:, a name the port lacks, or an exception that is not a PyError). Every tape line is written by the recorder as a call of a ported python-semver function, so no tape can send such a request; and an answer of {"unsupported": false} is still not a match, so it is no less wrong.
- classified survivor semver-ts/src/protocol.ts:51 'true' -> 'false': unreachable, The adapter's answer to a request that is not a call of a ported function (a line that is not JSON, a request with no fn, a name outside semver:, a name the port lacks, or an exception that is not a PyError). Every tape line is written by the recorder as a call of a ported python-semver function, so no tape can send such a request; and an answer of {"unsupported": false} is still not a match, so it is no less wrong.
- classified survivor semver-ts/src/py.ts:47 '0' -> '1': equivalent, pyStrCmp returns 0 for two equal strings before the loop, so the two iterators never end together and y.done is never true here.
- classified survivor semver-ts/src/py.ts:51 '<' -> '<=': equivalent, The comparison runs only when cx !== cy, where < and <= give the same answer.
- classified survivor semver-ts/src/py.ts:63 '>=' -> '>': equivalent, The ASCII fast path: '0' or '9' left to the slow path get the same value by walking back through their Nd run (0 steps for '0', 9 for '9').
- classified survivor semver-ts/src/py.ts:63 '<=' -> '<': equivalent, The ASCII fast path: '0' or '9' left to the slow path get the same value by walking back through their Nd run (0 steps for '0', 9 for '9').
- classified survivor semver-ts/src/py.ts:97 '<' -> '<=': equivalent, With i === j, chars[j] is past the end and not a space, so the loop stops as before.
- classified survivor semver-ts/src/py.ts:98 '>' -> '>=': equivalent, With j === i, the extra step can only move j below i, and slice(i, j) is empty either way.
- classified survivor semver-ts/src/py.ts:113 '>=' -> '>': equivalent, A sign alone or an empty string goes on to the loop and the !prevDigit check, which raises the same ValueError.
- classified survivor semver-ts/src/py.ts:145 '===' -> '!==': equivalent, Both branches raise TypeError; only the message differs, and messages are not compared (README: errors are compared by exception type name only).
- classified survivor semver-ts/src/py.ts:154 '>' -> '>=': unreachable, floatRepr reaches this line only for an infinite float, and JSON cannot carry infinity, so no tape holds one (the recorder skips such calls and counts them).
- classified survivor semver-ts/src/py.ts:154 '0' -> '1': unreachable, floatRepr reaches this line only for an infinite float, and JSON cannot carry infinity, so no tape holds one (the recorder skips such calls and counts them).
- classified survivor semver-ts/src/py.ts:156 '<' -> '<=': equivalent, Zero returned on the line before, so x is never 0 here and < and <= agree.
- classified survivor semver-ts/src/py.ts:175 '<' -> '<=': equivalent, U+0100 is printable, so no escaped character has the code point 0x100.
- classified survivor semver-ts/src/py.ts:176 '<' -> '<=': equivalent, U+10000 is printable, so no escaped character has the code point 0x10000.
- classified survivor semver-ts/src/py.ts:214 'false' -> 'true': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:216 '!==' -> '===': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:216 '0' -> '1': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:217 '!==' -> '===': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:217 '0' -> '1': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:218 '>' -> '>=': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:218 '0' -> '1': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:219 '>' -> '>=': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:219 '0' -> '1': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:220 '>' -> '>=': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/py.ts:220 '0' -> '1': unreachable, truthy() is exported from py.ts but nothing calls it, and the package's exports field exposes only index.js, which does not re-export it, so no caller can reach it.
- classified survivor semver-ts/src/version.ts:22 '10' -> '11': equivalent, A number of 10**255 or more has at least 256 digits and fails the 255-character length check first, so the limit's exact value is never what decides.
- classified survivor semver-ts/src/version.ts:63 '<' -> '<=': equivalent, U+0080 is not a decimal digit, so it never reaches this line (only isDecimal identifiers do).
- classified survivor semver-ts/src/version.ts:69 '<' -> '<=': equivalent, Runs only when the two values differ, where < and <= agree.
- classified survivor semver-ts/src/version.ts:70 '<' -> '<=': equivalent, Runs only when the two values differ, where < and <= agree.
- classified survivor semver-ts/src/version.ts:82 '<' -> '<=': equivalent, Runs only when the lengths differ, where < and <= agree.
- classified survivor semver-ts/src/version.ts:117 '===' -> '!==': equivalent, asInt only feeds the 10**255 limit check on the next line; True and False (1 and 0) never reach that limit, and with the test inverted the other values become 0, 1 or 2, which never reach it either.
- classified survivor semver-ts/src/version.ts:117 '1' -> '2': equivalent, asInt only feeds the 10**255 limit check on the next line; True and False (1 and 0) never reach that limit, and with the test inverted the other values become 0, 1 or 2, which never reach it either.
- classified survivor semver-ts/src/version.ts:117 '1' -> '0': equivalent, asInt only feeds the 10**255 limit check on the next line; True and False (1 and 0) never reach that limit, and with the test inverted the other values become 0, 1 or 2, which never reach it either.
- classified survivor semver-ts/src/version.ts:117 '0' -> '1': equivalent, asInt only feeds the 10**255 limit check on the next line; True and False (1 and 0) never reach that limit, and with the test inverted the other values become 0, 1 or 2, which never reach it either.
- classified survivor semver-ts/src/version.ts:118 '>=' -> '>': equivalent, A part at or beyond the limit that passes this check fails a later one with the same ValueError: a huge positive part the check at line 123 (or the length check), a huge negative part the negative check at line 122.
- classified survivor semver-ts/src/version.ts:118 '||' -> '&&': equivalent, A part at or beyond the limit that passes this check fails a later one with the same ValueError: a huge positive part the check at line 123 (or the length check), a huge negative part the negative check at line 122.
- classified survivor semver-ts/src/version.ts:118 '<=' -> '<': equivalent, A part at or beyond the limit that passes this check fails a later one with the same ValueError: a huge positive part the check at line 123 (or the length check), a huge negative part the negative check at line 122.
- classified survivor semver-ts/src/version.ts:123 '>=' -> '>': equivalent, A part equal to 10**255 never gets here: as an int it fails the check at line 118, as a str it has 256 characters and fails the length check at line 116, and no float equals 10**255 exactly.
- classified survivor semver-ts/src/version.ts:280 '&&' -> '||': equivalent, An expression that starts with neither an operator nor a digit is then compared as a version, which raises the same ValueError, and an empty one still fails the digit test.
- classified survivor semver-ts/src/version.ts:322 '||' -> '&&': equivalent, typeName only builds error messages, which are not compared (README: errors are compared by exception type name only).
- classified survivor semver-ts/src/version.ts:326 '===' -> '!==': equivalent, typeName only builds error messages, which are not compared (README: errors are compared by exception type name only).

### static

Bar: Zero findings at the strict setting on the port, or each one suppressed with a reason; every tool ran.

- 0 open finding(s) of 19. Tools: tsc Version 5.9.3, eslint v10.15.0. Detail: qa/white/static.json.

### matrix

Bar: each function has at least the cases its risk level requires (low 10, medium 30, high 60), and every one of them matches.

- semver:compare risk 3x3=9 high: needs 60, has 2438, 2438 match
- semver:match risk 3x3=9 high: needs 60, has 2205, 2205 match
- semver:parse risk 3x3=9 high: needs 60, has 2128, 2128 match
- semver:max_ver risk 2x2=4 medium: needs 30, has 2084, 2084 match
- semver:min_ver risk 2x2=4 medium: needs 30, has 2089, 2089 match
- semver:format_version risk 3x2=6 high: needs 60, has 2531, 2531 match
- semver:bump_major risk 1x3=3 medium: needs 30, has 2005, 2005 match
- semver:bump_minor risk 1x3=3 medium: needs 30, has 2002, 2002 match
- semver:bump_patch risk 1x3=3 medium: needs 30, has 2003, 2003 match
- semver:finalize_version risk 1x2=2 low: needs 10, has 2007, 2007 match
- semver:bump_prerelease risk 3x3=9 high: needs 60, has 2072, 2072 match
- semver:bump_build risk 3x3=9 high: needs 60, has 2069, 2069 match
- semver:replace risk 2x2=4 medium: needs 30, has 2207, 2207 match
- semver:Version.is_valid risk 2x2=4 medium: needs 30, has 2088, 2088 match

### regression

Bar: the impacted functions' calls replay first, then every tape replays, and every call matches.
Tape: `shadow/qa/*.jsonl`. Side: both.

- since v0.1.0: 54 file(s) changed
- impacted: semver:compare, semver:match, semver:parse, semver:max_ver, semver:min_ver, semver:format_version, semver:bump_major, semver:bump_minor, semver:bump_patch, semver:finalize_version, semver:bump_prerelease, semver:bump_build, semver:replace, semver:Version.is_valid
- impacted first: 29928 of 29928 call(s) match
- then everything: 29928 of 29928 call(s) on 14 tape(s) match

### pattern

Bar: every generated case runs on the original and the port gives the same answer.
Tape: `shadow/qa/pattern.jsonl`. Side: both.

- unicode from LOG.md: '| 3 | 100.0% | 100.0% | No mismatch group; a speed change only (ASCII fast paths in int(), isdecimal and len, which a pr'
- float from LOG.md: '| 3 | 100.0% | 100.0% | No mismatch group; a speed change only (ASCII fast paths in int(), isdecimal and len, which a pr'
- bigint from LOG.md: '`Version.toString()`, three bigints). Both lines now build the same strings without a'

### oat

Bar: every generated case runs on the original, meets any outcome the spec states, and the port gives the same answer.
Tape: `shadow/qa/oat.jsonl`. Side: both.

- semver:compare: L9, 9 runs for levels [3, 3]
- semver:match: L9, 9 runs for levels [3, 3]
- semver:parse: no standard array fits 1 factor(s) with levels [3] (needs 2 to 15 factors of at most 3 levels)
- semver:max_ver: L9, 9 runs for levels [3, 3]
- semver:min_ver: L9, 9 runs for levels [3, 3]
- semver:format_version: L18, 18 runs for levels [3, 3, 3, 3, 3]
- semver:bump_major: no standard array fits 1 factor(s) with levels [3] (needs 2 to 15 factors of at most 3 levels)
- semver:bump_minor: no standard array fits 1 factor(s) with levels [3] (needs 2 to 15 factors of at most 3 levels)
- semver:bump_patch: no standard array fits 1 factor(s) with levels [3] (needs 2 to 15 factors of at most 3 levels)
- semver:finalize_version: no standard array fits 1 factor(s) with levels [3] (needs 2 to 15 factors of at most 3 levels)
- semver:bump_prerelease: L9, 9 runs for levels [3, 3]
- semver:bump_build: L9, 9 runs for levels [3, 3]
- semver:replace: L9, 9 runs for levels [3, 3, 3, 1]
- semver:Version.is_valid: no standard array fits 1 factor(s) with levels [3] (needs 2 to 15 factors of at most 3 levels)

### artifact

Bar: the release artifact builds, installs in a fresh environment, and the installed copy passes every tape and README example.
Tape: `shadow/qa/*.jsonl`. Side: artifact.

- build: cd semver-ts && npm run --silent build && npm pack --silent --pack-destination "{dist}" -> exit 0
- npm install of the tarball -> exit 0
- prepare: cp "$QA_ROOT/qa/installed_adapter.mjs" . -> exit 0
- tapes on the installed copy: 29928 of 29928 call(s) match
- README example 0: 6 stated result(s) checked
- README examples: 1 of 1 pass

### security

Bar: no known vulnerable dependency, no input taking over 1 s on a 100 KB adversarial string, no crash or hang on a 10 MB input within the time and memory limits, no secret or stray file in the package.

- no runtime dependencies in the installed package's package.json, so there is nothing to audit
- semver:compare ver1 at about 10 MB: answered in 0.0s, peak 85 MiB
- semver:match version at about 10 MB: answered in 0.0s, peak 85 MiB
- semver:match match_expr at about 10 MB: answered in 1.1s, peak 555 MiB
- semver:parse version at about 10 MB: answered in 0.0s, peak 85 MiB
- semver:max_ver ver1 at about 10 MB: answered in 0.0s, peak 86 MiB
- semver:max_ver ver2 at about 10 MB: answered in 0.0s, peak 86 MiB
- semver:min_ver ver1 at about 10 MB: answered in 0.0s, peak 85 MiB
- semver:min_ver ver2 at about 10 MB: answered in 0.1s, peak 85 MiB
- semver:format_version major at about 10 MB: answered in 0.0s, peak 45 MiB
- semver:format_version minor at about 10 MB: answered in 0.0s, peak 45 MiB
- semver:format_version patch at about 10 MB: answered in 0.0s, peak 45 MiB
- semver:bump_major version at about 10 MB: answered in 0.0s, peak 85 MiB
- semver:bump_minor version at about 10 MB: answered in 0.1s, peak 85 MiB
- semver:bump_patch version at about 10 MB: answered in 0.0s, peak 86 MiB
- semver:finalize_version version at about 10 MB: answered in 0.0s, peak 86 MiB
- semver:bump_prerelease version at about 10 MB: answered in 0.0s, peak 85 MiB
- semver:bump_build version at about 10 MB: answered in 0.0s, peak 86 MiB
- semver:replace version at about 10 MB: answered in 0.0s, peak 85 MiB
- semver:replace major at about 10 MB: answered in 0.0s, peak 45 MiB
- semver:Version.is_valid version at about 10 MB: answered in 0.0s, peak 85 MiB
- backtracking probe: 128 of 128 adversarial 100 KB input(s) answered within 1s
- scanned pgchangeling-semver-0.1.1.tgz: no secrets or stray files

## Tools

- coverage: 7.18.0
- coverage.py: 7.18.0
- eslint: v10.15.0
- git: git version 2.50.1 (Apple Git-155)
- lcov: lcov
- node: v24.21.0
- npm: 11.19.0
- pgchangeling: 0.3.0
- pydantic: 2.14.4
- python: 3.12.3
- tsc: Version 5.9.3
- uv: uv 0.13.6 (329bf9448 2026-10-26 aarch64-apple-darwin)
