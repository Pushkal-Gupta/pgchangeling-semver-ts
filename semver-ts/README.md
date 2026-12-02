# @pushkal-gupta/semver-py

The module-level functions of the Python package
[python-semver](https://pypi.org/project/semver/) 3, in TypeScript, giving the answers
Python gives. It is a port, not the original: it was proved by replaying 24,876 calls
recorded from python-semver 3 on Python 3.12, and every one matched. It has no runtime
dependencies, and the library files import no Node built-in modules.

```sh
npm install @pushkal-gupta/semver-py
```

```ts
import { compare, match, parse, bumpMinor, finalizeVersion, isValid } from "@pushkal-gupta/semver-py";

compare("1.0.0", "2.0.0");        // -1
match("2.3.7", ">=2.3.6");        // true
parse("1.2.3");                   // { major: 1n, minor: 2n, patch: 3n, prerelease: null, build: null }
bumpMinor("1.2.3");               // "1.3.0"
finalizeVersion("1.2.3-rc.5");    // "1.2.3"
isValid("1.2.3");                 // true
```

Version numbers are `bigint`, as Python integers have no size limit. Invalid input throws
a `PyError` whose `pyType` is the name of the exception Python raises (`ValueError` or
`TypeError`). `call(name, args, kwargs)` calls any ported function by its Python name,
such as `call("bump_major", ["1.2.3"])`.

Needs Node 22 or later, or any runtime with ES2022 and `BigInt`.

- Source, tapes and how to replay them: <https://github.com/Pushkal-Gupta/shapeshift-semver-ts>
- The port's page, with its match rate: <https://shapeshift.pgremlin.com/ports/semver-ts>

BSD 3-Clause, as python-semver is; see LICENSE.
