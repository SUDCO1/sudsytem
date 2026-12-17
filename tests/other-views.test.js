// เทสป้าย ✍️ ในหน้าที่ไม่มีคอลัมน์ "คีย์มือ"
// สองหน้านี้โชว์แค่ยอดรวม ถ้าไม่ติดป้ายจะมองไม่ออกว่ามีของคีย์มือปนอยู่
//   deliveredBar → แถบความคืบหน้าในหน้าสรุปภาพรวม
//   tagCell      → ป้าย "สั่ง / ส่งแล้ว / ขาด" บนการ์ดสต็อกกับขนส่ง
ObjC.import('Foundation');
var ROOT = ObjC.deepUnwrap($.NSProcessInfo.processInfo.environment).SUD_ROOT;
(function () {
  var e = $();
  eval(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(
    ROOT + '/tests/_lib.js', $.NSUTF8StringEncoding, e)));
})();

// ── หน้าสรุปภาพรวม ───────────────────────────────────────────
eval(build('delivered-bar.js'));

section('deliveredBar — แถบความคืบหน้าในหน้าสรุปภาพรวม');

var a = deliveredBar(5, 12, 'ต้น', 0);
ok('ไม่มีคีย์มือ → ไม่มีป้าย', a.indexOf('✍️') < 0, a);
ok('ไม่มีคีย์มือ → ยังโชว์ 5 / 12 ต้น', a.indexOf('>5<') >= 0 && a.indexOf('/ 12 ต้น') >= 0);

var b = deliveredBar(12, 12, 'ต้น', 7);
ok('มีคีย์มือ → ขึ้นป้าย ✍️7', b.indexOf('✍️7') >= 0, b);
ok('มีคีย์มือ → tooltip บอกส่งจริง 5', b.indexOf('ส่งจริง 5') >= 0, b);
ok('มีคีย์มือ → ยอดรวมยังเป็น 12', b.indexOf('>12<') >= 0);

var c = deliveredBar(5, 12, 'ต้น', -7);
ok('ค่าติดลบ → ป้าย ✍️-7', c.indexOf('✍️-7') >= 0, c);
ok('ค่าติดลบ → tooltip บอกส่งจริง 12', c.indexOf('ส่งจริง 12') >= 0, c);

ok('ไม่ส่งพารามิเตอร์ที่ 4 → ไม่พัง ไม่มีป้าย', deliveredBar(5, 12, 'ต้น').indexOf('✍️') < 0);
ok('ส่ง undefined → ไม่มีป้าย', deliveredBar(5, 12, 'ต้น', undefined).indexOf('✍️') < 0);

// ── การ์ดสต็อก / ขนส่ง ───────────────────────────────────────
var isOn = true;
var srcTag = function () { return '<span class="src">(ผลิตให้)</span>'; };
var DELTAS = {};
var _fdDeltaOf = function (ord, ix) { return DELTAS[ord + '|' + ix] || 0; };
eval(build('tag-cell.js').replace('const tagCell =', 'globalThis.tagCell ='));

section('tagCell — ป้ายบนการ์ดสต็อก/ขนส่ง');

DELTAS = {};
var d = tagCell({ orderNum: '69/266', ordIdx: 0, ordQty: 12, ordDel: 5 });
ok('ไม่มีคีย์มือ → ไม่มีป้าย', d.indexOf('✍️') < 0, d);
ok('ไม่มีคีย์มือ → โชว์ สั่ง 12 · ส่งแล้ว 5 · ขาด 7',
  /สั่ง 12/.test(d) && /ส่งแล้ว 5/.test(d) && /ขาด 7/.test(d));

DELTAS = { '69/266|0': 7 };
var e2 = tagCell({ orderNum: '69/266', ordIdx: 0, ordQty: 12, ordDel: 12 });
ok('มีคีย์มือ → ขึ้นป้าย ✍️7', e2.indexOf('✍️7') >= 0, e2);
ok('มีคีย์มือ → tooltip บอกส่งจริง 5', e2.indexOf('ส่งจริง 5') >= 0);
ok('มีคีย์มือ → ยอดรวมยังเป็น 12', /ส่งแล้ว 12/.test(e2));

ok('คนละใบ ไม่ติดป้ายมั่ว',
  tagCell({ orderNum: 'ใบอื่น', ordIdx: 0, ordQty: 12, ordDel: 12 }).indexOf('✍️') < 0);
