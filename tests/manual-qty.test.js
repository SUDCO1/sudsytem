// เทสฟีเจอร์ "คีย์มือ" — ลงเลขส่งเองโดยไม่ผ่านขนส่ง
//
// กฎที่ต้องไม่พังเด็ดขาด:
//   1. แก้คีย์มือยังไงก็ห้ามแตะเลข "ส่ง" (ของที่ออกผ่านขนส่งจริง)
//   2. ห้ามไปหักสต็อก/แตะกองในลาน
//   3. แถวที่ยังมีคีย์มือค้าง ต้องมีด่านเตือนก่อนงานที่ตัดสต็อกจริงจะทำงาน
ObjC.import('Foundation');
var ROOT = ObjC.deepUnwrap($.NSProcessInfo.processInfo.environment).SUD_ROOT;
(function () {
  var e = $();
  eval(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(
    ROOT + '/tests/_lib.js', $.NSUTF8StringEncoding, e)));
})();

// ── สภาพแวดล้อมจำลอง ─────────────────────────────────────────
var ORDERS = [], SAVED = 0, AUDIT = [], CANDO = true;
var STOCK_TOUCHED = false;          // ธงจับว่าโค้ดเผลอไปแตะสต็อก
var YARD = 0, CUT = 0, SHIPPED = [];

installFakeDom();

globalThis.getOrders    = function () { return ORDERS; };
globalThis.saveOrders   = function () { SAVED++; };
globalThis.canDo        = function () { return CANDO; };
globalThis.showToast    = function () {};
globalThis.logAudit     = function (a, t, d) { AUDIT.push({ a: a, d: d }); };
globalThis.renderOrders = function () {};
globalThis.renderSummary = function () {};
globalThis.renderPaeBoard = function () {};
globalThis._currentUser = { email: 'sale@sudco' };

globalThis.getOrderItems = function (o) {
  return (o.items && o.items.length) ? o.items
    : [{ pileType: o.pileType || '-', qty: o.qty || 0, length: o.length || '-', delivered: o.delivered || 0 }];
};
globalThis.getItemProdTarget = function (it) { return +it.qty || 0; };
globalThis.getItemProdUnit   = function (it) { return it.unit || 'ต้น'; };
globalThis.getOrderTotalQty  = function (o) {
  return getOrderItems(o).reduce(function (s, x) { return s + (+x.qty || 0); }, 0);
};
globalThis.syncItemsDelivered = function (o, t) {
  if (o && o.items && o.items.length === 1) o.items[0].delivered = t;
};

// ตัวหักสต็อกตัวจริง — ถ้าโค้ดคีย์มือเรียกตัวไหน เทสจะระเบิดทันที
['checkSpecStock', 'deductSpecsAndLog', 'returnToStockOnUnship', '_cpDeductAny', 'saveStock', 'saveStockLog']
  .forEach(function (n) {
    globalThis[n] = function () { STOCK_TOUCHED = true; throw new Error('คีย์มือไปแตะ ' + n); };
  });

// จำลองฝั่งขนส่งตามสูตรจริงใน shipCpToOrder (index.html: remaining = สั่ง − ส่ง, delivered += sendQty)
globalThis.shipCpToOrder = function (orderNum, pileType, maxQty, ids) {
  var o = ORDERS[0], item = o.items[0];
  var remaining = Math.max(0, getItemProdTarget(item) - (item.delivered || 0));
  var send = Math.min(maxQty, remaining, YARD);
  item.delivered = (item.delivered || 0) + send;
  o.delivered = o.items.reduce(function (s, x) { return s + (x.delivered || 0); }, 0);
  YARD -= send; CUT += send; SHIPPED.push(send);
  return send;
};
globalThis.editItemDelivered = function () { SHIPPED.push('edit'); };
globalThis.editDelivered     = function () { SHIPPED.push('editAll'); };

// โหลดโค้ดจริงจาก index.html
eval(build('manual-qty.js'));

