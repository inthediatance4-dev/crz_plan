# Sketch Mentor Mood Drawing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clean up the Sketch Mentor navigation and titles, then add a lightweight in-page drawing board to the mood prompt flow so users can draw and interpret directly on the page.

**Architecture:** Keep the existing `sketch-mentor-src` React app structure intact. Add one focused reusable `DrawingPad` component, wire it into `MoodTab`, and keep the existing upload-to-interpret path as a fallback. Update the three linked standalone HTML pages so their browser titles are plain English without the `Sketch Mentor` prefix.

**Tech Stack:** React 18, Vite, native canvas API, plain CSS, existing Node-based smoke tests

---

## File Map

- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\tabs\HomeTab.jsx`
  - Remove the two showcase-related buttons and the personality-test button.
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\components\DrawingPad.jsx`
  - Own the canvas UI, stroke history, export, clear, and undo behavior.
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\tabs\MoodTab.jsx`
  - Add the drawing board flow and unify drawing/upload as a single interpretation asset.
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\styles.css`
  - Add drawing board styles.
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\tests\run-tests.js`
  - Add source-level checks for removed buttons and drawing integration.
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\mech-sim\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\double-pendulum\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\index.html`
  - Remove `Sketch Mentor |` from each title.
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js`
  - Update title expectations for the three linked standalone pages.

### Task 1: Lock in the failing tests first

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\tests\run-tests.js`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js`

- [ ] **Step 1: Write the failing source-level test for removed home buttons**

Add this test block to `sketch-mentor-src/tests/run-tests.js`:

```js
runTest('HomeTab removes showcase and personality secondary CTA buttons', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'src', 'tabs', 'HomeTab.jsx'),
    'utf8'
  );

  assert.doesNotMatch(source, /打开 Vibe 展示页/);
  assert.doesNotMatch(source, /Vibe 展示页/);
  assert.doesNotMatch(source, /做人\u683c测试/);
});
```

- [ ] **Step 2: Write the failing source-level test for mood drawing integration**

Add this test block to `sketch-mentor-src/tests/run-tests.js`:

```js
runTest('MoodTab integrates an inline drawing pad flow', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'tabs', 'MoodTab.jsx'), 'utf8');

  assert.match(source, /DrawingPad/);
  assert.match(source, /handleUseDrawing/);
  assert.match(source, /currentArtwork/);
  assert.match(source, /使用当前画板/);
});
```

- [ ] **Step 3: Write the failing style test for drawing board classes**

Add this test block to `sketch-mentor-src/tests/run-tests.js`:

```js
runTest('styles include drawing pad markers', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'src', 'styles.css'), 'utf8');

  assert.match(source, /\.drawing-pad\s*\{/);
  assert.match(source, /\.drawing-pad__toolbar\s*\{/);
  assert.match(source, /\.drawing-pad__canvas\s*\{/);
});
```

- [ ] **Step 4: Write the failing standalone-page title test**

Replace the child-page assertions in `tests/zhe-site-content.test.js` with this title-aware block:

```js
run('child pages expose simplified headers and return actions', () => {
  const mech = read('mech-sim/index.html');
  const chaos = read('double-pendulum/index.html');
  const robot = read('flexible-arm/index.html');

  assert.match(mech, /<title>Mechanism Lab<\/title>/);
  assert.match(chaos, /<title>Double Pendulum<\/title>/);
  assert.match(robot, /<title>Robot Control<\/title>/);

  assert.match(mech, />杩斿洖</);
  assert.match(chaos, />杩斿洖</);
  assert.match(robot, />杩斿洖</);
});
```

- [ ] **Step 5: Run the tests to verify they fail**

Run:

```bash
cd C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src
npm.cmd test
cd C:\Users\86189\Desktop\工作1\crz_plan
node tests/zhe-site-content.test.js
```

Expected:

- `sketch-mentor-src` tests fail because `HomeTab` still contains the old buttons and `MoodTab` has no drawing pad markers.
- `zhe-site-content.test.js` fails because the three titles still include `Sketch Mentor |`.

- [ ] **Step 6: Commit the red-state tests**

```bash
git add C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\tests\run-tests.js C:\Users\86189\Desktop\工作1\crz_plan\tests\zhe-site-content.test.js
git commit -m "test: cover mood drawing flow and clean titles"
```

### Task 2: Clean up home actions and standalone page titles

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\tabs\HomeTab.jsx`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\mech-sim\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\double-pendulum\index.html`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\index.html`

- [ ] **Step 1: Remove the extra home-screen buttons**

Update the button area in `sketch-mentor-src/src/tabs/HomeTab.jsx` to this:

```jsx
<div className="hero-btns">
  <button className="btn-main" type="button" onClick={() => onOpenPage?.('critique')}>
    上传你的画 →
  </button>
</div>
```

Update the footer action area in the same file to this:

```jsx
<footer className="foot-bar">
  <p className="foot-txt">素描 · 炭笔 · 水彩 · 油画 · 水墨 · 插画 · 数字绘画</p>
  <div className="foot-actions">
    <button className="foot-btn" type="button" onClick={() => onOpenPage?.('guide')}>
      开始人格测试 →
    </button>
  </div>
</footer>
```

Then remove the footer CTA entirely in the next step if the user wants only one clean action across the page:

```jsx
<footer className="foot-bar">
  <p className="foot-txt">素描 · 炭笔 · 水彩 · 油画 · 水墨 · 插画 · 数字绘画</p>
</footer>
```

Use the second version because the current request is to remove the remaining personality-test CTA from the shown button groups.

- [ ] **Step 2: Change the standalone page titles**

Update the `<title>` tags to:

```html
<!-- mech-sim/index.html -->
<title>Mechanism Lab</title>
```

```html
<!-- double-pendulum/index.html -->
<title>Double Pendulum</title>
```

```html
<!-- flexible-arm/index.html -->
<title>Robot Control</title>
```

- [ ] **Step 3: Run the focused tests**

Run:

```bash
cd C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src
npm.cmd test
cd C:\Users\86189\Desktop\工作1\crz_plan
node tests/zhe-site-content.test.js
```

Expected:

- `HomeTab removes showcase and personality secondary CTA buttons` passes
- title assertions pass
- drawing-related tests still fail because the feature is not implemented yet

- [ ] **Step 4: Commit the cleanup**

```bash
git add C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\tabs\HomeTab.jsx C:\Users\86189\Desktop\工作1\crz_plan\mech-sim\index.html C:\Users\86189\Desktop\工作1\crz_plan\double-pendulum\index.html C:\Users\86189\Desktop\工作1\crz_plan\flexible-arm\index.html
git commit -m "feat: simplify sketch mentor CTAs and page titles"
```

### Task 3: Add the reusable drawing pad component

**Files:**
- Create: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\components\DrawingPad.jsx`

- [ ] **Step 1: Write the minimal component skeleton**

Create `DrawingPad.jsx` with this starting structure:

```jsx
import { useEffect, useMemo, useRef, useState } from 'react';

const DEFAULT_COLOR = '#1a1408';
const DEFAULT_SIZE = 4;

export default function DrawingPad({ onUseDrawing, disabled = false }) {
  const canvasRef = useRef(null);
  const [strokeColor, setStrokeColor] = useState(DEFAULT_COLOR);
  const [strokeSize, setStrokeSize] = useState(DEFAULT_SIZE);
  const [mode, setMode] = useState('draw');
  const [strokes, setStrokes] = useState([]);

  return (
    <div className="drawing-pad">
      <div className="drawing-pad__toolbar"></div>
      <canvas ref={canvasRef} className="drawing-pad__canvas" />
    </div>
  );
}
```

- [ ] **Step 2: Implement stroke-based drawing and export**

Expand the component to include:

```jsx
function getPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

function drawStroke(ctx, stroke) {
  if (!stroke.points.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.mode === 'erase' ? '#ffffff' : stroke.color;
  ctx.lineWidth = stroke.size;
  ctx.beginPath();
  ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
  for (const point of stroke.points.slice(1)) {
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  ctx.restore();
}
```

And export helper:

```jsx
async function exportCanvas(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to export drawing.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        resolve(result.split(',')[1] || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    }, 'image/png');
  });
}
```

- [ ] **Step 3: Add undo, clear, and use-drawing actions**

The toolbar should include:

```jsx
<div className="drawing-pad__toolbar">
  <input type="color" value={strokeColor} onChange={(event) => setStrokeColor(event.target.value)} />
  <input
    type="range"
    min="2"
    max="24"
    value={strokeSize}
    onChange={(event) => setStrokeSize(Number(event.target.value))}
  />
  <button type="button" onClick={() => setMode('draw')}>画笔</button>
  <button type="button" onClick={() => setMode('erase')}>橡皮</button>
  <button type="button" onClick={() => setStrokes((current) => current.slice(0, -1))}>撤销</button>
  <button type="button" onClick={() => setStrokes([])}>清空</button>
  <button
    type="button"
    disabled={disabled || strokes.length === 0}
    onClick={async () => {
      const canvas = canvasRef.current;
      const base64 = await exportCanvas(canvas);
      onUseDrawing?.({
        id: `drawing-${Date.now()}`,
        name: 'mood-drawing.png',
        mimeType: 'image/png',
        base64,
        previewUrl: `data:image/png;base64,${base64}`
      });
    }}
  >
    使用当前画板
  </button>
