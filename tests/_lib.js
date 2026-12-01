// ตัวช่วยกลางของชุดเทส — โหลดด้วย eval จากไฟล์เทสแต่ละตัว
// รันบน JavaScriptCore ผ่าน `osascript -l JavaScript` (ติดมากับ macOS ไม่ต้องลง node)

var PASS = 0, FAIL = 0;

// อ่านไฟล์เป็นข้อความ
function readFile(path) {
  var err = $();
  var s = $.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, err);
  var out = ObjC.unwrap(s);
  if (out === null || out === undefined) throw new Error('อ่านไฟล์ไม่ได้: ' + path);
  return out;
}

function build(name) { return readFile(ROOT + '/tests/.build/' + name); }

// ok('ชื่อเคส', เงื่อนไข, ค่าที่ได้จริง)
function ok(name, cond, actual) {
  if (cond) {
    PASS++;
    console.log('  ok   ' + name);
  } else {
    FAIL++;
    var extra = '';
    if (actual !== undefined) {
      try { extra = '  → ' + JSON.stringify(actual); } catch (e) { extra = '  → ' + actual; }
    }
    console.log('  FAIL ' + name + extra);
  }
}

function section(title) { console.log('\n' + title); }

// เรียกปิดท้ายไฟล์เทส — โยน error ถ้ามีข้อตก เพื่อให้ run.sh รู้ว่าพัง
function report(suiteName) {
  console.log('\n' + suiteName + ': ผ่าน ' + PASS + ' · ตก ' + FAIL);
  if (FAIL > 0) throw new Error(suiteName + ' ตก ' + FAIL + ' ข้อ');
}

// ── DOM จำลองบางที่สุด ────────────────────────────────────────
// พอให้ป๊อปอัปสร้างตัวเองได้และกดปุ่มได้ โดยไม่ต้องมีเบราว์เซอร์
// ใช้เทส "ด่านเตือน" ที่ต้องเปิดป๊อปอัปก่อนถึงจะทำงานต่อ
var MODAL = null, BTN = {};

function fakeNode() {
  return {
    className: '', id: '',
    set innerHTML(v) {}, get innerHTML() { return ''; },
    parentNode: { removeChild: function () { MODAL = null; } },
    addEventListener: function () {},
    querySelector: function (sel) {
      if (!BTN[sel]) BTN[sel] = {
        _h: null, textContent: '', value: '',
        classList: { add: function () {}, remove: function () {} },
        addEventListener: function (ev, h) { this._h = h; },
        focus: function () {}, select: function () {}
      };
      return BTN[sel];
    }
  };
}

function installFakeDom() {
  globalThis.window = globalThis;
  globalThis.document = {
    readyState: 'complete',
    addEventListener: function () {}, removeEventListener: function () {},
    getElementById: function (id) { return (id === 'fdModal') ? MODAL : null; },
    createElement: function () { var n = fakeNode(); MODAL = n; return n; },
    body: { appendChild: function () {} }
  };
}

function clickBtn(sel) { if (BTN[sel] && BTN[sel]._h) BTN[sel]._h({}); }
function modalOpen() { return !!MODAL; }
function resetModal() { MODAL = null; BTN = {}; }