ok('คนละรายการในใบเดียวกัน ไม่ติดป้ายมั่ว',
  tagCell({ orderNum: '69/266', ordIdx: 1, ordQty: 24, ordDel: 0 }).indexOf('✍️') < 0);
ok('แถวที่ไม่มียอดสั่ง ไม่พัง',
  typeof tagCell({ orderNum: '69/266', ordQty: 0, ordDel: 0 }) === 'string');

// ── ตารางมุมมองแพ (ตรวจจากตัวโค้ดตรง ๆ เพราะ render อยู่ในก้อนปิด) ──
var SRC = readFile(ROOT + '/index.html');
var has = function (t) { return SRC.indexOf(t) >= 0; };

section('ตารางมุมมองแพ — สามคอลัมน์ สั่ง / ส่ง / เหลือ');

ok('หัวตารางมี ส่ง', has("+ '<th>ส่ง</th>'"));
ok('ไม่มีคอลัมน์คีย์มือแยก', !has('<th>คีย์มือ'));
ok('ช่องส่งโชว์ยอดรวม ไม่ใช่เฉพาะที่ผ่านขนส่ง',
  has("+   del\n") && !has("'</td>' + _snt"));
ok('มีคีย์มือ → ติดคลาส man ให้ช่องส่ง',
  has("'<td class=\"num sent' + (_man ? ' man' : '') + '\"'"));
ok('คลาส man = ตัวเลขสีแดง', has('.paeb-tbl td.num.sent.man{ color:#dc2626; }'));
ok('ช่องส่งกดได้', has('container.querySelectorAll("td.num.sent")'));
ok('ช่องส่งพาไปหน้าลงเลขเอง', has('editManualQty(od, ix)'));

section('ของที่เอาออกแล้ว ต้องไม่กลับมา');

['paeb-fdbar', 'paeb-fdchip', '_fdFlags', 'data-fgo', 'data-fdrow',
 'fd-flash', 'paeb-mbox', 'td.manual', 'FDBAR',
 '_autoResUnblockOrder', 'j.blocked', '⏸ พักงาน'].forEach(function (t) {
  ok('ไม่เหลือ ' + t, !has(t));
});

section('ตารางรายการที่คีย์ไว้ — เรียงตรงกับช่องกรอก');

// ช่องกรอกเรียง ชนิดเสา → ความยาว → เชื่อม → เหล็กเสริม → บ่า → จำนวน
// ตารางข้างล่างต้องเรียงแบบเดียวกัน ไม่งั้นตาต้องกระโดดไปมา
var HDR = '<th>ชนิดเสา</th><th>ความยาว</th><th>เชื่อม</th><th>เหล็กเสริม</th>'
        + '<th>บ่า</th><th>จำนวน</th><th>เพิ่มเติม</th>';
ok('หัวตารางเรียง บ่า แล้วค่อยจำนวน (ทั้ง 2 ตาราง)',
  SRC.split(HDR).length - 1 === 2, SRC.split(HDR).length - 1);
ok('ไม่เหลือหัวตารางแบบเก่าในสองตารางนี้',
  SRC.split('<th>ชนิดเสา</th><th>จำนวน</th>').length - 1 === 1,
  'เหลือ ' + (SRC.split('<th>ชนิดเสา</th><th>จำนวน</th>').length - 1) + ' (ของตารางประวัติสต็อก 1 อันถูกแล้ว)');

// แถวหัวกลุ่ม (รายการเดียวซ้อนหลายท่อน) ต้องนับช่องให้ครบ 10 เท่าหัวตาราง
// 1 ชนิดเสา + 4 (ยาว·เชื่อม·เหล็ก·บ่า) + 1 จำนวน + 3 (เพิ่มเติม·ราคา·รวมเงิน) + 1 ปุ่มลบ
ok('แถวหัวกลุ่ม: ช่อง "แบ่งท่อน" คร่อม 4 ช่อง',
  has('\'<td colspan="4" style="color:#1D4ED8;font-weight:600;">แบ่งท่อน \''));
ok('แถวหัวกลุ่ม: หลังช่องจำนวนคร่อมอีก 3 ช่อง', has('\'<td colspan="3"></td>\''));
ok('ไม่เหลือการคร่อม 7 ช่องแบบเก่า', !has('<td colspan="7" style="color:#1D4ED8;'));