</div>
```

- [ ] **Step 4: Run the source tests**

Run:

```bash
cd C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src
npm.cmd test
```

Expected:

- drawing marker tests may still fail until `MoodTab` imports the component
- no syntax error should appear

- [ ] **Step 5: Commit the component**

```bash
git add C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\components\DrawingPad.jsx
git commit -m "feat: add mood drawing pad component"
```

### Task 4: Wire the drawing pad into MoodTab and shared interpretation state

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\tabs\MoodTab.jsx`

- [ ] **Step 1: Replace `asset` with a single current artwork state**

Change the tab state setup to:

```jsx
const [currentArtwork, setCurrentArtwork] = useState(null);
```

Replace the upload handler with:

```jsx
async function handleSelect(file) {
  setError('');
  setInterpretation('');
  setCurrentArtwork(file ? await prepareImageAsset(file) : null);
}
```

Add a drawing handler:

```jsx
function handleUseDrawing(drawingAsset) {
  setError('');
  setInterpretation('');
  setCurrentArtwork(drawingAsset);
}
```

- [ ] **Step 2: Import and render the drawing pad**

At the top of the file add:

```jsx
import DrawingPad from '../components/DrawingPad.jsx';
```

Then replace the Step 3 content with:

```jsx
<DrawingPad onUseDrawing={handleUseDrawing} disabled={loadingRead || !promptText} />
<UploadZone
  label="上传完成作品"
  hint="也可以不用页内画板，直接上传你已经画好的版本。"
  onSelect={handleSelect}
  preview={currentArtwork?.previewUrl}
/>
<PrimaryAction disabled={!currentArtwork || loadingRead} onClick={handleRead}>
  解读这次情绪
</PrimaryAction>
```

