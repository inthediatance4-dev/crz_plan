const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function run(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error.stack || error.message);
    process.exitCode = 1;
  }
}

run('standalone gear train page is a single-file canvas app', () => {
  const html = read('mech-sim/gear-train.html');

  assert.match(html, /<style>[\s\S]*<\/style>/);
  assert.match(html, /<script>[\s\S]*<\/script>/);
  assert.doesNotMatch(html, /<script\s+src=/);
  assert.doesNotMatch(html, /<link\s+rel="stylesheet"/);
  assert.match(html, /prefers-color-scheme:\s*dark/);
  assert.match(html, /<canvas id="simCanvas"/);
  assert.match(html, /<canvas id="paramCanvas"/);
});

run('gear train page includes required math and rendering functions', () => {
  const html = read('mech-sim/gear-train.html');

  assert.match(html, /const CONFIG\s*=/);
  assert.match(html, /const GearMath\s*=/);
  assert.match(html, /const GearRenderer\s*=/);
  assert.match(html, /const Simulation\s*=/);
  assert.match(html, /const ParamCalc\s*=/);
  assert.match(html, /const SolveEngine\s*=/);
  assert.match(html, /const ExamBank\s*=/);
  assert.match(html, /const UI\s*=/);
  assert.match(html, /calcInvolute\(rb,\s*t\)/);
  assert.match(html, /drawGear\(ctx,\s*x,\s*y,\s*Z,\s*m,\s*angle,\s*color,\s*options\)/);
  assert.match(html, /calcContactRatio\(Z1,\s*Z2,\s*m,\s*alpha,\s*x1,\s*x2\)/);
  assert.match(html, /generateSolveSteps\(params\)/);
  assert.match(html, /animationLoop\(/);
});

run('mechanism page keeps gear train integrated in the main mechanism lab', () => {
  const html = read('mech-sim/index.html');
  const js = read('mech-sim/js/main.js');

  assert.match(html, /data-tab="gear-train"/);
  assert.match(html, /id="gt-show-pitch"/);
  assert.match(html, /id="gt-show-base"/);
  assert.match(html, /id="gt-show-mesh"/);
  assert.match(html, /gt-mode-group/);
  assert.match(html, /style\.css\?v=20260422-workbench-3/);
  assert.match(html, /js\/common\.js\?v=20260420-gear-inline/);
  assert.match(html, /js\/gear-train\.js\?v=20260420-gear-inline/);
  assert.match(html, /js\/main\.js\?v=20260421-workbench-2/);
  assert.doesNotMatch(js, /gear-train\.html/);
});