// แถวปกติกับแถวลูกส่งช่องจำนวนเข้าไปแทรกหลังบ่า แทนที่จะวางไว้ช่องที่สอง
ok('ตัวสร้างช่องท้ายแถวรับช่องจำนวนเข้าไปแทรก', has('_pileTailCells = (it, i, qtyCell)'));
ok('แทรกจำนวนต่อจากช่องบ่า', has("+ d(it.ba) + '</td>'\n      + (qtyCell || '')"));

section('หน่วยของแต่ละใบ ต้องไม่โดนตัวไล่เปลี่ยนหน่วยทับ');

// ระบบมีตัวไล่เปลี่ยนคำว่า "ต้น"/"ท่อน" ทั้งหน้าจอให้ตรงกับหน่วยตั้งต้นของบริษัท
// ที่ไหนโชว์ "หน่วยของใบนั้น ๆ" ต้องติด data-unit-lock ไว้ ไม่งั้นใบที่คีย์ท่อน
// จะโชว์เป็นต้น (เคยเป็นแบบนี้มาแล้วทั้งหน้าฝ่ายผลิต)
ok('การ์ดรายการในหน้าฝ่ายผลิตติดเกราะไว้',
  has('return `<div data-unit-lock style="background:#F8FAFC;'));
ok('หัวข้อหน้าต่างเริ่มเทลงรางติดเกราะไว้',
  has('<div class="card-sub" id="spfSub" data-unit-lock>'));
ok('ป้ายหน่วยข้างช่องจำนวนที่เทลงรางติดเกราะไว้',
  has('<span id="spfUnitPile" data-unit-lock'));

// ช่องซ่อนที่เก็บหน่วยตอนบันทึก ต้องเป็น input เสมอ
// เพราะตัวไล่เปลี่ยนข้าม INPUT อยู่แล้ว ข้อมูลที่บันทึกจึงไม่เคยเพี้ยน
ok('หน่วยตอนบันทึกอ่านจากช่องซ่อนที่เป็น input',
  has('<input type="hidden" id="spf_unit"'));

section('แถบเพิ่มลงหน้าจอโฮม');

// เปิดแอปจากไอคอนหน้าโฮมจะไม่มีเมนู ⋮ ของเบราว์เซอร์ให้กด "เพิ่มลงหน้าจอโฮม"
// เลยต้องมีปุ่มของตัวเองในหน้า
ok('มีแถบติดตั้งในหน้า', has('id="pwaBar"'));
ok('รับสัญญาณจากเบราว์เซอร์ว่าติดตั้งได้', has("addEventListener('beforeinstallprompt'"));
ok('ติดตั้งแล้วแถบต้องไม่ขึ้นอีก', has("'(display-mode: standalone)'") && has('navigator.standalone'));
ok('กดปิดแล้วจำไว้ ไม่ขึ้นซ้ำ', has('sud_pwa_bar_off_v2'));
// กดปิด = "ยังไม่เอาตอนนี้" ไม่ใช่ห้ามถามตลอดชีวิต · เงียบ 30 วันแล้วกลับมา
ok('กดปิดแล้วเงียบแค่ชั่วคราว ไม่ใช่ตลอดไป', has('QUIET_DAYS'));
// ปิดแถบ "เปิดใน Chrome/Safari" = ยังติดตั้งไม่สำเร็จ แถบนี้คือทางเดียวที่จะไปต่อได้
// ถ้าจำว่ากดปิดแล้ว พอกดลิงก์ใหม่จะเงียบสนิทไม่มีอะไรให้กด → ในแอปแชตต้องไม่จำ
ok('กดปิดในแอปแชตแล้วไม่จำไว้', has('if (isInApp()) return;'));
ok('อยู่ในแอปแชต = เสนอให้ทุกครั้ง ไม่สนที่เคยกดปิด',
  has('if (dismissed() && !wantInstall && !isInApp()) return;'));
ok('ไม่เหลือเวลาเงียบสั้นที่เลิกใช้แล้วค้างอยู่', !has('QUIET_DAYS_IN'));
// เคยพลาดมาแล้ว: offerInstall ปล่อยผ่าน แต่ show() ใช้กฎเก่าแล้วปัดตกเงียบ ๆ
ok('show() ใช้กฎเดียวกับ offerInstall ไม่ด่านซ้อนด่าน',
  has("if (dismissed() && !wantInstall && !isInApp()) return;\n    place();"));