var setManual = window._fdSetManual;
var revert    = window._fdRevertApply;
var info      = window._fdInfo;
var deltaOf   = window._fdDeltaOf;

function reset(qty) {
  ORDERS = [{
    orderNum: '69/266', customer: 'พุทธมณฑลสาย1', status: 'พร้อมส่ง', delivered: 0,
    items: [{ pileType: 'I30-660', qty: qty, delivered: 0, unit: 'ต้น' }]
  }];
  YARD = qty; CUT = 0; SHIPPED = []; SAVED = 0; AUDIT = []; resetModal();
}
function inf() { return info('69/266', 0); }

// ─────────────────────────────────────────────────────────────
section('1) คีย์มือพื้นฐาน — เลขส่งจริงต้องไม่ถูกแตะ');
reset(12);
var r = setManual('69/266', 0, '7');
ok('บันทึกสำเร็จ', r.ok === true, r);
ok('คีย์มือ = 7', inf().manual === 7, inf().manual);
ok('ส่งจริง = 0 (ไม่ถูกแตะ)', inf().sent === 0, inf().sent);
ok('ยอดรวมที่เก็บ = 7', inf().total === 7, inf().total);
ok('ไม่แตะสต็อกเลย', STOCK_TOUCHED === false && CUT === 0);
ok('บันทึกลง db 1 ครั้ง', SAVED === 1, SAVED);
ok('ลง audit ว่าคีย์มือ', /คีย์มือ/.test(AUDIT[0].a));

section('2) แก้ซ้ำ = ตั้งค่าตรง ไม่สะสมทบ');
reset(100);
setManual('69/266', 0, '10'); ok('ครั้งแรก 10', inf().manual === 10);
setManual('69/266', 0, '25'); ok('ครั้งสอง 25 ไม่ใช่ 35', inf().manual === 25, inf().manual);
setManual('69/266', 0, '3');  ok('ลดเหลือ 3', inf().manual === 3, inf().manual);
ok('ส่งจริงยัง 0 ตลอด', inf().sent === 0, inf().sent);

section('3) คีย์มือ = 0 คือล้างทิ้ง');
reset(12);
setManual('69/266', 0, '8'); ok('มีคีย์มือแล้ว', !!ORDERS[0]._forceDel);
setManual('69/266', 0, '0');
ok('ล้างแล้วไม่เหลือร่องรอย', !ORDERS[0]._forceDel, ORDERS[0]._forceDel);
ok('ยอดรวมกลับเป็น 0', inf().total === 0);
ok('_fdDeltaOf คืน 0', deltaOf('69/266', 0) === 0);

section('4) ขนส่งส่งจริงคั่นกลาง — สองเลขต้องแยกกันชัด');
reset(12);
setManual('69/266', 0, '7');
shipCpToOrder('69/266', 'I30-660', 12, []);   // มีคีย์มือ → ด่านขึ้นก่อน
clickBtn('.fd-alt');                           // กด "ทำต่อเลย"
ok('ขนส่งส่งได้แค่ 5 เพราะคีย์มือกินโควต้า', SHIPPED[SHIPPED.length - 1] === 5, SHIPPED);
ok('ส่งจริง = 5', inf().sent === 5, inf().sent);
ok('คีย์มือยังเป็น 7', inf().manual === 7, inf().manual);
ok('ยอดรวม = 12', inf().total === 12);
ok('ของจริงค้างลาน 7', YARD === 7, YARD);
setManual('69/266', 0, '2');
ok('แก้คีย์มือเป็น 2 แล้วส่งจริงยัง 5', inf().sent === 5, inf().sent);
ok('ยอดรวมขยับเป็น 7', inf().total === 7, inf().total);

