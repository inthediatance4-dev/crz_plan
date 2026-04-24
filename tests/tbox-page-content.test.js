const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(process.cwd(), 'tbox-collision', 'index.html'), 'utf8');

assert.match(html, /id="preflight"/);
assert.match(html, /name="historyModel"/);
assert.match(html, /name="vehicleModels"/);
assert.match(html, /name="vehicleModel"/);
assert.match(html, /name="mergeVehicleModels"/);
assert.match(html, /id="report"/);
assert.match(html, /report-gallery/);
assert.match(html, /id="report-output-list"/);
assert.match(html, /id="model-output-list"/);
assert.match(html, /\u62a5\u544a\u8f93\u51fa/);
assert.match(html, /\u6a21\u578b\u8f93\u51fa/);
assert.match(html, /\u56fe\u50cf\u8f93\u51fa/);
assert.match(html, /function buildOutputItem/);
assert.match(html, /function downloadArtifact/);
assert.doesNotMatch(html, /id="download-report"/);
assert.match(html, /target="_blank"/);
assert.match(html, /download/);
assert.match(html, /link\.textContent = `.*\$\{report\.label/s);
assert.doesNotMatch(html, /\?\? \$\{report\.label/);
assert.doesNotMatch(html, /'\?\?\?'/);
assert.match(html, /class="native-file-input"/);
assert.match(html, /class="file-picker"/);
assert.match(html, /data-file-label/);
assert.ok(html.includes('\u9009\u62e9\u68c0\u6d4b\u6587\u4ef6'));
assert.ok(html.includes('\u9009\u62e9\u5386\u53f2\u6a21\u578b'));
assert.ok(html.includes('\u9009\u62e9\u540c\u8f66\u578b\u6a21\u578b'));
assert.ok(html.includes('\u5df2\u9009\u62e9 ${files.length} \u4e2a\u6587\u4ef6'));

console.log('PASS tbox page prerequisite and report content');