// ติดตั้งแล้วห้ามจำถาวร ไม่งั้นวันไหนถอนแอปออก แถบจะไม่กลับมาให้ติดใหม่
ok('ติดตั้งแล้วแค่ซ่อน ไม่ปิดตายไว้',
  has("if (res && res.outcome === 'accepted') hide();")
  && has("addEventListener('appinstalled', function(){ hide(); })"));
ok('iPhone สั่งติดตั้งเองไม่ได้ → บอกวิธีแทน', has('เพิ่มไปยังหน้าจอโฮม'));
// แถบขึ้นเองเฉพาะคนที่ยังไม่ได้ติดตั้ง · คนที่ติดตั้งแล้วต้องหยิบจากเมนูได้
ok('มีเมนู "เพิ่มลงหน้าจอโฮม" ในเมนูเพิ่มเติมของมือถือ',
  has('<span class="mob-more-icon">📲</span><span>เพิ่มลงหน้าจอโฮม</span>'));
ok('เมนูเรียกตัวจัดการเดียวกัน', has('pwaOpenFromMenu'));
ok('กดจากเมนูแล้วล้างที่เคยกดปิดไว้', has('localStorage.removeItem(KEY)'));

ok('โหมดทดสอบไม่มี manifest → ไม่ต้องขึ้นแถบ',
  has("document.querySelector('link[rel=\"manifest\"]')"));

section('เปิดแอปให้เร็ว · อย่าให้ของนอกมาบังหน้าเว็บ');

// สคริปต์จากเว็บนอกที่ใส่แบบธรรมดา จะบังไม่ให้หน้าขึ้นจนกว่าจะโหลดเสร็จ
// ถ้าเว็บนั้นช้าหรือเข้าไม่ถึง แอปจะค้างหน้าโลโก้ไปเลย
ok('ไลบรารี Excel ไม่บังหน้าเว็บแล้ว', !has('<script src="https://cdnjs.cloudflare.com'));
ok('มีตัวโหลด Excel ตอนเรียกใช้', has('window.ensureXLSX = function'));
// ชุดตรวจระบบในหน้า (143 KB) ถูกถอดออกแล้ว ซึ่งเป็นที่เดียวที่เคยเรียกใช้ Excel
// ตัวโหลดยังอยู่ (ไม่กินอะไร) เผื่อวันหลังมีปุ่มส่งออกจริง แต่ต้องไม่กลับไปบังหน้าเว็บ
ok('ตัวโหลด Excel ยังเป็นแบบเรียกเมื่อใช้', has('window.ensureXLSX = function'));
ok('ไม่เหลือซากชุดตรวจระบบในไฟล์',
  !has('__stLaunch') && !has('startSelfTest') && !has('selfTestCard'));

section('เปิดจากแอปแชต (LINE) ก็ติดตั้งได้');

// LINE/เฟซบุ๊ก เปิดเว็บในเบราว์เซอร์ของตัวเอง ซึ่งไม่เคยส่งสัญญาณว่าติดตั้งได้
// เดิมได้แค่ข้อความบอกให้ไปเปิด Chrome เอง ตอนนี้พาไปให้เลย
ok('รู้จักเบราว์เซอร์ในแอปแชต', has('function isInApp()') && has('Line\\/'));
ok('มีตัวพาไปเปิดใน Chrome', has('function openInChrome()') && has('package=com.android.chrome'));
ok('ไม่มี Chrome ก็ยังเปิดเบราว์เซอร์ปกติให้', has('S.browser_fallback_url='));
ok('ปุ่มเปลี่ยนหน้าที่ได้ ไม่ผูก onclick ตายตัวใน HTML',
  has('<button class="pb-go" id="pwaBarGo">ติดตั้ง</button>'));
// iPhone ในไลน์: บอกวิธีกดแชร์ไปก็เท่านั้น เมนูนั้นมีแต่ใน Safari → ต้องพาไปก่อน
ok('iPhone ในแอปแชต พาไป Safari ให้เลย',
  has('function openInSafari()') && has("'x-safari-https://'")
  && has("go.textContent = 'เปิดใน Safari';"));
