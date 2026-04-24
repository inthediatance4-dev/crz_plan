const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = process.cwd();
const source = fs.readFileSync(path.join(root, 'mech-sim/js/gear-train.js'), 'utf8');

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

function createButton() {
  const classes = new Set();
  return {
    textContent: '运行',
    classList: {
      add(name) {
        classes.add(name);
      },
      remove(name) {
        classes.delete(name);
      },
      contains(name) {
        return classes.has(name);
      }
    }
  };
}

run('gear train run starts from a fresh frame timestamp after pause', () => {
  const playButton = createButton();
  let scheduledFrame = null;
  const context = {
    console,
    Math,
    performance: { now: () => 1000 },
    requestAnimationFrame(callback) {
      scheduledFrame = callback;
      return 42;
    },
    cancelAnimationFrame() {},
    document: {
      getElementById(id) {
        assert.equal(id, 'gt-play');
        return playButton;
      }
    }
  };

  vm.createContext(context);
  vm.runInContext(source, context);

  const gearTrain = context.GearTrain;
  gearTrain.fixedResult = { omega: 3 };
  gearTrain.mode = 'fixed';
  gearTrain.lastFrameTime = 950;
  gearTrain.animAngle = 0;
  gearTrain.draw = function() {};

  gearTrain.toggleRun();

  assert.equal(gearTrain.running, true);
  assert.equal(playButton.textContent, '暂停');
  assert.equal(playButton.classList.contains('running'), true);
  assert.equal(gearTrain.animAngle, 0);
  assert.equal(gearTrain.lastFrameTime, 1000);
  assert.equal(typeof scheduledFrame, 'function');

  scheduledFrame(1100);

  assert.ok(gearTrain.animAngle > 0);
});
