function readUtf8(path) {
  var stm = new ActiveXObject("ADODB.Stream");
  stm.Type = 2;
  stm.Mode = 3;
  stm.Charset = "utf-8";
  stm.Open();
  stm.LoadFromFile(path);
  var text = stm.ReadText();
  stm.Close();
  return text;
}
var files = ["js/common.js","js/cam.js","js/gear.js","js/gear-train.js","js/dof.js"];
for (var i = 0; i < files.length; i++) {
  var p = files[i];
  try {
    var code = readUtf8(p);
    new Function(code);
    WScript.Echo("OK " + p);
  } catch (e) {
    WScript.Echo("ERR " + p + " :: message=" + e.message + " line=" + e.lineNumber + " char=" + e.character + " number=" + e.number + " desc=" + e.description);
  }
}