- [ ] **Step 3: Update the interpretation request to use the unified artwork**

Change the guard and payload to:

```jsx
async function handleRead() {
  if (!currentArtwork || !promptText) {
    return;
  }

  setLoadingRead(true);
  setError('');
  try {
    const raw = await askBailian({
      system: createMoodReadPrompt(promptText),
      userContent: [
        textBlock(`请结合题目“${promptText}”解读这幅完成作品的情绪。`),
        imageBlock(currentArtwork.base64, currentArtwork.mimeType)
      ]
    });
    const parsed = safeParseJson(raw, moodReadFallback);
    setInterpretation(parsed.interpretation);
  } catch (readError) {
    setError(readError.message);
  } finally {
    setLoadingRead(false);
  }
}
```

- [ ] **Step 4: Make the result summary reflect the active asset**

Add a summary line in Step 3 such as:

```jsx
<div className="result-summary">
  <span>{currentArtwork ? `当前作品：${currentArtwork.name}` : '先在下方画一张，或上传一张作品。'}</span>
  <span>上传和页内画板共用同一个解读入口，最后选择的版本会作为当前作品。</span>
</div>
```

- [ ] **Step 5: Run the focused tests to verify the feature turns green**

Run:

```bash
cd C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src
npm.cmd test
```

Expected:

