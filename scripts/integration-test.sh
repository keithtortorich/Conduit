#!/bin/bash
#
# NIM Agent Desktop — Integration Test Script
# Tests: backend startup, health check, models, providers, settings, chat
#
# Usage: ./scripts/integration-test.sh [--api-key KEY]
#

set -euo pipefail

PASS="✅"
FAIL="❌"
INFO="ℹ️"

passed=0
failed=0

pass() {
    passed=$((passed + 1))
    echo "  $PASS $1"
}

fail() {
    failed=$((failed + 1))
    echo "  $FAIL $1${2:+ : $2}"
}

check_status() {
    if [ "$1" -eq 0 ]; then
        pass "$2"
    else
        fail "$2" "$3"
    fi
}

# ── Configuration ──────────────────────────────────────────────
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
API_KEY=""

# Parse args
while [ $# -gt 0 ]; do
    case "$1" in
        --api-key) API_KEY="$2"; shift 2 ;;
        *) echo "Unknown arg: $1"; exit 1 ;;
    esac
done

BACKEND_LOG=$(mktemp /tmp/nim-backend-test.XXXXXX)
BACKEND_PID=""

cleanup() {
    echo ""
    echo "$INFO Cleaning up..."
    [ -n "$BACKEND_PID" ] && kill "$BACKEND_PID" 2>/dev/null && wait "$BACKEND_PID" 2>/dev/null
    rm -f "$BACKEND_LOG"
    echo "$INFO Done."
}
trap cleanup EXIT INT TERM

cd "$PROJECT_DIR"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo " NIM Agent Desktop — Integration Test Suite"
echo " Project: $PROJECT_DIR"
echo "═══════════════════════════════════════════════════════════"

# ── 1. Start Backend ───────────────────────────────────────────
echo ""
echo "─── 1. Starting Backend ──────────────────────────────────"

PYTHON=""
for candidate in "$BACKEND_DIR/venv/bin/python3" "$BACKEND_DIR/venv/bin/python" "python3" "python"; do
    if command -v "$candidate" &>/dev/null; then
        PYTHON="$candidate"
        break
    fi
done

check_status $([ -n "$PYTHON" ]; echo $?) "Python interpreter found" "$PYTHON"

if [ -z "$PYTHON" ]; then
    fail "No Python found. Run: cd backend && python3 -m venv venv && pip install -r requirements.txt"
    exit 1
fi

echo "$INFO Starting backend with: $PYTHON main.py"
$PYTHON "$BACKEND_DIR/main.py" > "$BACKEND_LOG" 2>&1 &
BACKEND_PID=$!

# Wait for startup
PORT=""
for i in $(seq 1 15); do
    sleep 1
    PORT=$(grep -oP 'BACKEND_PORT:\K\d+' "$BACKEND_LOG" 2>/dev/null || true)
    if [ -n "$PORT" ]; then
        break
    fi
done

check_status $([ -n "$PORT" ]; echo $?) "Backend started on port" "${PORT:-unknown}"
BASE_URL="http://localhost:$PORT/api"
echo "$INFO Backend URL: $BASE_URL"

if [ -z "$PORT" ]; then
    fail "Backend failed to start. Log:"
    cat "$BACKEND_LOG"
    exit 1
fi

# ── 2. Health Check ────────────────────────────────────────────
echo ""
echo "─── 2. Health Check ──────────────────────────────────────"

RESP=$(curl -sf "$BASE_URL/status" 2>/dev/null || echo "")
STATUS=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('status',''))" 2>/dev/null || echo "")
check_status $([ "$STATUS" = "ok" ]; echo $?) "GET /api/status returns ok"

# ── 3. Models (without API key) ────────────────────────────────
echo ""
echo "─── 3. Model Catalog ─────────────────────────────────────"

RESP=$(curl -sf "$BASE_URL/models" 2>/dev/null || echo "")
HAS_MODELS=$(echo "$RESP" | python3 -c "import sys,json; print('models' in json.load(sys.stdin))" 2>/dev/null || echo "false")
check_status $([ "$HAS_MODELS" = "True" ]; echo $?) "GET /api/models returns {models: [...]}"

MODEL_COUNT=$(echo "$RESP" | python3 -c "import sys,json; print(len(json.load(sys.stdin).get('models',[])))" 2>/dev/null || echo "0")
echo "   $INFO Models returned: $MODEL_COUNT (no API key = 0)"

# ── 4. Providers ───────────────────────────────────────────────
echo ""
echo "─── 4. Providers ─────────────────────────────────────────"

RESP=$(curl -sf "$BASE_URL/providers" 2>/dev/null || echo "")
HAS_PROVIDERS=$(echo "$RESP" | python3 -c "import sys,json; print('providers' in json.load(sys.stdin))" 2>/dev/null || echo "false")
check_status $([ "$HAS_PROVIDERS" = "True" ]; echo $?) "GET /api/providers returns provider list"

ACTIVE=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('active_provider',''))" 2>/dev/null || echo "")
check_status $([ -n "$ACTIVE" ]; echo $?) "Active provider: $ACTIVE"

# ── 5. Settings ────────────────────────────────────────────────
echo ""
echo "─── 5. Settings ──────────────────────────────────────────"

