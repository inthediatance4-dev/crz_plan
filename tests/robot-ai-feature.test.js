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

function loadRobotAIForTest() {
  const sandbox = {
    console,
    fetch: async () => {
      throw new Error('remote AI should not be called for deterministic plans');
    },
    requestAnimationFrame: () => 0,
    window: { addEventListener() {} },
    document: {
      getElementById() { return null; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      createElement() {
        return { appendChild() {}, className: '', textContent: '' };
      }
    }
  };
  require('node:vm').runInNewContext(read('flexible-arm/js/ai-features.js'), sandbox);
  return sandbox.window;
}

run('robot page exposes the AI natural-language control panel', () => {
  const html = read('flexible-arm/index.html');

  assert.match(html, /id="ai-mode-btn"/);
  assert.match(html, /id="ai-overlay"/);
  assert.match(html, /id="nl-input"/);
  assert.match(html, /id="nl-run-btn"/);
  assert.match(html, /id="nl-preview-intent"/);
  assert.match(html, /id="nl-preview-status"/);
  assert.match(html, /id="nl-preview-tokens"/);
  assert.match(html, /id="nl-joints"/);
  assert.match(html, /id="collision-warn"/);
  assert.match(html, /id="export-card"/);
  assert.match(html, /js\/ai-features\.js/);
});

run('robot AI module calls the generic site AI endpoint without frontend vendor binding', () => {
  const js = read('flexible-arm/js/ai-features.js');

  assert.match(js, /\/api\/ai\/chat/);
  assert.match(js, /window\.callRobotAI/);
  assert.match(js, /normalizeAIResult/);
  assert.match(js, /getFallbackAction/);
  assert.match(js, /function renderPreview/);
  assert.match(js, /function formatIntentLabel/);
  assert.match(js, /input\?\.\s*addEventListener\("input", \(\) => renderPreview/);
  assert.match(js, /closeBtn\?\.addEventListener\("pointerdown", \(event\) => \{\s*event\.stopPropagation\(\);/);
  assert.doesNotMatch(js, /\/api\/bailian\/chat/);
  assert.doesNotMatch(js, /qwen/i);
  assert.doesNotMatch(js, /dashscope/i);
  assert.doesNotMatch(js, /api[_-]?key/i);
});

run('robot AI module keeps the assistant drawer opt-in after stage changes', () => {
  const js = read('flexible-arm/js/ai-features.js');
  const main = read('flexible-arm/js/main.js');

  assert.match(js, /function shouldAutoOpenAIPanel/);
  assert.match(js, /return false;/);
  assert.match(js, /window\.addEventListener\("robot-stage-change"/);
  assert.match(js, /closeAIPanel\(\)/);
  assert.match(js, /overlay\.classList\.add\("is-open"\)/);
  assert.match(js, /document\.body\.classList\.add\("ai-drawer-open"\)/);
  assert.doesNotMatch(js, /requestAnimationFrame\(\(\) => openAIPanel\(\)\)/);
  assert.match(main, /new CustomEvent\("robot-stage-change"/);
});

run('robot AI drawer and stage introduction keep clear layer priority', () => {
  const html = read('flexible-arm/index.html');

  assert.match(html, /#stage-overlay\s*\{[\s\S]*z-index:\s*60/);
  assert.match(html, /#ai-overlay\s*\{[\s\S]*z-index:\s*45/);
  assert.match(html, /#task-tips-overlay\s*\{[\s\S]*z-index:\s*70/);
  assert.match(html, /#ai-overlay\.is-open \.ai-panel/);
  assert.match(html, /body\.ai-drawer-open \.side-panel\.right \.right-resizable/);
});

run('robot AI completion plan preserves repeated pick and inspection cycles', () => {
  const aiWindow = loadRobotAIForTest();
  const context = {
    stageId: 'stage-8',
    taughtRoles: [
      { key: 'P1', zone: 'FEEDER' },
      { key: 'P2', zone: 'SAFE' },
      { key: 'P3', zone: 'INSPECT' },
      { key: 'P4', zone: 'PASS_BIN' },
      { key: 'P5', zone: 'REWORK_BIN' }
    ],
    parts: [
      { location: 'FEEDER', target: 'PASS_BIN' },
      { location: 'FEEDER', target: 'REWORK_BIN' },
      { location: 'FEEDER', target: 'PASS_BIN' }
    ],
    requiresInspection: true,
    requiresSafeTransfer: true,
    unlockedCommands: ['check']
  };

  const plan = aiWindow.getFallbackAction('自己设计最优路径完成本关', context);

  assert.equal(plan.tokens.filter((token) => token === 'MOVE P1').length, 3);
  assert.equal(plan.tokens.filter((token) => token === 'CHECK').length, 3);
  assert.deepEqual(Array.from(plan.tokens.slice(0, 10)), [
    'MOVE P1',
    'GRIP CLOSE',
    'MOVE P2',
    'MOVE P3',
    'GRIP OPEN',
    'CHECK',
    'GRIP CLOSE',
    'MOVE P2',
    'MOVE P4',
    'GRIP OPEN'
  ]);
});

run('robot AI inspection shortcut recognizes PASS_BIN and REWORK_BIN as place roles', () => {
  const aiWindow = loadRobotAIForTest();
  const context = {
    stageId: 'stage-8',
    taughtRoles: [
      { key: 'P1', zone: 'FEEDER' },
      { key: 'P2', zone: 'SAFE' },
      { key: 'P3', zone: 'INSPECT' },
      { key: 'P4', zone: 'PASS_BIN' },
      { key: 'P5', zone: 'REWORK_BIN' }
    ],
    parts: [{ location: 'FEEDER', target: 'PASS_BIN' }],
    requiresInspection: true,
    requiresSafeTransfer: true
  };

  const plan = aiWindow.getFallbackAction('inspect this part', context);

  assert.equal(plan.intent, 'inspection-flow');
  assert.ok(plan.tokens.includes('MOVE P4'));
});

run('robot AI joint panel reads the exposed joint array directly', () => {
  const js = read('flexible-arm/js/ai-features.js');

  assert.match(js, /const jointsArr = window\.robotState\?\.joints \|\| \[\];/);
  assert.match(js, /jointsArr\.forEach/);
  assert.doesNotMatch(js, /window\.robotState\?\.robot\?\.joints/);
});

run('robot AI repeat stage plans two complete pick-and-place cycles', () => {
  const aiWindow = loadRobotAIForTest();
  const context = {
    stageId: 'stage-6',
    taughtRoles: [
      { key: 'P1', zone: 'FEEDER' },
      { key: 'P2', zone: 'SAFE' },
      { key: 'P3', zone: 'PALLET' }
    ],
    parts: [
      { location: 'FEEDER', target: 'PALLET' },
      { location: 'FEEDER', target: 'PALLET' }
    ],
    requiresSafeTransfer: true
  };

  const plan = aiWindow.getFallbackAction('自己设计最优路径完成本关', context);

  assert.deepEqual(Array.from(plan.tokens), [
    'MOVE P1',
    'GRIP CLOSE',
    'MOVE P2',
    'MOVE P3',
    'GRIP OPEN',
    'MOVE P1',
    'GRIP CLOSE',
    'MOVE P2',
    'MOVE P3',
    'GRIP OPEN',
    'MOVE HOME'
  ]);
});

run('robot AI honors explicit ordered commands instead of replacing them with stage solution', () => {
  const aiWindow = loadRobotAIForTest();
  const context = {
    stageId: 'stage-1',
    taughtRoles: [
      { key: 'P1', zone: 'FEEDER' },
      { key: 'P2', zone: 'SAFE' },
      { key: 'P3', zone: 'PALLET' }
    ],
    parts: [{ location: 'FEEDER', target: 'PALLET' }],
    requiresSafeTransfer: true
  };

  const plan = aiWindow.getFallbackAction('先到P1点，再到P2点，最后抓夹', context);

  assert.equal(plan.intent, 'direct-sequence');
  assert.deepEqual(Array.from(plan.tokens), ['MOVE P1', 'MOVE P2', 'GRIP CLOSE']);
});

run('robot AI does not auto-complete the stage for unparsed prompts', () => {
  const aiWindow = loadRobotAIForTest();
  const context = {
    stageId: 'stage-1',
    taughtRoles: [
      { key: 'P1', zone: 'FEEDER' },
      { key: 'P2', zone: 'SAFE' },
      { key: 'P3', zone: 'PALLET' }
    ],
    parts: [{ location: 'FEEDER', target: 'PALLET' }],
    requiresSafeTransfer: true
  };

  const plan = aiWindow.getFallbackAction('随便弄一下但是不要标准答案', context);

  assert.equal(plan.intent, 'unparsed');
  assert.equal(plan.deterministic, false);
  assert.deepEqual(Array.from(plan.tokens), []);
  assert.deepEqual(Array.from(plan.fallbackTokens), ['MOVE P1', 'MOVE P2', 'MOVE P3', 'MOVE HOME', 'GRIP OPEN']);
});

run('robot main exposes minimal state and motion hooks for AI control', () => {
  const js = read('flexible-arm/js/main.js');

  assert.match(js, /function exposeRobotAIHooks/);
  assert.match(js, /window\.robotState/);
  assert.match(js, /window\.robotAPI/);
  assert.match(js, /animateRobotJoints/);
  assert.match(js, /poseToJointDegrees/);
});