- `MoodTab integrates an inline drawing pad flow` passes
- existing `Mood and Personality` tests remain green

- [ ] **Step 6: Commit the integration**

```bash
git add C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\tabs\MoodTab.jsx
git commit -m "feat: support in-page mood drawing interpretation"
```

### Task 5: Style the drawing board and rebuild the integrated app

**Files:**
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\styles.css`
- Modify: `C:\Users\86189\Desktop\工作1\crz_plan\tests\server-security.test.js` (only if bundle hash assumptions need refresh)
- Rebuild output: `C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor\`

- [ ] **Step 1: Add drawing pad styles**

Append styles like:

```css
.drawing-pad {
  display: grid;
  gap: 10px;
  padding: 14px;
  border: 1px solid #ede8dc;
  border-radius: 10px;
  background: #fffdf9;
}

.drawing-pad__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.drawing-pad__canvas {
  width: 100%;
  height: 320px;
  display: block;
  border: 1px solid #e0d8c8;
  border-radius: 10px;
  background: #ffffff;
  touch-action: none;
  cursor: crosshair;
}
```

- [ ] **Step 2: Re-run source tests**

Run:

```bash
cd C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src
npm.cmd test
```

Expected:

- all `sketch-mentor-src` tests pass

- [ ] **Step 3: Build the app**

Run:

```bash
cd C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src
npm.cmd run build
```

Expected:

- Vite build succeeds
- new hashed bundle appears under `dist/assets`

- [ ] **Step 4: Replace the integrated site copy**

Use the same safe replacement flow already used in this repo: rename the current `sketch-mentor` directory, copy the new `dist`, then send the old renamed directory to the recycle bin.

Run:

```powershell
$dest = 'C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor'
$source = 'C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\dist'
$backup = 'C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-old-' + [guid]::NewGuid().ToString()
if (Test-Path $dest) { Rename-Item -LiteralPath $dest -NewName ([System.IO.Path]::GetFileName($backup)) }
Copy-Item -LiteralPath $source -Destination $dest -Recurse
if (Test-Path $backup) {
  Add-Type -AssemblyName Microsoft.VisualBasic
  [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($backup, 'OnlyErrorDialogs', 'SendToRecycleBin')
}
```

- [ ] **Step 5: Run full-site verification**

Run:

```bash
cd C:\Users\86189\Desktop\工作1\crz_plan
npm.cmd test
```

Then verify the running site:

```powershell
Invoke-WebRequest -Uri 'http://127.0.0.1:8000/' -UseBasicParsing
Invoke-WebRequest -Uri 'http://127.0.0.1:8000/sketch-mentor/' -UseBasicParsing
Invoke-WebRequest -Uri 'http://127.0.0.1:8000/sketch-mentor/index.html' -UseBasicParsing
```

Expected:

- full root tests pass
- all three URLs return `200`

- [ ] **Step 6: Commit the final shipped changes**

```bash
git add C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor-src\src\styles.css C:\Users\86189\Desktop\工作1\crz_plan\sketch-mentor C:\Users\86189\Desktop\工作1\crz_plan\tests\server-security.test.js
git commit -m "feat: add inline mood drawing workflow"
```

## Self-Review

### Spec coverage

- Removed extra CTA buttons: covered by Task 1 and Task 2.
- Removed `Sketch Mentor` from three page titles: covered by Task 1 and Task 2.
- Added direct in-page drawing and interpretation flow: covered by Task 3, Task 4, and Task 5.
- Preserved upload fallback: covered by Task 4.

### Placeholder scan

- No `TODO` / `TBD` placeholders remain.
- Each code-changing step includes concrete code or commands.

### Type consistency

- Shared asset state is named `currentArtwork` consistently.
- Drawing export callback is named `handleUseDrawing`.
- Drawing component name is consistently `DrawingPad`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-04-19-sketch-mentor-mood-drawing-plan.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
