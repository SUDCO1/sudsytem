// ตรวจว่าทุก <script> ใน index.html parse ผ่าน
// index.html เป็นไฟล์เดียว 3 MB ถ้าบล็อกไหนพัง ทั้งหน้าจะใช้ไม่ได้
ObjC.import('Foundation');
var ROOT = ObjC.deepUnwrap($.NSProcessInfo.processInfo.environment).SUD_ROOT;
(function () {
  var e = $();
  eval(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(
    ROOT + '/tests/_lib.js', $.NSUTF8StringEncoding, e)));
})();

section('syntax ของทุกบล็อกใน index.html');

var dir   = ROOT + '/tests/.build';
var fm    = $.NSFileManager.defaultManager;
var files = ObjC.deepUnwrap(fm.contentsOfDirectoryAtPathError(dir, $())).sort();

var checked = 0;
files.forEach(function (f) {
  if (!/^block-\d+\.js$/.test(f)) return;
  checked++;
  var src = readFile(dir + '/' + f);
  var err = null;
  try { new Function(src); } catch (e) { err = String(e); }
  ok(f, err === null, err);
});

ok('มีบล็อกให้ตรวจ', checked > 0, checked);
report('syntax');
