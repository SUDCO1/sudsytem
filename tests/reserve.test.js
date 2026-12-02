// เทสว่า "คีย์มือ" ไม่ไปทำให้ระบบมองไม่เห็นของจริงที่ยังค้างในลาน
//
// คีย์มือคือการลงเลขเฉย ๆ ของไม่ได้ออกไปไหน สองที่นี้จึงต้องใช้ยอดส่งจริง:
//   getReservedStock / getReservedStockByUnit  → จองของในลานไว้ให้ออเดอร์
//   autoResJobs / _autoResOrderOpen            → แผงงานของกองในลานสต็อก
// ถ้าสองตัวนี้ไปอ่านยอดรวม ลานจะไม่จองของให้ และงานจะหายจากแผง
// ทั้งที่เสายังกองอยู่ตรงนั้น
ObjC.import('Foundation');
var ROOT = ObjC.deepUnwrap($.NSProcessInfo.processInfo.environment).SUD_ROOT;
(function () {
  var e = $();
  eval(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(
    ROOT + '/tests/_lib.js', $.NSUTF8StringEncoding, e)));
})();

// ── ของรอบข้างที่โค้ดจริงเรียกหา ─────────────────────────────
var ORDERS = [];
var MANUAL = {};                       // 'เลขใบ|ลำดับรายการ' → จำนวนที่คีย์มือ

function getOrders() { return ORDERS; }
function isPendingOrder() { return false; }
function _unitOf(u) { return u || 'ต้น'; }
function _specFullLabel(len) { return String(len || '-'); }
function _splitProportional(total, parts) { return parts.map(function () { return 0; }); }
function _fdDeltaOf(ord, ix) { return MANUAL[ord + '|' + ix] || 0; }

eval(build('reserve.js'));
eval(build('yard-jobs.js'));

// ใบเดียวรายการเดียว: สั่ง qty · ออกผ่านขนส่งจริง sent · คีย์มือ man
function order(opts) {
  var sent = opts.sent || 0, man = opts.man || 0;
  MANUAL = {};
  if (man) MANUAL['A/1|0'] = man;
  ORDERS = [{
    orderNum: 'A/1', customer: 'ลูกค้าทดสอบ', status: opts.status || 'พร้อมส่ง',
    items: [{ pileType: 'I-22', length: '18.00ม.', unit: 'ต้น',
              qty: opts.qty, delivered: sent + man }]
  }];
  return ORDERS[0];
}

// ── ยอดส่งจริง ───────────────────────────────────────────────
section('realDelivered — หักส่วนที่คีย์มือออก');

var o = order({ qty: 24, sent: 0, man: 20 });
ok('ยอดรวมที่เก็บคือ 20', o.items[0].delivered === 20);
ok('ยอดส่งจริงคือ 0', realDelivered(o, o.items[0], 0) === 0);
ok('ยังมีงานค้างในลาน', hasRealWorkLeft(o) === true);
ok('รู้ว่าใบนี้มีคีย์มือ', hasManualQty(o) === true);

o = order({ qty: 24, sent: 5, man: 19 });
ok('ส่งจริง 5 + คีย์มือ 19 → ยอดรวม 24', o.items[0].delivered === 24);
ok('ยอดส่งจริงยังเป็น 5', realDelivered(o, o.items[0], 0) === 5);
ok('ยอดรวมทั้งใบแบบหักคีย์มือ = 5', realOrderDelivered(o) === 5);
ok('ยังมีงานค้าง เพราะของจริงออกไปแค่ 5', hasRealWorkLeft(o) === true);

o = order({ qty: 24, sent: 24, man: 0 });
ok('ส่งจริงครบ → ไม่มีงานค้าง', hasRealWorkLeft(o) === false);
ok('ส่งจริงครบ → ไม่มีคีย์มือ', hasManualQty(o) === false);

// ออเดอร์เก่าที่ยอดอยู่ระดับใบ ไม่มี items
MANUAL = { 'B/2|0': 3 };
ORDERS = [{ orderNum: 'B/2', status: 'พร้อมส่ง', pileType: 'I-18', qty: 10, delivered: 3 }];
ok('ออเดอร์เก่า: ยอดส่งจริง 0', realOrderDelivered(ORDERS[0]) === 0);
ok('ออเดอร์เก่า: ยังมีงานค้าง', hasRealWorkLeft(ORDERS[0]) === true);

// ── การจองสต็อก ──────────────────────────────────────────────
section('getReservedStock — คีย์มือต้องไม่ทำให้ลานเลิกจองของ');

order({ qty: 24, sent: 0, man: 0 });
ok('ยังไม่ส่งอะไร → จองไว้ 24', getReservedStock()['I-22'] === 24);

order({ qty: 24, sent: 0, man: 20 });
ok('คีย์มือ 20 → ยังจอง 24 เท่าเดิม (ของยังอยู่ในลาน)',
  getReservedStock()['I-22'] === 24, getReservedStock());

order({ qty: 24, sent: 5, man: 0 });
ok('ส่งจริง 5 → จองเหลือ 19', getReservedStock()['I-22'] === 19);

order({ qty: 24, sent: 5, man: 19 });
ok('ส่งจริง 5 + คีย์มือ 19 → ยังจอง 19 (ไม่ใช่ 0)',
  getReservedStock()['I-22'] === 19, getReservedStock());

order({ qty: 24, sent: 24, man: 0 });
ok('ส่งจริงครบ → ไม่ต้องจองแล้ว', getReservedStock()['I-22'] === undefined);

section('getReservedStock — สถานะที่คีย์มือดันให้เป็น "ส่งครบ"');

