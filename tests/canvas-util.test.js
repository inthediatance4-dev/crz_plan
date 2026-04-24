const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = process.cwd();
const source = fs.readFileSync(path.join(root, 'mech-sim/js/common.js'), 'utf8');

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

function createFiniteCanvasContext() {
  return {
    save() {},
    restore() {},
    fillRect(x, y, w, h) {
      [x, y, w, h].forEach((value) => assert.equal(Number.isFinite(value), true));
    },
    createLinearGradient(x1, y1, x2, y2) {
      [x1, y1, x2, y2].forEach((value) => assert.equal(Number.isFinite(value), true));
      return { addColorStop() {} };
    }
  };
}

run('fillCurveBackground supports width-height shorthand used by mechanism canvases', () => {
  const context = { Math, console };
  vm.createContext(context);
  vm.runInContext(source, context);

  context.CanvasUtil.fillCurveBackground(createFiniteCanvasContext(), 640, 240);
});