RESP=$(curl -sf "$BASE_URL/settings" 2>/dev/null || echo "")
HAS_SETTINGS=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print('nvidia_api_key' in d and 'active_provider' in d)" 2>/dev/null || echo "false")
check_status $([ "$HAS_SETTINGS" = "True" ]; echo $?) "GET /api/settings returns all fields"

# POST settings (set API key if provided)
if [ -n "$API_KEY" ]; then
    RESP=$(curl -sf -X POST "$BASE_URL/settings" \
        -H 'Content-Type: application/json' \
        -d "{\"nvidia_api_key\":\"$API_KEY\"}" 2>/dev/null || echo "")
    KEY_SET=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print('true' if d.get('nvidia_api_key') else 'false')" 2>/dev/null || echo "")
    check_status $([ "$KEY_SET" = "true" ]; echo $?) "POST /api/settings saves API key"
    
    # Re-check models (should now work)
    RESP=$(curl -sf "$BASE_URL/models" 2>/dev/null || echo "")
    MODEL_COUNT=$(echo "$RESP" | python3 -c "import sys,json; print(len(json.load(sys.stdin).get('models',[])))" 2>/dev/null || echo "0")
    check_status $([ "$MODEL_COUNT" -gt 0 ]; echo $?) "Models load with API key" "count=$MODEL_COUNT"
    
    echo "$INFO Sample models:"
    echo "$RESP" | python3 -c "
import sys,json
d=json.load(sys.stdin)
for m in d.get('models',[])[:5]:
    print(f'   - {m[\"name\"]} ({m[\"id\"]})')
" 2>/dev/null || true
fi

# ── 6. Chat (non-streaming, if API key set) ────────────────────
echo ""
echo "─── 6. Chat (non-streaming) ──────────────────────────────"

if [ -n "$API_KEY" ]; then
    RESP=$(curl -sf -X POST "$BASE_URL/chat" \
        -H 'Content-Type: application/json' \
        -d '{
            "model": "meta/llama-3.1-8b-instruct",
            "messages": [{"role":"user","content":"Say hello in one word"}],
            "stream": false,
            "provider": "nvidia"
        }' 2>/dev/null || echo "")
    
    HAS_CHOICES=$(echo "$RESP" | python3 -c "import sys,json; print('choices' in json.load(sys.stdin))" 2>/dev/null || echo "false")
    check_status $([ "$HAS_CHOICES" = "True" ]; echo $?) "POST /api/chat returns choices"
    
    if [ "$HAS_CHOICES" = "True" ]; then
        CONTENT=$(echo "$RESP" | python3 -c "
import sys,json
d=json.load(sys.stdin)
msg=d.get('choices',[{}])[0].get('message',{}).get('content','')[:100]
print(msg)
" 2>/dev/null || echo "")
        check_status $([ -n "$CONTENT" ]; echo $?) "Chat response has content"
    fi
else
    echo "   $INFO Skipping chat tests (no API key). Pass --api-key KEY"
fi

# ── 7. Provider Switch ─────────────────────────────────────────
echo ""
echo "─── 7. Provider Switch ───────────────────────────────────"

RESP=$(curl -sf -X POST "$BASE_URL/providers/switch" \
    -H 'Content-Type: application/json' \
    -d '{"provider":"nvidia"}' 2>/dev/null || echo "")
SWITCHED=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('active_provider',''))" 2>/dev/null || echo "")
check_status $([ "$SWITCHED" = "nvidia" ]; echo $?) "POST /api/providers/switch works" "active=$SWITCHED"

# ── 8. Model Refresh ───────────────────────────────────────────
echo ""
echo "─── 8. Model Refresh ─────────────────────────────────────"

RESP=$(curl -sf -X POST "$BASE_URL/models/refresh" 2>/dev/null || echo "")
REFRESH_OK=$(echo "$RESP" | python3 -c "import sys,json; print('models' in json.load(sys.stdin))" 2>/dev/null || echo "false")
check_status $([ "$REFRESH_OK" = "True" ]; echo $?) "POST /api/models/refresh works"

# ── 9. Rate Limit Status ───────────────────────────────────────
echo ""
echo "─── 9. Rate Limiter ──────────────────────────────────────"

RESP=$(curl -sf "$BASE_URL/status" 2>/dev/null || echo "")
RL_REMAINING=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin).get('rate_limit',{}); print(d.get('remaining',0))" 2>/dev/null || echo "0")
check_status $([ "$RL_REMAINING" -gt 0 ] 2>/dev/null; echo $?) "Rate limit remaining: $RL_REMAINING"

# ── 10. BACKEND_PORT Format ────────────────────────────────────
echo ""
echo "─── 10. BACKEND_PORT Format ──────────────────────────────"

PORT_FORMAT=$(grep -o 'BACKEND_PORT:[0-9]\+' "$BACKEND_LOG" 2>/dev/null || echo "")
check_status $([ -n "$PORT_FORMAT" ]; echo $?) "Backend prints BACKEND_PORT:N format" "$PORT_FORMAT"

# ── Results ────────────────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════════════"
echo " RESULTS: $PASS $passed passed | $FAIL $failed failed | Total: $((passed + failed))"
echo "═══════════════════════════════════════════════════════════"

exit $failed
