#!/bin/sh
# Run the order server locally against a throwaway database and check it.
#   WRANGLER=~/.gig-tools/wrangler/node_modules/.bin/wrangler sh server/tests/run.sh
# E2E=1 also drives the page and the staff list in Chrome against a second, fresh
# server (the checks above lock out the test passcode on purpose). Serve the site
# on :4500 first.
set -e
cd "$(dirname "$0")/.."
WRANGLER="${WRANGLER:-wrangler}"
PORT="${PORT:-8799}"
TEST_PASS="test-$(od -An -N6 -tx1 /dev/urandom | tr -d ' \n')"
TEST_NOW="${TEST_NOW:-2026-12-10T12:00:00+08:00}"
export TEST_PASS TEST_NOW
PID=""
STATE=""

stop_server() {
  [ -n "$PID" ] && kill "$PID" 2>/dev/null && wait "$PID" 2>/dev/null || true
  [ -n "$STATE" ] && rm -rf "$STATE"
  PID=""; STATE=""
}
trap stop_server EXIT

start_server() {
  STATE="$(mktemp -d)"
  "$WRANGLER" dev --port "$PORT" --ip 127.0.0.1 --persist-to "$STATE" --var "STAFF_PASSCODE:$TEST_PASS" --var "TEST_NOW:$TEST_NOW" > "$STATE/dev.log" 2>&1 &
  PID=$!
  for i in $(seq 1 60); do
    if curl -s "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then break; fi
    sleep 1
  done
  curl -s "http://127.0.0.1:$PORT/api/health" >/dev/null || { cat "$STATE/dev.log"; echo "server did not start"; exit 1; }
}

start_server
API="http://127.0.0.1:$PORT" node tests/api.test.mjs

if [ -n "$E2E" ]; then
  stop_server
  start_server
  API="http://127.0.0.1:$PORT" SITE="${SITE:-http://127.0.0.1:4500}" node tests/e2e.mjs
fi
