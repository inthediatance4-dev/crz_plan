# Zhe Product Narrative Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the homepage and three core module pages into a unified “辙” product experience with the confirmed `规律 / 失控 / 校准` narrative.

**Architecture:** Keep the static multi-page structure, but introduce one shared brand language across homepage, mechanical principles, double pendulum, and robot control. Use content regression tests to lock in the required narrative copy and branded page headers before reshaping the HTML/CSS.

**Tech Stack:** Static HTML, CSS, vanilla JavaScript, Node.js built-in test runner

---

### Task 1: Add narrative regression tests

**Files:**
- Create: `C:/Users/86189/Desktop/工作1/crz_plan/tests/zhe-site-content.test.js`
- Test: `C:/Users/86189/Desktop/工作1/crz_plan/tests/zhe-site-content.test.js`

- [ ] **Step 1: Write the failing test**

```javascript
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('homepage exposes zhe narrative and three-act navigation', () => {
  const html = read('index.html');
  assert.match(html, /<title>.*辙.*<\/title>/);
  assert.match(html, /运动并不只是位移，而是秩序、失控与意志之间的拉扯/);
  assert.match(html, /第一幕：规律/);
  assert.match(html, /第二幕：失控/);
  assert.match(html, /第三幕：校准/);
  assert.match(html, /机械原理/);
  assert.match(html, /双摆混沌/);
  assert.match(html, /机器人控制/);
});

test('child pages expose branded chapter headers', () => {
  const mech = read('mech-sim/index.html');
  const chaos = read('double-pendulum/index.html');
  const robot = read('flexible-arm/index.html');

  assert.match(mech, /第一幕：规律/);
  assert.match(mech, /如果运动可以被分解，世界是否就真正可预测/);

  assert.match(chaos, /第二幕：失控/);
  assert.match(chaos, /当微小差异被无限放大，人还能相信控制吗/);

  assert.match(robot, /第三幕：校准/);
  assert.match(robot, /控制，是命令世界，还是不断校准自己/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: FAIL because the current pages do not yet contain the `辙` product title and chapter narrative strings.

- [ ] **Step 3: Write minimal implementation**

```javascript
// Create the test file exactly as above and do not change production code yet.
```

- [ ] **Step 4: Run test to verify it fails for the right reason**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: FAIL with assertion errors about missing `辙`, `第一幕：规律`, or the required problem statements.

- [ ] **Step 5: Commit**

```bash
git add tests/zhe-site-content.test.js
git commit -m "test: lock zhe narrative content"
```

### Task 2: Rebuild the homepage as the “辙” product entry

**Files:**
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/index.html`
- Test: `C:/Users/86189/Desktop/工作1/crz_plan/tests/zhe-site-content.test.js`

- [ ] **Step 1: Keep the homepage test failing and inspect target content**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: FAIL until the homepage includes the required product title, hero statement, and three-act card copy.

- [ ] **Step 2: Replace the homepage shell with the product narrative structure**

```html
<title>辙｜在秩序与失控之间重新理解运动</title>
<header class="site-header">
  <a class="brand-mark" href="#top">辙</a>
  <nav class="site-nav">
    <a href="mech-sim/index.html">机械原理</a>
    <a href="double-pendulum/index.html">双摆混沌</a>
    <a href="flexible-arm/index.html">机器人控制</a>
    <a href="#epilogue">关于</a>
  </nav>
</header>

<section class="hero">
  <p class="hero-tag">Order / Chaos / Calibration</p>
  <h1>运动并不只是位移，而是秩序、失控与意志之间的拉扯。</h1>
  <p class="hero-copy">辙不是三个功能的并列展示，而是一条从可理解的规律出发，经由不可预言的分岔，再回到重新校准行动的体验路径。</p>
  <div class="hero-actions">
    <a class="action-primary" href="flexible-arm/index.html">进入机器人控制</a>
    <a class="action-secondary" href="#acts">浏览三幕</a>
  </div>
</section>
```

- [ ] **Step 3: Add the three-act section and epilogue**

```html
<section id="acts" class="acts-grid">
  <article class="act-card">
    <p class="act-kicker">第一幕：规律</p>
    <h2>机械原理</h2>
    <p>参数、约束与结构，让运动重新变得可理解。</p>
  </article>
  <article class="act-card">
    <p class="act-kicker">第二幕：失控</p>
    <h2>双摆混沌</h2>
    <p>当微小偏差被不断放大，规律依然存在，预测却开始崩塌。</p>
  </article>
  <article class="act-card feature">
    <p class="act-kicker">第三幕：校准</p>
    <h2>机器人控制</h2>
    <p>路径、误差与重规划，让控制从命令变成持续校准。</p>
  </article>
</section>

<section id="epilogue" class="epilogue">
  <h2>在秩序与失控之间</h2>
  <p>这个项目不是为了证明世界可以被完全控制。它更像是一条体验路径：先从规律中建立信心，再在失控中承认边界，最后在校准中重新理解行动。</p>
</section>
```

- [ ] **Step 4: Run tests to verify homepage content passes**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: The homepage assertions pass; child page assertions still fail.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/zhe-site-content.test.js
git commit -m "feat: redesign zhe homepage narrative"
```

### Task 3: Brand the mechanical principles page as Act I

**Files:**
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/mech-sim/index.html`
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/mech-sim/style.css`
- Test: `C:/Users/86189/Desktop/工作1/crz_plan/tests/zhe-site-content.test.js`

- [ ] **Step 1: Keep the child-page test failing**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: FAIL on the missing Act I header and question line in `mech-sim/index.html`.

- [ ] **Step 2: Insert the shared “辙” chapter header before the tab navigation**

```html
<header class="brand-header">
  <a href="../index.html" class="brand-back">返回辙</a>
  <div class="brand-copy">
    <p class="brand-kicker">第一幕：规律</p>
    <h1>机械原理</h1>
    <p class="brand-question">如果运动可以被分解，世界是否就真正可预测？</p>
  </div>