section('5) ล้างคีย์มือ — ของที่ส่งจริงต้องอยู่ครบ');
reset(12);
setManual('69/266', 0, '7');
shipCpToOrder('69/266', 'I30-660', 12, []); clickBtn('.fd-alt');
var rr = revert('69/266', 0);
ok('ล้างสำเร็จ ถอน 7', rr.ok === true && rr.cleared === 7, rr);
ok('เหลือแต่ของส่งจริง 5', inf().total === 5 && inf().sent === 5, inf());
ok('ไม่มีคีย์มือแล้ว', inf().manual === 0);
ok('เหลือตามระบบตรงกับของในลาน', (12 - inf().total) === YARD);
ok('ลง audit ว่าล้างคีย์มือ', /ล้างคีย์มือ/.test(AUDIT[AUDIT.length - 1].a));

section('6) เกินจำนวนที่สั่ง ต้องยืนยันสองจังหวะ');
reset(12); SAVED = 0;
r = setManual('69/266', 0, '99');
ok('รอบแรกถูกกันไว้', r.ok === false && r.reason === 'over', r);
ok('ยังไม่บันทึก', SAVED === 0 && inf().manual === 0);
ok('ส่งตัวเลขกลับมาครบ', r.sent === 0 && r.total === 99 && r.tgt === 12, r);
r = setManual('69/266', 0, '99', { allowOver: true });
ok('ยืนยันแล้วผ่าน', r.ok === true && inf().manual === 99);
reset(12); shipCpToOrder('69/266', 'I30-660', 5, []);
r = setManual('69/266', 0, '8');
ok('ส่งจริง 5 + คีย์มือ 8 = 13 เกิน 12 → กัน', r.reason === 'over' && r.total === 13, r);

section('7) อินพุตที่ไม่ควรรับ');
reset(12); SAVED = 0;
ok('ตัวหนังสือ', setManual('69/266', 0, 'abc').reason === 'badnum');
ok('ติดลบ',      setManual('69/266', 0, '-3').reason === 'badnum');
ok('ทศนิยม',     setManual('69/266', 0, '2.5').reason === 'badnum');
ok('ค่าว่าง',    setManual('69/266', 0, '').reason === 'badnum');
ok('ค่าเดิม ไม่ต้องทำอะไร', setManual('69/266', 0, '0').reason === 'same');
ok('ไม่มีอะไรถูกบันทึก', SAVED === 0 && inf().total === 0);

section('8) สิทธิ์ edit_order');
reset(12); setManual('69/266', 0, '5'); SAVED = 0; CANDO = false;
ok('แก้ไม่ได้', setManual('69/266', 0, '9').reason === 'perm' && SAVED === 0);
ok('ล้างไม่ได้', revert('69/266', 0).reason === 'perm');
ok('เลขไม่ถูกแตะ', inf().manual === 5);
CANDO = true;

section('9) สถานะใบ');
reset(12); setManual('69/266', 0, '12');
ok('คีย์มือเต็มจำนวน → ส่งครบ', ORDERS[0].status === 'ส่งครบ', ORDERS[0].status);
setManual('69/266', 0, '4');
ok('ลดลง → กลับพร้อมส่ง', ORDERS[0].status === 'พร้อมส่ง', ORDERS[0].status);
reset(12); ORDERS[0].status = 'จบบิล'; setManual('69/266', 0, '12');
ok('ใบจบบิล สถานะไม่ถูกเปลี่ยน', ORDERS[0].status === 'จบบิล');
reset(12); ORDERS[0].status = 'ยกเลิก'; setManual('69/266', 0, '12');
ok('ใบยกเลิก สถานะไม่ถูกเปลี่ยน', ORDERS[0].status === 'ยกเลิก');

section('10) รูปแบบออเดอร์ต่าง ๆ');
ORDERS = [{ orderNum: 'A-1', customer: 'ก', status: 'พร้อมส่ง',
  items: [{ pileType: 'P1', qty: 10, delivered: 0, unit: 'ต้น' },
          { pileType: 'P2', qty: 20, delivered: 0, unit: 'ต้น' }] }];
