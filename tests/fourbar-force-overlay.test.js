const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = process.cwd();
const source = fs.readFileSync(path.join(root, 'mech-sim/js/fourbar.js'), 'utf8');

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

run('fourbar hinge reaction overlay returns drawable force vectors', () => {
  const context = { console, Math, MechMath: {} };
  vm.createContext(context);
  vm.runInContext(source, context);

  const fourBar = context.FourBar;
  assert.equal(typeof fourBar.computeHingeReactionOverlay, 'function');

  const forces = fourBar.computeHingeReactionOverlay(
    { l4: 140 },
    { B: { x: 50, y: 0 }, C: { x: 140, y: -100 }, gamma: Math.PI / 3 },
    2
  );

  assert.equal(forces.length, 3);
  assert.deepEqual(Array.from(forces, (force) => force.label), ['R23', 'R12', 'R14']);

  forces.forEach((force) => {
    assert.ok(Number.isFinite(force.fx));
    assert.ok(Number.isFinite(force.fy));
    assert.equal(typeof force.color, 'string');
    assert.ok(force.color.length > 0);
  });
});
