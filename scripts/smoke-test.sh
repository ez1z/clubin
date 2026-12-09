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

OFFLINE_AI_OUT="$(printf '1\nstudent\n1234\n7\ncoding and sustainability\n0\n0\n' | env ILMU_API_KEY='' java -cp "$REPO/build" app.ClubHubApp)"
if ! printf '%s' "$OFFLINE_AI_OUT" | grep -q 'AI service unavailable:'; then
  echo "FAIL: expected offline fallback notice when config.txt and ILMU_API_KEY are absent"
  printf '%s\n' "$OFFLINE_AI_OUT"
  exit 1
fi
if ! printf '%s' "$OFFLINE_AI_OUT" | grep -q 'Advisor:'; then
  echo "FAIL: AI advisor did not print recommendation output"
  printf '%s\n' "$OFFLINE_AI_OUT"
  exit 1
fi
if [ ! -f data/ai_log.txt ] || ! grep -q 'feature=student-advisor' data/ai_log.txt; then
  echo "FAIL: AI advisor interaction was not logged to data/ai_log.txt"
  exit 1
fi

if [ -n "${ILMU_API_KEY:-}" ]; then
  LIVE_AI_OUT="$(printf '1\nstudent\n1234\n7\ncoding and hackathons\n0\n0\n' | java -cp "$REPO/build" app.ClubHubApp)"
  if ! printf '%s' "$LIVE_AI_OUT" | grep -q 'Contacting AI advisor...'; then
    echo "FAIL: AIHelper did not pick up ILMU_API_KEY from environment"
    printf '%s\n' "$LIVE_AI_OUT"
    exit 1
  fi
  if ! printf '%s' "$LIVE_AI_OUT" | grep -q 'Advisor:'; then
    echo "FAIL: AI advisor output missing with ILMU_API_KEY set"
    printf '%s\n' "$LIVE_AI_OUT"
    exit 1
  fi
  if printf '%s' "$LIVE_AI_OUT" | grep -q 'AI service unavailable:'; then
    echo "INFO: ILMU_API_KEY loaded; endpoint returned fallback in runner environment."
  else
    echo "INFO: Live ILMU API reply verified."
  fi
else
  echo "INFO: ILMU_API_KEY not set; skipped live ILMU check (offline fallback verified)."
fi

echo "Smoke tests passed."
