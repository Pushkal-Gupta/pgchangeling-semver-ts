#!/bin/sh
# Run every release-testing technique for pgchangeling-semver and write qa/report.json and
# qa/REPORT.md, with the pgchangeling qa engine (PGCHANGELING: its checkout, default the one
# next to this repository).
#
#   qa/run.sh                  everything
#   qa/run.sh --only ep,bva    the techniques named (comma-separated)
#
# The oracle is python-semver at commit 72734e6 on Python 3.12, the interpreter the tapes in
# shadow/ were recorded on (Python's own rules move between versions: from 3.12 a slice is
# hashable, so {}[:2] raises KeyError where 3.11 raised TypeError). The engine runs in a
# throwaway uv environment on that Python.
set -eu
cd "$(dirname "$0")/.."
QA_ROOT="$PWD"
export QA_ROOT
harness="${PGCHANGELING:-$PWD/../pgchangeling}"
[ -d qa/work/python-semver ] || {
    git clone -q https://github.com/python-semver/python-semver qa/work/python-semver
    git -C qa/work/python-semver -c advice.detachedHead=false checkout -q \
        72734e6af3e0b30ce131e5e9147af342d7f9b462
}
(cd semver-ts && npm ci --silent --no-audit --no-fund && npm run --silent build)
run() {
    uv run -q --no-project --python 3.12 --with-editable "$harness" --with coverage==7.18.0 "$@"
}
only=""
if [ "${1:-}" = "--only" ]; then only="--only $2"; fi
# shellcheck disable=SC2086
run pgchangeling qa run $only -j 8 --install-tools
run pgchangeling qa check
node --test qa/static_record.test.mjs
