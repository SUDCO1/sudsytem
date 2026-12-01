#!/bin/bash
# รันเทสทั้งหมด:  ./tests/run.sh
# ไม่ต้องลงอะไรเพิ่ม ใช้ python3 กับ osascript ที่ติดมากับ macOS

set -u
cd "$(dirname "$0")/.." || exit 1
export SUD_ROOT="$PWD"

echo "โปรเจกต์: $SUD_ROOT"
echo

echo "── แกะโค้ดจาก index.html ──"
python3 -I tests/extract.py || exit 1
echo

FAILED=0
for suite in tests/syntax.test.js tests/manual-qty.test.js tests/other-views.test.js tests/reserve.test.js; do
  echo "── $(basename "$suite") ──"
  if osascript -l JavaScript "$suite"; then
    echo
  else
    FAILED=1
    echo "  ^ ชุดนี้ตก"
    echo
  fi
done

echo "════════════════════"
if [ "$FAILED" -eq 0 ]; then
  echo "ผ่านหมดทุกชุด ✓"
else
  echo "มีชุดที่ตก ✗"
fi
exit "$FAILED"