resetModal();
setManual('A-1', 1, '6');
ok('หลายรายการ: item[1] คีย์มือ 6', info('A-1', 1).manual === 6);
ok('หลายรายการ: item[0] ไม่ถูกแตะ', ORDERS[0].items[0].delivered === 0);
ok('หลายรายการ: ยอดรวมใบ = 6', ORDERS[0].delivered === 6, ORDERS[0].delivered);
setManual('A-1', 0, '4');
ok('คีย์มือสองรายการพร้อมกันได้', info('A-1', 0).manual === 4 && info('A-1', 1).manual === 6);
ok('ยอดรวมใบ = 10', ORDERS[0].delivered === 10, ORDERS[0].delivered);
setManual('A-1', 0, '0');
ok('ล้างทีละรายการได้', info('A-1', 0).manual === 0 && info('A-1', 1).manual === 6);

ORDERS = [{ orderNum: 'C-1', customer: 'ค', status: 'พร้อมส่ง', pileType: 'P', qty: 8, delivered: 0 }];
resetModal();
setManual('C-1', 0, '3');
ok('ออเดอร์เก่าที่ไม่มี items: ยอดรวม 3', ORDERS[0].delivered === 3, ORDERS[0].delivered);
ok('ออเดอร์เก่า: คีย์มือ 3 · ส่งจริง 0', info('C-1', 0).manual === 3 && info('C-1', 0).sent === 0);

section('11) ด่านเตือนก่อนงานที่ตัดสต็อกจริง');
reset(12); setManual('69/266', 0, '7'); SHIPPED = [];
shipCpToOrder('69/266', 'I30-660', 12, []);
ok('ด่านขึ้น ยังไม่ส่ง', modalOpen() && SHIPPED.length === 0);
clickBtn('.fd-no');
ok('กดยกเลิก → ไม่ส่ง เลขคงเดิม', SHIPPED.length === 0 && inf().manual === 7 && inf().sent === 0);

reset(12); setManual('69/266', 0, '7'); SHIPPED = [];
shipCpToOrder('69/266', 'I30-660', 12, []);
clickBtn('.fd-yes');
ok('กดล้างคีย์มือแล้วทำต่อ → ส่งได้ครบ 12', SHIPPED[SHIPPED.length - 1] === 12, SHIPPED);
ok('ส่งจริง 12 · คีย์มือ 0', inf().sent === 12 && inf().manual === 0, inf());
ok('ของในลานหมดพอดี', YARD === 0 && CUT === 12);

reset(12); SHIPPED = [];
shipCpToOrder('69/266', 'I30-660', 12, []);
ok('แถวที่ไม่มีคีย์มือ ทะลุไปปกติ', SHIPPED[0] === 12 && !modalOpen());

reset(12); setManual('69/266', 0, '3'); SHIPPED = [];
editItemDelivered('69/266', 0);
ok('editItemDelivered ก็มีด่าน', modalOpen() && SHIPPED.length === 0);
clickBtn('.fd-alt');
ok('กดทำต่อ → ฟังก์ชันเดิมทำงาน', SHIPPED.indexOf('edit') >= 0);
ok('ด่านติดครบสามจุด',
  shipCpToOrder.__fdGuarded && editItemDelivered.__fdGuarded && editDelivered.__fdGuarded);

var before = shipCpToOrder;
window._fdInstallGuards();
ok('ติดตั้งด่านซ้ำไม่ซ้อนกัน', shipCpToOrder === before);

section('12) เคสหลุดกรอบ');
reset(12);
ok('ออเดอร์ที่ไม่มีอยู่จริง', setManual('ไม่มีใบนี้', 0, '5').reason === 'noorder');
ok('เลขรายการเกินจำนวน', setManual('69/266', 9, '5').reason === 'noitem');
ok('_fdInfo ใบไม่มีจริง → null', info('ไม่มีใบนี้', 0) === null);
ok('ล้างตอนไม่มีคีย์มือ', revert('69/266', 0).reason === 'nomark');

ok('ไม่มีการแตะสต็อกตลอดทั้งชุด', STOCK_TOUCHED === false);
report('คีย์มือ');
