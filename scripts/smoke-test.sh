#!/usr/bin/env bash
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
if [ ! -d "$REPO/build/app" ]; then
  bash "$REPO/build.sh"
fi

TMPDIR_WORK="$(mktemp -d)"
trap 'rm -rf "$TMPDIR_WORK"' EXIT
cd "$TMPDIR_WORK"

SIGNUP_OUT="$(printf '2\nTest User\ntest.user@siswa.um.edu.my\ntestuser\n2580\n2580\ny\n0\n0\n' | java -cp "$REPO/build" app.ClubHubApp)"

if ! printf '%s' "$SIGNUP_OUT" | grep -q 'Welcome, testuser'; then
  echo "FAIL: signup output did not welcome testuser"
  printf '%s\n' "$SIGNUP_OUT"
  exit 1
fi

if [ ! -f data/users.txt ]; then
  echo "FAIL: data/users.txt was not created"
  exit 1
fi

if ! grep -q '^testuser|sha256\$' data/users.txt; then
  echo "FAIL: testuser was not stored with sha256$ hash"
  cat data/users.txt
  exit 1
fi

while IFS= read -r line; do
  [ -z "$line" ] && continue
  if ! printf '%s' "$line" | grep -q '|sha256\$'; then
    echo "FAIL: unhashed user line found: $line"
    exit 1
  fi
done < data/users.txt

if grep -q '^student|1234|' data/users.txt; then
  echo "FAIL: plaintext demo PIN still present in data/users.txt"
  exit 1
fi

LOGIN_OUT="$(printf '1\nstudent\n1234\n0\n0\n' | java -cp "$REPO/build" app.ClubHubApp)"
if ! printf '%s' "$LOGIN_OUT" | grep -q 'Welcome, student'; then
  echo "FAIL: demo student login failed"
  printf '%s\n' "$LOGIN_OUT"
  exit 1
fi

echo "Smoke tests passed."
