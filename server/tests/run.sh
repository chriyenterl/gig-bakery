#!/bin/sh
# Run the order server locally against a throwaway database and check it.
#   WRANGLER=~/.gig-tools/wrangler/node_modules/.bin/wrangler sh server/tests/run.sh
set -e
cd "$(dirname "$0")/.."
WRANGLER="${WRANGLER:-wrangler}"
PORT="${PORT:-8799}"
STATE="$(mktemp -d)"
TEST_PASS="test-$(od -An -N6 -tx1 /dev/urandom | tr -d ' \n')"
TEST_NOW="${TEST_NOW:-2026-12-10T12:00:00+08:00}"
export TEST_PASS TEST_NOW

"$WRANGLER" dev --port "$PORT" --ip 127.0.0.1 --persist-to "$STATE" --var "STAFF_PASSCODE:$TEST_PASS" --var "TEST_NOW:$TEST_NOW" > "$STATE/dev.log" 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null; rm -rf "$STATE"' EXIT

for i in $(seq 1 60); do
  if curl -s "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then break; fi
  sleep 1
done
curl -s "http://127.0.0.1:$PORT/api/health" >/dev/null || { cat "$STATE/dev.log"; echo "server did not start"; exit 1; }

API="http://127.0.0.1:$PORT" node tests/api.test.mjs