// มากับธง install=1 = ตั้งใจมาติดตั้ง ต้องขึ้นให้ ถึงเคยกดปิดไว้ก็ตาม
ok('ธง install=1 ชนะที่เคยกดปิดไว้', has('!wantInstall &&'));
// ไลน์เอาแท็บเดิมกลับมาใช้ซ้ำ · load ยิงรอบเดียว กดลิงก์รอบสองแถบเลยไม่เคยขึ้น
ok('กดลิงก์ซ้ำแล้วยังเช็คให้ใหม่ทุกรอบ',
  has("window.addEventListener('pageshow', scheduleOffer);")
  && has('function offerInstall()'));

section('หน้าลัดสำหรับส่งลิงก์ในไลน์ (go.html)');

var GO = readFile(ROOT + '/go.html');
var hasGo = function (t) { return GO.indexOf(t) >= 0; };

// ไฟล์นี้ต้องเล็กมาก เปิดปุ๊บติดปั๊บแม้เน็ตอ่อน ไม่งั้นก็ค้างเหมือนเดิม
ok('หน้าลัดเล็กกว่า 10 KB', GO.length < 10240, GO.length + ' bytes');
ok('พาไป Chrome ให้เมื่อเปิดจากแอปแชต',
  hasGo('package=com.android.chrome') && hasGo('isAndroid && inApp'));
ok('ไม่มี Chrome ก็ยังเปิดเบราว์เซอร์ปกติให้', hasGo('S.browser_fallback_url='));
ok('ส่งธงบอกแอปว่าตั้งใจมาติดตั้ง', hasGo("'?install=1'"));
ok('มีปุ่มสำรองถ้าเด้งเองไม่ได้', hasGo('id="go"') && hasGo('location.replace(target)'));

// ฝั่งแอป: มาจากหน้าลัดแล้วต้องเปิดกล่องติดตั้งให้เลย ไม่ต้องกดซ้ำ
ok('แอปรู้จักธง install=1', has('var wantInstall = /[?&]install=1/.test(location.search)'));
ok('ล้างธงออกจากที่อยู่ กันเด้งซ้ำตอนรีเฟรช', has("history.replaceState({}, '', location.pathname)"));
ok('ตั้งใจมาติดตั้ง = ไม่สนว่าเคยกดปิดแถบไว้', has('dismissed() && !wantInstall'));

section('ติดตั้งได้ตั้งแต่ก่อนล็อกอิน');

// หน้าล็อกอินใช้ z-index 99999 และคลุมเต็มจอ แถบที่ 9000 เลยโดนบังมิด
// คนที่ยังไม่มีรหัสก็ควรติดตั้งแอปไว้ก่อนได้
ok('แถบอยู่เหนือหน้าล็อกอิน', has('z-index:100001'));
ok('ยังไม่ล็อกอิน → ย้ายแถบไปข้างบน (ที่ว่าง)',
  has('#pwaBar.at-top{ top:10px; bottom:auto; }') && has("bar.classList.toggle('at-top', onLogin)"));
ok('ล็อกอินผ่านแล้วย้ายแถบกลับลงล่างเอง', has("attributeFilter:['style','class']"));

// เคยพลาดมาแล้ว: คอมเมนต์ CSS ปิดกลางคัน ทำให้กฎถัดไปถูกข้ามเงียบ ๆ
var css = SRC.slice(SRC.indexOf('#pwaBar{'), SRC.indexOf('#pwaBar .pb-go'));
ok('คอมเมนต์ CSS ของแถบปิดครบ ไม่กินกฎถัดไป',
  css.split('/*').length === css.split('*/').length);

section('แถบรุ่นเร็วสำหรับแอปแชต — อย่าให้รอทั้งหน้าโหลดจบ');

// index.html หนัก 2 MB แถบตัวจริงอยู่ท้ายไฟล์ กว่าจะโชว์ต้องรอทั้งหน้า + SDK + หน่วงอีก 2.5 วิ
// บนเน็ตมือถือในไลน์รวมแล้วหลายวินาที คนรอไม่ไหวกดออกไปก่อน
ok('มีแถบรุ่นเร็วอยู่หัวไฟล์', has("bar.id = 'pwaEarlyBar';"));
ok('อยู่ก่อน SDK ของ Firebase จริง ๆ ไม่งั้นก็ไม่เร็วกว่าเดิม',
  SRC.indexOf('pwaEarlyBar') < SRC.indexOf('firebase-app-compat'));
