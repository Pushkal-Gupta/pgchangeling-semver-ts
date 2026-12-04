#!/bin/sh
# Reproduce the proof in shadow/verification.json.
#
#   ./verify.sh          npm test (build and unit tests), replay every tape with
#                        pgchangeling, and check each tape's SHA-256, calls and matched
#                        calls against shadow/verification.json (`pgchangeling manifest check`)
#   ./verify.sh --full   also record the four tapes again from python-semver (commit 72734e6)
#                        on Python 3.12 in a fresh environment, require them to be identical
#                        byte for byte, and print python-semver's branch coverage while each ran
#
# Needs Node 22 or later with `npm ci` done in semver-ts/, and pgchangeling
# (`pip install pgchangeling`; set PGCHANGELING to another command, such as
# "uvx pgchangeling"). --full also needs uv, git and network access; it installs the
# recorder named by PGCHANGELING_SPEC (default: pgchangeling 0.2.0 from PyPI; a local
# checkout of the harness works too, as a path).
set -eu
cd "$(dirname "$0")"
here=$(pwd)
pgchangeling=${PGCHANGELING:-pgchangeling}

(cd semver-ts && npm test)
for tape in shadow/*.jsonl; do
    $pgchangeling replay "$tape" -- node semver-ts/dist/adapter.js | head -1 |
        sed "s#^#$tape: #"
done
$pgchangeling manifest check -- node semver-ts/dist/adapter.js

[ "${1:-}" = "--full" ] || exit 0

recorder="${PGCHANGELING_SPEC:-pgchangeling==0.2.0}"
work="${TMPDIR:-/tmp}/pgchangeling-semver-verify"
rm -rf "$work"
mkdir -p "$work/tapes"
uv venv -q --python 3.12 "$work/venv"
py="$work/venv/bin/python"
git clone -q https://github.com/python-semver/python-semver "$work/semver"
git -C "$work/semver" -c advice.detachedHead=false checkout -q 72734e6af3e0b30ce131e5e9147af342d7f9b462
uv pip install -q --python "$py" pytest==9.2.0 coverage==7.18.0 "$recorder" "$work/semver"

targets=""
for f in compare match bump_major bump_minor bump_patch bump_prerelease bump_build \
         finalize_version parse max_ver min_ver format_version replace; do
    targets="$targets --target semver:$f"
done
# python-semver's pytest settings ask for pytest-cov; the recorder measures coverage
# itself, so the same options are given without it.
(cd "$work/semver" && "$py" -m pgchangeling --tape "$work/tapes/suite.jsonl" $targets \
    --coverage -- -q -p no:cacheprovider \
    -o addopts="--import-mode=importlib --doctest-glob='*.rst' --doctest-modules --doctest-report ndiff" \
    tests/ docs/ > /dev/null)
"$py" fuzz/gen_tape.py "$work/tapes/random.jsonl" 4200 20261202 --coverage
"$py" fuzz/gen_tape.py "$work/tapes/holdout.jsonl" 20000 7 --coverage
"$py" fuzz/edge_tape.py "$work/tapes/edge.jsonl" --coverage

for tape in shadow/*.jsonl; do
    name=$(basename "$tape")
    if cmp -s "$work/tapes/$name" "$tape"; then
        echo "$name: re-recorded tape is identical"
    else
        echo "$name: re-recorded tape DIFFERS"
        exit 1
    fi
done
for report in "$work"/tapes/*.coverage.json; do
    "$py" -c 'import json, sys; r = json.load(open(sys.argv[1])); print(sys.argv[1].rsplit("/", 1)[1] + ": lines", r["lines"][0], "of", r["lines"][1], "branches", r["branches"][0], "of", r["branches"][1])' "$report"
done
