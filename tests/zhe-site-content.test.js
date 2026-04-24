const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function run(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error.message);
    process.exitCode = 1;
  }
}

run('homepage restores the glass capsule hero layout', () => {
  const html = read('index.html');

  assert.match(html, /<title>.*Amon.*<\/title>/);
  assert.match(html, /Vibe Coding Showcase/);
  assert.match(html, /\u8fd8\u5728\u505a/);
  assert.doesNotMatch(html, /hero-lead/);
  assert.doesNotMatch(html, /hero-status/);
  assert.match(html, /photo-1502082553048-f009c37129b9/);
  assert.match(html, /center 30% \/ cover fixed no-repeat/);
  assert.match(html, /\u6211\u7684\u5de5\u4f5c\u65b9\u5f0f\u4e0e\u5de5\u5177/);
  assert.match(html, /\u7cbe\u8fdb\u5de5\u5177\uff0c\u63d0\u5347\u6548\u7387\uff0c\u4e13\u6ce8\u521b\u9020\u3002/);
  assert.match(html, /codex-mark/);
  assert.match(html, /Codex/);
  assert.match(html, /Claude/);
  assert.match(html, /Figma/);
  assert.match(html, /Cursor/);
  assert.match(html, /GitHub/);
  assert.match(html, /Edge DevTools/);
});

run('homepage project list uses image-led project index layout and upload entry', () => {
  const html = read('index.html');

  assert.match(html, /project-list/);
  assert.match(html, /project-row/);
  assert.match(html, /project-list__item/);
  assert.match(html, /grid-template-columns: 58px 156px minmax\(0, 1fr\) minmax\(250px, auto\) 54px/);
  assert.match(html, /project-thumb--art/);
  assert.match(html, /project-thumb--robot/);
  assert.match(html, /project-thumb--tbox/);
  assert.match(html, /project-thumb--chaos/);
  assert.match(html, /project-thumb--mech/);
  assert.match(html, /assets\/project-thumbs\/robot-control\.png/);
  assert.match(html, /assets\/project-thumbs\/tbox-collision\.png/);
  assert.match(html, /assets\/project-thumbs\/double-pendulum\.png/);
  assert.match(html, /assets\/project-thumbs\/mechanism\.png/);
  assert.match(html, /backdrop-filter: blur\(20px\) saturate\(112%\)/);
  assert.match(html, /projectList\.classList\.add\('is-hovering'\)/);
  assert.match(html, /projectList\.classList\.remove\('is-hovering'\)/);
  assert.match(html, /\u4e94\u4e2a\u65b9\u5411\uff0c\u6301\u7eed\u8fed\u4ee3\u3002/);
  assert.match(html, /\u7ed8\u753b\u5bfc\u5e08/);
  assert.match(html, /\u673a\u5668\u4eba\u63a7\u5236/);
  assert.match(html, /\u8f66\u8f86TBOX\u6570\u636e\u78b0\u649e\u68c0\u6d4b/);
  assert.match(html, /tbox-collision\/index\.html/);
  assert.match(html, /\u53cc\u6446\u6df7\u6c8c/);
  assert.match(html, /\u673a\u68b0\u539f\u7406/);
  assert.match(html, /\u9762\u5411\u7ed8\u753b\u521b\u4f5c\u7684\u4f5c\u54c1\u70b9\u8bc4\u3001\u5efa\u8bae\u751f\u6210\u4e0e\u98ce\u683c\u7279\u5f81\u5206\u6790/);
  assert.match(html, /\u9762\u5411\u673a\u68b0\u81c2\u4efb\u52a1\u6267\u884c\u7684\u6a21\u62df\u7f16\u7a0b\u8bad\u7ec3\u3001\u81ea\u7136\u8bed\u8a00\u4efb\u52a1\u62c6\u89e3\u4e0e\u63a7\u5236\u6f14\u793a/);
  assert.match(html, /\u57fa\u7840\u4e0a\u4f20\u6f14\u793a/);
  assert.match(html, /upload-form/);
  assert.match(html, /\/api\/upload/);
});

run('tbox collision page exposes the vehicle data detection workspace', () => {
  const html = read('tbox-collision/index.html');

  assert.match(html, /<title>车辆TBOX数据碰撞检测<\/title>/);
  assert.match(html, /TBOX Collision Detection/);
  assert.match(html, /车辆TBOX数据碰撞检测/);
  assert.match(html, /IMR \+ 孤立森林/);
  assert.match(html, /上传车辆日志/);
  assert.match(html, /支持脚本中的 A、A2、B、C、D、E、X 格式识别思路/);
  assert.match(html, /检测流程/);
  assert.match(html, /报告产物/);
  assert.match(html, /new_detection\.py/);
  assert.match(html, /id="tbox-detect-form"/);
  assert.match(html, /fetch\('\/api\/tbox-detect'/);
  assert.match(html, /id="event-count"/);
  assert.match(html, /id="report-links"/);
  assert.match(html, /id="diagnostic-images"/);
  assert.match(html, /id="report-summary"/);
  assert.match(html, /function renderDiagnosticImages/);
});

run('cover page exposes rotating landscape entry', () => {
  const html = read('cover.html');

  assert.match(html, /<title>.*Amon.*<\/title>/);
  assert.match(html, /Vibe Coding Showcase/);
  assert.match(html, /进入主页/);
  assert.match(html, /href="index\.html"/);
  assert.match(html, /scene-track/);
  assert.match(html, /rel="preload" as="image"/);
  assert.match(html, /art_pic\/1f7524f7523b6f288b943f1ee4cb2e0d\.jpg/);
  assert.doesNotMatch(html, /images\.unsplash\.com/);
  assert.doesNotMatch(html, /id="indicators"/);
  assert.match(html, /setInterval/);
  assert.match(html, /Math\.floor\(Math\.random\(\) \* scenes\.length\)/);
});

run('child pages expose simplified headers and return actions', () => {
  const mech = read('mech-sim/index.html');
  const chaos = read('double-pendulum/index.html');
  const robot = read('flexible-arm/index.html');
  const tbox = read('tbox-collision/index.html');

  assert.match(mech, /<title>Mechanism Lab<\/title>/);
  assert.match(chaos, /<title>Double Pendulum<\/title>/);
  assert.match(robot, /<title>Robot Control<\/title>/);
  assert.match(tbox, /<title>车辆TBOX数据碰撞检测<\/title>/);

  assert.match(mech, /href="\.\.\/index\.html"/);
  assert.match(chaos, /href="\.\.\/index\.html"/);
  assert.match(robot, /href="\.\.\/index\.html"/);
  assert.match(tbox, /href="\.\.\/index\.html"/);
});
