# Fourier Painter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a new Fourier Painter board that is fun first, lets users draw or pick templates, and turns each shape into a real-time epicycle playback with a live spectrum bar.

**Architecture:** Add a new `fourier-painter/` board beside the existing simulations, keeping the implementation split into four focused units: shape input/templates, Fourier analysis, canvas rendering, and page/controller orchestration. The homepage only needs a new entry card; the board itself should run as a self-contained HTML/CSS/JS page so the playful interaction loop stays fast and easy to iterate on.

**Tech Stack:** HTML, CSS, vanilla JavaScript, Canvas 2D, Node.js `node:test`

---

### Task 1: Create a testable Fourier core

**Files:**
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\fourier-core.js`
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js`

- [ ] **Step 1: Write the failing test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  resampleStroke,
  normalizeStroke,
  buildFourierSeries,
  buildSpectrumBars
} = require("../js/fourier-core.js");

test("resampleStroke returns an exact sample count for uneven input", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 30, y: 0 },
    { x: 30, y: 10 },
    { x: 40, y: 10 }
  ];

  const sampled = resampleStroke(points, 8);
  assert.equal(sampled.length, 8);
});

test("normalizeStroke recenters the path around origin", () => {
  const normalized = normalizeStroke([
    { x: 10, y: 10 },
    { x: 30, y: 10 },
    { x: 30, y: 30 },
    { x: 10, y: 30 }
  ]);

  const avgX = normalized.reduce((sum, point) => sum + point.x, 0) / normalized.length;
  const avgY = normalized.reduce((sum, point) => sum + point.y, 0) / normalized.length;
  assert.ok(Math.abs(avgX) < 1e-6);
  assert.ok(Math.abs(avgY) < 1e-6);
});

test("buildFourierSeries sorts coefficients by amplitude descending", () => {
  const unitCircle = Array.from({ length: 16 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 16;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  });

  const series = buildFourierSeries(unitCircle, 6);
  assert.equal(series.length, 6);
  assert.ok(series[0].amplitude >= series[1].amplitude);
  assert.ok(series[1].amplitude >= series[2].amplitude);
});

