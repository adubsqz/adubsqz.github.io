#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV="${ROOT}/.venv-gallery"

# bin/pip is a script whose shebang needs the venv interpreter. An executable
# pip file can remain after bin/python is missing or cannot run, so require both
# the interpreter and the venv pip wrapper to actually start.
if ! { "${VENV}/bin/python" -c "import sys" >/dev/null 2>&1 && "${VENV}/bin/pip" --version >/dev/null 2>&1; }; then
  # Half-built venv: missing ensurepip leaves python without pip; a missing or
  # unrunnable interpreter leaves pip behind and later commands fail the same way.
  rm -rf "${VENV}"
  if python3 -m venv "${VENV}" 2>/dev/null; then
    :
  elif command -v virtualenv >/dev/null 2>&1; then
    virtualenv -p python3 "${VENV}"
  else
    echo "gallery: need python3-venv or virtualenv to create ${VENV}" >&2
    exit 1
  fi
fi

"${VENV}/bin/pip" install -q -r "${ROOT}/requirements-gallery.txt"

cd "${ROOT}"
export PYTHONPATH="${ROOT}/tools"
exec "${VENV}/bin/pytest" gallery_tests "$@"
