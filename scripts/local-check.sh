#!/bin/bash
# 빌드 → 시험 서버 켜기 → 3크기 화면 점검 → 서버 끄기. 문제가 없을 때만 성공(0)으로 끝난다.
set -e
cd "$(dirname "$0")/.."
npx tsc --noEmit
npm run build 2>&1 | grep -E "rror|✓ Compiled"
if curl -so /dev/null localhost:3100; then echo "3100번에 이미 켜진 서버가 있음"; exit 1; fi
setsid node node_modules/next/dist/bin/next start -p 3100 >/tmp/next.log 2>&1 &
S=$!
trap 'kill -- -$S 2>/dev/null || kill $S' EXIT
for _ in $(seq 40); do curl -so /dev/null localhost:3100 && break; sleep 0.5; done
npm run check:layout -- http://localhost:3100 > /tmp/lay.txt 2>&1 || true
tail -3 /tmp/lay.txt
grep -q "문제 없음" /tmp/lay.txt