order({ qty: 24, sent: 0, man: 24, status: 'ส่งครบ' });
ok('ใบเด้งเป็นส่งครบเพราะคีย์มือ → ยังจอง 24',
  getReservedStock()['I-22'] === 24, getReservedStock());

order({ qty: 24, sent: 24, man: 0, status: 'ส่งครบ' });
ok('ส่งครบของจริง → เลิกจอง', getReservedStock()['I-22'] === undefined);

order({ qty: 24, sent: 0, man: 24, status: 'ยกเลิก' });
ok('ใบยกเลิก → ไม่จอง แม้มีคีย์มือ', getReservedStock()['I-22'] === undefined);

order({ qty: 24, sent: 0, man: 24, status: 'จบบิล' });
ok('ใบจบบิล → ไม่จอง แม้มีคีย์มือ', getReservedStock()['I-22'] === undefined);

order({ qty: 24, sent: 0, man: 0, status: 'รับ Order แล้ว' });
ok('ใบที่ยังไม่ถึงเกณฑ์จอง → ไม่จอง (ของเดิมไม่เปลี่ยน)',
  getReservedStock()['I-22'] === undefined);

section('getReservedStockByUnit — แยกตามหน่วย');

order({ qty: 24, sent: 0, man: 20 });
ok('คีย์มือ 20 → ยังจอง 24 ต้น', getReservedStockByUnit()['I-22']['ต้น'] === 24,
  getReservedStockByUnit());

order({ qty: 24, sent: 5, man: 0 });
ok('ส่งจริง 5 → จอง 19 ต้น', getReservedStockByUnit()['I-22']['ต้น'] === 19);

// ── แผงงานในลานสต็อก ─────────────────────────────────────────
section('autoResJobs — งานต้องไม่หายจากแผงเพราะคีย์มือ');

order({ qty: 24, sent: 0, man: 0 });
ok('ยังไม่ส่ง → ขึ้นแผง ต้องส่ง 24', autoResJobs('I-22')[0].need === 24);

order({ qty: 24, sent: 0, man: 20 });
var j = autoResJobs('I-22');
ok('คีย์มือ 20 → งานยังอยู่บนแผง', j.length === 1, j);
ok('คีย์มือ 20 → ยังต้องเอาออกจากลาน 24', j[0].need === 24);
ok('ช่องส่งแล้วในแผงนับเฉพาะของจริง = 0', j[0].delivered === 0);
ok('แถวพกจำนวนที่คีย์มือมาด้วย = 20', j[0].manual === 20);

order({ qty: 24, sent: 5, man: 19 });
j = autoResJobs('I-22');
ok('ส่งจริง 5 + คีย์มือ 19 → ยังต้องส่ง 19', j[0].need === 19);
ok('ส่งแล้วจริง 5', j[0].delivered === 5);

order({ qty: 24, sent: 24, man: 0 });
ok('ส่งจริงครบ → งานหายจากแผงตามปกติ', autoResJobs('I-22').length === 0);

order({ qty: 24, sent: 0, man: 24, status: 'ส่งครบ' });
ok('ใบเด้งเป็นส่งครบเพราะคีย์มือ → งานยังอยู่บนแผง',
  autoResJobs('I-22').length === 1);

order({ qty: 24, sent: 0, man: 20 });
ok('ถามหากองอื่น ไม่ขึ้นมามั่ว', autoResJobs('I-30').length === 0);

section('_autoResOrderOpen — ใบไหนยังนับเป็นงานค้าง');

ok('พร้อมส่ง → ใช่', _autoResOrderOpen(order({ qty: 24, sent: 0, man: 0 })) === true);
ok('ส่งครบของจริง → ไม่ใช่',
  _autoResOrderOpen(order({ qty: 24, sent: 24, man: 0, status: 'ส่งครบ' })) === false);
ok('ส่งครบเพราะคีย์มือ → ยังใช่',
  _autoResOrderOpen(order({ qty: 24, sent: 0, man: 24, status: 'ส่งครบ' })) === true);
ok('ยกเลิก → ไม่ใช่',
  _autoResOrderOpen(order({ qty: 24, sent: 0, man: 24, status: 'ยกเลิก' })) === false);
ok('จบบิล → ไม่ใช่',
  _autoResOrderOpen(order({ qty: 24, sent: 0, man: 24, status: 'จบบิล' })) === false);

section('_autoResOrderActive — เกณฑ์จองอัตโนมัติ');

ok('พร้อมส่ง → จองได้', _autoResOrderActive(order({ qty: 24, sent: 0, man: 0 })) === true);
ok('ส่งครบเพราะคีย์มือ → ยังจองได้',
  _autoResOrderActive(order({ qty: 24, sent: 0, man: 24, status: 'ส่งครบ' })) === true);
ok('ส่งครบของจริง → เลิกจอง',
  _autoResOrderActive(order({ qty: 24, sent: 24, man: 0, status: 'ส่งครบ' })) === false);
// ฟีเจอร์ "พักการจองอัตโนมัติรายออเดอร์" (_noAutoRes) ถูกถอดออกแล้ว
// เพราะไม่มีที่ไหนในระบบสั่งเปิดเลย ปุ่มที่คอมเมนต์เก่าพูดถึงไม่เคยถูกสร้าง
// ข้อมูลเก่าที่ยังมีธงนี้ค้างอยู่ ต้องไม่ทำให้ลานเลิกจองของแบบเงียบ ๆ
var leftover = order({ qty: 24, sent: 0, man: 0 });
leftover._noAutoRes = true;
ok('ธงพักงานที่ค้างจากข้อมูลเก่า ไม่มีผลแล้ว', _autoResOrderActive(leftover) === true);

report('จองสต็อก + แผงงานในลาน');
