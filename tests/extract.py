# -*- coding: utf-8 -*-
"""
ดึงโค้ดจาก index.html ออกมาเป็นไฟล์ .js แยก เพื่อให้เทสรันได้
index.html เป็นไฟล์เดียวจบ ไม่มี build step เลยต้องแกะเอา

ผลลัพธ์ลงที่ tests/.build/
  block-NN.js       ทุก <script> ในหน้า (ไว้ตรวจ syntax)
  manual-qty.js     บล็อกฟังก์ชันคีย์มือ (หาโดยดูว่ามี _fdSetManual)
  delivered-bar.js  ฟังก์ชัน deliveredBar ของหน้าสรุปภาพรวม
  tag-cell.js       ฟังก์ชัน tagCell ของการ์ดสต็อก/ขนส่ง
"""
import io, os, re, sys

ROOT  = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC   = os.path.join(ROOT, "index.html")
BUILD = os.path.join(ROOT, "tests", ".build")


def chunk(text, start_marker, end_marker):
    """ตัดตั้งแต่ start_marker ไปจนเจอ end_marker ตัวแรก (รวม end_marker)"""
    i = text.index(start_marker)
    j = text.index(end_marker, i) + len(end_marker)
    return text[i:j]


def main():
    if not os.path.exists(SRC):
        print("หา index.html ไม่เจอที่ " + SRC)
        return 1

    html = io.open(SRC, encoding="utf-8").read()

    if os.path.isdir(BUILD):
        for f in os.listdir(BUILD):
            os.remove(os.path.join(BUILD, f))
    else:
        os.makedirs(BUILD)

    # ทุก <script> ที่เขียนโค้ดไว้ในหน้า (ข้ามพวก src= ที่ดึงจากข้างนอก)
    blocks = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)
    for n, b in enumerate(blocks):
        io.open(os.path.join(BUILD, "block-%02d.js" % n), "w", encoding="utf-8").write(b)

    # บล็อกฟังก์ชันคีย์มือ — หาโดยดูเนื้อใน ไม่ยึดลำดับ เผื่อมีการเพิ่มบล็อกอื่นทีหลัง
    manual = [b for b in blocks if "_fdSetManual" in b]
    if len(manual) != 1:
        print("หาบล็อกคีย์มือไม่เจอ หรือเจอมากกว่า 1 (เจอ %d)" % len(manual))
        return 1
    io.open(os.path.join(BUILD, "manual-qty.js"), "w", encoding="utf-8").write(manual[0])

    # สองฟังก์ชันนี้อยู่ในโคลสเชอร์ เรียกจากข้างนอกไม่ได้ ต้องตัดตัวมันออกมาตรง ๆ
    io.open(os.path.join(BUILD, "delivered-bar.js"), "w", encoding="utf-8").write(
        chunk(html, "function deliveredBar(", "\n  }"))
    io.open(os.path.join(BUILD, "tag-cell.js"), "w", encoding="utf-8").write(
        chunk(html, "const tagCell = m => {", "\n  };"))

    # ยอดส่งจริง + การจองสต็อก (getOrderItems .. getReservedStockByUnit)
    io.open(os.path.join(BUILD, "reserve.js"), "w", encoding="utf-8").write(
        chunk(html, "function getOrderItems(o) {", "// ── Date / ID Helpers"))
    # แผงงานในลานสต็อก (_autoResOrderActive .. autoResJobs)
    io.open(os.path.join(BUILD, "yard-jobs.js"), "w", encoding="utf-8").write(
        chunk(html, "function _autoResOrderActive(o) {", '// วาดแผง "งาน/ออเดอร์ของกองนี้"'))

    print("แกะโค้ดแล้ว: %d บล็อก + deliveredBar + tagCell + reserve + yard-jobs" % len(blocks))
    return 0


if __name__ == "__main__":
    sys.exit(main())
