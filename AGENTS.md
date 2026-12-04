# AGENTS.md

Instructions for AI coding agents working in this repository, and for the people who run
them.

## The project

This is a TypeScript port of the module-level functions of the Python package
python-semver 3. The port is proved by replaying calls recorded from the original: the
tapes in `shadow/` are the specification. `semver-ts/src/` holds the port (`version.ts`,
`index.ts`, `py.ts` for Python's `int()`, `str()` and `len()`, and `adapter.ts`, the
JSON-lines program the replay talks to), `semver-ts/src/test/` the unit tests, `shadow/`
the recorded tapes, `fuzz/` the generators that recorded them, `bench/` the speed
comparison and `LOG.md` each iteration of the replay loop.

## Commands

```sh
(cd semver-ts && npm ci && npm test)
```

`npm test` compiles with `tsc` (strict type checking), runs the unit tests in
`src/test/`, and replays every tape. `npx eslint .` runs eslint at a strict setting
(`eslint.config.mjs`). PGchangeling can also replay individual tapes, as below.

Replay every tape before you call a change finished (needs PGchangeling: `pip install pgchangeling`):

```sh
(cd semver-ts && npm run build)
pgchangeling replay shadow/suite.jsonl -- node semver-ts/dist/adapter.js
pgchangeling replay shadow/random.jsonl -- node semver-ts/dist/adapter.js
pgchangeling replay shadow/holdout.jsonl -- node semver-ts/dist/adapter.js
pgchangeling replay shadow/edge.jsonl -- node semver-ts/dist/adapter.js
```

## What a change must keep

| Tape | Calls that must match |
|---|---|
| `shadow/suite.jsonl` | 159 of 159 |
| `shadow/random.jsonl` | 4,229 of 4,229 |
| `shadow/holdout.jsonl` | 20,112 of 20,112 |
| `shadow/edge.jsonl` | 870 of 870 |

Every tape matches in full today, and a change must keep it that way.

## Conventions

- Work on one claimed issue at a time. Read the issue's comments first: if someone has
  claimed it or a pull request for it is open, stop and pick another.
- Match the original Python library, not what seems sensible: when the two disagree, the
  original's recorded answer is the right one.
- Write a test that fails on `main` before you change the port.
- Node built-ins only; do not add runtime dependencies.
- Make the smallest change that fixes the issue. No unrelated refactors or reformatting.
- The pull request description says `Closes #N`, pastes the replay summaries and fills in
  the template's checklist.
- Commit messages have a short subject in the imperative. Put AI disclosure in the pull
  request description, not in commit trailers.

## What to leave alone

- The recorded tapes in `shadow/`. Never edit, trim or re-record one to make the port
  pass. `shadow/holdout.jsonl` is never used to decide a fix; it only checks one.
- `semver-ts/package-lock.json`, unless the change is about dependencies.
- `LICENSE`, which keeps the original library's notice.

## AI policy

AI-assisted contributions are welcome here. Disclose AI use in the pull request
description: say which tool helped and what you checked yourself. The person who opens the
pull request is responsible for all of it, must understand the change, and must have run
the tests and every replay locally before opening it.