ok('ไม่พึ่ง CSS ท้ายไฟล์ เขียนสไตล์ติดตัวมาเลย', has("bar.style.cssText ="));
ok('แตะเพื่อเปิดเบราว์เซอร์จริงได้ทั้งสองค่าย',
  has("'x-safari-https://'") && has('package=com.android.chrome'));

// สองแถบขึ้นพร้อมกันคือของเสีย ต้องมีตัวเดียวบนจอเสมอ
ok('ตัวจริงหลบให้ตอนรุ่นเร็วยังอยู่', has('if (window.__pwaEarlyBar) return;'));
ok('โหลดจบแล้วรุ่นเร็วถอนตัว ส่งไม้ต่อให้ตัวจริง',
  has('window.__pwaEarlyBar = null;') && has('window.pwaOfferNow = offerInstall;')
  && has('window.pwaOfferNow();'));
// ตัวจริงรู้เรื่องตำแหน่ง (ตอนยังไม่ล็อกอินต้องขึ้นบน ไม่งั้นทับปุ่มเข้าสู่ระบบบนจอเตี้ย)
ok('เหตุผลที่ต้องส่งไม้ต่อ ไม่ใช่ให้รุ่นเร็วอยู่ยาว', has('ทับปุ่ม "เข้าสู่ระบบ"'));
// กดปิดรุ่นเร็วแล้วอีก 2.5 วิตัวจริงเด้งซ้ำ = กวนกว่าเดิม
ok('กดปิดรุ่นเร็วแล้วตัวจริงไม่เด้งซ้ำในหน้าเดียวกัน',
  has('window.__pwaClosedThisView = true;') && has('if (window.__pwaClosedThisView) return;'));
ok('กลับเข้าหน้าจากแคช = รอบใหม่ ลืมที่กดปิดไว้รอบก่อน',
  has('if (e && e.persisted) window.__pwaClosedThisView = false;'));

section('ขั้นตอนของ iPhone');

ok('บอกเป็นขั้น 1-2-3 ไม่ใช่ประโยคยาว', has('iosSteps()') && has("'<b>1.</b> กดปุ่มแชร์"));
ok('iPad บอกว่าปุ่มแชร์อยู่มุมขวาบน', has("big ? 'มุมขวาบน' : 'ตรงกลางด้านล่าง'"));
ok('หน้าลัดพา iPhone ในไลน์ไป Safari', GO.indexOf('x-safari-https://') >= 0);
ok('หน้าลัดแยก iPhone ที่อยู่ใน Safari อยู่แล้ว', GO.indexOf('} else if (isIOS) {') >= 0);

section('ล็อกอินต้องไม่ค้าง และต้องบอกสาเหตุให้ตรง');

// เน็ตมือถือแกว่ง คำขอค้างยาวโดยไม่เด้ง error ให้จับ · เดิมปุ่มหมุนค้างจนต้องปิดแอปทิ้ง
ok('มีเพดานเวลาตอนรอเข้าสู่ระบบ', has('slowTimer') && has('}, 20000);'));
ok('หมดเวลาแล้วคืนปุ่มให้กดใหม่ได้',
  has("btn.disabled = false; btn.textContent = '🔑 เข้าสู่ระบบ';") && has('เซิร์ฟเวอร์ไม่ตอบ'));
ok('เข้าได้แล้วต้องยกเลิกเพดานเวลา ไม่ให้เด้งทับ', has('settled = true;'));
// เดิมพังทางไหนก็ขึ้น "รหัสผ่านไม่ถูกต้อง" หมด · เน็ตหลุดก็โดนด้วย คนนั่งพิมพ์รหัสใหม่ทั้งที่รหัสถูก
ok('แยกสาเหตุล็อกอินตาม code ของ Firebase',
  has('function loginErrMsg(e)') && has("c === 'auth/network-request-failed'")
  && has("c === 'auth/too-many-requests'") && has("c === 'auth/user-disabled'"));
ok('code แปลกใหม่ยังบอก code ติดมาให้ไล่ต่อได้', has("'❌ เข้าสู่ระบบไม่สำเร็จ' + (c ? ' (' + c + ')' : '')"));

section('ปุ่มตำแหน่งของฉันบนแผนที่');