test("buildSpectrumBars creates one bar per coefficient", () => {
  const bars = buildSpectrumBars([
    { frequency: 0, amplitude: 40 },
    { frequency: 1, amplitude: 20 },
    { frequency: -1, amplitude: 10 }
  ]);

  assert.deepEqual(bars.map((bar) => bar.label), ["0", "1", "-1"]);
  assert.deepEqual(bars.map((bar) => bar.height), [1, 0.5, 0.25]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: FAIL with `Cannot find module '../js/fourier-core.js'`

- [ ] **Step 3: Write minimal implementation**

```js
function lerp(a, b, t) {
  return a + (b - a) * t;
}

function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function resampleStroke(points, sampleCount = 256) {
  if (!Array.isArray(points) || points.length < 2) {
    return [];
  }

  const closed = points[0] === points[points.length - 1]
    ? points.slice()
    : [...points, points[0]];

  const segments = [];
  let total = 0;
  for (let index = 1; index < closed.length; index += 1) {
    const start = closed[index - 1];
    const end = closed[index];
    const length = distance(start, end);
    segments.push({ start, end, length });
    total += length;
  }

  if (total === 0) {
    return Array.from({ length: sampleCount }, () => ({ x: points[0].x, y: points[0].y }));
  }

  const result = [];
  for (let step = 0; step < sampleCount; step += 1) {
    const target = (step / sampleCount) * total;
    let walked = 0;

    for (const segment of segments) {
      if (walked + segment.length >= target) {
        const localT = segment.length === 0 ? 0 : (target - walked) / segment.length;
        result.push({
          x: lerp(segment.start.x, segment.end.x, localT),
          y: lerp(segment.start.y, segment.end.y, localT)
        });
        break;
      }
      walked += segment.length;
    }
  }

  return result;
}

function normalizeStroke(points) {
  if (!points.length) return [];

  const avgX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const avgY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const centered = points.map((point) => ({ x: point.x - avgX, y: point.y - avgY }));
  const maxRadius = centered.reduce((max, point) => {
    return Math.max(max, Math.hypot(point.x, point.y));
  }, 1);

  return centered.map((point) => ({
    x: point.x / maxRadius,
    y: point.y / maxRadius
  }));
}

function buildFourierSeries(points, orderCount = 24) {
  const terms = [];
  const total = points.length;

  for (let frequency = -orderCount; frequency <= orderCount; frequency += 1) {
    let real = 0;
    let imaginary = 0;

    for (let index = 0; index < total; index += 1) {
      const angle = (-2 * Math.PI * frequency * index) / total;
      const point = points[index];
      real += point.x * Math.cos(angle) - point.y * Math.sin(angle);
      imaginary += point.x * Math.sin(angle) + point.y * Math.cos(angle);
    }

    real /= total;
    imaginary /= total;
    terms.push({
      frequency,
      real,
      imaginary,
      amplitude: Math.hypot(real, imaginary),
      phase: Math.atan2(imaginary, real)
    });
  }

  return terms
    .sort((left, right) => right.amplitude - left.amplitude)
    .slice(0, orderCount);
}

function buildSpectrumBars(terms) {
  const maxAmplitude = terms.reduce((max, term) => Math.max(max, term.amplitude), 1);
  return terms.map((term) => ({
    label: String(term.frequency),
    height: term.amplitude / maxAmplitude,
    amplitude: term.amplitude
  }));
}

module.exports = {
  resampleStroke,
  normalizeStroke,
  buildFourierSeries,
  buildSpectrumBars
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add fourier-painter/js/fourier-core.js fourier-painter/tests/fourier-core.test.js
git commit -m "test: add fourier core analysis harness"
```

### Task 2: Build the input model and playful presets

**Files:**
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\shape-library.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js`

- [ ] **Step 1: Write the failing test**

```js
const {
  getPresetShapes,
  validateStrokeInput,
  makePromptStroke
} = require("../js/shape-library.js");

test("getPresetShapes returns playful demo presets", () => {
  const presets = getPresetShapes();
  assert.ok(presets.some((preset) => preset.id === "circle"));
  assert.ok(presets.some((preset) => preset.id === "star"));
  assert.ok(presets.some((preset) => preset.id === "spark"));
});

test("validateStrokeInput rejects strokes that are too short", () => {
  const verdict = validateStrokeInput([{ x: 0, y: 0 }, { x: 1, y: 1 }]);
  assert.equal(verdict.ok, false);
  assert.match(verdict.message, /轨迹过短/);
});

test("makePromptStroke returns a visible starter stroke", () => {
  const promptStroke = makePromptStroke();
  assert.ok(promptStroke.length >= 12);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: FAIL with `Cannot find module '../js/shape-library.js'`

- [ ] **Step 3: Write minimal implementation**

```js
function createCirclePoints(radius = 1, count = 96) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (Math.PI * 2 * index) / count;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}

function createStarPoints(radiusOuter = 1, radiusInner = 0.45, count = 10) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const radius = index % 2 === 0 ? radiusOuter : radiusInner;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}

function createSparkPoints() {
  return [
    { x: -0.8, y: 0.2 },
    { x: -0.1, y: -0.9 },
    { x: 0.1, y: -0.2 },
    { x: 0.8, y: -0.2 },
    { x: 0.2, y: 0.1 },
    { x: 0.5, y: 0.9 },
    { x: 0, y: 0.35 },
    { x: -0.5, y: 0.9 },
    { x: -0.2, y: 0.1 }
  ];
}

function getPresetShapes() {
  return [
    { id: "circle", label: "圆环", points: createCirclePoints() },
    { id: "star", label: "星形", points: createStarPoints() },
    { id: "spark", label: "火花", points: createSparkPoints() }
  ];
}

function validateStrokeInput(points) {
  if (!Array.isArray(points) || points.length < 12) {
    return { ok: false, message: "轨迹过短，请重新绘制" };
  }
  return { ok: true, message: "" };
}

function makePromptStroke() {
  return createCirclePoints(0.7, 24);
}

module.exports = {
  getPresetShapes,
  validateStrokeInput,
  makePromptStroke
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add fourier-painter/js/shape-library.js fourier-painter/tests/fourier-core.test.js
git commit -m "feat: add fourier painter presets"
```

### Task 3: Create the board shell with left-large right-small layout

**Files:**
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\index.html`
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\style.css`

- [ ] **Step 1: Write the board markup**

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>傅里叶绘图机</title>
    <link rel="stylesheet" href="./style.css" />
  </head>
  <body>
    <div class="app-shell">
      <header class="topbar">
        <div>
          <p class="eyebrow">FOURIER PAINTER</p>
          <h1>傅里叶绘图机</h1>
          <p class="subtitle">先保证好玩，再把频率结构看懂。</p>
        </div>
        <a class="back-link" href="../index.html">返回站点</a>
      </header>

      <main class="workspace">
        <section class="stage-panel">
          <div class="canvas-frame">
            <canvas id="epicycle-canvas" width="1200" height="760"></canvas>
            <div class="canvas-hint" id="canvas-hint">按住并拖动，画出你的第一笔。</div>
          </div>
          <div class="spectrum-strip" id="spectrum-strip"></div>
        </section>

        <aside class="control-panel">
          <section class="control-card">
            <h2>输入源</h2>
            <div class="mode-row">
              <button data-mode="draw" class="mode-btn is-active">手绘模式</button>
              <button data-mode="preset" class="mode-btn">内置轮廓</button>
            </div>
            <div id="preset-list" class="preset-list"></div>
          </section>

          <section class="control-card">
            <h2>参数</h2>
            <label>谐波阶数 <input id="order-range" type="range" min="4" max="48" value="18" /></label>
            <label>旋转速度 <input id="speed-range" type="range" min="30" max="180" value="80" /></label>
            <label>轨迹衰减 <input id="trail-range" type="range" min="30" max="320" value="180" /></label>
          </section>

          <section class="control-card">
            <h2>显示层</h2>
            <label><input id="toggle-arms" type="checkbox" checked /> 本轮连杆</label>
            <label><input id="toggle-trace" type="checkbox" checked /> 主轨迹</label>
            <label><input id="toggle-projection" type="checkbox" checked /> x(t) 投影</label>
            <label><input id="toggle-spectrum" type="checkbox" checked /> 频谱叠加</label>
          </section>

          <section class="control-card">
            <button id="clear-button" class="primary-btn">重新画一笔</button>
          </section>
        </aside>
      </main>

      <script src="./js/main.js" type="module"></script>
    </div>
  </body>
</html>
```

- [ ] **Step 2: Write the board stylesheet**

```css
:root {
  --bg-0: #08111c;
  --bg-1: #0d1b2a;
  --panel: #142234;
  --line: rgba(125, 226, 255, 0.18);
  --text: #eff7ff;
  --muted: #8db0c9;
  --cyan: #7de2ff;
  --mint: #91f0d8;
  --gold: #f7d4a1;
}

* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  font-family: "Microsoft YaHei UI", "PingFang SC", sans-serif;
  color: var(--text);
  background:
    radial-gradient(circle at top left, rgba(125, 226, 255, 0.14), transparent 30%),
    linear-gradient(180deg, #09121d 0%, #050b14 100%);
}

.workspace {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(280px, 1fr);
  gap: 16px;
  padding: 16px;
  min-height: calc(100vh - 92px);
}

.stage-panel,
.control-card {
  border: 1px solid var(--line);
  background: rgba(20, 34, 52, 0.88);
  border-radius: 20px;
}

.stage-panel {
  display: grid;
  grid-template-rows: minmax(0, 1fr) 88px;
  overflow: hidden;
}

.canvas-frame {
  position: relative;
  min-height: 0;
  background:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px) 0 0 / 48px 48px,
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px) 0 0 / 48px 48px,
    #0b1622;
}

#epicycle-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.control-panel {
  display: grid;
  gap: 12px;
  align-content: start;
}

.spectrum-strip {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(8px, 1fr);
  align-items: end;
  gap: 4px;
  padding: 16px;
  background: rgba(9, 15, 25, 0.92);
}
```

- [ ] **Step 3: Run a syntax sanity check**

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\index.html"`
Expected: This command is not valid for HTML, so skip it and instead open the file in a browser during implementation. For CLI verification run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\main.js"` after Task 5 adds the script.

- [ ] **Step 4: Commit**

```bash
git add fourier-painter/index.html fourier-painter/style.css
git commit -m "feat: scaffold fourier painter board"
```

### Task 4: Implement the renderer with fun-first motion and visual hierarchy

**Files:**
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\renderer.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js`

- [ ] **Step 1: Write the failing test**

```js
const { buildArmSegments, trimTrace } = require("../js/renderer.js");

test("buildArmSegments tapers width and alpha toward the end effector", () => {
  const segments = buildArmSegments([
    { frequency: 0, amplitude: 80, phase: 0 },
    { frequency: 1, amplitude: 40, phase: 0 },
    { frequency: 2, amplitude: 20, phase: 0 }
  ], 0.5);

  assert.equal(segments.length, 3);
  assert.ok(segments[0].lineWidth > segments[2].lineWidth);
  assert.ok(segments[0].alpha > segments[2].alpha);
});

test("trimTrace keeps only the requested tail length", () => {
  const trace = Array.from({ length: 20 }, (_, index) => ({ x: index, y: index }));
  const trimmed = trimTrace(trace, 6);
  assert.equal(trimmed.length, 6);
  assert.deepEqual(trimmed[0], { x: 14, y: 14 });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: FAIL with `Cannot find module '../js/renderer.js'`

- [ ] **Step 3: Write minimal implementation**

```js
function buildArmSegments(terms, time) {
  let anchorX = 0;
  let anchorY = 0;

  return terms.map((term, index) => {
    const radius = term.amplitude;
    const angle = term.phase + term.frequency * time;
    const nextX = anchorX + Math.cos(angle) * radius;
    const nextY = anchorY + Math.sin(angle) * radius;
    const progress = terms.length <= 1 ? 0 : index / (terms.length - 1);
    const segment = {
      x1: anchorX,
      y1: anchorY,
      x2: nextX,
      y2: nextY,
      lineWidth: 1.2 - progress * 0.6,
      alpha: 0.95 - progress * 0.45
    };

    anchorX = nextX;
    anchorY = nextY;
    return segment;
  });
}

function trimTrace(trace, limit) {
  return trace.slice(Math.max(trace.length - limit, 0));
}

module.exports = {
  buildArmSegments,
  trimTrace
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add fourier-painter/js/renderer.js fourier-painter/tests/fourier-core.test.js
git commit -m "feat: add fourier painter renderer helpers"
```

### Task 5: Wire the page state, drawing loop, and controls

**Files:**
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\main.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\style.css`

- [ ] **Step 1: Write the state model and analysis pipeline**

```js
import {
  resampleStroke,
  normalizeStroke,
  buildFourierSeries,
  buildSpectrumBars
} from "./fourier-core.js";
import { getPresetShapes, validateStrokeInput, makePromptStroke } from "./shape-library.js";
import { buildArmSegments, trimTrace } from "./renderer.js";

const state = {
  mode: "draw",
  status: "idle",
  rawStroke: [],
  sampledStroke: [],
  series: [],
  spectrumBars: [],
  trace: [],
  orderCount: 18,
  playbackSpeed: 0.8,
  trailLength: 180,
  showArms: true,
  showTrace: true,
  showProjection: true,
  showSpectrum: true,
  time: 0
};

function analyzeStroke(points) {
  const verdict = validateStrokeInput(points);
  if (!verdict.ok) {
    setHint(verdict.message);
    return false;
  }

  const sampled = resampleStroke(points, 256);
  const normalized = normalizeStroke(sampled);
  state.sampledStroke = normalized;
  state.series = buildFourierSeries(normalized, 48);
  state.spectrumBars = buildSpectrumBars(state.series);
  state.trace = [];
  state.time = 0;
  state.status = "playback";
  setHint("拖动右侧参数，看图形怎样被修复或抽象。");
  return true;
}
```

- [ ] **Step 2: Write the draw interaction and preset switching**

```js
function installPointerInput(canvas) {
  let drawing = false;

  canvas.addEventListener("pointerdown", (event) => {
    drawing = true;
    state.status = "drawing";
    state.rawStroke = [{ x: event.offsetX, y: event.offsetY }];
    setHint("继续画，抬笔后机器会接管。");
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    state.rawStroke.push({ x: event.offsetX, y: event.offsetY });
  });

  window.addEventListener("pointerup", () => {
    if (!drawing) return;
    drawing = false;
    analyzeStroke(state.rawStroke);
  });
}

function renderPresetList() {
  presetList.innerHTML = "";
  for (const preset of getPresetShapes()) {
    const button = document.createElement("button");
    button.className = "preset-btn";
    button.textContent = preset.label;
    button.addEventListener("click", () => {
      state.mode = "preset";
      analyzeStroke(preset.points.map((point) => ({
        x: point.x * 240 + canvas.width * 0.3,
        y: point.y * 240 + canvas.height * 0.5
      })));
    });
    presetList.appendChild(button);
  }
}
```

- [ ] **Step 3: Write the animation loop and spectrum render**

```js
function tick(deltaSeconds) {
  if (state.status !== "playback") return;

  state.time += deltaSeconds * state.playbackSpeed;
  const visibleTerms = state.series.slice(0, state.orderCount);
  const segments = buildArmSegments(visibleTerms, state.time);
  const end = segments[segments.length - 1];

  if (end) {
    state.trace.push({ x: end.x2, y: end.y2 });
    state.trace = trimTrace(state.trace, state.trailLength);
  }

  drawScene(segments);
  drawSpectrum(state.spectrumBars.slice(0, state.orderCount));
}

function drawSpectrum(bars) {
  spectrumStrip.innerHTML = "";
  if (!state.showSpectrum) return;

  for (const bar of bars) {
    const column = document.createElement("div");
    column.className = "spectrum-bar";
    column.style.height = `${Math.max(bar.height * 100, 4)}%`;
    column.title = `频率 ${bar.label} / 振幅 ${bar.amplitude.toFixed(3)}`;
    spectrumStrip.appendChild(column);
  }
}
```

- [ ] **Step 4: Wire control events and startup**

```js
orderRange.addEventListener("input", (event) => {
  state.orderCount = Number(event.target.value);
});

speedRange.addEventListener("input", (event) => {
  state.playbackSpeed = Number(event.target.value) / 100;
});

trailRange.addEventListener("input", (event) => {
  state.trailLength = Number(event.target.value);
});

toggleArms.addEventListener("change", (event) => {
  state.showArms = event.target.checked;
});

clearButton.addEventListener("click", () => {
  state.status = "idle";
  state.rawStroke = makePromptStroke();
  state.trace = [];
  setHint("重新来一笔，或者试试右侧模板。");
});

installPointerInput(canvas);
renderPresetList();
requestAnimationFrame(loop);
```

- [ ] **Step 5: Run syntax and test verification**

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\main.js"`
Expected: exit 0

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add fourier-painter/index.html fourier-painter/style.css fourier-painter/js/main.js
git commit -m "feat: wire fourier painter interaction loop"
```

### Task 6: Add the homepage entry and final board polish

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\style.css`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\main.js`

- [ ] **Step 1: Add the new card to the homepage**

```html
<article class="lab-card featured">
  <div class="lab-card__icon">∿</div>
  <div class="lab-card__meta">强烈推荐</div>
  <h3>傅里叶绘图机</h3>
  <p>用一组旋转的本轮，把你的手绘轮廓拆成谐波与频谱。加减阶数时，图形会像机械一样被修复或抽象。</p>
  <div class="lab-card__tags">
    <span>傅里叶级数</span>
    <span>FFT</span>
    <span>Canvas 动画</span>
  </div>
  <a class="lab-card__action" href="./fourier-painter/index.html">开始做这个</a>
</article>
```

- [ ] **Step 2: Add board polish that reinforces fun-first play**

```css
.spectrum-bar {
  align-self: end;
  border-radius: 6px 6px 0 0;
  background: linear-gradient(180deg, rgba(125, 226, 255, 0.95), rgba(125, 226, 255, 0.28));
}

.preset-btn,
.mode-btn,
.primary-btn {
  transition: transform 160ms ease, border-color 160ms ease, background 160ms ease;
}

.preset-btn:hover,
.mode-btn:hover,
.primary-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(125, 226, 255, 0.44);
}
```

- [ ] **Step 3: Add a final interaction pass for friendliness**

```js
function setHint(message) {
  hintNode.textContent = message;
}

function applyInitialPrompt() {
  state.rawStroke = [];
  state.trace = [];
  state.status = "idle";
  setHint("按住并拖动，画出你的第一笔。想偷懒的话，右侧模板也很好玩。");
}

applyInitialPrompt();
```

- [ ] **Step 4: Run final verification**

Run: `node --check "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\js\main.js"`
Expected: exit 0

Run: `node --test "C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\tests\fourier-core.test.js"`
Expected: PASS

Manual:
- Open `C:\Users\86189\Desktop\工作1\crz_plan\fourier-painter\index.html`
- Draw one short invalid stroke and confirm the hint says `轨迹过短，请重新绘制`
- Draw one full loop and confirm the cyan main trace, mint `x(t)` projection, and gold end pixel are all visible
- Drag the order slider down and up and confirm the shape becomes obviously more abstract, then more repaired

- [ ] **Step 5: Commit**

```bash
git add index.html fourier-painter/style.css fourier-painter/js/main.js
git commit -m "feat: add fourier painter homepage entry"
```

## Self-Review

- Spec coverage: the plan covers the dual input flow, left-large right-small layout, fun-first interaction loop, three-color rendering roles, tapering arms, bottom spectrum strip, and homepage entry. The only deliberately deferred area is advanced export/history, which the spec marked out of scope.
- Placeholder scan: removed vague “add error handling” phrasing by defining the exact invalid-stroke hint and the exact manual checks for playful feedback.
- Type consistency: `orderCount`, `playbackSpeed`, `trailLength`, `showArms`, `showTrace`, `showProjection`, and `showSpectrum` are used consistently across tasks; the core modules stay split into `fourier-core.js`, `shape-library.js`, `renderer.js`, and `main.js`.