</header>
```

- [ ] **Step 3: Re-skin the page with the light glass system**

```css
:root {
  --page-bg: #edf1f5;
  --panel-bg: rgba(255, 255, 255, 0.72);
  --panel-line: rgba(115, 137, 160, 0.18);
  --text-main: #16202c;
  --text-muted: #5f7084;
  --accent: #5e8db2;
}

body {
  background:
    radial-gradient(circle at top left, rgba(125, 162, 196, 0.18), transparent 28%),
    linear-gradient(180deg, #f6f8fb 0%, #ebf0f4 100%);
}
```

- [ ] **Step 4: Run tests to verify Act I passes**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: The mechanical page assertions pass; chaos and robot assertions still fail.

- [ ] **Step 5: Commit**

```bash
git add mech-sim/index.html mech-sim/style.css tests/zhe-site-content.test.js
git commit -m "feat: brand mechanical principles as act one"
```

### Task 4: Recast the double pendulum page as Act II

**Files:**
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/double-pendulum/index.html`
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/double-pendulum/style.css`
- Test: `C:/Users/86189/Desktop/工作1/crz_plan/tests/zhe-site-content.test.js`

- [ ] **Step 1: Keep the Act II test failing**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: FAIL on the missing `第二幕：失控` header and question line.

- [ ] **Step 2: Replace the current page header with the shared chapter header**

```html
<header class="brand-header">
  <a href="../index.html" class="brand-back">返回辙</a>
  <div class="brand-copy">
    <p class="brand-kicker">第二幕：失控</p>
    <h1>双摆混沌</h1>
    <p class="brand-question">当微小差异被无限放大，人还能相信控制吗？</p>
  </div>
  <button id="dp-help-btn" class="icon-btn" title="知识说明">?</button>
</header>
```

- [ ] **Step 3: Remove the purple cyber palette and adopt light brand framing**

```css
:root {
  --primary: #6d8da6;
  --primary-light: #9ab2c5;
  --bg-dark: #eef2f6;
  --bg-panel: rgba(255,255,255,0.7);
  --text: #17202a;
  --text-dim: #647487;
  --border: rgba(109,141,166,0.16);
}
```

- [ ] **Step 4: Run tests to verify Act II passes**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: The double pendulum assertions pass; robot assertions still fail.

- [ ] **Step 5: Commit**

```bash
git add double-pendulum/index.html double-pendulum/style.css tests/zhe-site-content.test.js
git commit -m "feat: restyle double pendulum as act two"
```

### Task 5: Reframe the robot page as Act III

**Files:**
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/flexible-arm/index.html`
- Test: `C:/Users/86189/Desktop/工作1/crz_plan/tests/zhe-site-content.test.js`

- [ ] **Step 1: Keep the Act III test failing**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: FAIL on the missing `第三幕：校准` header and question line.

- [ ] **Step 2: Replace the topbar copy with the final shared chapter semantics**

```html
<div class="topbar-copy">
  <a class="brand-back" href="../index.html">返回辙</a>
  <p class="eyebrow">第三幕：校准</p>
  <h1>机器人控制</h1>
  <p>控制，是命令世界，还是不断校准自己？</p>
</div>
```

- [ ] **Step 3: Add a small author-note footer block under the workspace**

```html
<footer class="author-note">
  <p>真正的控制不是完美，而是在限制、误差与目标之间持续做出更精确的行动。</p>
</footer>
```

- [ ] **Step 4: Run tests to verify all narrative content passes**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: PASS with all homepage and child-page assertions green.

- [ ] **Step 5: Commit**

```bash
git add flexible-arm/index.html tests/zhe-site-content.test.js
git commit -m "feat: frame robot control as act three"
```

### Task 6: Verify responsive and content baseline

**Files:**
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/index.html`
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/mech-sim/style.css`
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/double-pendulum/style.css`
- Modify: `C:/Users/86189/Desktop/工作1/crz_plan/flexible-arm/index.html`
- Test: `C:/Users/86189/Desktop/工作1/crz_plan/tests/zhe-site-content.test.js`

- [ ] **Step 1: Add responsive adjustments where the new brand header stacks**

```css
@media (max-width: 900px) {
  .brand-header,
  .hero-grid,
  .acts-grid {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 2: Run the automated content regression test**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js"`
Expected: PASS, exit code 0.

- [ ] **Step 3: Run the existing robot logic test to confirm no behavioral regression**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\tests\robot-logic.test.js"`
Expected: PASS, exit code 0.

- [ ] **Step 4: Manual browser verification**

Run:

```bash
start index.html
start mech-sim/index.html
start double-pendulum/index.html
start flexible-arm/index.html
```

Expected: All four pages render, the homepage feels like a unified product, and each child page exposes the correct chapter header.

- [ ] **Step 5: Commit**

```bash
git add index.html mech-sim/index.html mech-sim/style.css double-pendulum/index.html double-pendulum/style.css flexible-arm/index.html tests/zhe-site-content.test.js
git commit -m "feat: unify zhe narrative UI"
```

## Self-Review

- Spec coverage: homepage branding, three-act narrative, child-page headers, act-specific tone, and content verification are all covered by Tasks 1-6.
- Placeholder scan: no `TODO`, `TBD`, or open-ended “add appropriate…” instructions remain.
- Type consistency: the confirmed terms `规律 / 失控 / 校准` are used consistently across tests and implementation steps.

Plan complete and saved to `docs/superpowers/plans/2026-04-18-zhe-product-narrative-redesign-plan.md`. Inline execution has been selected based on the user's explicit instruction to proceed.