var MAP = readFile(ROOT + '/pile_map.html');
// บางเบราว์เซอร์ปัดสิทธิ์ตำแหน่งใน iframe ทิ้งเงียบ ๆ ทั้งที่โดเมนเดียวกัน
ok('iframe แผนที่ประกาศขอสิทธิ์ตำแหน่งไว้ชัด', has('allow="geolocation"'));
// "ไปเปิดสิทธิ์ในตั้งค่าเบราว์เซอร์" กว้างเกินจนทำตามไม่ได้ ต้องบอกให้ตรงเครื่องที่ถืออยู่
ok('บอกทางแก้แยกตามเครื่อง', MAP.indexOf('function gpsDenyHelp()') >= 0);
ok('iPhone ได้เส้นทางของ iOS ตรง ๆ',
  MAP.indexOf('บริการหาตำแหน่ง') >= 0 && MAP.indexOf('เว็บไซต์ Safari') >= 0);
ok('อยู่ในแอปแชต บอกให้ไปเปิดในเบราว์เซอร์จริงก่อน',
  MAP.indexOf('เบราว์เซอร์ในแอปแชตดูตำแหน่งไม่ได้') >= 0);
ok('ยังแยกเคสหาไม่เจอ/ช้าเกิน ออกจากเคสไม่ได้สิทธิ์',
  MAP.indexOf('e.code === 3') >= 0 && MAP.indexOf('หาตำแหน่งนานเกินไป') >= 0);

// หมุดตำแหน่งเราเคยเป็นวงกลมขอบขาวเหมือนหมุดเสาเข็มเป๊ะ ต่างแค่สี ซึ่งสีถูกจองให้ความยาวหมดแล้ว
// แก้ที่ "ทรง" ไม่ใช่ที่สี — ถ้าวันไหนมีคนเปลี่ยนกลับไปเป็นวงกลม เทสนี้ต้องดักไว้
ok('หมุดตำแหน่งเราเป็นหยดน้ำ ไม่ใช่วงกลมแบบหมุดเสาเข็ม',
  MAP.indexOf('const GPS_PIN') >= 0 && MAP.indexOf('<svg class="gps"') >= 0
  && MAP.indexOf('border-radius:50%; background:#2563eb') < 0);
ok('ปลายหมุดชี้พิกัดจริง ไม่ใช่กลางรูป', MAP.indexOf('iconAnchor: [13,32]') >= 0);
ok('วงความแม่นใช้สีเดียวกับหมุด', MAP.indexOf("color: GPS_RED") >= 0 && MAP.indexOf("const GPS_RED = '#e8352b'") >= 0);
ok('แตะหมุดแล้วเอาออกได้เหมือนเดิม', MAP.indexOf("gpsMarker.on('click', gpsClear)") >= 0);

section('ลดน้ำหนักหน้าแรก — ของหนักย้ายไปโหลดตอนใช้จริง');

// ของสามอย่างนี้เคยฝังเป็น base64 อยู่ในหน้า รวมกัน 694 KB (ส่งจริง ~344 KB)
// ทุกคนต้องโหลดทุกครั้งที่เปิดแอป ทั้งที่ใช้เฉพาะตอนกดพิมพ์เอกสาร
ok('พื้นหลังใบส่งของไม่ฝังในหน้าแล้ว', !has('const SUDCO_DN_BG="data:image/svg+xml;base64,'));
ok('พื้นหลังใบส่งของชี้ไปไฟล์แยก',   has("new URL('assets/dn-bg.svg',location.href)"));
ok('แบบฟอร์มใบเสนอราคาไม่ฝังในหน้าแล้ว', !has('SUDCO_TEMPLATE_B64'));
ok('ฟอนต์ไทยไม่ฝังในหน้าแล้ว',          !has('SUDCO_FONT_B64'));
ok('แบบฟอร์ม+ฟอนต์โหลดตอนกดทำ PDF',
  has("_sudcoAsset('pdf/quotation-template.pdf')") && has("_sudcoAsset('pdf/quotation-thai.ttf')"));
ok('ยังโหลดไลบรารี PDF ตอนกดใช้เหมือนเดิม',
  has("_sudcoLoadScript('pdf/pdf-lib.min.js')") && has("_sudcoLoadScript('pdf/fontkit.umd.min.js')"));
// โหลดครั้งเดียวแล้วเก็บไว้ ออกใบที่สองไม่ต้องรอโหลดใหม่
ok('โหลดแล้วเก็บไว้ใช้ซ้ำ', has('let _sudcoTplBytes = null, _sudcoFontBytes = null;'));

report('หน้าอื่น');
